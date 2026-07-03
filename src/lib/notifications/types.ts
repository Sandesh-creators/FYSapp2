import type {
  NotificationChannel,
  NotificationKind,
} from "@/types";

export interface SendInput {
  channel: NotificationChannel;
  kind?: NotificationKind;
  recipientRole: "ADMIN" | "CUSTOMER" | "PROFESSIONAL";
  recipientId?: string;
  recipientEmail?: string;
  recipientPhone?: string;
  subject: string;
  body: string;
  ticketId?: string;
}

export interface NotificationService {
  send(input: SendInput): Promise<{ id: string; logged: boolean }>;
}
