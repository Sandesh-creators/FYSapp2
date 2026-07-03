import { requireRole } from "@/lib/session";
import { PageHeader } from "@/components/ui";
import { UserManagement } from "@/components/admin/UserManagement";

export default async function UsersPage() {
  const _user = await requireRole("ADMIN");
  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage accounts, ban users, or manually reassign tickets."
      />
      <UserManagement />
    </div>
  );
}
