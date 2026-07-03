import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized, forbidden, badRequest, ok } from "@/lib/api-auth";

// PATCH /api/admin/users/:id { action: "ban"|"unban", reason? }
//   Banning prevents sign-in and is surfaced in the app layout.
export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const { action, reason } = await req.json().catch(() => ({}));
  const target = await prisma.user.findUnique({ where: { id: ctx.params.id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (target.id === user.id) return badRequest("You cannot ban yourself.");
  if (target.role === "ADMIN") return badRequest("Admins cannot be banned.");

  if (action === "ban") {
    await prisma.user.update({
      where: { id: target.id },
      data: { banned: true, bannedReason: String(reason ?? "") || null },
    });
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "BAN_USER",
        targetId: target.id,
        detail: String(reason ?? "No reason provided."),
      },
    });
    return ok({ banned: true });
  }

  if (action === "unban") {
    await prisma.user.update({
      where: { id: target.id },
      data: { banned: false, bannedReason: null },
    });
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: "UNBAN_USER",
        targetId: target.id,
        detail: "Ban lifted.",
      },
    });
    return ok({ banned: false });
  }

  return badRequest("action must be ban or unban.");
}

// DELETE /api/admin/users/:id — remove a user account (admin)
export async function DELETE(req: Request, ctx: { params: { id: string } }) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const targetId = ctx.params.id;
  const target = await prisma.user.findUnique({ where: { id: targetId } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (target.id === user.id) return badRequest("You cannot delete yourself.");
  if (target.role === "ADMIN") return badRequest("Admins cannot be deleted.");

  // Delete in a transaction: remove dependent records first to avoid FK
  // constraint errors in SQLite (most relations lack onDelete: Cascade).
  await prisma.$transaction(async (tx) => {
    // Tickets the user created as customer (cascade deletes updates, convos, notifications)
    const customerTickets = await tx.ticket.findMany({
      where: { customerId: targetId },
      select: { id: true },
    });
    for (const t of customerTickets) {
      await tx.aiConversation.deleteMany({ where: { ticketId: t.id } });
      await tx.ticketUpdate.deleteMany({ where: { ticketId: t.id } });
      await tx.notification.deleteMany({ where: { ticketId: t.id } });
      await tx.payout.deleteMany({ where: { ticketId: t.id } });
    }
    await tx.ticket.deleteMany({ where: { customerId: targetId } });

    // Tickets assigned to this user as professional
    const proTickets = await tx.ticket.findMany({
      where: { professionalId: targetId },
      select: { id: true },
    });
    for (const t of proTickets) {
      await tx.payout.deleteMany({ where: { ticketId: t.id } });
    }
    await tx.ticket.updateMany({
      where: { professionalId: targetId },
      data: { professionalId: null },
    });

    // Credentials
    await tx.credential.deleteMany({ where: { professionalId: targetId } });
    await tx.credential.deleteMany({ where: { reviewedById: targetId } });

    // Notifications received
    await tx.notification.deleteMany({ where: { recipientId: targetId } });

    // Payouts as professional
    await tx.payout.deleteMany({ where: { professionalId: targetId } });

    // Audit logs (target only — keep actor logs intact for audit trail)
    await tx.auditLog.deleteMany({ where: { targetId } });

    // Finally delete the user
    await tx.user.delete({ where: { id: targetId } });
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: "DELETE_USER",
      detail: `Deleted ${target.email}`,
    },
  });
  return ok({ deleted: true });
}
