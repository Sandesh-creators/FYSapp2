import { prisma } from "@/lib/prisma";
import type { NotificationService, SendInput } from "./types";

// ─────────────────────────────────────────────────────────────
// Logging notification service — the safe default.
// Persists every notification to the Notification table and logs it
// to the server console, so you can see exactly what WOULD be sent.
//
// To use a real provider (SendGrid/Twilio):
//   1. Implement `NotificationService` in ./sendgrid.ts or ./twilio.ts
//   2. Import it here and swap the export in ./index.ts.
// ─────────────────────────────────────────────────────────────

export const logNotificationService: NotificationService = {
  async send(input: SendInput) {
    const row = await prisma.notification.create({
      data: {
        channel: input.channel,
        kind: input.kind ?? "GENERAL",
        recipientRole: input.recipientRole,
        recipientId: input.recipientId,
        recipientEmail: input.recipientEmail,
        recipientPhone: input.recipientPhone,
        subject: input.subject,
        body: input.body,
        ticketId: input.ticketId,
      },
    });

    const dest =
      input.channel === "SMS"
        ? input.recipientPhone ?? "(no phone)"
        : input.recipientEmail ?? "(no email)";

    console.log(
      `[NOTIFY:${input.channel}] → ${input.recipientRole} <${dest}> ` +
        `[${input.kind ?? "GENERAL"}] ${input.subject}`
    );

    return { id: row.id, logged: true };
  },
};
