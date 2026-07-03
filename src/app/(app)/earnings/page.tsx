import { requireVerifiedProfessional } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { FLAT_RATE_CENTS, centsToCurrency } from "@/lib/money";
import {
  PageHeader,
  Card,
  CardContent,
  Badge,
  EmptyState,
  StatusBadge,
  StatCard,
} from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { fmtDateShort } from "@/lib/utils";

export default async function EarningsPage() {
  const user = await requireVerifiedProfessional();
  const solved = await prisma.ticket.findMany({
    where: { professionalId: user.id, status: "SOLVED" },
    orderBy: { resolvedAt: "desc" },
    include: {
      customer: { select: { id: true, name: true, email: true } },
    },
  });

  // Fetch payouts linked to this pro's tickets — keyed by ticketId for lookup
  const payouts = await prisma.payout.findMany({
    where: { professionalId: user.id },
    select: { ticketId: true, status: true, amountCents: true },
  });
  const payoutByTicket = new Map(
    payouts.map((p) => [p.ticketId, p])
  );

  const totalEarned = solved.length * FLAT_RATE_CENTS;
  const pendingCents = payouts
    .filter((p) => p.status === "PENDING")
    .reduce((sum, p) => sum + p.amountCents, 0);

  return (
    <div>
      <PageHeader
        title="Earnings & Invoices"
        description="Payout history, pending balances, and digital receipts."
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Total earned"
          value={centsToCurrency(totalEarned)}
          tone="green"
          icon={<Icon.trendingUp width={18} height={18} />}
        />
        <StatCard
          label="Pending payout"
          value={centsToCurrency(pendingCents)}
          tone="blue"
          icon={<Icon.clock width={18} height={18} />}
        />
        <StatCard
          label="Jobs completed"
          value={solved.length}
          tone="brand"
          icon={<Icon.check width={18} height={18} />}
        />
      </div>

      {solved.length === 0 ? (
        <EmptyState
          title="No earnings yet"
          description="Earnings appear here after you resolve tickets."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50">
              <tr>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">
                  Ticket
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">
                  Customer
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400">
                  Resolved
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400 text-right">
                  Amount
                </th>
                <th className="px-4 py-2.5 text-xs font-semibold text-slate-400 text-right">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {solved.map((t) => {
                const payout = payoutByTicket.get(t.id);
                return (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-slate-400">
                        {t.ticketNumber}
                      </span>
                      <p className="text-slate-800">{t.title}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {t.customer.name}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {fmtDateShort(t.resolvedAt)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-800">
                      {centsToCurrency(FLAT_RATE_CENTS)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {payout ? (
                        <StatusBadge status={payout.status} />
                      ) : (
                        <Badge tone="slate">Unpaid</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
