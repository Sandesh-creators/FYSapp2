"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { navFor } from "@/lib/nav";
import { cn, initials } from "@/lib/utils";
import { Icon, type IconKey } from "@/components/ui/Icon";
import type { Role, VerificationStatus } from "@/types";

export function Sidebar({
  role,
  verificationStatus,
  userName,
  userEmail,
}: {
  role: Role;
  verificationStatus?: VerificationStatus | null;
  userName?: string | null;
  userEmail?: string | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const items = navFor(role);

  // signOut with redirect:false avoids NextAuth's server-side callback-URL
  // resolution (which uses NEXTAUTH_URL and breaks on tunnels). We clear the
  // session client-side, then navigate with a relative path so the current
  // host (localhost or tunnel subdomain) is preserved.
  async function handleSignOut() {
    await signOut({ redirect: false });
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2 px-5 border-b border-slate-100">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
          <Icon.bolt width={18} height={18} />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold text-slate-900">Fix Your Stuff</p>
          <p className="text-[11px] uppercase tracking-wide text-slate-400">
            {role.toLowerCase()}
          </p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          const Ico = Icon[item.icon as IconKey] ?? Icon.dashboard;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              )}
            >
              <Ico
                width={18}
                height={18}
                className={cn(
                  "shrink-0",
                  active ? "text-brand-600" : "text-slate-400 group-hover:text-slate-600"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Verification status pill (professionals) */}
      {role === "PROFESSIONAL" && (
        <div className="px-4 pb-2">
          <div
            className={cn(
              "rounded-lg px-3 py-2 text-xs font-medium ring-1 ring-inset",
              verificationStatus === "VERIFIED"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : verificationStatus === "REJECTED"
                ? "bg-red-50 text-red-700 ring-red-200"
                : "bg-amber-50 text-amber-700 ring-amber-200"
            )}
          >
            Verification: {verificationStatus ?? "PENDING"}
          </div>
        </div>
      )}

      {/* User card + sign out */}
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-3 rounded-lg px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-600">
            {initials(userName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">
              {userName}
            </p>
            <p className="truncate text-xs text-slate-400">{userEmail}</p>
          </div>
          <button
            onClick={handleSignOut}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            title="Sign out"
          >
            <Icon.logout width={18} height={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Mobile top bar with the same nav inside a sheet. */
export function MobileTopBar({
  role,
  userName,
}: {
  role: Role;
  userName?: string | null;
}) {
  const pathname = usePathname();
  const items = navFor(role);
  return (
    <div className="lg:hidden">
      <div className="flex h-14 items-center gap-2 border-b border-slate-200 bg-white px-4">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-600 text-white">
          <Icon.bolt width={15} height={15} />
        </div>
        <span className="font-bold text-slate-900">Fix Your Stuff</span>
        <span className="ml-auto text-xs text-slate-400">{userName}</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-2">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium",
                active
                  ? "bg-brand-50 text-brand-700"
                  : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
