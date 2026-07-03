import { cn, humanize } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  LabelHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { forwardRef } from "react";

// ---------- Button ----------
type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger" | "success";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-brand-600 shadow-sm",
  secondary:
    "bg-slate-900 text-white hover:bg-slate-800 focus-visible:ring-slate-700 shadow-sm",
  outline:
    "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 focus-visible:ring-slate-400",
  ghost:
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-slate-400",
  danger:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:ring-red-600 shadow-sm",
  success:
    "bg-emerald-600 text-white hover:bg-emerald-700 focus-visible:ring-emerald-600 shadow-sm",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
  icon: "h-9 w-9",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium",
        "transition-colors duration-150 active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        "disabled:opacity-50 disabled:pointer-events-none",
        variant === "primary" && "shadow-sm",
        variants[variant],
        size === "icon" ? "transition-transform active:scale-95" : undefined,
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";

// ---------- Card ----------
export function Card({
  className,
  interactive = false,
  ...props
}: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-white shadow-sm animate-fade-in",
        interactive &&
          "cursor-pointer transition-shadow duration-200 hover:shadow-md hover:border-slate-300",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("px-5 py-4 border-b border-slate-100", className)}
      {...props}
    />
  );
}

export function CardTitle({
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("text-base font-semibold text-slate-900", className)}
      {...props}
    />
  );
}

export function CardDescription({
  className,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn("text-sm text-slate-500 mt-0.5", className)} {...props} />
  );
}

export function CardContent({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("p-5", className)} {...props} />;
}

// ---------- Input / Textarea / Select ----------
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm",
        "transition-colors duration-150 hover:border-slate-400",
        "placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500",
        "disabled:bg-slate-50 disabled:text-slate-400",
        "aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/40",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm",
      "transition-colors duration-150 hover:border-slate-400",
      "placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500",
      "disabled:bg-slate-50 disabled:text-slate-400",
      "aria-[invalid=true]:border-red-500 aria-[invalid=true]:ring-red-500/40",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => (
  <div className="relative">
    <select
      ref={ref}
      className={cn(
        "h-10 w-full appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-9 text-sm",
        "transition-colors duration-150 hover:border-slate-400",
        "focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500",
        "disabled:bg-slate-50 disabled:text-slate-400",
        className
      )}
      {...props}
    >
      {children}
    </select>
    <Icon.chevronDown
      width={16}
      height={16}
      className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
    />
  </div>
));
Select.displayName = "Select";

// ---------- Label / Field ----------
export function Label({
  className,
  ...props
}: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn("block text-sm font-medium text-slate-700 mb-1.5", className)}
      {...props}
    />
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>
      )}
    </div>
  );
}

// ---------- Badge ----------
type Tone = "slate" | "blue" | "green" | "amber" | "red" | "purple" | "brand";

const tones: Record<Tone, string> = {
  slate: "bg-slate-100 text-slate-700 ring-slate-200",
  blue: "bg-blue-50 text-blue-700 ring-blue-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  purple: "bg-purple-50 text-purple-700 ring-purple-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
};

export function Badge({
  tone = "slate",
  className,
  children,
}: {
  tone?: Tone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium leading-none tabular-nums ring-1 ring-inset",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

// ---------- Status helpers ----------
export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, Tone> = {
    PENDING: "amber",
    ACTIVE: "blue",
    SOLVED: "green",
    VERIFIED: "green",
    PENDING_VERIFIED: "amber",
    REJECTED: "red",
  };
  const tone = map[status] ?? "slate";
  return <Badge tone={tone}>{humanize(status)}</Badge>;
}

// ---------- Empty state ----------
export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white/60 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-slate-700">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

// ---------- Page header ----------
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between animate-fade-in-fast">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------- Stat card ----------

const statCardTones: Record<Tone, { iconBg: string; iconText: string; ring: string }> = {
  slate: { iconBg: "bg-slate-100", iconText: "text-slate-600", ring: "ring-slate-200" },
  blue: { iconBg: "bg-blue-50", iconText: "text-blue-600", ring: "ring-blue-200" },
  green: { iconBg: "bg-emerald-50", iconText: "text-emerald-600", ring: "ring-emerald-200" },
  amber: { iconBg: "bg-amber-50", iconText: "text-amber-600", ring: "ring-amber-200" },
  red: { iconBg: "bg-red-50", iconText: "text-red-600", ring: "ring-red-200" },
  purple: { iconBg: "bg-purple-50", iconText: "text-purple-600", ring: "ring-purple-200" },
  brand: { iconBg: "bg-brand-50", iconText: "text-brand-600", ring: "ring-brand-200" },
};

export function StatCard({
  label,
  value,
  icon,
  tone = "slate",
  href,
  linkLabel,
}: {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  tone?: Tone;
  href?: string;
  linkLabel?: string;
}) {
  const t = statCardTones[tone] ?? statCardTones.slate;
  const inner = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
            {label}
          </p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900 group-hover:text-brand-700 transition-colors">
            {value}
          </p>
        </div>
        {icon && (
          <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", t.iconBg, t.iconText)}>
            {icon}
          </div>
        )}
      </div>
      {href && (
        <div className="mt-2">
          <span className="text-xs font-medium text-brand-700 group-hover:underline">
            {linkLabel ?? "View →"}
          </span>
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <a href={href} className="group block">
        <Card interactive className={`p-4 ring-1 ${t.ring}`}>
          {inner}
        </Card>
      </a>
    );
  }
  return (
    <Card className={`p-4 ring-1 ${t.ring}`}>
      {inner}
    </Card>
  );
}

// ---------- Mini stat (compact, for secondary rows) ----------
export function MiniStat({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <Card className="p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{value}</p>
    </Card>
  );
}

// ---------- Tabs (query-string based) ----------
export function Tabs({
  tabs,
  active,
  basePath,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  basePath: string;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-slate-200">
      {tabs.map((t) => {
        const href =
          t.key === active || (t.key === "active" && active === undefined)
            ? "#"
            : `${basePath}?tab=${t.key}`;
        const isActive = t.key === active;
        return (
          <a
            key={t.key}
            href={isActive ? "#" : href}
            className={cn(
              "whitespace-nowrap rounded-t-md border-b-2 px-3 py-2 text-sm font-medium transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40",
              isActive
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700"
            )}
          >
            {t.label}
          </a>
        );
      })}
    </div>
  );
}
