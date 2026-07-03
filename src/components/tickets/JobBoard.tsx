"use client";

import { useState, useEffect } from "react";
import { Badge, Button, EmptyState, Card, CardContent, Field, Input, Select } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { CategoryBadge } from "./Badges";
import { TicketDetailModal } from "./TicketDetailModal";
import { fmtDateShort, humanize, cn } from "@/lib/utils";
import type { TicketView } from "./types";

export function JobBoard() {
  const [tickets, setTickets] = useState<TicketView[]>([]);
  const [selected, setSelected] = useState<TicketView | null>(null);
  const [claiming, setClaiming] = useState<string | null>(null);
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");

  async function load() {
    const params = new URLSearchParams();
    params.set("scope", "available");
    if (cat) params.set("category", cat);
    if (q) params.set("q", q);
    const res = await fetch(`/api/tickets?${params}`);
    const data = await res.json();
    setTickets(data.tickets ?? []);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, q]);

  async function claim(id: string) {
    setClaiming(id);
    const res = await fetch(`/api/tickets/${id}?action=claim`, {
      method: "PATCH",
    });
    if (res.ok) {
      setTickets((t) => t.filter((tk) => tk.id !== id));
      setSelected(null);
    }
    setClaiming(null);
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Search tickets
          </label>
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ticket #, title, description…"
          />
        </div>
        <div className="w-full sm:w-48">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </label>
          <Select value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All</option>
            <option value="PLUMBING">Plumbing</option>
            <option value="ELECTRICAL">Electrical</option>
            <option value="HVAC">HVAC</option>
            <option value="APPLIANCE">Appliance</option>
            <option value="GENERAL">General</option>
          </Select>
        </div>
      </div>

      {tickets.length === 0 ? (
        <EmptyState
          title="No tickets available"
          description="All pending tickets have been claimed. Check back later."
          icon={<Icon.board width={48} height={48} />}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tickets.map((t) => (
            <Card
              key={t.id}
              className="group flex flex-col transition-shadow hover:shadow-md"
            >
              <CardContent className="flex flex-1 flex-col gap-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="block font-mono text-xs text-slate-400">
                      {t.ticketNumber}
                    </span>
                    <h3 className="mt-1 font-semibold text-slate-800 group-hover:text-brand-700">
                      {t.title}
                    </h3>
                  </div>
                  <CategoryBadge category={t.category} />
                </div>

                <p className="flex-1 text-sm text-slate-500">{t.shortDescription}</p>

                {t.customer && (
                  <p className="text-xs text-slate-400">
                    👤 {t.customer.name}
                    {t.city ? ` · ${t.city}` : ""}
                  </p>
                )}

                <p className="text-xs text-slate-400">{fmtDateShort(t.createdAt)}</p>

                <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1"
                    onClick={() => setSelected(t)}
                  >
                    Details
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    disabled={claiming === t.id}
                    onClick={() => claim(t.id)}
                  >
                    {claiming === t.id ? "Claiming…" : "Claim"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <TicketDetailModal
        ticket={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        currentUserRole="PROFESSIONAL"
      />
    </div>
  );
}
