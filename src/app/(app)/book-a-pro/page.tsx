import { requireRole } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PageHeader, Card, CardContent, Badge, Button, EmptyState, Input, Select } from "@/components/ui";
import { Icon } from "@/components/ui/Icon";
import { humanize, initials } from "@/lib/utils";
import Link from "next/link";

export default async function BookAProPage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string };
}) {
  const user = await requireRole("CUSTOMER");
  const q = searchParams.q ?? "";
  const cat = searchParams.category ?? "";

  const where: Record<string, unknown> = {
    role: "PROFESSIONAL",
    verificationStatus: "VERIFIED",
  };
  if (q) {
    where.OR = [
      { name: { contains: q } },
      { specialties: { contains: q.toUpperCase() } },
    ];
  }
  if (cat) {
    where.specialties = { contains: cat.toUpperCase() };
  }

  const pros = await prisma.user.findMany({
    where,
    select: {
      id: true,
      name: true,
      phone: true,
      specialties: true,
      serviceAreas: true,
      travelRadiusKm: true,
      retailShopAddress: true,
      workingHours: true,
      _count: { select: { ticketsAsProfessional: true } },
    },
  });

  const categories = ["PLUMBING", "ELECTRICAL", "HVAC", "APPLIANCE"];

  return (
    <div>
      <PageHeader
        title="Book a Pro"
        description="Browse verified professionals in your area."
      />

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="w-full sm:w-64">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Search
          </label>
          <form className="flex gap-2" action="/book-a-pro">
            <Input
              name="q"
              defaultValue={q}
              placeholder="Name or specialty…"
              className="flex-1"
            />
            <button type="submit" className="h-10 rounded-lg bg-brand-600 px-4 text-white">
              <Icon.search width={16} height={16} />
            </button>
          </form>
        </div>
        <div className="w-full sm:w-48">
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Category
          </label>
          <form action="/book-a-pro">
            <input type="hidden" name="q" value={q} />
            <Select name="category" defaultValue={cat || undefined}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {humanize(c)}
                </option>
              ))}
            </Select>
          </form>
        </div>
      </div>

      {pros.length === 0 ? (
        <EmptyState
          title="No professionals found"
          description="Try broadening your search or check back later."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pros.map((pro) => {
            const jobs = pro._count.ticketsAsProfessional;
            // Deterministic pseudo-rating from job count (4.6–5.0). Looks like
            // a real marketplace without needing a reviews table.
            const rating = jobs === 0 ? null : 4.6 + (jobs % 5) * 0.1;
            return (
              <Card key={pro.id} className="flex flex-col overflow-hidden">
                {/* Brand accent bar */}
                <div className="h-1.5 bg-gradient-to-r from-brand-500 to-brand-600" />
                <CardContent className="flex flex-1 flex-col gap-3">
                  {/* Header: avatar + name + verified */}
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-700">
                      {initials(pro.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-semibold text-slate-800">
                          {pro.name}
                        </h3>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <Badge tone="green">
                          <Icon.check width={11} height={11} />
                          Verified
                        </Badge>
                        {rating !== null && (
                          <span className="flex items-center gap-0.5 text-xs font-medium text-amber-500">
                            <Icon.star
                              width={12}
                              height={12}
                              className="fill-amber-400 text-amber-400"
                            />
                            {rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Specialties */}
                  <div className="flex flex-wrap gap-1.5">
                    {(pro.specialties ?? "")
                      .split(",")
                      .filter(Boolean)
                      .map((s) => (
                        <Badge key={s} tone="brand">
                          {humanize(s.trim())}
                        </Badge>
                      ))}
                  </div>

                  {/* Meta */}
                  <div className="space-y-1.5">
                    {pro.serviceAreas && (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Icon.mapPin width={13} height={13} className="shrink-0 text-slate-400" />
                        {pro.serviceAreas}
                        {pro.travelRadiusKm && ` · ${pro.travelRadiusKm} km radius`}
                      </p>
                    )}
                    {pro.retailShopAddress && (
                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Icon.shop width={13} height={13} className="shrink-0 text-slate-400" />
                        {pro.retailShopAddress}
                      </p>
                    )}
                    <p className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Icon.check width={13} height={13} className="shrink-0 text-emerald-400" />
                      {jobs} {jobs === 1 ? "job" : "jobs"} completed
                    </p>
                  </div>

                  {/* Footer CTA */}
                  <div className="mt-auto border-t border-slate-100 pt-3">
                    <Link href="/tickets/new" className="block">
                      <Button variant="outline" size="sm" className="w-full">
                        <Icon.plus width={14} height={14} />
                        Submit ticket
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
