"use client";

import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { kindLabel } from "@/client/api";
import { useSession } from "@/client/session";
import { EmptyState } from "@/components/dashboard/empty-state";
import { OrgTile, orgTone } from "@/components/dashboard/org-tile";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function OrganizationsPage() {
  const { organizations } = useSession();
  const newButton = (
    <Link href="/dashboard/organizations/new" className={buttonVariants({ variant: "default" })}>
      <Plus /> New organisation
    </Link>
  );

  return (
    <div className="animate-fade-up">
      <PageHeader title="Organisations" actions={organizations.length > 0 ? newButton : undefined} />
      {organizations.length === 0 ? (
        <EmptyState
          pose="investigate"
          title="No organisations yet"
          text="An organisation is your agency, office or institution. Staff upload work and the owner approves it."
          action={newButton}
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {organizations.map((org) => (
            <Link
              key={org.id}
              href={`/dashboard/organizations/${org.id}`}
              className={cn(
                "group flex flex-col gap-5 rounded-4xl p-6 transition hover:-translate-y-1 hover:shadow-soft",
                orgTone(org.id),
              )}
            >
              <div className="flex items-start justify-between">
                <OrgTile name={org.nameEn} className="bg-white text-ink" />
                <span className="grid size-9 place-items-center rounded-full bg-white/60 text-ink/60 transition group-hover:bg-white group-hover:text-ink">
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
              <div className="min-w-0">
                <p className="truncate text-lg font-extrabold tracking-tight text-ink">{org.nameEn}</p>
                <p className="truncate text-sm text-ink/60">{org.nameNe ?? org.slug}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={org.role}>{org.role === "owner" ? "Owner" : "Staff"}</Badge>
                <Badge className="bg-white/70 text-ink/70">{kindLabel(org.kind)}</Badge>
                <Badge className="bg-white/70 capitalize text-ink/70">{org.plan}</Badge>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
