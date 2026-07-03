import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { CustomerDashboard } from "@/components/dashboards/CustomerDashboard";
import { ProfessionalDashboard } from "@/components/dashboards/ProfessionalDashboard";

export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role === "ADMIN") redirect("/admin/dashboard");
  if (user.role === "PROFESSIONAL") return <ProfessionalDashboard userId={user.id} />;
  return <CustomerDashboard userId={user.id} />;
}
