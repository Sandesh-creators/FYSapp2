import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiService } from "@/lib/ai";
import { getApiUser, unauthorized, forbidden, notFound, ok } from "@/lib/api-auth";

// POST /api/ai/verify { ticketId }
// Manually run AI verification on a flagged-minor ticket.
// Used by professional and admin UIs.
export async function POST(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const { ticketId } = await req.json().catch(() => ({}));
  if (!ticketId) return NextResponse.json({ error: "ticketId required" }, { status: 400 });

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return notFound("Ticket not found");

  if (
    user.role === "PROFESSIONAL" &&
    ticket.professionalId !== user.id
  ) {
    return forbidden();
  }

  const result = await aiService.verifyMinor({
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    category: ticket.category,
    shortDescription: ticket.shortDescription,
    fullDescription: ticket.fullDescription,
    flagReason: null,
  });

  if (result.verified) {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { minorFlag: true, aiVerifiedMinor: true },
    });
    await prisma.ticketUpdate.create({
      data: {
        ticketId: ticket.id,
        authorRole: "SYSTEM",
        type: "AI_VERIFIED",
        message: `AI verification: classified as MINOR (confidence ${Math.round(
          result.confidence * 100
        )}%). ${result.suggestedFirstStep ?? ""}`.trim(),
      },
    });
  } else {
    await prisma.ticket.update({
      where: { id: ticket.id },
      data: { aiVerifiedMinor: false },
    });
    await prisma.ticketUpdate.create({
      data: {
        ticketId: ticket.id,
        authorRole: "SYSTEM",
        type: "AI_VERIFIED",
        message: `AI verification: NOT classified as minor. ${result.reasoning}`,
      },
    });
  }

  return ok({ verification: result });
}
