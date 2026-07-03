import { requireRole } from "@/lib/session";
import { PageHeader, Card, CardContent, Badge } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";

// Static demo articles — in production this would come from a CMS or DB.
const articles = [
  {
    id: "1",
    title: "How to reset a tripped GFCI outlet",
    category: "ELECTRICAL",
    difficulty: "Easy" as const,
    summary:
      "GFCI outlets protect you from ground faults. If one trips, everything downstream loses power too. Learn how to find and reset it.",
    steps: [
      "Locate the tripped GFCI outlet (look for one with a red/white TEST and RESET button).",
      "Press the RESET button firmly. You should feel a click.",
      "If it won't reset, press TEST first, then RESET.",
      "Check if power is restored to the affected outlets.",
      "If it trips again immediately, unplug all devices and try once more. If it still trips, the outlet may be faulty — time to call a pro.",
    ],
  },
  {
    id: "2",
    title: "Dishwasher won't start: latch & child lock check",
    category: "APPLIANCE",
    difficulty: "Easy" as const,
    summary:
      "Most 'won't start' calls are caused by a door that isn't fully latched or an activated child lock.",
    steps: [
      "Open and firmly close the dishwasher door. Listen for a solid click.",
      "Look for a key/lock icon on the control panel — hold it for 3–5 seconds to toggle child lock.",
      "Check that the delay-start isn't accidentally set.",
      "Power cycle: flip the breaker off for 60 seconds, then on.",
    ],
  },
  {
    id: "3",
    title: "Slow sink drain: clear a P-trap",
    category: "PLUMBING",
    difficulty: "Medium" as const,
    summary:
      "A slow drain is usually caused by buildup in the curved P-trap under the sink. It's a 10-minute fix.",
    steps: [
      "Place a bucket under the P-trap.",
      "Unscrew the two slip-nuts by hand (or with pliers if tight).",
      "Empty the trap into the bucket. Clean out debris with a bottle brush.",
      "Reassemble and hand-tighten. Run water to test.",
    ],
  },
  {
    id: "4",
    title: "AC not cooling: check the air filter",
    category: "HVAC",
    difficulty: "Easy" as const,
    summary:
      "A clogged air filter is the #1 cause of weak or no cooling. Replace it every 1–3 months.",
    steps: [
      "Turn off the HVAC system.",
      "Locate the return air filter (usually in a wall/ceiling grille or the blower compartment).",
      "Remove the old filter and note its size (printed on the side).",
      "Install a new filter with the airflow arrow pointing toward the system.",
      "Turn the system back on and wait 15 minutes to feel the difference.",
    ],
  },
  {
    id: "5",
    title: "Garbage disposal humming but not spinning",
    category: "PLUMBING",
    difficulty: "Medium" as const,
    summary:
      "A humming disposal usually means a jammed flywheel. You can free it with an Allen wrench in under 5 minutes.",
    steps: [
      "Turn off the disposal at the wall switch.",
      "Insert a 1/4\" Allen wrench into the hex socket on the bottom of the unit.",
      "Rock the wrench back and forth to free the impeller.",
      "Reach inside with tongs and remove any visible debris.",
      "Press the red reset button on the bottom. Turn on and test.",
    ],
  },
];

const diffTone = { Easy: "green", Medium: "amber", Hard: "red" } as const;

export default async function KnowledgeBasePage() {
  await requireRole("CUSTOMER");

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        description="DIY troubleshooting guides and articles saved from AI-assisted sessions."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => (
          <Card key={a.id} className="flex flex-col">
            <CardContent className="flex flex-1 flex-col gap-2">
              <div className="flex items-center justify-between">
                <Badge tone={diffTone[a.difficulty]}>{a.difficulty}</Badge>
                <Badge tone="slate">{a.category}</Badge>
              </div>
              <h3 className="font-semibold text-slate-800">{a.title}</h3>
              <p className="flex-1 text-sm text-slate-500">{a.summary}</p>
              <ol className="mt-2 space-y-1 border-t border-slate-100 pt-2">
                {a.steps.slice(0, 2).map((s, i) => (
                  <li key={i} className="text-xs text-slate-600">
                    <span className="font-medium text-brand-600">{i + 1}.</span> {s}
                  </li>
                ))}
                {a.steps.length > 2 && (
                  <li className="text-xs text-slate-400">
                    +{a.steps.length - 2} more steps
                  </li>
                )}
              </ol>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
