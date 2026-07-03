import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { Card, CardContent, Badge, Button } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import Link from "next/link";

export default async function PendingVerificationPage() {
  const session = await getServerSession(authOptions);

  // Only accessible to pending/rejected professionals
  if (!session?.user) redirect("/login");
  if (session.user.role !== "PROFESSIONAL") redirect("/dashboard");
  if (session.user.verificationStatus === "VERIFIED") redirect("/dashboard");

  const status = session.user.verificationStatus ?? "PENDING";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-brand-50 p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Icon.bolt width={22} height={22} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Fix Your Stuff</h1>
        </div>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-center">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-full ${
                status === "REJECTED"
                  ? "bg-red-100 text-red-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              <Icon.badge width={28} height={28} />
            </div>
          </div>

          <h2 className="text-center text-lg font-semibold text-slate-900">
            {status === "REJECTED"
              ? "Verification Rejected"
              : "Verification Pending"}
          </h2>
          <p className="mt-2 text-center text-sm text-slate-500">
            {status === "REJECTED"
              ? "Your credentials were not approved. Please review the feedback and resubmit."
              : "An admin is currently reviewing your credentials. You'll gain access to the professional portal once approved."}
          </p>

          {status === "REJECTED" && (
            <Link
              href="/credentials"
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
            >
              <Icon.upload width={16} height={16} />
              Resubmit credentials
            </Link>
          )}

          <div className="mt-4 border-t border-slate-100 pt-4">
            <p className="text-center text-xs text-slate-400">
              Need help? Contact an admin at{" "}
              <span className="font-mono">admin@fys.dev</span>
            </p>
          </div>

          <div className="mt-3 flex justify-center">
            <Link
              href="/login"
              className="text-xs font-medium text-brand-700 hover:underline"
            >
              ← Back to login
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
