import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader, Card, Badge, Button, EmptyState } from "@/components/ui";
import { TicketList } from "@/components/tickets/TicketList";
import { ticketToView, ticketInclude } from "@/lib/queries";
import { humanize, fmtDate } from "@/lib/utils";
import type { TicketView } from "@/components/tickets/types";

export default async function SLAEscalationsPage() {
  const _user = await requireRole("ADMIN");
  const now = new Date();
  const cutoff = new Date(now.getTime() - 72 * 3600_000);

  const breached = await prisma.ticket.findMany({
    where: {
      status: { in: ["PENDING", "ACTIVE"] },
      createdAt: { lte: cutoff },
    },
    include: ticketInclude,
    orderBy: { createdAt: "asc" },
  });

  const view: TicketView[] = breached.map(ticketToView);

  // Also fetch the breach notifications for context
  const breachNotifs = await prisma.notification.findMany({
    where: {
      kind: "BREACH_ALERT",
      ticketId: { in: breached.map((t) => t.id) },
    },
    include: {
      ticket: { select: { ticketNumber: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <PageHeader
        title="SLA Escalations"
        description="Tickets that have breached the 72-hour SLA window."
        actions={
          <form action="/api/cron/sla-check" method="get" target="hidden-frame">
            <Button type="submit" variant="outline">
              Run SLA check now
            </Button>
          </form>
        }
      />

      <iframe name="hidden-frame" className="hidden" title="SLA check result" />

      <div className="mb-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-3">
            <Badge tone="red">{view.length} breach{view.length !== 1 ? "es" : ""}</Badge>
            <p className="text-sm text-red-700">
              {view.length > 0
                ? "These tickets have exceeded the 72-hour SLA. Automated notifications should have been dispatched."
                : "No active breaches. All tickets are within the SLA window."}
            </p>
          </div>
        </div>
      </div>

      <TicketList
        tickets={view}
        role="ADMIN"
        emptyTitle="No SLA breaches"
        emptyDescription="All open tickets are within the 72-hour SLA window."
      />

      {breachNotifs.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">
            Breach notification log
          </h2>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Time</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Recipient</th>
                  <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">Subject</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {breachNotifs.map((n) => (
                  <tr key={n.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-400">{fmtDate(n.createdAt)}</td>
                    <td className="px-4 py-3 text-slate-600">{humanize(n.recipientRole)}</td>
                    <td className="px-4 py-3 text-slate-700">{n.subject}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
