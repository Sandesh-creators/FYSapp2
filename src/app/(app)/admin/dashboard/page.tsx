import { redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader, Card, Badge, StatCard, MiniStat } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { humanize } from "@/lib/utils";
import Link from "next/link";

export default async function AdminDashboardPage() {
  const _user = await requireRole("ADMIN");

  const [totalTickets, activeTickets, pendingTickets, breachedTickets, totalUsers, proUsers, pendingCreds, totalNotifications] =
    await Promise.all([
      prisma.ticket.count(),
      prisma.ticket.count({ where: { status: "ACTIVE" } }),
      prisma.ticket.count({ where: { status: "PENDING" } }),
      prisma.ticket.count({
        where: {
          status: { in: ["PENDING", "ACTIVE"] },
          createdAt: { lte: new Date(Date.now() - 72 * 3600_000) },
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { role: "PROFESSIONAL" } }),
      prisma.credential.count({ where: { status: "PENDING" } }),
      prisma.notification.count(),
    ]);

  const resolved = totalTickets - activeTickets - pendingTickets;
  const resolvedPct = Math.round((resolved / Math.max(totalTickets, 1)) * 100);

  const recentTickets = await prisma.ticket.findMany({
    include: {
      customer: { select: { name: true } },
      professional: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 8,
  });

  const recentNotifications = await prisma.notification.findMany({
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return (
    <div>
      <PageHeader
        title="Admin Dashboard"
        description="High-level metrics: total active tickets, system health, revenue."
      />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Active tickets"
          value={activeTickets}
          tone="blue"
          icon={<Icon.active width={18} height={18} />}
        />
        <StatCard
          label="Pending"
          value={pendingTickets}
          tone="amber"
          icon={<Icon.clock width={18} height={18} />}
        />
        <StatCard
          label="SLA breached"
          value={
            <span className={breachedTickets > 0 ? "text-red-600" : ""}>
              {breachedTickets}
            </span>
          }
          tone="red"
          icon={<Icon.alert width={18} height={18} />}
          href={breachedTickets > 0 ? "/admin/escalations" : undefined}
          linkLabel={breachedTickets > 0 ? "View escalations →" : undefined}
        />
        <StatCard
          label="Cred. queue"
          value={pendingCreds}
          tone="green"
          icon={<Icon.badge width={18} height={18} />}
          href={pendingCreds > 0 ? "/admin/verification-queue" : undefined}
          linkLabel={pendingCreds > 0 ? "Review →" : undefined}
        />
      </div>

      <div className="mb-6 grid grid-cols-3 gap-3 lg:grid-cols-6">
        <MiniStat label="Total tickets" value={totalTickets} />
        <MiniStat label="Users" value={totalUsers} />
        <MiniStat label="Professionals" value={proUsers} />
        <MiniStat label="Notifications" value={totalNotifications} />
        <MiniStat label="Resolved" value={resolved} />
        <MiniStat label="Resolved %" value={`${resolvedPct}%`} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700">Recent tickets</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentTickets.map((t) => (
              <div key={t.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-400">{t.ticketNumber}</span>
                    <Badge
                      tone={t.status === "PENDING" ? "amber" : t.status === "ACTIVE" ? "blue" : "green"}
                    >
                      {humanize(t.status)}
                    </Badge>
                  </div>
                  <p className="truncate text-sm text-slate-700">{t.title}</p>
                </div>
                <div className="text-right text-xs text-slate-400 shrink-0">
                  <p>{t.professional?.name ?? "Unassigned"}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="px-5 py-4 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-slate-700">Recent notifications</h3>
          </div>
          <div className="divide-y divide-slate-100">
            {recentNotifications.map((n) => (
              <div key={n.id} className="px-5 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <Badge tone={n.kind === "BREACH_ALERT" ? "red" : "slate"}>{n.kind}</Badge>
                  <span className="text-xs text-slate-400">{humanize(n.recipientRole)} · {n.channel}</span>
                </div>
                <p className="text-sm text-slate-700">{n.subject}</p>
              </div>
            ))}
            {recentNotifications.length === 0 && (
              <div className="px-5 py-8 text-center text-sm text-slate-400">No notifications yet.</div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
