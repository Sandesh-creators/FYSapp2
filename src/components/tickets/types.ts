// Serialized ticket shape shared between server (Prisma) and client components.
// Prisma Date objects are serialized to ISO strings over the wire.

export type TicketUser = {
  id: string;
  name: string | null;
  email?: string | null;
  phone?: string | null;
  streetAddress?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  retailShopAddress?: string | null;
};

export type TicketUpdate = {
  id: string;
  authorId: string | null;
  authorRole: string;
  type: string;
  message: string;
  createdAt: string;
};

export type TicketView = {
  id: string;
  ticketNumber: string;
  customerId: string;
  professionalId: string | null;
  status: string;
  category: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  minorFlag: boolean | null;
  aiVerifiedMinor: boolean;
  city: string | null;
  zipCode: string | null;
  createdAt: string;
  assignedAt: string | null;
  resolvedAt: string | null;
  customer?: TicketUser | null;
  professional?: TicketUser | null;
  updates?: TicketUpdate[];
};
