"use client";

import { useEffect, useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button, Badge, Textarea } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { CategoryBadge, MinorBadges } from "./Badges";
import { AiChatPanel } from "@/components/chat/AiChatPanel";
import { fmtDate, humanize, cn } from "@/lib/utils";
import { slaLabel, isBreached } from "@/lib/sla";
import type { TicketView } from "./types";

export function TicketDetailModal({
  ticket,
  open,
  onClose,
  currentUserRole,
  showAiChat, // customer-only: show the Chat with AI panel when enabled
}: {
  ticket: TicketView | null;
  open: boolean;
  onClose: () => void;
  currentUserRole: "CUSTOMER" | "PROFESSIONAL" | "ADMIN";
  showAiChat?: boolean;
}) {
  const [note, setNote] = useState("");
  const [posting, setPosting] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [liveTicket, setLiveTicket] = useState<TicketView | null>(ticket);

  useEffect(() => {
    setLiveTicket(ticket);
  }, [ticket]);

  // Re-fetch ticket with updates when opened or after a local action.
  useEffect(() => {
    if (!open || !ticket) return;
    let cancelled = false;
    fetch(`/api/tickets/${ticket.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && d.ticket) setLiveTicket(d.ticket);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [open, ticket, refreshKey]);

  if (!liveTicket) return null;
  const t = liveTicket;
  const breached = isBreached(t.createdAt, t.status);

  async function postNote() {
    if (!t || !note.trim()) return;
    setPosting(true);
    const res = await fetch(`/api/tickets/${t.id}?action=add_note`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: note.trim() }),
    });
    setPosting(false);
    if (res.ok) {
      setNote("");
      setRefreshKey((k) => k + 1);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={
        <span className="flex items-center gap-2">
          <span className="font-mono text-sm text-slate-400">{t.ticketNumber}</span>
          <span className="truncate">{t.title}</span>
        </span>
      }
      description={
        <span className="flex flex-wrap items-center gap-2">
          <StatusPill status={t.status} />
          <CategoryBadge category={t.category} />
          <MinorBadges minorFlag={t.minorFlag} aiVerified={t.aiVerifiedMinor} />
          {breached && <Badge tone="red">SLA Breached</Badge>}
          <Badge tone="slate">
            <Icon.clock width={12} height={12} />
            {slaLabel(t.createdAt, t.status)}
          </Badge>
        </span>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left column: description + history */}
        <div className="space-y-5 lg:col-span-2">
          {/* AI chat (customer only, when enabled) */}
          {currentUserRole === "CUSTOMER" && showAiChat && t.aiVerifiedMinor && (
            <AiChatPanel ticketId={t.id} ticketNumber={t.ticketNumber} compact />
          )}

          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">
              Full description
            </h3>
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 whitespace-pre-wrap">
              {t.fullDescription}
            </div>
            {(t.city || t.zipCode) && (
              <p className="mt-2 text-xs text-slate-400">
                Location: {[t.city, t.zipCode].filter(Boolean).join(", ")}
              </p>
            )}
          </section>

          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">
              Chronological history
            </h3>
            <Timeline updates={t.updates ?? []} />
          </section>

          {/* Add a note */}
          <section>
            <h3 className="mb-2 text-sm font-semibold text-slate-700">
              Add an update
            </h3>
            <div className="flex items-end gap-2">
              <Textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                placeholder="Write an update visible to all parties…"
                className="flex-1"
              />
              <Button onClick={postNote} disabled={posting || !note.trim()}>
                Post
              </Button>
            </div>
          </section>
        </div>

        {/* Right column: people + meta */}
        <div className="space-y-4">
          <InfoCard title="Assigned professional">
            {t.professional ? (
              <ContactCard
                name={t.professional.name}
                email={t.professional.email}
                phone={t.professional.phone}
                extra={t.professional.retailShopAddress}
                extraLabel="Retail shop"
              />
            ) : (
              <p className="text-sm text-slate-400">
                No professional assigned yet. We&apos;re searching for a match.
              </p>
            )}
          </InfoCard>

          <InfoCard title="Customer">
            {t.customer && (
              <ContactCard
                name={t.customer.name}
                email={t.customer.email}
                phone={t.customer.phone}
                extra={
                  t.customer.streetAddress
                    ? [t.customer.streetAddress, t.customer.city, t.customer.state, t.customer.zipCode]
                        .filter(Boolean)
                        .join(", ")
                    : undefined
                }
                extraLabel="Service address"
              />
            )}
          </InfoCard>

          <InfoCard title="Details">
            <dl className="space-y-1.5 text-sm">
              <Row label="Created" value={fmtDate(t.createdAt)} />
              <Row label="Assigned" value={fmtDate(t.assignedAt)} />
              <Row label="Resolved" value={fmtDate(t.resolvedAt)} />
              <Row label="SLA" value={slaLabel(t.createdAt, t.status)} />
            </dl>
          </InfoCard>
        </div>
      </div>
    </Modal>
  );
}

function StatusPill({ status }: { status: string }) {
  const tone =
    status === "PENDING" ? "amber" : status === "ACTIVE" ? "blue" : "green";
  return <Badge tone={tone as "amber" | "blue" | "green"}>{humanize(status)}</Badge>;
}

function Timeline({ updates }: { updates: TicketView["updates"] }) {
  if (!updates || updates.length === 0) {
    return <p className="text-sm text-slate-400">No updates yet.</p>;
  }
  const iconFor = (type: string) => {
    switch (type) {
      case "STATUS_CHANGE":
        return "⟳";
      case "MINOR_FLAG":
        return "🚩";
      case "AI_VERIFIED":
        return "🤖";
      case "REASSIGN":
        return "↔";
      case "RESOLVE":
        return "✓";
      default:
        return "•";
    }
  };
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-5">
      {updates.map((u) => (
        <li key={u.id} className="relative">
          <span
            className={cn(
              "absolute -left-[26px] flex h-5 w-5 items-center justify-center rounded-full bg-white text-[11px] ring-1 ring-slate-200"
            )}
          >
            {iconFor(u.type)}
          </span>
          <div className="rounded-lg border border-slate-100 bg-white p-3">
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">
                {u.authorRole === "SYSTEM" ? "System" : humanize(u.authorRole)}
                {" · "}
                {humanize(u.type)}
              </span>
              <span className="text-[11px] text-slate-400">
                {fmtDate(u.createdAt)}
              </span>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{u.message}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function InfoCard({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h4>
      {children}
    </div>
  );
}

function ContactCard({
  name,
  email,
  phone,
  extra,
  extraLabel,
}: {
  name: string | null | undefined;
  email?: string | null;
  phone?: string | null;
  extra?: string | null;
  extraLabel?: string;
}) {
  return (
    <div className="space-y-1.5 text-sm">
      <p className="font-medium text-slate-800">{name}</p>
      {email && (
        <a
          href={`mailto:${email}`}
          className="flex items-center gap-1.5 text-slate-600 hover:text-brand-700"
        >
          <Icon.mail width={14} height={14} /> {email}
        </a>
      )}
      {phone && (
        <a
          href={`tel:${phone}`}
          className="flex items-center gap-1.5 text-slate-600 hover:text-brand-700"
        >
          <Icon.phone width={14} height={14} /> {phone}
        </a>
      )}
      {extra && (
        <p className="text-xs text-slate-400">
          {extraLabel ? `${extraLabel}: ` : ""}
          {extra}
        </p>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{value}</dd>
    </div>
  );
}
