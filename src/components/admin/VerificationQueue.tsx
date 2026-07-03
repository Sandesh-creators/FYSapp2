"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, Badge, Button, EmptyState } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { humanize, fmtDate } from "@/lib/utils";

type CredWithPro = {
  id: string;
  type: string;
  title: string;
  specialty: string;
  filePath: string;
  status: string;
  createdAt: string;
  professional: {
    id: string;
    name: string | null;
    email: string | null;
    specialties: string | null;
  };
};

export function VerificationQueue() {
  const [creds, setCreds] = useState<CredWithPro[]>([]);
  const [acting, setActing] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const router = useRouter();

  async function load() {
    const res = await fetch("/api/credentials?status=PENDING");
    const data = await res.json();
    setCreds(data.credentials ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function review(id: string, status: "VERIFIED" | "REJECTED", rejectionReason?: string) {
    setActing(id);
    const res = await fetch(`/api/credentials/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejectionReason }),
    });
    if (res.ok) {
      setCreds((c) => c.filter((cr) => cr.id !== id));
    }
    setActing(null);
    setRejectId(null);
    setReason("");
  }

  return (
    <div className="space-y-5">
      {creds.length === 0 ? (
        <EmptyState
          title="No pending credentials"
          description="All submissions have been reviewed."
          icon={<Icon.badge width={48} height={48} />}
        />
      ) : (
        creds.map((c) => (
          <Card key={c.id} className="overflow-hidden">
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone="amber">{humanize(c.type)}</Badge>
                  <Badge tone="slate">{humanize(c.specialty)}</Badge>
                </div>
                <h3 className="font-semibold text-slate-800">{c.title}</h3>
                <div className="mt-1 text-sm text-slate-500">
                  <p>
                    Submitted by{" "}
                    <span className="font-medium text-slate-700">{c.professional.name}</span>{" "}
                    <span className="text-slate-400">({c.professional.email})</span>
                  </p>
                  <p className="text-xs text-slate-400">
                    {fmtDate(c.createdAt)} · {c.professional.specialties && `Specialties: ${c.professional.specialties}`}
                  </p>
                </div>

                {rejectId === c.id && (
                  <div className="mt-3 flex items-end gap-2">
                    <div className="flex-1">
                      <label className="mb-1 block text-xs font-medium text-slate-600">
                        Rejection reason
                      </label>
                      <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Explain why this credential was rejected…"
                        className="h-9 w-full rounded-lg border border-slate-300 px-3 text-sm focus:border-red-400 focus:outline-none focus:ring-2 focus:ring-red-400/30"
                      />
                    </div>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => review(c.id, "REJECTED", reason || "No reason provided")}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRejectId(null)}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </div>

              {rejectId !== c.id && (
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setRejectId(c.id)}
                    disabled={acting === c.id}
                  >
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => review(c.id, "VERIFIED")}
                    disabled={acting === c.id}
                  >
                    {acting === c.id ? "Saving…" : "Verify"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
