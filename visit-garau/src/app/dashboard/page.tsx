"use client";

import { ArrowUpRight, Check, ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { kindLabel } from "@/client/api";
import { useSession } from "@/client/session";
import { Mascot } from "@/components/brand/mascot";
import { EmptyState } from "@/components/dashboard/empty-state";
import { OrgTile, orgTone } from "@/components/dashboard/org-tile";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function OverviewPage() {
  const { user, organizations } = useSession();
  const [role, setRole] = useState<"all" | "owner" | "staff">("all");
  const [query, setQuery] = useState("");

  const steps = [
    { label: "Create your account", done: true },
    { label: "Create an organisation", done: organizations.length > 0 },
    { label: "Add your first building", done: false, soon: true },
    { label: "Capture a 360° scan", done: false, soon: true },
  ];
  const doneCount = steps.filter((s) => s.done).length;

  const rows = useMemo(
    () =>
      organizations.filter(
        (o) =>
          (role === "all" || o.role === role) &&
          (o.nameEn + " " + (o.nameNe ?? "") + " " + o.slug)
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      ),
    [organizations, role, query],
  );

  return (
    <div className="animate-fade-up">
      <PageHeader title="Overview" />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <section>
          <h2 className="mb-4 flex h-9 items-center text-xl font-bold tracking-tight text-ink">
            Getting started
          </h2>
          <div className="relative overflow-hidden rounded-4xl bg-sky p-6 sm:p-7">
            <p className="text-sm font-medium text-ink/60">Welcome back,</p>
            <p className="mt-1 text-[28px] font-extrabold leading-tight tracking-tight text-ink">
              {user.displayName.split(" ")[0]}
            </p>
            <div className="mt-5 flex items-center gap-3 sm:pr-28">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/80">
                <div
                  className="h-full rounded-full bg-brand transition-all duration-700"
                  style={{ width: `${(doneCount / steps.length) * 100}%` }}
                />
              </div>
              <span className="text-xs font-bold text-ink/70">
                {doneCount}/{steps.length}
              </span>
            </div>
            <ul className="mt-5 flex flex-col gap-2.5 sm:pr-28">
              {steps.map((step) => (
                <li key={step.label} className="flex items-center gap-3 text-sm">
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full",
                      step.done ? "bg-ink text-white" : "border-2 border-dashed border-ink/20",
                    )}
                  >
                    {step.done && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span className={cn("font-medium", step.done ? "text-ink/50 line-through" : "text-ink")}>
                    {step.label}
                  </span>
                  {step.soon && (
                    <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold text-ink/50">
                      SOON
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <Mascot pose="wave" width={130} className="absolute -bottom-2 right-3 hidden sm:block" />
          </div>
        </section>

        <section className="flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-ink">Your organisations</h2>
            <Link
              href="/dashboard/organizations"
              className="grid size-9 place-items-center rounded-full text-ink transition hover:bg-field"
              aria-label="All organisations"
            >
              <SlidersHorizontal className="size-[18px]" />
            </Link>
          </div>
          <div className="grid flex-1 gap-4 sm:grid-cols-3">
            {organizations.slice(0, 3).map((org) => (
              <Link
                key={org.id}
                href={`/dashboard/organizations/${org.id}`}
                className={cn(
                  "group flex min-h-[170px] flex-col rounded-4xl p-5 transition hover:-translate-y-1 hover:shadow-soft",
                  orgTone(org.id),
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="line-clamp-2 text-lg font-extrabold leading-snug tracking-tight text-ink">
                    {org.nameEn}
                  </p>
                  <ArrowUpRight className="size-5 shrink-0 text-ink/40 transition group-hover:text-ink" />
                </div>
                <p className="mt-1 text-sm text-ink/60">{kindLabel(org.kind)}</p>
                <div className="mt-auto flex items-end justify-between pt-4">
                  <OrgTile name={org.nameEn} className="bg-white text-ink" />
                  <span className="text-xs font-bold capitalize text-ink/60">{org.role}</span>
                </div>
              </Link>
            ))}
            {organizations.length < 3 && (
              <Link
                href="/dashboard/organizations/new"
                className="flex min-h-[170px] flex-col items-center justify-center gap-3 rounded-4xl border-2 border-dashed border-line text-sm font-semibold text-muted transition hover:border-brand/40 hover:text-brand"
              >
                <span className="grid size-11 place-items-center rounded-2xl bg-field">
                  <Plus className="size-5" />
                </span>
                New organisation
              </Link>
            )}
          </div>
        </section>
      </div>

      <div className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="mr-auto text-xl font-bold tracking-tight text-ink">
              You belong to {organizations.length}{" "}
              {organizations.length === 1 ? "organisation" : "organisations"}
            </h2>
            <label className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="h-9 w-36 rounded-full border border-line bg-white pl-9 pr-3 text-sm outline-none focus:border-brand/40"
              />
            </label>
            <label className="relative">
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as typeof role)}
                className="h-9 appearance-none rounded-full border border-line bg-white pl-4 pr-9 text-sm font-medium outline-none focus:border-brand/40"
              >
                <option value="all">All roles</option>
                <option value="owner">Owner</option>
                <option value="staff">Staff</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            </label>
          </div>

          {organizations.length === 0 ? (
            <EmptyState
              pose="investigate"
              title="No organisations yet"
              text="Create your agency or institution to start adding buildings and 360° tours."
              action={
                <Link href="/dashboard/organizations/new" className={buttonVariants({ variant: "default" })}>
                  <Plus /> Create organisation
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-sm">
                <thead>
                  <tr className="text-xs font-medium text-muted">
                    <th className="pb-3 font-medium">Name</th>
                    <th className="pb-3 font-medium">Kind</th>
                    <th className="pb-3 font-medium">Plan</th>
                    <th className="pb-3 font-medium">Role</th>
                    <th className="pb-3 text-right font-medium">Open</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((org) => (
                    <tr key={org.id} className="group">
                      <td className="py-2.5 pr-4">
                        <Link href={`/dashboard/organizations/${org.id}`} className="flex items-center gap-3">
                          <OrgTile name={org.nameEn} className="size-10 rounded-xl text-xs" />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold text-ink group-hover:text-brand">
                              {org.nameEn}
                            </span>
                            <span className="block truncate text-xs text-muted">{org.slug}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-ink">{kindLabel(org.kind)}</td>
                      <td className="py-2.5 pr-4 font-medium capitalize text-ink">{org.plan}</td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={org.role}>{org.role === "owner" ? "Owner" : "Staff"}</Badge>
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          href={`/dashboard/organizations/${org.id}`}
                          className="inline-grid size-9 place-items-center rounded-full text-muted transition hover:bg-field hover:text-ink"
                          aria-label={`Open ${org.nameEn}`}
                        >
                          <ArrowUpRight className="size-4" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-sm text-muted">
                        No organisations match your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="relative">
          <div className="absolute inset-x-6 -bottom-3 h-full rounded-4xl bg-field" aria-hidden />
          <div className="relative flex min-h-[260px] flex-col overflow-hidden rounded-4xl bg-ink p-7 text-white">
            <div className="pointer-events-none absolute -bottom-10 right-4 h-40 w-32 rotate-12 rounded-3xl border border-white/25" />
            <div className="pointer-events-none absolute -bottom-6 right-12 h-40 w-32 rotate-[24deg] rounded-3xl border border-white/15" />
            <h3 className="max-w-[16rem] text-[26px] font-extrabold leading-tight tracking-tight">
              Step inside in{" "}
              <span className="inline-block -rotate-3 rounded-xl border-2 border-white px-2 text-[22px]">
                360°
              </span>{" "}
              with Visit Garau
            </h3>
            <p className="mt-3 max-w-[15rem] text-sm text-white/70">
              Scans and virtual tours come next. Set up your organisation now so your team is ready.
            </p>
            <Link
              href={organizations.length ? "/dashboard/organizations" : "/dashboard/organizations/new"}
              className={cn(buttonVariants({ variant: "soft" }), "mt-auto w-fit")}
            >
              {organizations.length ? "View organisations" : "Create organisation"}
            </Link>
            <Mascot pose="vr" width={150} className="absolute -bottom-1 -right-2 w-28 sm:w-[150px]" />
          </div>
        </section>
      </div>
    </div>
  );
}
