import type { Role } from "@/types";

export type NavItem = {
  label: string;
  href: string;
  /** key into the icon map in components/sidebar/NavIcon.tsx */
  icon: string;
};

/**
 * Single source of truth for the role-based sidebar.
 * The (app) layout renders only the items for the signed-in user's role.
 */
export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  CUSTOMER: [
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "My Tickets", href: "/tickets", icon: "ticket" },
    { label: "Book a Pro", href: "/book-a-pro", icon: "search" },
    { label: "Knowledge Base", href: "/knowledge-base", icon: "book" },
    { label: "Settings", href: "/settings", icon: "settings" },
  ],
  PROFESSIONAL: [
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "Job Board", href: "/jobs", icon: "board" },
    { label: "Active Jobs", href: "/active-jobs", icon: "active" },
    { label: "Service Area & Availability", href: "/service-area", icon: "map" },
    { label: "Earnings & Invoices", href: "/earnings", icon: "earnings" },
    { label: "Payouts", href: "/payouts", icon: "wallet" },
    { label: "My Credentials", href: "/credentials", icon: "badge" },
  ],
  ADMIN: [
    { label: "Admin Dashboard", href: "/admin/dashboard", icon: "dashboard" },
    { label: "SLA Escalations", href: "/admin/escalations", icon: "alert" },
    { label: "Verification Queue", href: "/admin/verification-queue", icon: "badge" },
    { label: "User Management", href: "/admin/users", icon: "users" },
    { label: "System Settings", href: "/admin/settings", icon: "settings" },
  ],
};

/** Routes that require a specific role. Used by guards. */
export const ROLE_HOME: Record<Role, string> = {
  CUSTOMER: "/dashboard",
  PROFESSIONAL: "/dashboard",
  ADMIN: "/admin/dashboard",
};

export function navFor(role: Role | undefined | null): NavItem[] {
  if (!role) return [];
  return NAV_BY_ROLE[role] ?? [];
}
