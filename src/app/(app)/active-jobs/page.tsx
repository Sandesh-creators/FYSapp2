import { requireVerifiedProfessional } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui";
import { ActiveJobsList } from "@/components/tickets/ActiveJobsList";
import { ticketToView, ticketInclude } from "@/lib/queries";
import type { TicketView } from "@/components/tickets/types";

export default async function ActiveJobsPage() {
  const user = await requireVerifiedProfessional();
  const tickets = await prisma.ticket.findMany({
    where: { professionalId: user.id, status: "ACTIVE" },
    include: ticketInclude,
    orderBy: { assignedAt: "desc" },
  });
  const view: TicketView[] = tickets.map(ticketToView);

  return (
    <div>
      <PageHeader
        title="Active Jobs"
        description="Tickets you are currently handling. Remember the 72-hour SLA tracker."
      />
      <ActiveJobsList tickets={view} />
    </div>
  );
}
