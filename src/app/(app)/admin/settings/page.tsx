import { requireRole } from "@/lib/session";
import { PageHeader, Card, CardContent, Badge, Button, Field, Input, Label } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";

export default async function SystemSettingsPage() {
  const _user = await requireRole("ADMIN");

  return (
    <div>
      <PageHeader
        title="System Settings"
        description="Configure AI validation parameters and notification triggers."
      />

      <div className="mx-auto max-w-2xl space-y-6">
        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              AI troubleshooting
            </h3>
            <div className="space-y-4">
              <Field label="AI provider">
                <div className="flex items-center gap-3">
                  <Badge tone="brand">Mock (built-in)</Badge>
                  <p className="text-sm text-slate-500">
                    The mock AI uses rule-based scoring. To enable a real provider, set{" "}
                    <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">OPENAI_API_KEY</code> in{" "}
                    <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">.env.local</code> and implement the provider.
                  </p>
                </div>
              </Field>
              <Field label="Minor-problem confidence threshold" hint="Tickets scoring above this are classified as minor.">
                <Input type="number" min={0} max={1} step={0.05} defaultValue={0.55} disabled />
                <p className="mt-1 text-xs text-slate-400">Configurable in the AI service implementation.</p>
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              SLA & notifications
            </h3>
            <div className="space-y-4">
              <Field label="SLA window (hours)" hint="Time before a ticket is considered breached.">
                <Input type="number" min={1} max={720} defaultValue={72} disabled />
              </Field>
              <Field label="Notification delivery">
                <div className="flex items-center gap-3">
                  <Badge tone="brand">Log stub</Badge>
                  <p className="text-sm text-slate-500">
                    Notifications are written to the Notification table and logged to the server console. To enable real email/SMS, configure SendGrid/Twilio credentials in{" "}
                    <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">.env.local</code>.
                  </p>
                </div>
              </Field>
              <Field label="Cron token" hint="Optional secret for /api/cron/sla-check.">
                <Input defaultValue={process.env.CRON_SECRET ?? "(not set)"} disabled />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h3 className="mb-4 text-sm font-semibold text-slate-700">
              Maintenance actions
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700">Run SLA breach check</p>
                  <p className="text-xs text-slate-400">Scan open tickets and dispatch notifications.</p>
                </div>
                <form action="/api/cron/sla-check" method="get">
                  <Button type="submit" variant="outline" size="sm">
                    Run now
                  </Button>
                </form>
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700">Reset database</p>
                  <p className="text-xs text-slate-400">Wipes all data and re-seeds. For dev only.</p>
                </div>
                <Badge tone="slate">npm run db:reset</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm text-amber-800">
            <strong>Demo mode.</strong> All settings shown here are informational. To make changes, edit{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">.env.local</code> or the service implementations in{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">src/lib/</code>.
          </p>
        </div>
      </div>
    </div>
  );
}
