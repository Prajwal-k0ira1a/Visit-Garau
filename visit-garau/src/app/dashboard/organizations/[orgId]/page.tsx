"use client";

import { BadgeCheck, Building2, CalendarDays, Crown, Globe, Layers } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ApiError, api, kindLabel, type Organization } from "@/client/api";
import { Mascot } from "@/components/brand/mascot";
import { BackLink } from "@/components/dashboard/back-link";
import { EmptyState } from "@/components/dashboard/empty-state";
import { OrgTile, orgTone } from "@/components/dashboard/org-tile";
import { PageHeader } from "@/components/dashboard/page-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

function InfoItem({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-3xl bg-field/70 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-ink">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted">{label}</p>
        <p className="truncate text-sm font-bold text-ink">{value}</p>
      </div>
    </div>
  );
}

export default function OrganizationPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [org, setOrg] = useState<Organization | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  useEffect(() => {
    let active = true;
    api
      .organization(orgId)
      .then(({ organization }) => active && setOrg(organization))
      .catch(
        (err: unknown) =>
          active && setError(err instanceof ApiError ? err : new ApiError("unknown", "Error", 0)),
      );
    return () => {
      active = false;
    };
  }, [orgId]);

  const back = <BackLink href="/dashboard/organizations" />;

  if (error) {
    return (
      <div className="animate-fade-up">
        <PageHeader title="Organisation" back={back} />
        <EmptyState
          pose="peek"
          title={error.status === 404 ? "Organisation not found" : "Could not load this organisation"}
          text={error.status === 404 ? "It does not exist, or you are not a member." : error.message}
          action={
            <Link href="/dashboard/organizations" className={buttonVariants()}>
              Back to organisations
            </Link>
          }
        />
      </div>
    );
  }

  if (!org) {
    return (
      <div>
        <PageHeader title="Organisation" back={back} />
        <div className="h-48 animate-pulse rounded-4xl bg-field" />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title={org.nameEn} back={back} />

      <section className={cn("relative overflow-hidden rounded-4xl p-6 sm:p-8", orgTone(org.id))}>
        <div className="flex flex-wrap items-center gap-5 pr-0 sm:pr-40">
          <OrgTile name={org.nameEn} className="size-16 rounded-3xl text-lg" />
          <div className="min-w-0">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">{org.nameEn}</h2>
            {org.nameNe && <p className="text-base text-ink/70">{org.nameNe}</p>}
            <p className="mt-1 text-sm text-ink/50">visitgarau.com/{org.slug}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Badge variant={org.role}>{org.role === "owner" ? "You are the owner" : "You are staff"}</Badge>
          <Badge className="bg-white/70 text-ink/70">{kindLabel(org.kind)}</Badge>
        </div>
        <Mascot pose="celebrate" width={140} className="absolute -bottom-3 right-6 hidden sm:block" />
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <InfoItem icon={<Building2 className="size-5" />} label="Kind" value={kindLabel(org.kind)} />
        <InfoItem
          icon={<Layers className="size-5" />}
          label="Plan"
          value={<span className="capitalize">{org.plan}</span>}
        />
        <InfoItem
          icon={<Crown className="size-5" />}
          label="Your role"
          value={<span className="capitalize">{org.role}</span>}
        />
        <InfoItem
          icon={<BadgeCheck className="size-5" />}
          label="Licence"
          value={org.licenceVerifiedAt ? "Verified" : "Not verified yet"}
        />
        <InfoItem
          icon={<CalendarDays className="size-5" />}
          label="Created"
          value={new Date(org.createdAt).toLocaleDateString(undefined, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        />
        {org.website && <InfoItem icon={<Globe className="size-5" />} label="Website" value={org.website} />}
      </div>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold tracking-tight text-ink">Buildings and tours</h2>
        <EmptyState
          pose="plan"
          title="Buildings and 360° tours come next"
          text="Soon you can add buildings, capture rooms in 360° and share tours from here."
        />
      </section>
    </div>
  );
}
