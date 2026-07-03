import { requireRole } from "@/lib/session";
import { CreateTicketForm } from "@/components/tickets/CreateTicketForm";
import { PageHeader } from "@/components/ui";

export default async function NewTicketPage() {
  await requireRole("CUSTOMER");
  return (
    <div>
      <PageHeader
        title="Create a ticket"
        description="Describe your hardware problem and we'll match you with a professional."
      />
      <div className="mx-auto max-w-2xl">
        <CreateTicketForm />
      </div>
    </div>
  );
}
