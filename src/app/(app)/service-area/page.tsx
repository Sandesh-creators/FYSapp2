"use client";

import { useEffect, useState } from "react";
import { PageHeader, Card, CardContent, Field, Input, Button, Badge } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";

type ProSettings = {
  travelRadiusKm: number | null;
  workingHours: string | null;
  retailShopAddress: string | null;
  serviceAreas: string | null;
};

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
const DAY_LABELS: Record<string, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

/** Parse the stored workingHours JSON, or return the default schedule. */
function parseWorkingHours(
  raw: string | null
): Record<string, { start: string; end: string } | null> {
  const fallback: Record<string, { start: string; end: string } | null> = {
    mon: { start: "08:00", end: "18:00" },
    tue: { start: "08:00", end: "18:00" },
    wed: { start: "08:00", end: "18:00" },
    thu: { start: "08:00", end: "18:00" },
    fri: { start: "08:00", end: "18:00" },
    sat: { start: "08:00", end: "18:00" },
    sun: null,
  };
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    // Merge over the fallback so unspecified days keep the default.
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export default function ServiceAreaPage() {
  const [data, setData] = useState<ProSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) =>
        setData({
          travelRadiusKm: d.user.travelRadiusKm,
          workingHours: d.user.workingHours,
          retailShopAddress: d.user.retailShopAddress,
          serviceAreas: d.user.serviceAreas,
        })
      )
      .catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!data) return;
    setSaving(true);
    setMsg(null);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      setMsg({ type: "ok", text: "Saved." });
    } else {
      setMsg({ type: "err", text: "Error saving." });
    }
    setSaving(false);
  }

  if (!data) return <div className="animate-pulse">Loading…</div>;

  const hours = parseWorkingHours(data.workingHours);
  const areas = (data.serviceAreas ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div>
      <PageHeader
        title="Service Area & Availability"
        description="Set your travel radius, working hours, and service locations."
      />

      <form onSubmit={save} className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Service area
            </h3>
            <div className="space-y-4">
              <Field
                label="Service areas (cities)"
                hint="Comma-separated, e.g. Austin, Round Rock, Cedar Park"
              >
                <Input
                  value={data.serviceAreas ?? ""}
                  onChange={(e) =>
                    setData((d) => (d ? { ...d, serviceAreas: e.target.value || null } : d))
                  }
                  placeholder="Austin, Round Rock, Cedar Park"
                />
              </Field>
              <Field label="Travel radius (km)">
                <Input
                  type="number"
                  min={1}
                  max={200}
                  value={data.travelRadiusKm ?? 25}
                  onChange={(e) =>
                    setData((d) =>
                      d ? { ...d, travelRadiusKm: parseInt(e.target.value) || null } : d
                    )
                  }
                />
              </Field>
              <Field
                label="Retail shop address"
                hint="Displayed to customers for device drop-off visits."
              >
                <Input
                  value={data.retailShopAddress ?? ""}
                  onChange={(e) =>
                    setData((d) =>
                      d ? { ...d, retailShopAddress: e.target.value || null } : d
                    )
                  }
                  placeholder="200 Industrial Blvd, Austin, TX 78745"
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        {/* Coverage area visual — replaces the empty "map placeholder" box */}
        <Card>
          <CardContent>
            <div className="mb-4 flex items-center gap-2">
              <Icon.map width={16} height={16} className="text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-700">Coverage area</h3>
            </div>
            {areas.length > 0 || data.travelRadiusKm ? (
              <div className="space-y-4">
                {data.travelRadiusKm && (
                  <div className="flex items-center gap-3 rounded-lg bg-brand-50 px-4 py-3 ring-1 ring-inset ring-brand-100">
                    <Icon.mapPin width={18} height={18} className="shrink-0 text-brand-600" />
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {data.travelRadiusKm} km service radius
                      </p>
                      <p className="text-xs text-slate-500">
                        Customers within this distance will see you on Book a Pro.
                      </p>
                    </div>
                  </div>
                )}
                {areas.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-400">
                      Cities served
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {areas.map((a) => (
                        <Badge key={a} tone="brand">
                          <Icon.mapPin width={11} height={11} />
                          {a}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center">
                <Icon.mapPin width={28} height={28} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm text-slate-500">
                  Set your service areas above to see your coverage.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Working hours — rendered from stored data */}
        <Card>
          <CardContent>
            <div className="mb-1 flex items-center gap-2">
              <Icon.clock width={16} height={16} className="text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-700">Working hours</h3>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              Your weekly availability, shown to customers on your profile.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {DAYS.map((day) => {
                const slot = hours[day];
                return (
                  <div
                    key={day}
                    className={`rounded-lg border px-2 py-2 text-center ${
                      slot
                        ? "border-brand-100 bg-brand-50/40"
                        : "border-slate-200 bg-slate-50"
                    }`}
                  >
                    <p className="mb-1 text-xs font-medium text-slate-500">
                      {DAY_LABELS[day]}
                    </p>
                    {slot ? (
                      <p className="text-xs font-medium text-brand-700">
                        {slot.start}
                        <span className="text-slate-300">–</span>
                        {slot.end}
                      </p>
                    ) : (
                      <p className="text-xs font-medium text-slate-400">Closed</p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Defaults to 08:00–18:00 Mon–Sat. Custom hours can be configured in
              your profile.
            </p>
          </CardContent>
        </Card>

        {msg && (
          <div
            className={`rounded-lg px-3 py-2 text-sm ring-1 ring-inset ${
              msg.type === "ok"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-red-50 text-red-700 ring-red-200"
            }`}
          >
            {msg.text}
          </div>
        )}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </Button>
      </form>
    </div>
  );
}
