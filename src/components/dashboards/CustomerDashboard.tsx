import Link from "next/link";
import { Button, Card, CardContent, PageHeader, StatCard } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { TicketList } from "@/components/tickets/TicketList";
import { ticketToView, ticketInclude } from "@/lib/queries";
import { prisma } from "@/lib/prisma";
import { fmtDateShort } from "@/lib/utils";
import type { TicketView } from "@/components/tickets/types";

export async function CustomerDashboard({ userId }: { userId: string }) {
  const tickets = await prisma.ticket.findMany({
    where: { customerId: userId },
    include: ticketInclude,
    orderBy: { createdAt: "desc" },
    take: 6,
  });
  const view: TicketView[] = tickets.map(ticketToView);

  const counts = {
    active: tickets.filter((t) => t.status === "ACTIVE").length,
    pending: tickets.filter((t) => t.status === "PENDING").length,
    solved: tickets.filter((t) => t.status === "SOLVED").length,
    aiReady: tickets.filter((t) => t.aiVerifiedMinor).length,
  };

  const recent = view.slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Your recent activity and quick actions."
        actions={
          <Link href="/tickets/new">
            <Button>
              <Icon.plus width={16} height={16} /> New ticket
            </Button>
          </Link>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Active"
          value={counts.active}
          tone="blue"
          icon={<Icon.active width={18} height={18} />}
        />
        <StatCard
          label="Pending"
          value={counts.pending}
          tone="amber"
          icon={<Icon.clock width={18} height={18} />}
        />
        <StatCard
          label="Solved"
          value={counts.solved}
          tone="green"
          icon={<Icon.check width={18} height={18} />}
        />
        <StatCard
          label="AI-assisted"
          value={counts.aiReady}
          tone="brand"
          icon={<Icon.bolt width={18} height={18} />}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Recent tickets</h2>
            <Link
              href="/tickets"
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              View all
            </Link>
          </div>
          <TicketList
            tickets={recent}
            role="CUSTOMER"
            showAiChatButton
            emptyTitle="No tickets yet"
            emptyDescription="Create your first ticket to get matched with a professional."
          />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent>
              <h3 className="mb-3 text-sm font-semibold text-slate-700">
                Quick actions
              </h3>
              <div className="space-y-2">
                <QuickAction
                  href="/tickets/new"
                  icon={<Icon.plus width={16} height={16} />}
                  label="Report a hardware problem"
                />
                <QuickAction
                  href="/book-a-pro"
                  icon={<Icon.search width={16} height={16} />}
                  label="Book a Pro"
                />
                <QuickAction
                  href="/knowledge-base"
                  icon={<Icon.book width={16} height={16} />}
                  label="Knowledge Base"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                How it works
              </h3>
              <ol className="space-y-2 text-sm text-slate-600">
                <Step n={1} text="Submit a ticket describing the issue." />
                <Step n={2} text="A professional reviews and claims it." />
                <Step
                  n={3}
                  text="If it's minor, an AI assistant can guide you instantly."
                />
                <Step n={4} text="Track progress until it's solved." />
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function QuickAction({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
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

function Step({ n, text }: { n: number; text: string }) {
  return (
    <li className="flex items-start gap-2.5">
      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700">
        {n}
      </span>
      <span>{text}</span>
    </li>
  );
}
