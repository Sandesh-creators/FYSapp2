"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  PageHeader,
  Card,
  CardContent,
  Field,
  Input,
  Button,
  Badge,
} from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import type { PaymentMethod } from "@/lib/money";
import { brandLabel } from "@/lib/money";

type SettingsData = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  // customer
  streetAddress: string | null;
  city: string | null;
  state: string | null;
  zipCode: string | null;
  paymentMethods: PaymentMethod[];
  defaultPaymentId: string | null;
  // pro
  travelRadiusKm: number | null;
  workingHours: string | null;
  retailShopAddress: string | null;
  serviceAreas: string | null;
  specialties: string | null;
  payoutDetails: {
    accountHolder: string;
    bankName: string;
    accountLast4: string;
    routingLast4: string;
    currency: string;
  } | null;
  payoutStatus: string | null;
};

type CardForm = {
  holderName: string;
  number: string;
  expiry: string;
  cvc: string;
};

const EMPTY_CARD: CardForm = {
  holderName: "",
  number: "",
  expiry: "",
  cvc: "",
};

export default function SettingsPage() {
  const session = useSession();
  const router = useRouter();
  const [data, setData] = useState<SettingsData | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cardForm, setCardForm] = useState<CardForm>(EMPTY_CARD);
  const [addingCard, setAddingCard] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => setData(d.user))
      .catch(() => {});
  }, []);

  // ---- Profile save (address, name, phone) ----
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    setMsg(null);
    setError(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: data.name,
        phone: data.phone,
        streetAddress: data.streetAddress,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
      }),
    });
    if (res.ok) {
      setMsg("Profile saved.");
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to save.");
    }
    setSaving(false);
  }

  // ---- Add payment method ----
  async function addCard() {
    setError(null);
    const { holderName, number, expiry, cvc } = cardForm;
    const expiryParts = expiry.split("/");
    if (expiryParts.length !== 2) {
      setError("Expiry must be in MM/YY format.");
      return;
    }
    const expMonth = Number(expiryParts[0]);
    const expYear =
      expiryParts[1].length === 2
        ? 2000 + Number(expiryParts[1])
        : Number(expiryParts[1]);

    setAddingCard(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "addPaymentMethod",
        cardNumber: number,
        expMonth,
        expYear,
        cvc,
        holderName,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setData((prev) =>
        prev
          ? {
              ...prev,
              paymentMethods: d.paymentMethods,
              defaultPaymentId: d.defaultPaymentId,
            }
          : prev
      );
      setCardForm(EMPTY_CARD);
      setMsg("Card added successfully.");
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to add card.");
    }
    setAddingCard(false);
  }

  // ---- Remove payment method ----
  async function removeCard(pmId: string) {
    setError(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "removePaymentMethod",
        paymentMethodId: pmId,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setData((prev) =>
        prev
          ? {
              ...prev,
              paymentMethods: d.paymentMethods,
              defaultPaymentId: d.defaultPaymentId,
            }
          : prev
      );
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to remove card.");
    }
  }

  // ---- Set default payment method ----
  async function setDefault(pmId: string) {
    setError(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "setDefaultPaymentMethod",
        paymentMethodId: pmId,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setData((prev) =>
        prev ? { ...prev, defaultPaymentId: d.defaultPaymentId } : prev
      );
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error ?? "Failed to set default.");
    }
  }

  async function handleSignOut() {
    // redirect:false avoids NextAuth's server-side callback-URL resolution
    // (which uses NEXTAUTH_URL and breaks on tunnels). We navigate client-side
    // with a relative path so the current host is preserved.
    await signOut({ redirect: false });
    router.push("/login");
    router.refresh();
  }

  if (!data) return <div className="animate-pulse">Loading…</div>;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, address, and payment methods."
      />

      <form onSubmit={saveProfile} className="mx-auto max-w-xl space-y-6">
        {/* ---- Profile Card ---- */}
        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Profile
            </h3>
            <div className="space-y-4">
              <Field label="Full name">
                <Input
                  value={data.name}
                  onChange={(e) =>
                    setData((d) => (d ? { ...d, name: e.target.value } : d))
                  }
                />
              </Field>
              <Field label="Email">
                <Input value={data.email} disabled className="bg-slate-50" />
                <p className="mt-1 text-xs text-slate-400">
                  Email cannot be changed.
                </p>
              </Field>
              <Field label="Phone">
                <Input
                  value={data.phone ?? ""}
                  onChange={(e) =>
                    setData((d) =>
                      d ? { ...d, phone: e.target.value || null } : d
                    )
                  }
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* ---- Customer: Address Card ---- */}
        {data.role === "CUSTOMER" && (
          <Card>
            <CardContent>
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Address
              </h3>
              <div className="space-y-4">
                <Field label="Street address">
                  <Input
                    value={data.streetAddress ?? ""}
                    onChange={(e) =>
                      setData((d) =>
                        d
                          ? { ...d, streetAddress: e.target.value || null }
                          : d
                      )
                    }
                  />
                </Field>
                <div className="grid grid-cols-3 gap-3">
                  <Field label="City">
                    <Input
                      value={data.city ?? ""}
                      onChange={(e) =>
                        setData((d) =>
                          d ? { ...d, city: e.target.value || null } : d
                        )
                      }
                    />
                  </Field>
                  <Field label="State">
                    <Input
                      value={data.state ?? ""}
                      onChange={(e) =>
                        setData((d) =>
                          d ? { ...d, state: e.target.value || null } : d
                        )
                      }
                    />
                  </Field>
                  <Field label="ZIP code">
                    <Input
                      value={data.zipCode ?? ""}
                      onChange={(e) =>
                        setData((d) =>
                          d ? { ...d, zipCode: e.target.value || null } : d
                        )
                      }
                    />
                  </Field>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ---- Customer: Payment Methods Card ---- */}
        {data.role === "CUSTOMER" && (
          <Card>
            <CardContent>
              <div className="mb-4 flex items-center gap-2">
                <Icon.creditCard className="h-5 w-5 text-slate-500" />
                <h3 className="text-sm font-semibold text-slate-700">
                  Payment Methods
                </h3>
              </div>

              {/* Saved cards list */}
              {data.paymentMethods.length > 0 ? (
                <div className="mb-5 space-y-2">
                  {data.paymentMethods.map((pm) => (
                    <div
                      key={pm.id}
                      className={`flex items-center justify-between rounded-lg border px-4 py-3 transition-colors ${
                        pm.id === data.defaultPaymentId
                          ? "border-brand-200 bg-brand-50/50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-14 items-center justify-center rounded-md bg-slate-100 text-[10px] font-bold tracking-wide text-slate-600 uppercase">
                          {brandLabel(pm.brand)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            •••• •••• •••• {pm.last4}
                          </p>
                          <p className="text-xs text-slate-400">
                            Expires {String(pm.expMonth).padStart(2, "0")}/
                            {pm.expYear} · {pm.holderName}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {pm.id === data.defaultPaymentId && (
                          <Badge tone="brand">Default</Badge>
                        )}
                        {pm.id !== data.defaultPaymentId && (
                          <button
                            type="button"
                            onClick={() => setDefault(pm.id)}
                            className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                          >
                            Set default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => removeCard(pm.id)}
                          className="rounded-md px-2 py-1 text-xs text-red-500 hover:bg-red-50 hover:text-red-700"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="mb-5 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-center">
                  <p className="text-sm text-slate-500">
                    No payment methods on file.
                  </p>
                </div>
              )}

              {/* Add-card form */}
              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <p className="mb-3 text-sm font-medium text-slate-600">
                  Add a new card
                </p>
                <div className="space-y-3">
                  <Field label="Cardholder name">
                    <Input
                      value={cardForm.holderName}
                      onChange={(e) =>
                        setCardForm((f) => ({
                          ...f,
                          holderName: e.target.value,
                        }))
                      }
                      placeholder="John Doe"
                    />
                  </Field>
                  <Field label="Card number">
                    <Input
                      value={cardForm.number}
                      onChange={(e) =>
                        setCardForm((f) => ({
                          ...f,
                          number: e.target.value.replace(/\D/g, "").slice(0, 19),
                        }))
                      }
                      placeholder="4242 4242 4242 4242"
                      maxLength={19}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Expiry (MM/YY)">
                      <Input
                        value={cardForm.expiry}
                        onChange={(e) => {
                          let v = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 4);
                          if (v.length >= 3) v = v.slice(0, 2) + "/" + v.slice(2);
                          setCardForm((f) => ({ ...f, expiry: v }));
                        }}
                        placeholder="MM/YY"
                        maxLength={5}
                      />
                    </Field>
                    <Field label="CVC">
                      <Input
                        value={cardForm.cvc}
                        onChange={(e) =>
                          setCardForm((f) => ({
                            ...f,
                            cvc: e.target.value
                              .replace(/\D/g, "")
                              .slice(0, 4),
                          }))
                        }
                        placeholder="123"
                        maxLength={4}
                      />
                    </Field>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={addingCard}
                    onClick={addCard}
                  >
                    {addingCard ? "Adding…" : "Add card"}
                  </Button>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-xs text-slate-400">
                <Icon.lock className="h-3.5 w-3.5" />
                <span>
                  Secured by FYS Pay — your card details are encrypted and
                  tokenized.
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ---- Professional: profile fields (non-payout) ---- */}
        {data.role === "PROFESSIONAL" && (
          <Card>
            <CardContent>
              <h3 className="mb-4 text-sm font-semibold text-slate-700">
                Professional info
              </h3>
              <div className="space-y-4">
                <Field label="Retail shop address">
                  <Input
                    value={data.retailShopAddress ?? ""}
                    onChange={(e) =>
                      setData((d) =>
                        d
                          ? { ...d, retailShopAddress: e.target.value || null }
                          : d
                      )
                    }
                  />
                </Field>
                <Field label="Service areas (comma-separated)">
                  <Input
                    value={data.serviceAreas ?? ""}
                    onChange={(e) =>
                      setData((d) =>
                        d ? { ...d, serviceAreas: e.target.value || null } : d
                      )
                    }
                  />
                </Field>
                <Field label="Travel radius (km)">
                  <Input
                    type="number"
                    value={data.travelRadiusKm ?? 25}
                    onChange={(e) =>
                      setData((d) =>
                        d
                          ? {
                              ...d,
                              travelRadiusKm: Number(e.target.value) || 25,
                            }
                          : d
                      )
                    }
                  />
                </Field>
              </div>
            </CardContent>
          </Card>
        )}

        {/* ---- Messages ---- */}
        {error && (
          <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
            {error}
          </div>
        )}
        {msg && (
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700 ring-1 ring-inset ring-emerald-200">
            {msg}
          </div>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>

      {/* ---- Logout (outside the profile form) ---- */}
      <div className="mx-auto mt-8 max-w-xl">
        <Card className="border-red-100">
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-700">
                  Sign out
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  End your current session and return to the login page.
                </p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={handleSignOut}
              >
                <Icon.logout className="mr-1.5 h-4 w-4" />
                Log out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
