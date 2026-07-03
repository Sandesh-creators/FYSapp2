"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button, Input, Label, Field, Card, Select } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "CUSTOMER" as "CUSTOMER" | "PROFESSIONAL",
    streetAddress: "",
    city: "",
    state: "",
    zipCode: "",
    specialties: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Could not create account.");
      setLoading(false);
      return;
    }

    // Auto sign-in after register
    const signinRes = await signIn("credentials", {
      email: form.email,
      password: form.password,
      redirect: false,
    });
    setLoading(false);
    if (signinRes?.error) {
      setError("Account created, but sign-in failed. Please log in.");
      router.push("/login");
      return;
    }
    router.push(form.role === "PROFESSIONAL" ? "/credentials/pending" : "/dashboard");
    router.refresh();
  }

  const isPro = form.role === "PROFESSIONAL";

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-brand-50 p-4">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Icon.bolt width={22} height={22} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Create your account</h1>
        </div>

        <Card className="p-6">
          <form onSubmit={onSubmit} className="space-y-4">
            <Field label="I am a..." htmlFor="role">
              <Select
                id="role"
                value={form.role}
                onChange={(e) => set("role", e.target.value as typeof form.role)}
              >
                <option value="CUSTOMER">Customer (I need help)</option>
                <option value="PROFESSIONAL">
                  Professional (I want to offer services)
                </option>
              </Select>
              {isPro && (
                <p className="mt-1 text-xs text-amber-600">
                  Professionals must submit credentials and be verified by an
                  admin before gaining access to the professional portal.
                </p>
              )}
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="name">
                <Input
                  id="name"
                  required
                  value={form.name}
                  onChange={(e) => set("name", e.target.value)}
                />
              </Field>
              <Field label="Phone" htmlFor="phone">
                <Input
                  id="phone"
                  value={form.phone}
                  onChange={(e) => set("phone", e.target.value)}
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => set("email", e.target.value)}
                />
              </Field>
              <Field label="Password" htmlFor="password">
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={6}
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                />
              </Field>
            </div>

            {!isPro && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Street address" htmlFor="streetAddress">
                  <Input
                    id="streetAddress"
                    value={form.streetAddress}
                    onChange={(e) => set("streetAddress", e.target.value)}
                  />
                </Field>
                <Field label="City" htmlFor="city">
                  <Input
                    id="city"
                    value={form.city}
                    onChange={(e) => set("city", e.target.value)}
                  />
                </Field>
                <Field label="State" htmlFor="state">
                  <Input
                    id="state"
                    value={form.state}
                    onChange={(e) => set("state", e.target.value)}
                  />
                </Field>
                <Field label="ZIP code" htmlFor="zipCode">
                  <Input
                    id="zipCode"
                    value={form.zipCode}
                    onChange={(e) => set("zipCode", e.target.value)}
                  />
                </Field>
              </div>
            )}

            {isPro && (
              <Field
                label="Specialties"
                hint="Comma-separated, e.g. PLUMBING, ELECTRICAL, HVAC, APPLIANCE"
              >
                <Input
                  value={form.specialties}
                  onChange={(e) => set("specialties", e.target.value)}
                  placeholder="PLUMBING, HVAC"
                />
              </Field>
            )}

            {error && (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-inset ring-red-200">
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating account…" : "Create account"}
            </Button>
          </form>

          <p className="mt-4 text-center text-xs text-slate-400">
            Already have an account?{" "}
            <a href="/login" className="font-medium text-brand-600 hover:underline">
              Sign in
            </a>
          </p>
        </Card>
      </div>
    </div>
  );
}
