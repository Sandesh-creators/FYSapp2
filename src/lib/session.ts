import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Role, VerificationStatus } from "@/types";

/** Get the current session (no DB hit). */
export async function getSession() {
  return getServerSession(authOptions);
}

/** Get the current user's full DB record, or null. */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session?.user?.id) return null;
  return prisma.user.findUnique({ where: { id: session.user.id } });
}

/** Require an authenticated user or redirect to /login. */
export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Require a user of a specific role or redirect to their home. */
export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) redirect("/dashboard");
  return user;
}

/**
 * Require a Professional. Additionally, professionals who are not yet
 * VERIFIED are blocked from the professional side of the site and
 * redirected to a "pending verification" page.
 */
export async function requireVerifiedProfessional() {
  const user = await requireUser();
  if (user.role !== "PROFESSIONAL") redirect("/dashboard");
  if (user.verificationStatus !== "VERIFIED") {
    redirect("/credentials/pending");
  }
  return user;
}

/** True if a professional user is allowed into pro-only routes. */
export function isVerifiedProfessional(user: {
  role: string;
  verificationStatus?: string | null;
}): boolean {
  return (
    user.role === "PROFESSIONAL" && user.verificationStatus === "VERIFIED"
  );
}

export type { Role, VerificationStatus };
