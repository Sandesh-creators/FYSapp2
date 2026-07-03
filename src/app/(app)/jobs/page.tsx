import { requireVerifiedProfessional } from "@/lib/session";
import { PageHeader } from "@/components/ui";
import { JobBoard } from "@/components/tickets/JobBoard";

export default async function JobsPage() {
  const _user = await requireVerifiedProfessional();
  return (
    <div>
      <PageHeader
        title="Job Board"
        description="Available pending tickets waiting to be claimed in your area."
      />
      <JobBoard />
    </div>
  );
}
