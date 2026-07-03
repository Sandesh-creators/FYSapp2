import Link from "next/link";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader, Button, Tabs } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { TicketList } from "@/components/tickets/TicketList";
import { ticketToView, ticketInclude } from "@/lib/queries";
import type { TicketView } from "@/components/tickets/types";

export default async function MyTicketsPage({
  searchParams,
}: {
  searchParams: { tab?: string };
}) {
  const user = await requireRole("CUSTOMER");
  const tab = (searchParams.tab ?? "active") as "active" | "pending" | "solved";

  const all = await prisma.ticket.findMany({
    where: { customerId: user.id },
    include: ticketInclude,
    orderBy: { createdAt: "desc" },
  });
  const view: TicketView[] = all.map(ticketToView);

  const active = view.filter((t) => t.status === "ACTIVE");
  const pending = view.filter((t) => t.status === "PENDING");
  const solved = view.filter((t) => t.status === "SOLVED");

  const shown = tab === "solved" ? solved : tab === "pending" ? pending : active;

  const tabs = [
    { key: "active", label: `Active (${active.length})` },
    { key: "pending", label: `Pending (${pending.length})` },
    { key: "solved", label: `Past (${solved.length})` },
  ];

  return (
    <div>
      <PageHeader
        title="My Tickets"
        description="Your active, pending, and past hardware issues."
        actions={
          <Link href="/tickets/new">
            <Button>
              <Icon.plus width={16} height={16} /> New ticket
            </Button>
          </Link>
        }
      />

      <div className="mb-4">
        <Tabs tabs={tabs} active={tab} basePath="/tickets" />
      </div>

      <TicketList
        tickets={shown}
        role="CUSTOMER"
        showAiChatButton
        emptyTitle={
          tab === "solved"
            ? "No solved tickets yet"
            : tab === "pending"
            ? "No pending tickets"
            : "No active tickets"
        }
        emptyDescription="When you submit a ticket, it will show up here."
      />
    </div>
  );
}
