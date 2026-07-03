import { prisma } from "@/lib/prisma";
import { notificationService } from "@/lib/notifications";
import type { Ticket } from "@prisma/client";

type TicketWithRelations = Ticket & {
  customer: { id: string; name: string; email: string | null; phone: string | null } | null;
  professional: {
    id: string;
    name: string;
    email: string | null;
    phone: string | null;
    retailShopAddress: string | null;
  } | null;
};

/**
 * Fire the full 72-hour SLA breach notification set for a single ticket:
 *  1. Admin email/SMS alert
 *  2. Customer reassurance message
 *  3. Professional urgent reminder (pickup or retail-shop visit)
 *
 * Returns the count of notifications dispatched. Idempotent-ish: callers
 * typically gate this with a per-ticket check (see checkSlaBreaches).
 */
export async function dispatchBreachNotifications(
  ticket: TicketWithRelations,
  actorAdminEmail = "admin@fys.dev"
): Promise<number> {
  let count = 0;

  // 1) Admin alert (email + SMS stub)
  const adminRes = await notificationService.send({
    channel: "EMAIL",
    kind: "BREACH_ALERT",
    recipientRole: "ADMIN",
    recipientEmail: actorAdminEmail,
    subject: `SLA BREACH: ${ticket.ticketNumber} unresolved >72h`,
    body: [
      `Ticket ${ticket.ticketNumber} ("${ticket.title}") has breached the 72-hour SLA.`,
      `Status: ${ticket.status}`,
      `Customer: ${ticket.customer?.name ?? "—"}`,
      `Assigned professional: ${ticket.professional?.name ?? "Unassigned"}`,
      `Created: ${ticket.createdAt.toISOString()}`,
      `Action required: reassign, escalate, or contact the assigned professional.`,
    ].join("\n"),
    ticketId: ticket.id,
  });
  if (adminRes.logged) count++;

  // 2) Customer reassurance (email)
  if (ticket.customer?.email) {
    const custRes = await notificationService.send({
      channel: "EMAIL",
      kind: "REASSURANCE",
      recipientRole: "CUSTOMER",
      recipientId: ticket.customer.id,
      recipientEmail: ticket.customer.email,
      subject: `Update on your ticket ${ticket.ticketNumber}`,
      body: [
        `Hi ${ticket.customer.name},`,
        ``,
        `We're writing about your ticket "${ticket.title}" (${ticket.ticketNumber}).`,
        `It's taking longer than usual and we want to reassure you: your issue is now being prioritized and our team is actively working to get it solved shortly.`,
        ``,
        `You don't need to do anything. We'll reach out again as soon as there's an update.`,
        ``,
        `Thank you for your patience,`,
        `The Fix Your Stuff Team`,
      ].join("\n"),
      ticketId: ticket.id,
    });
    if (custRes.logged) count++;
  }

  // 3) Professional urgent reminder (email + SMS) — only if assigned
  if (ticket.professional) {
    const pro = ticket.professional;
    const shopLine = pro.retailShopAddress
      ? `\nIf an on-site visit isn't feasible quickly, coordinate a device drop-off at your retail shop: ${pro.retailShopAddress}.`
      : "";

    const proRes = await notificationService.send({
      channel: "EMAIL",
      kind: "PRO_URGENT",
      recipientRole: "PROFESSIONAL",
      recipientId: pro.id,
      recipientEmail: pro.email ?? undefined,
      subject: `URGENT: ${ticket.ticketNumber} has breached the 72-hour SLA`,
      body: [
        `Hi ${pro.name},`,
        ``,
        `Ticket ${ticket.ticketNumber} ("${ticket.title}") assigned to you has passed the 72-hour SLA window.`,
        ``,
        `Required next step — please do one of the following today:`,
        `  • Schedule a device pickup from the customer, OR`,
        `  • Coordinate a customer visit to your physical retail shop.${shopLine}`,
        ``,
        `Reply to this ticket with your planned action so the customer and admin are updated.`,
        ``,
        `Thank you,`,
        `The Fix Your Stuff Team`,
      ].join("\n"),
      ticketId: ticket.id,
    });
    if (proRes.logged) count++;

    if (pro.phone) {
      const smsRes = await notificationService.send({
        channel: "SMS",
        kind: "PRO_URGENT",
        recipientRole: "PROFESSIONAL",
        recipientId: pro.id,
        recipientPhone: pro.phone,
        subject: `URGENT SLA breach: ${ticket.ticketNumber}`,
        body: `Fix Your Stuff: Ticket ${ticket.ticketNumber} has breached the 72h SLA. Please schedule a device pickup or retail-shop visit today.`,
        ticketId: ticket.id,
      });
      if (smsRes.logged) count++;
    }
  }

  return count;
}

/**
 * Scan all open tickets and dispatch breach notifications for any that are
 * overdue AND haven't already been alerted (tracked via an existing
 * BREACH_ALERT notification on that ticket). Safe to call repeatedly.
 */
export async function checkSlaBreaches(now: Date = new Date()) {
  const cutoff = new Date(now.getTime() - 72 * 3_600_000);

  const overdue = await prisma.ticket.findMany({
    where: {
      status: { in: ["PENDING", "ACTIVE"] },
      createdAt: { lte: cutoff },
    },
    include: {
      customer: {
        select: { id: true, name: true, email: true, phone: true },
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
    },
  });

  let dispatched = 0;
  for (const ticket of overdue) {
    // Only dispatch if we haven't already sent a BREACH_ALERT for this ticket.
    const already = await prisma.notification.findFirst({
      where: { ticketId: ticket.id, kind: "BREACH_ALERT" },
      select: { id: true },
    });
    if (already) continue;

    dispatched += await dispatchBreachNotifications(ticket);
  }

  return { scanned: overdue.length, dispatched };
}
