import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export const ticketInclude = {
  customer: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      streetAddress: true,
      city: true,
      state: true,
      zipCode: true,
    },
  },
  professional: {
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      retailShopAddress: true,
    },
  },
} satisfies Prisma.TicketInclude;

export type TicketWithRelations = Prisma.TicketGetPayload<{
  include: typeof ticketInclude;
}>;

export function ticketToView(t: TicketWithRelations) {
  return {
    ...t,
    createdAt: t.createdAt.toISOString(),
    assignedAt: t.assignedAt?.toISOString() ?? null,
    resolvedAt: t.resolvedAt?.toISOString() ?? null,
  };
}
