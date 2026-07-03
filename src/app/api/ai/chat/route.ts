import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiService } from "@/lib/ai";
import type { AiMessage } from "@/lib/ai/types";
import { getApiUser, unauthorized, forbidden, notFound, badRequest, ok } from "@/lib/api-auth";

// POST /api/ai/chat  { ticketId, message }
//   - Only on tickets flagged+AI-verified as minor.
//   - Only the ticket's customer may chat.
export async function POST(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const { ticketId, message } = await req.json().catch(() => ({}));
  if (!ticketId || !message) return badRequest("ticketId and message are required");

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return notFound("Ticket not found");
  if (ticket.customerId !== user.id) return forbidden();
  if (!ticket.aiVerifiedMinor) {
    return forbidden(
      "AI troubleshooting is not enabled for this ticket."
    );
  }

  // Load or create conversation. ticketId isn't @unique, so use findFirst.
  let convo = await prisma.aiConversation.findFirst({
    where: { ticketId: ticket.id },
  });
  if (!convo) {
    convo = await prisma.aiConversation.create({
      data: { ticketId: ticket.id, customerId: user.id, messages: "[]" },
    });
  }

  const history: AiMessage[] = JSON.parse(convo.messages);
  const userMsg: AiMessage = { role: "user", content: String(message), ts: new Date().toISOString() };

  const result = await aiService.chat({
    ticketId: ticket.id,
    ticketNumber: ticket.ticketNumber,
    title: ticket.title,
    category: ticket.category,
    fullDescription: ticket.fullDescription,
    history,
    message: String(message),
  });

  const assistantMsg: AiMessage = {
    role: "assistant",
    content: result.reply,
    ts: new Date().toISOString(),
  };

  const next = [...history, userMsg, assistantMsg];
  await prisma.aiConversation.update({
    where: { id: convo.id },
    data: { messages: JSON.stringify(next) },
  });

  return ok({
    reply: result.reply,
    recommendEscalation: result.recommendEscalation,
    messages: next,
  });
}

// GET /api/ai/chat?ticketId=... — load conversation history
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const ticketId = url.searchParams.get("ticketId");
  if (!ticketId) return badRequest("ticketId required");

  const ticket = await prisma.ticket.findUnique({ where: { id: ticketId } });
  if (!ticket) return notFound("Ticket not found");
  if (ticket.customerId !== user.id) return forbidden();

  const convo = await prisma.aiConversation.findFirst({
    where: { ticketId: ticket.id },
  });
  const messages: AiMessage[] = convo ? JSON.parse(convo.messages) : [];
  return NextResponse.json({ messages, enabled: ticket.aiVerifiedMinor });
}
