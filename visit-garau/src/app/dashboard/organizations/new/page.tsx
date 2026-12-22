"use client";

import { ChevronDown, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ApiError, ORG_KINDS, api, type FieldErrors, type OrgKind } from "@/client/api";
import { useSession } from "@/client/session";
import { FormAlert } from "@/components/auth/form-alert";
import { Mascot } from "@/components/brand/mascot";
import { BackLink } from "@/components/dashboard/back-link";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { FieldError, Label } from "@/components/ui/label";

export default function NewOrganizationPage() {
  const router = useRouter();
  const { reload } = useSession();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<FieldErrors>({});
  const [pending, setPending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const nameNe = String(form.get("name_ne") ?? "").trim();
    const slug = String(form.get("slug") ?? "").trim();
    setPending(true);
    setError(null);
    setFields({});
    try {
      const { organization } = await api.createOrganization({
        name_en: String(form.get("name_en")),
        kind: String(form.get("kind")) as OrgKind,
        ...(nameNe ? { name_ne: nameNe } : {}),
        ...(slug ? { slug } : {}),
      });
      await reload();
      router.push(`/dashboard/organizations/${organization.id}`);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.code === "validation_error" ? "Please check the highlighted fields." : err.message);
        setFields(err.code === "slug_taken" ? { slug: [err.message] } : (err.fields ?? {}));
      } else setError("Something went wrong");
      setPending(false);
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader title="New organisation" back={<BackLink href="/dashboard/organizations" />} />
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <form
          onSubmit={onSubmit}
          className="flex max-w-2xl flex-col gap-5 rounded-4xl border border-line p-6 sm:p-8"
        >
          <FormAlert message={error} />
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="name_en">Name (English)</Label>
              <Input
                id="name_en"
                name="name_en"
                placeholder="Pokhara Homes"
                required
                minLength={2}
                aria-invalid={!!fields.name_en}
              />
              <FieldError messages={fields.name_en} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="name_ne">
                Name (नेपाली) <span className="font-normal text-muted">optional</span>
              </Label>
              <Input id="name_ne" name="name_ne" placeholder="पोखरा होम्स" aria-invalid={!!fields.name_ne} />
              <FieldError messages={fields.name_ne} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="kind">Kind</Label>
            <div className="relative">
              <Select id="kind" name="kind" defaultValue="estate_agency" aria-invalid={!!fields.kind}>
                {ORG_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </Select>
              <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
            </div>
            <FieldError messages={fields.kind} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="slug">
              Web address <span className="font-normal text-muted">optional</span>
            </Label>
            <div className="flex items-center rounded-2xl bg-field pl-4 focus-within:ring-4 focus-within:ring-brand/10">
              <span className="text-sm text-muted">visitgarau.com/</span>
              <Input
                id="slug"
                name="slug"
                placeholder="pokhara-homes"
                className="bg-transparent pl-1 focus:bg-transparent focus:ring-0"
                aria-invalid={!!fields.slug}
              />
            </div>
            <p className="text-xs text-muted">Leave it empty and we make one from the English name.</p>
            <FieldError messages={fields.slug} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {pending ? "Creating…" : "Create organisation"}
            </Button>
          </div>
        </form>
        <aside className="hidden flex-col items-center rounded-4xl bg-lavender p-8 text-center lg:flex">
          <Mascot pose="love" width={170} />
          <h3 className="mt-5 text-lg font-bold text-ink">You will be the owner</h3>
          <p className="mt-2 text-sm text-ink/60">
            Owners approve work. Later you can invite staff, who upload and prepare scans and listings.
          </p>
        </aside>
      </div>
    </div>
  );
}
