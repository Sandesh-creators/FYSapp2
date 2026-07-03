import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized, badRequest, ok } from "@/lib/api-auth";
import { ticketNumberFormat } from "@/lib/utils";
import type { Category } from "@/types";

const CATEGORIES: Category[] = [
  "PLUMBING",
  "ELECTRICAL",
  "HVAC",
  "APPLIANCE",
  "GENERAL",
];

// GET /api/tickets — list tickets (scoped by role).
export async function GET(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const url = new URL(req.url);
  const status = url.searchParams.get("status"); // PENDING|ACTIVE|SOLVED
  const category = url.searchParams.get("category");
  const q = url.searchParams.get("q");

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (category) where.category = category;
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { shortDescription: { contains: q } },
      { ticketNumber: { contains: q } },
    ];
  }

  // Role scoping
  if (user.role === "CUSTOMER") {
    where.customerId = user.id;
  } else if (user.role === "PROFESSIONAL") {
    // Pros see: pending tickets in the job board OR tickets assigned to them.
    // The /jobs route passes ?scope=available; otherwise show their own.
    const scope = url.searchParams.get("scope");
    if (scope === "available") {
      where.status = "PENDING";
    } else if (scope === "mine") {
      where.professionalId = user.id;
    } else {
      where.OR = [
        { professionalId: user.id },
        { status: "PENDING" },
      ];
    }
  }
  // Admins see all.

  const tickets = await prisma.ticket.findMany({
    where,
    include: {
      customer: { select: { id: true, name: true, email: true, phone: true } },
      professional: {
        select: { id: true, name: true, email: true, phone: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ tickets });
}

// POST /api/tickets — create a ticket (customer only).
export async function POST(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  if (user.role !== "CUSTOMER") {
    return NextResponse.json(
      { error: "Only customers can create tickets." },
      { status: 403 }
    );
  }

  const body = await req.json();
  const title = String(body.title ?? "").trim();
  const shortDescription = String(body.shortDescription ?? "").trim();
  const fullDescription = String(body.fullDescription ?? "").trim();
  const category = CATEGORIES.includes(body.category)
    ? (body.category as Category)
    : "GENERAL";

  if (!title || !shortDescription || !fullDescription) {
    return badRequest("Title, short description, and full description are required.");
  }

  // Generate ticket number TK-YYYY-####
  const year = new Date().getFullYear();
  const count = await prisma.ticket.count({
    where: { ticketNumber: { startsWith: `TK-${year}-` } },
  });
  const ticketNumber = ticketNumberFormat(year, count + 1);

  const ticket = await prisma.ticket.create({
    data: {
      ticketNumber,
      customerId: user.id,
      status: "PENDING",
      category,
      title,
      shortDescription,
      fullDescription,
      city: user.city ?? null,
      zipCode: user.zipCode ?? null,
      updates: {
        create: {
          authorRole: "SYSTEM",
          type: "STATUS_CHANGE",
          message: "Ticket created and searching for a professional.",
        },
      },
    },
    include: {
      customer: { select: { id: true, name: true } },
      professional: { select: { id: true, name: true } },
    },
  });

  return ok({ ticket });
}
