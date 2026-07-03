import type { NotificationService } from "./types";
import { logNotificationService } from "./log";

// Active notification service. Default: the logging implementation.
export const notificationService: NotificationService =
  logNotificationService;

export type { NotificationService, SendInput } from "./types";
