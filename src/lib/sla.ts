// SLA & ticket-age helpers.

export const SLA_WINDOW_HOURS = 72;

export type SlaState = "WITHIN" | "WARNING" | "BREACHED";

/** Hours elapsed since the given timestamp. */
export function ageHours(from: Date | string, now: Date = new Date()): number {
  const t = typeof from === "string" ? new Date(from) : from;
  return Math.max(0, (now.getTime() - t.getTime()) / 3_600_000);
}

/** Hours remaining until breach (negative if already breached). */
export function hoursUntilBreach(
  from: Date | string,
  now: Date = new Date()
): number {
  return SLA_WINDOW_HOURS - ageHours(from, now);
}

/**
 * Coarse bucket for UI coloring.
 * - WITHIN: <48h
 * - WARNING: 48–72h
 * - BREACHED: >72h
 */
export function slaState(
  from: Date | string,
  now: Date = new Date()
): SlaState {
  const h = ageHours(from, now);
  if (h >= SLA_WINDOW_HOURS) return "BREACHED";
  if (h >= SLA_WINDOW_HOURS / 1.5) return "WARNING";
  return "WITHIN";
}

/** True if the ticket is open AND past the 72h SLA. */
export function isBreached(
  createdAt: Date | string,
  status: string,
  now: Date = new Date()
): boolean {
  if (status === "SOLVED") return false;
  return ageHours(createdAt, now) >= SLA_WINDOW_HOURS;
}

/** Human label like "3d 4h remaining" or "5h over". */
export function slaLabel(
  from: Date | string,
  status: string,
  now: Date = new Date()
): string {
  if (status === "SOLVED") return "Resolved";
  const remaining = hoursUntilBreach(from, now);
  if (remaining >= 0) {
    return `${formatHr(remaining)} remaining`;
  }
  return `${formatHr(-remaining)} over SLA`;
}

function formatHr(h: number): string {
  const d = Math.floor(h / 24);
  const hr = Math.round(h % 24);
  if (d > 0) return `${d}d ${hr}h`;
  return `${hr}h`;
}
