import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getApiUser, unauthorized, badRequest, ok } from "@/lib/api-auth";
import {
  type PaymentMethod,
  type PayoutDetails,
  luhnValid,
  maskCardNumber,
  parseExpiry,
  expiryIsValid,
  maskAccountNumber,
  maskRoutingNumber,
} from "@/lib/money";

// GET /api/settings — current user's editable profile
export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();
  const u = await prisma.user.findUnique({ where: { id: user.id } });
  if (!u) return unauthorized();

  // Parse JSON fields safely
  let paymentMethods: PaymentMethod[] = [];
  try {
    paymentMethods = u.paymentMethods ? JSON.parse(u.paymentMethods) : [];
  } catch {
    paymentMethods = [];
  }

  let payoutDetails: PayoutDetails | null = null;
  try {
    payoutDetails = u.payoutDetails ? JSON.parse(u.payoutDetails) : null;
  } catch {
    payoutDetails = null;
  }

  return NextResponse.json({
    user: {
      id: u.id,
      name: u.name,
      email: u.email,
      phone: u.phone,
      role: u.role,
      // customer fields
      streetAddress: u.streetAddress,
      city: u.city,
      state: u.state,
      zipCode: u.zipCode,
      paymentMethods,
      defaultPaymentId: u.defaultPaymentId,
      // pro fields
      travelRadiusKm: u.travelRadiusKm,
      workingHours: u.workingHours,
      retailShopAddress: u.retailShopAddress,
      serviceAreas: u.serviceAreas,
      specialties: u.specialties,
      payoutDetails,
      payoutStatus: u.payoutStatus,
    },
  });
}

// PATCH /api/settings — update editable profile fields (role-scoped)
export async function PATCH(req: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();
  const body = await req.json().catch(() => ({}));

  const str = (v: unknown) => (typeof v === "string" ? v.trim() || null : null);

  if (user.role === "CUSTOMER") {
    // ---- Payment-method actions ----
    const action = typeof body.action === "string" ? body.action : null;

    if (action === "addPaymentMethod") {
      const {
        cardNumber,
        expMonth,
        expYear,
        cvc,
        holderName,
      } = body as Record<string, unknown>;

      if (!cardNumber || !expMonth || !expYear || !cvc || !holderName) {
        return badRequest("All card fields are required.");
      }
      if (typeof cardNumber !== "string" || !luhnValid(cardNumber)) {
        return badRequest("Invalid card number.");
      }
      const month = Number(expMonth);
      const year = Number(expYear);
      if (!expiryIsValid(month, year)) {
        return badRequest("Card is expired.");
      }

      const { brand, last4 } = maskCardNumber(cardNumber);

      const method: PaymentMethod = {
        id: `pm_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        brand,
        last4,
        expMonth: month,
        expYear: year,
        holderName: String(holderName).trim(),
      };

      const current = await prisma.user.findUnique({
        where: { id: user.id },
        select: { paymentMethods: true, defaultPaymentId: true },
      });
      let methods: PaymentMethod[] = [];
      try {
        methods = current?.paymentMethods ? JSON.parse(current.paymentMethods) : [];
      } catch {
        methods = [];
      }
      methods.push(method);

      // If this is the first card, auto-set as default
      const newDefault = methods.length === 1 ? method.id : current?.defaultPaymentId;

      await prisma.user.update({
        where: { id: user.id },
        data: {
          paymentMethods: JSON.stringify(methods),
          defaultPaymentId: newDefault,
        },
      });
      return ok({ paymentMethods: methods, defaultPaymentId: newDefault });
    }

    if (action === "removePaymentMethod") {
      const { paymentMethodId } = body as Record<string, unknown>;
      if (!paymentMethodId || typeof paymentMethodId !== "string") {
        return badRequest("paymentMethodId is required.");
      }

      const current = await prisma.user.findUnique({
        where: { id: user.id },
        select: { paymentMethods: true, defaultPaymentId: true },
      });
      let methods: PaymentMethod[] = [];
      try {
        methods = current?.paymentMethods ? JSON.parse(current.paymentMethods) : [];
      } catch {
        methods = [];
      }

      const filtered = methods.filter((m) => m.id !== paymentMethodId);
      if (filtered.length === methods.length) {
        return badRequest("Payment method not found.");
      }

      // If the removed card was the default, pick the first remaining
      let newDefault = current?.defaultPaymentId;
      if (newDefault === paymentMethodId) {
        newDefault = filtered.length > 0 ? filtered[0].id : null;
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          paymentMethods: JSON.stringify(filtered),
          defaultPaymentId: newDefault,
        },
      });
      return ok({ paymentMethods: filtered, defaultPaymentId: newDefault });
    }

    if (action === "setDefaultPaymentMethod") {
      const { paymentMethodId } = body as Record<string, unknown>;
      if (!paymentMethodId || typeof paymentMethodId !== "string") {
        return badRequest("paymentMethodId is required.");
      }

      const current = await prisma.user.findUnique({
        where: { id: user.id },
        select: { paymentMethods: true },
      });
      let methods: PaymentMethod[] = [];
      try {
        methods = current?.paymentMethods ? JSON.parse(current.paymentMethods) : [];
      } catch {
        methods = [];
      }

      if (!methods.some((m) => m.id === paymentMethodId)) {
        return badRequest("Payment method not found.");
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { defaultPaymentId: paymentMethodId },
      });
      return ok({ defaultPaymentId: paymentMethodId });
    }

    // ---- Standard profile update (no payment action) ----
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: typeof body.name === "string" ? body.name.trim() || user.name : user.name,
        phone: str(body.phone) ?? user.phone,
        streetAddress: str(body.streetAddress),
        city: str(body.city),
        state: str(body.state),
        zipCode: str(body.zipCode),
      },
      select: { id: true },
    });
    return ok({ user: updated });
  }

  if (user.role === "PROFESSIONAL") {
    // ---- Payout-details action ----
    const action = typeof body.action === "string" ? body.action : null;

    if (action === "savePayoutDetails") {
      const {
        accountHolder,
        bankName,
        accountNumber,
        routingNumber,
      } = body as Record<string, unknown>;

      if (
        !accountHolder ||
        !bankName ||
        !accountNumber ||
        !routingNumber
      ) {
        return badRequest("All bank account fields are required.");
      }

      const details: PayoutDetails = {
        accountHolder: String(accountHolder).trim(),
        bankName: String(bankName).trim(),
        accountLast4: maskAccountNumber(String(accountNumber)),
        routingLast4: maskRoutingNumber(String(routingNumber)),
        currency: "USD",
      };

      await prisma.user.update({
        where: { id: user.id },
        data: {
          payoutDetails: JSON.stringify(details),
          payoutStatus: "PENDING",
        },
      });
      return ok({ payoutDetails: details, payoutStatus: "PENDING" });
    }

    // ---- Standard profile update ----
    const radius =
      typeof body.travelRadiusKm === "number"
        ? body.travelRadiusKm
        : user.travelRadiusKm ?? 25;
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name:
          typeof body.name === "string"
            ? body.name.trim() || user.name
            : user.name,
        phone: str(body.phone) ?? user.phone,
        travelRadiusKm: radius,
        workingHours:
          typeof body.workingHours === "string"
            ? body.workingHours
            : user.workingHours,
        retailShopAddress: str(body.retailShopAddress),
        serviceAreas: str(body.serviceAreas),
      },
      select: { id: true },
    });
    return ok({ user: updated });
  }

  // Admin: basic profile update
  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name:
        typeof body.name === "string" ? body.name.trim() || user.name : user.name,
      phone: str(body.phone) ?? user.phone,
    },
    select: { id: true },
  });
  return ok({ user: updated });
}
