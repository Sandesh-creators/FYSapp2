"use client";

import { useState } from "react";
import { Badge, Button, EmptyState } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { CategoryBadge, MinorBadges } from "./Badges";
import { TicketDetailModal } from "./TicketDetailModal";
import { fmtDateShort, humanize, cn } from "@/lib/utils";
import { slaLabel, slaState, isBreached } from "@/lib/sla";
import type { TicketView } from "./types";

type Role = "CUSTOMER" | "PROFESSIONAL" | "ADMIN";

export function TicketList({
  tickets,
  role,
  showAiChatButton = false, // customer dashboard shows it for verified-minor tickets
  rightActions,
  emptyTitle = "No tickets yet",
  emptyDescription = "Tickets will appear here once they exist.",
}: {
  tickets: TicketView[];
  role: Role;
  showAiChatButton?: boolean;
  rightActions?: (t: TicketView) => React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [selected, setSelected] = useState<TicketView | null>(null);

  if (tickets.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Header row (desktop) */}
        <div className="hidden grid-cols-12 gap-3 border-b border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400 sm:grid">
          <div className="col-span-2">Ticket</div>
          <div className="col-span-1">Status</div>
          <div className="col-span-4">Issue</div>
          <div className="col-span-3">
            {role === "CUSTOMER" ? "Professional" : role === "PROFESSIONAL" ? "Customer" : "Assigned"}
          </div>
          <div className="col-span-2 text-right">SLA</div>
        </div>

        <ul className="divide-y divide-slate-100">
          {tickets.map((t) => {
            const breached = isBreached(t.createdAt, t.status);
            const state = slaState(t.createdAt);
            return (
              <li
                key={t.id}
                className="group grid grid-cols-1 gap-2 px-4 py-3 transition-colors hover:bg-slate-50 sm:grid-cols-12 sm:items-center sm:gap-3"
              >
                {/* AI chat button (left, customer only, enabled tickets) */}
                <div className="order-1 col-span-2 flex items-center gap-2 sm:order-none">
                  {showAiChatButton && t.aiVerifiedMinor && (
                    <Button
                      size="sm"
                      variant="primary"
                      className="shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelected(t);
                      }}
                      title="Chat with AI Troubleshooter"
                    >
                      <Icon.chat width={14} height={14} />
                      <span className="hidden sm:inline">AI</span>
                    </Button>
                  )}
                  <button
                    onClick={() => setSelected(t)}
                    className="text-left"
                  >
                    <span className="block font-mono text-xs text-slate-400">
                      {t.ticketNumber}
                    </span>
                    <span className="text-xs text-slate-400">
                      {fmtDateShort(t.createdAt)}
                    </span>
                  </button>
                </div>

                {/* Status */}
                <div className="order-3 col-span-1 sm:order-none">
                  <StatusBadge status={t.status} breached={breached} />
                </div>

                {/* Issue (clickable) */}
                <button
                  onClick={() => setSelected(t)}
                  className="order-2 col-span-4 min-w-0 text-left sm:order-none"
                >
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-medium text-slate-800 group-hover:text-brand-700">
                      {t.title}
                    </span>
                    <MinorBadges minorFlag={t.minorFlag} aiVerified={t.aiVerifiedMinor} />
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {t.shortDescription}
                  </p>
                  <div className="mt-1 sm:hidden">
                    <CategoryBadge category={t.category} />
                  </div>
                </button>

                {/* Person */}
                <div className="order-4 col-span-3 min-w-0 sm:order-none">
                  <PersonName ticket={t} role={role} />
                </div>

                {/* SLA + actions */}
                <div className="order-5 col-span-2 flex items-center justify-start gap-2 sm:order-none sm:justify-end">
                  <span
                    className={cn(
                      "whitespace-nowrap text-xs",
                      breached
                        ? "font-medium text-red-600"
                        : state === "WARNING"
                        ? "text-amber-600"
                        : "text-slate-400"
                    )}
                  >
                    {slaLabel(t.createdAt, t.status)}
                  </span>
                  {rightActions && (
                    <div onClick={(e) => e.stopPropagation()}>
                      {rightActions(t)}
                    </div>
                  )}
                </div>

                {/* Category (desktop, top-right of row via hidden badge) */}
                <div className="hidden col-span-12 -mt-1 sm:hidden">
                  <CategoryBadge category={t.category} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <TicketDetailModal
        ticket={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        currentUserRole={role}
        showAiChat={role === "CUSTOMER"}
      />
    </>
  );
}

function StatusBadge({ status, breached }: { status: string; breached: boolean }) {
  const tone =
    status === "PENDING" ? "amber" : status === "ACTIVE" ? "blue" : "green";
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Badge tone={tone as "amber" | "blue" | "green"}>{humanize(status)}</Badge>
      {breached && <Badge tone="red">SLA</Badge>}
    </span>
  );
}

function PersonName({ ticket, role }: { ticket: TicketView; role: Role }) {
  const person =
    role === "CUSTOMER"
      ? ticket.professional
      : role === "PROFESSIONAL"
      ? ticket.customer
      : ticket.professional ?? ticket.customer;

  return (
    <div className="min-w-0">
      <p className="truncate text-sm text-slate-700">
        {person?.name ?? <span className="text-slate-400">Unassigned</span>}
      </p>
      <p className="hidden text-xs text-slate-400 sm:block">
        <CategoryInline category={ticket.category} />
      </p>
    </div>
  );
}

function CategoryInline({ category }: { category: string }) {
  return <>{humanize(category)}</>;
}
