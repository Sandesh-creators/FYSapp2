"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader, Card, CardContent, Badge, Button, Field, Input, Select, EmptyState, StatusBadge } from "@/components/ui";
import { humanize } from "@/lib/utils";
import { signOut } from "next-auth/react";

type Credential = {
  id: string;
  type: string;
  title: string;
  specialty: string;
  filePath: string;
  status: string;
  reviewedAt: string | null;
  rejectionReason: string | null;
  createdAt: string;
};

export default function CredentialsPage() {
  const router = useRouter();
  const [creds, setCreds] = useState<Credential[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/credentials");
    const data = await res.json();
    setCreds(data.credentials ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch("/api/credentials", {
      method: "POST",
      body: fd,
    });
    if (res.ok) {
      form.reset();
      load();
    }
  }

  if (loading) return <div className="animate-pulse">Loading…</div>;

  return (
    <div>
      <PageHeader
        title="My Credentials"
        description="Upload licenses and certifications for admin review."
      />

      <div className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Submit a credential
            </h3>
            <form onSubmit={submit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Type">
                  <Select name="type" required defaultValue="LICENSE">
                    <option value="LICENSE">License</option>
                    <option value="CERTIFICATION">Certification</option>
                  </Select>
                </Field>
                <Field label="Specialty">
                  <Select name="specialty" required defaultValue="PLUMBING">
                    <option value="PLUMBING">Plumbing</option>
                    <option value="ELECTRICAL">Electrical</option>
                    <option value="HVAC">HVAC</option>
                    <option value="APPLIANCE">Appliance</option>
                    <option value="GENERAL">General</option>
                  </Select>
                </Field>
              </div>
              <Field label="Title" hint="e.g. Texas Master Plumber License">
                <Input name="title" required placeholder="Credential title" />
              </Field>
              <Field label="Document upload" hint="PDF or image, max 10 MB.">
                <input
                  type="file"
                  name="file"
                  required
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
                />
              </Field>
              <div className="flex justify-end">
                <Button type="submit">Submit credential</Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Submitted credentials
            </h3>
            {creds.length === 0 ? (
              <EmptyState
                title="No credentials submitted"
                description="Upload your first license or certification above."
              />
            ) : (
              <div className="space-y-3">
                {creds.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-start justify-between rounded-lg border border-slate-200 p-3"
                  >
                    <div>
                      <p className="font-medium text-slate-800">{c.title}</p>
                      <p className="text-xs text-slate-500">
                        {humanize(c.type)} · {humanize(c.specialty)} ·{" "}
                        {new Date(c.createdAt).toLocaleDateString()}
                      </p>
                      {c.rejectionReason && (
                        <p className="mt-1 text-xs text-red-600">
                          Rejected: {c.rejectionReason}
                        </p>
                      )}
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
