// Centralized union types that mirror the String-backed Prisma fields.
// Keep these in sync with prisma/schema.prisma.

export type Role = "CUSTOMER" | "PROFESSIONAL" | "ADMIN";

export type VerificationStatus = "PENDING" | "VERIFIED" | "REJECTED";

export type TicketStatus = "PENDING" | "ACTIVE" | "SOLVED";

export type Category =
  | "PLUMBING"
  | "ELECTRICAL"
  | "HVAC"
  | "APPLIANCE"
  | "GENERAL";

export type CredentialType = "LICENSE" | "CERTIFICATION";

export type CredentialStatus = "PENDING" | "VERIFIED" | "REJECTED";

export type TicketUpdateType =
  | "NOTE"
  | "STATUS_CHANGE"
  | "MINOR_FLAG"
  | "AI_VERIFIED"
  | "REASSIGN"
  | "RESOLVE";

export type AuthorRole =
  | "CUSTOMER"
  | "PROFESSIONAL"
  | "ADMIN"
  | "SYSTEM";

export type NotificationChannel = "EMAIL" | "SMS" | "IN_APP";

export type NotificationKind =
  | "BREACH_ALERT"
  | "REASSURANCE"
  | "PRO_URGENT"
  | "GENERAL";

// Augment the NextAuth session/callback types.
declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: Role;
      verificationStatus?: VerificationStatus | null;
    };
  }
  interface User {
    id: string;
    role: Role;
    verificationStatus?: VerificationStatus | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: Role;
    verificationStatus?: VerificationStatus | null;
  }
}
