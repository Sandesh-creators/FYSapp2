import Link from "next/link";
import { Button, Card, CardContent, PageHeader, StatCard } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { TicketList } from "@/components/tickets/TicketList";
import { ticketToView, ticketInclude } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { fmtDateShort } from "@/lib/utils";
import { FLAT_RATE_CENTS, centsToCurrency } from "@/lib/money";
import type { TicketView } from "@/components/tickets/types";

export async function ProfessionalDashboard({ userId }: { userId: string }) {
  const mine = await prisma.ticket.findMany({
    where: { professionalId: userId },
    include: ticketInclude,
    orderBy: { assignedAt: "desc" },
  });
  const available = await prisma.ticket.findMany({
    where: { status: "PENDING" },
    include: ticketInclude,
    orderBy: { createdAt: "asc" },
    take: 5,
  });

  // Real payout data from the ledger (no more hardcoded "demo" numbers)
  const payouts = await prisma.payout.findMany({
    where: { professionalId: userId },
    select: { status: true, amountCents: true },
  });
  const pendingCents = payouts
    .filter((p) => p.status === "PENDING")
    .reduce((sum, p) => sum + p.amountCents, 0);
  const totalPaidCents = payouts
    .filter((p) => p.status === "PAID")
    .reduce((sum, p) => sum + p.amountCents, 0);

  const mineView: TicketView[] = mine.map(ticketToView);
  const availView: TicketView[] = available.map(ticketToView);

  const active = mineView.filter((t) => t.status === "ACTIVE");
  const solved = mineView.filter((t) => t.status === "SOLVED");

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your current jobs, schedule overview, and quick metrics."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Active jobs"
          value={active.length}
          tone="blue"
          icon={<Icon.active width={18} height={18} />}
        />
        <StatCard
          label="Completed"
          value={solved.length}
          tone="green"
          icon={<Icon.check width={18} height={18} />}
        />
        <StatCard
          label="Available now"
          value={availView.length}
          tone="brand"
          icon={<Icon.board width={18} height={18} />}
        />
        <StatCard
          label="Total earned"
          value={centsToCurrency(totalPaidCents)}
          tone="purple"
          icon={<Icon.wallet width={18} height={18} />}
          href="/earnings"
          linkLabel="View earnings"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Your active jobs</h2>
            <Link href="/active-jobs" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <TicketList
            tickets={active.slice(0, 5)}
            role="PROFESSIONAL"
            emptyTitle="No active jobs"
            emptyDescription="Claim tickets from the Job Board to get started."
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent>
              <h3 className="mb-3 text-sm font-semibold text-slate-700">Quick actions</h3>
              <div className="space-y-2">
                <QuickAction
                  href="/jobs"
                  icon={<Icon.board width={16} height={16} />}
                  label="Browse Job Board"
                />
                <QuickAction
                  href="/earnings"
                  icon={<Icon.earnings width={16} height={16} />}
                  label="Earnings & Invoices"
                />
                <QuickAction
                  href="/payouts"
                  icon={<Icon.wallet width={16} height={16} />}
                  label="Payouts"
                />
                <QuickAction
                  href="/service-area"
                  icon={<Icon.map width={16} height={16} />}
                  label="Service Area"
                />
                <QuickAction
                  href="/credentials"
                  icon={<Icon.badge width={16} height={16} />}
                  label="My Credentials"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                Today&apos;s summary
              </h3>
              {pendingCents > 0 && (
                <p className="mb-2 text-sm text-slate-500">
                  You have <span className="font-semibold text-slate-700">{centsToCurrency(pendingCents)}</span> in pending payouts.
                </p>
              )}
              <p className="text-sm text-slate-500">
                {active.length > 0
                  ? `You have ${active.length} active job${active.length > 1 ? "s" : ""} to manage. Don't forget the 72-hour SLA.`
                  : "No active jobs. Head to the Job Board to claim one."}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function QuickAction({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50"
    >
      <span className="text-brand-600">{icon}</span>
      {label}
      <Icon.chevronRight width={16} height={16} className="ml-auto text-slate-300" />
    </Link>
  );
}
