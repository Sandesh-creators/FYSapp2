import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized, forbidden, badRequest, ok } from "@/lib/api-auth";

// GET /api/admin/users — list all users (admin only)
export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "ADMIN") return forbidden();

  const users = await prisma.user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      verificationStatus: true,
      createdAt: true,
      _count: {
        select: {
          ticketsAsCustomer: true,
          ticketsAsProfessional: true,
          credentials: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ users });
}
