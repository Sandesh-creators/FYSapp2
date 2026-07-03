import { NextResponse } from "next/server";
import { checkSlaBreaches } from "@/lib/sla-notifications";

// GET /api/cron/sla-check?token=...
// Scan open tickets older than 72h and dispatch breach notifications.
// Intended to be called on a schedule (cron, Vercel cron, etc.).
// In dev you can also hit it manually or via the admin "Run SLA check" button.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const secret = process.env.CRON_SECRET;

  // If a secret is configured, require it. Otherwise allow (dev convenience).
  if (secret && token !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await checkSlaBreaches();
  return NextResponse.json({
    ok: true,
    scanned: result.scanned,
    dispatched: result.dispatched,
    at: new Date().toISOString(),
  });
}
