import { Badge } from "@/components/ui";
import { humanize } from "@/lib/utils";
import type { Category } from "@/types";

const CAT_TONES: Record<string, "slate" | "blue" | "green" | "amber" | "red" | "purple" | "brand"> = {
  PLUMBING: "blue",
  ELECTRICAL: "amber",
  HVAC: "brand",
  APPLIANCE: "purple",
  GENERAL: "slate",
};

export function CategoryBadge({ category }: { category: string }) {
  return (
    <Badge tone={CAT_TONES[category] ?? "slate"}>
      {humanize(category)}
    </Badge>
  );
}

export function MinorBadges({
  minorFlag,
  aiVerified,
}: {
  minorFlag: boolean | null;
  aiVerified: boolean;
}) {
  if (minorFlag === null && !aiVerified) return null;
  return (
    <span className="inline-flex items-center gap-1">
      {minorFlag && (
        <span title="Professional flagged this as a minor problem">
          <Badge tone="amber">Minor</Badge>
        </span>
      )}
      {aiVerified && (
        <span title="AI verified — self-troubleshooting enabled">
          <Badge tone="green">AI ✓</Badge>
        </span>
      )}
    </span>
  );
}

export function CategoryPicker({
  value,
  onChange,
}: {
  value: Category;
  onChange: (c: Category) => void;
}) {
  const cats: Category[] = ["PLUMBING", "ELECTRICAL", "HVAC", "APPLIANCE", "GENERAL"];
  return (
    <div className="flex flex-wrap gap-2">
      {cats.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={
            "rounded-full px-3 py-1 text-xs font-medium ring-1 ring-inset transition-colors " +
            (value === c
              ? "bg-brand-600 text-white ring-brand-600"
              : "bg-white text-slate-600 ring-slate-300 hover:bg-slate-50")
          }
        >
          {humanize(c)}
        </button>
      ))}
    </div>
  );
}
