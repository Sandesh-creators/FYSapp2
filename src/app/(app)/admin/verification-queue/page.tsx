import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/ui";
import { VerificationQueue } from "@/components/admin/VerificationQueue";

export default async function VerificationQueuePage() {
  const _user = await requireRole("ADMIN");
  return (
    <div>
      <PageHeader
        title="Verification Queue"
        description="Review submitted credentials from new Professionals."
      />
      <VerificationQueue />
    </div>
  );
}
