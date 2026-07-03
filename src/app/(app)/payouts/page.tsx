import { requireVerifiedProfessional } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { FLAT_RATE_CENTS, centsToCurrency } from "@/lib/money";
import {
  PageHeader,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Badge,
  EmptyState,
  StatusBadge,
  StatCard,
} from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { fmtDateShort } from "@/lib/utils";

export default async function PayoutsPage() {
  const user = await requireVerifiedProfessional();

  // Fetch the pro's bank details and payout status
  let payoutDetails: {
    accountHolder: string;
    bankName: string;
    accountLast4: string;
    routingLast4: string;
    currency: string;
  } | null = null;
  try {
    payoutDetails = user.payoutDetails ? JSON.parse(user.payoutDetails) : null;
  } catch {
    payoutDetails = null;
  }
  const payoutStatus = user.payoutStatus; // null | "UNSET" | "PENDING" | "VERIFIED"

  // Fetch all payouts for this pro
  const payouts = await prisma.payout.findMany({
    where: { professionalId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      ticket: { select: { ticketNumber: true, title: true } },
    },
  });

  // Summary calculations
  const pendingCount = payouts.filter((p) => p.status === "PENDING").length;
  const pendingCents = payouts
    .filter((p) => p.status === "PENDING")
    .reduce((sum, p) => sum + p.amountCents, 0);
  const paidCents = payouts
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const statusBadge = (status: string) => {
    const map: Record<string, { tone: "amber" | "green" | "red" | "slate"; label: string }> = {
      UNSET: { tone: "slate", label: "Not set up" },
      PENDING: { tone: "amber", label: "Pending verification" },
      VERIFIED: { tone: "green", label: "Verified" },
    };
    const entry = map[status] ?? { tone: "slate" as const, label: status };
    return <Badge tone={entry.tone}>{entry.label}</Badge>;
  };

  return (
    <div>
      <PageHeader
        title="Payouts"
        description="Manage your bank account and view payout history."
      />

      {/* ---- Summary cards ---- */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Pending payout"
          value={centsToCurrency(pendingCents)}
          tone="amber"
          icon={<Icon.clock width={18} height={18} />}
        />
        <StatCard
          label="Total paid"
          value={centsToCurrency(paidCents)}
          tone="green"
          icon={<Icon.check width={18} height={18} />}
        />
        <StatCard
          label="Payouts"
          value={payouts.length}
          tone="brand"
          icon={<Icon.wallet width={18} height={18} />}
        />
      </div>

      {pendingCount > 0 && (
        <div className="mb-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700 ring-1 ring-inset ring-amber-200">
          You have {pendingCount} payout{pendingCount === 1 ? "" : "s"} totaling{" "}
          <span className="font-semibold">{centsToCurrency(pendingCents)}</span> being processed.
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ---- Bank account details ---- */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Icon.wallet className="h-5 w-5 text-slate-400" />
                  Payout method
                </CardTitle>
                <CardDescription>
                  Your bank account for direct deposit payouts.
                </CardDescription>
              </div>
              {payoutStatus && statusBadge(payoutStatus)}
            </div>
          </CardHeader>
          <CardContent>
            {payoutDetails ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                      Account holder
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {payoutDetails.accountHolder}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                      Bank
                    </p>
                    <p className="mt-1 text-sm font-medium text-slate-800">
                      {payoutDetails.bankName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                      Account (last 4)
                    </p>
                    <p className="mt-1 text-sm font-mono text-slate-800">
                      •••• •••• ••{payoutDetails.accountLast4}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                      Routing (last 4)
                    </p>
                    <p className="mt-1 text-sm font-mono text-slate-800">
                      •••• ••{payoutDetails.routingLast4}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Icon.lock className="h-3.5 w-3.5" />
                  <span>
                    Your full account details are encrypted and never fully
                    displayed.
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <Icon.wallet className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                <p className="text-sm font-medium text-slate-600">
                  No payout method configured
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Add your bank account in Settings to receive payouts.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ---- Payout history ---- */}
        <Card>
          <CardHeader>
            <CardTitle>Payout history</CardTitle>
            <CardDescription>
              All payouts for resolved tickets ({centsToCurrency(FLAT_RATE_CENTS)}{" "}
              each).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {payouts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <p className="text-sm text-slate-500">
                  No payouts yet. Payouts are created when you resolve tickets.
                </p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-slate-200">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-100 bg-slate-50">
                    <tr>
                      <th className="px-3 py-2 text-xs font-semibold text-slate-400">
                        Reference
                      </th>
                      <th className="px-3 py-2 text-xs font-semibold text-slate-400">
                        Ticket
                      </th>
                      <th className="px-3 py-2 text-xs font-semibold text-slate-400 text-right">
                        Amount
                      </th>
                      <th className="px-3 py-2 text-xs font-semibold text-slate-400 text-right">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payouts.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50">
                        <td className="px-3 py-2">
                          <div>
                            <p className="font-mono text-xs text-slate-500">
                              {p.reference ?? "—"}
                            </p>
                            <p className="text-xs text-slate-400">
                              {fmtDateShort(p.createdAt)}
                            </p>
                          </div>
                        </td>
                        <td className="px-3 py-2">
                          {p.ticket ? (
                            <span className="font-mono text-xs text-slate-500">
                              {p.ticket.ticketNumber}
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right font-medium text-slate-800">
                          {centsToCurrency(p.amountCents)}
                        </td>
                        <td className="px-3 py-2 text-right">
                          <StatusBadge status={p.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
