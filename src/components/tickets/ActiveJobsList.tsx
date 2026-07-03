"use client";

import { useState } from "react";
import { Button, Badge } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { TicketList } from "./TicketList";
import { TicketDetailModal } from "./TicketDetailModal";
import { humanize } from "@/lib/utils";
import type { TicketView } from "./types";

export function ActiveJobsList({ tickets: initial }: { tickets: TicketView[] }) {
  const [tickets, setTickets] = useState(initial);
  const [selected, setSelected] = useState<TicketView | null>(null);
  const [acting, setActing] = useState<string | null>(null);

  async function doAction(id: string, action: string, body?: object) {
    setActing(id);
    const res = await fetch(`/api/tickets/${id}?action=${action}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) {
      const data = await res.json();
      if (action === "resolve") {
        setTickets((t) => t.filter((tk) => tk.id !== id));
        setSelected(null);
      } else if (action === "flag_minor") {
        setTickets((t) =>
          t.map((tk) =>
            tk.id === id
              ? { ...tk, minorFlag: true, aiVerifiedMinor: data.aiVerification?.verified ?? tk.aiVerifiedMinor }
              : tk
          )
        );
      }
    }
    setActing(null);
  }

  return (
    <>
      <TicketList
        tickets={tickets}
        role="PROFESSIONAL"
        rightActions={(t) => (
          <div className="flex items-center gap-1.5">
            {t.minorFlag === null && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const reason = prompt("Reason for flagging as minor (optional):");
                  if (reason !== null) doAction(t.id, "flag_minor", { reason });
                }}
                disabled={acting === t.id}
                title="Flag as minor problem for AI verification"
              >
                <Icon.flag width={14} height={14} className="mr-1" /> Minor
              </Button>
            )}
            {t.minorFlag && !t.aiVerifiedMinor && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => doAction(t.id, "flag_minor", { reason: "Re-verify" })}
                disabled={acting === t.id}
              >
                <Icon.robot width={14} height={14} className="mr-1" /> Re-verify
              </Button>
            )}
            <Button
              size="sm"
              variant="success"
              onClick={() => {
                const note = prompt("Resolution note (optional):");
                if (note !== null) doAction(t.id, "resolve", { note });
              }}
              disabled={acting === t.id}
            >
              <Icon.check width={14} height={14} className="mr-1" /> Solve
            </Button>
          </div>
        )}
        emptyTitle="No active jobs"
        emptyDescription="Claim tickets from the Job Board to get started."
      />

      <TicketDetailModal
        ticket={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        currentUserRole="PROFESSIONAL"
      />
    </>
  );
}
