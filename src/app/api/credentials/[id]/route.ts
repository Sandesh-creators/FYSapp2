import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized, forbidden, notFound, badRequest, ok } from "@/lib/api-auth";

// PATCH /api/credentials/:id { status: "VERIFIED"|"REJECTED", rejectionReason? }
// Admin reviews a credential. When a professional's *all* credentials are
// verified (or at least none left pending/rejected with a verified one
// present), flip the professional's verification status to VERIFIED.
export async function PATCH(req: Request, ctx: { params: { id: string } }) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const { status, rejectionReason } = await req.json().catch(() => ({}));
  if (!["VERIFIED", "REJECTED"].includes(status)) {
    return badRequest("status must be VERIFIED or REJECTED.");
  }

  const credential = await prisma.credential.findUnique({
    where: { id: ctx.params.id },
  });
  if (!credential) return notFound("Credential not found");

  await prisma.credential.update({
    where: { id: credential.id },
    data: {
      status,
      reviewedById: user.id,
      reviewedAt: new Date(),
      rejectionReason: status === "REJECTED" ? String(rejectionReason ?? "") : null,
    },
  });

  // After this decision, decide the professional's overall status.
  const all = await prisma.credential.findMany({
    where: { professionalId: credential.professionalId },
    select: { status: true },
  });

  const hasVerified = all.some((c) => c.status === "VERIFIED");
  const hasPending = all.some((c) => c.status === "PENDING");
  const allRejected = all.length > 0 && all.every((c) => c.status === "REJECTED");

  let proStatus: "PENDING" | "VERIFIED" | "REJECTED" = "PENDING";
  if (hasVerified && !hasPending) proStatus = "VERIFIED";
  else if (allRejected) proStatus = "REJECTED";
  else if (!hasPending && !hasVerified) proStatus = "REJECTED";

  await prisma.user.update({
    where: { id: credential.professionalId },
    data: {
      verificationStatus: proStatus,
      verifiedAt: proStatus === "VERIFIED" ? new Date() : null,
      verifiedById: proStatus === "VERIFIED" ? user.id : null,
    },
  });

  await prisma.auditLog.create({
    data: {
      actorId: user.id,
      action: status === "VERIFIED" ? "VERIFY_PRO" : "REJECT_PRO",
      targetId: credential.professionalId,
      detail: `Credential "${credential.title}" ${status.toLowerCase()}.`,
    },
  });

  return ok({ credentialId: credential.id, status, professionalStatus: proStatus });
}
