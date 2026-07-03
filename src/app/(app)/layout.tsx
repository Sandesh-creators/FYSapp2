import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { Sidebar, MobileTopBar } from "@/components/sidebar/Sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar
        role={session.user.role}
        verificationStatus={session.user.verificationStatus}
        userName={session.user.name}
        userEmail={session.user.email}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar role={session.user.role} userName={session.user.name} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
