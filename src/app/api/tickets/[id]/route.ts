import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getApiUser,
  unauthorized,
  forbidden,
  notFound,
  badRequest,
  ok,
} from "@/lib/api-auth";
import { aiService } from "@/lib/ai";

// GET /api/tickets/:id — full ticket with updates + history
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const ticket = await prisma.ticket.findUnique({
    where: { id: params.id },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          streetAddress: true,
          city: true,
          state: true,
          zipCode: true,
        },
      },
      professional: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          retailShopAddress: true,
        },
      },
      updates: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!ticket) return notFound("Ticket not found");

  // Role scoping for read
  if (
    user.role === "CUSTOMER" &&
    ticket.customerId !== user.id
  ) {
    return forbidden();
  }
  if (
    user.role === "PROFESSIONAL" &&
    ticket.professionalId !== user.id
  ) {
    return forbidden();
  }

  return NextResponse.json({ ticket });
}

// PATCH /api/tickets/:id — actions via ?action=
//   action=claim              (professional claims a PENDING ticket)
//   action=release            (professional/admin unassigns)
//   action=resolve            (professional/admin marks SOLVED)
//   action=reopen             (admin reopens to ACTIVE)
//   action=flag_minor         (professional flags as minor)
//   action=verify_minor       (runs AI verification on a flagged ticket)
//   action=add_note           (any party adds a note)
//   action=reassign           (admin reassigns to a proId)
export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const action = url.searchParams.get("action") ?? "add_note";
  const body = await req.json().catch(() => ({}));

  const ticket = await prisma.ticket.findUnique({
    where: { id: ctx.params.id },
  });
  if (!ticket) return notFound("Ticket not found");

  const now = new Date();

  switch (action) {
    // ---------- Professional claims ----------
    case "claim": {
      if (user.role !== "PROFESSIONAL" || user.verificationStatus !== "VERIFIED") {
        return forbidden();
      }
      if (ticket.status !== "PENDING") {
        return badRequest("Ticket is no longer available to claim.");
      }
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          professionalId: user.id,
          status: "ACTIVE",
          assignedAt: now,
        },
      });
      await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: "PROFESSIONAL",
          type: "STATUS_CHANGE",
          message: `Claimed by ${user.name}. Status changed to ACTIVE.`,
        },
      });
      return ok({ ticket: updated });
    }

    // ---------- Resolve ----------
    case "resolve": {
      if (
        !(
          (user.role === "PROFESSIONAL" && ticket.professionalId === user.id) ||
          user.role === "ADMIN"
        )
      ) {
        return forbidden();
      }
      if (ticket.status === "SOLVED") {
        return badRequest("Ticket is already solved.");
      }
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: "SOLVED", resolvedAt: now },
      });
      await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: user.role,
          type: "RESOLVE",
          message:
            body.note ||
            `Marked as resolved by ${user.name}.`,
        },
      });
      return ok({ ticket: updated });
    }

    // ---------- Reopen (admin) ----------
    case "reopen": {
      if (user.role !== "ADMIN") return forbidden();
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { status: "ACTIVE", resolvedAt: null },
      });
      await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: "ADMIN",
          type: "STATUS_CHANGE",
          message: "Reopened to ACTIVE by admin.",
        },
      });
      return ok({ ticket: updated });
    }

    // ---------- Flag minor (professional) ----------
    case "flag_minor": {
      if (
        user.role !== "PROFESSIONAL" ||
        ticket.professionalId !== user.id
      ) {
        return forbidden();
      }
      const reason = String(body.reason ?? "").trim();
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: { minorFlag: true },
      });
      await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: "PROFESSIONAL",
          type: "MINOR_FLAG",
          message: reason
            ? `Flagged as a Minor/Minimal problem: ${reason}`
            : "Flagged as a Minor/Minimal problem.",
        },
      });

      // Immediately run AI verification so the flag can light up the
      // customer's "Chat with AI" button if the AI agrees.
      const verify = await aiService.verifyMinor({
        ticketId: ticket.id,
        ticketNumber: ticket.ticketNumber,
        title: ticket.title,
        category: ticket.category,
        shortDescription: ticket.shortDescription,
        fullDescription: ticket.fullDescription,
        flagReason: reason,
      });

      if (verify.verified) {
        await prisma.ticket.update({
          where: { id: ticket.id },
          data: { aiVerifiedMinor: true },
        });
        await prisma.ticketUpdate.create({
          data: {
            ticketId: ticket.id,
            authorRole: "SYSTEM",
            type: "AI_VERIFIED",
            message: `AI verification: classified as MINOR (confidence ${Math.round(
              verify.confidence * 100
            )}%). Auto-troubleshooting enabled for the customer.`,
          },
        });
        return ok({
          ticket: { ...updated, aiVerifiedMinor: true },
          aiVerification: verify,
        });
      } else {
        await prisma.ticketUpdate.create({
          data: {
            ticketId: ticket.id,
            authorRole: "SYSTEM",
            type: "AI_VERIFIED",
            message: `AI verification: NOT classified as minor (${verify.reasoning}).`,
          },
        });
        return ok({ ticket: updated, aiVerification: verify });
      }
    }

    // ---------- Reassign (admin) ----------
    case "reassign": {
      if (user.role !== "ADMIN") return forbidden();
      const proId = String(body.professionalId ?? "").trim();
      if (!proId) return badRequest("professionalId required.");
      const pro = await prisma.user.findUnique({ where: { id: proId } });
      if (!pro || pro.role !== "PROFESSIONAL" || pro.verificationStatus !== "VERIFIED") {
        return badRequest("Target is not a verified professional.");
      }
      const wasFirstAssignment = !ticket.professionalId;
      const updated = await prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          professionalId: proId,
          status: "ACTIVE",
          assignedAt: ticket.assignedAt ?? now,
        },
      });
      await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: "ADMIN",
          type: "REASSIGN",
          message: `Assigned to ${pro.name} by admin.`,
        },
      });
      await prisma.auditLog.create({
        data: {
          actorId: user.id,
          action: "REASSIGN_TICKET",
          targetId: ticket.id,
          detail: `Ticket ${ticket.ticketNumber} → ${pro.name}`,
        },
      });
      // expose whether this was a first assignment vs a reassignment
      return ok({ ticket: updated, wasFirstAssignment });
    }

    // ---------- Add note (default) ----------
    case "add_note":
    default: {
      // Scope: customer must own; pro must be assigned; admin any.
      if (
        (user.role === "CUSTOMER" && ticket.customerId !== user.id) ||
        (user.role === "PROFESSIONAL" && ticket.professionalId !== user.id)
      ) {
        return forbidden();
      }
      const message = String(body.message ?? "").trim();
      if (!message) return badRequest("message required");

      const update = await prisma.ticketUpdate.create({
        data: {
          ticketId: ticket.id,
          authorId: user.id,
          authorRole: user.role,
          type: "NOTE",
          message,
        },
      });
      return ok({ update });
    }
  }
}
