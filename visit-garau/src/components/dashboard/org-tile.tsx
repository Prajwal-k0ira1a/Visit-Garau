import { initials } from "@/client/session";
import { cn } from "@/lib/utils";

const tones = ["bg-lavender", "bg-mint", "bg-cream", "bg-sky", "bg-peach"] as const;

export function orgTone(id: string) {
  let sum = 0;
  for (const ch of id) sum = (sum + ch.charCodeAt(0)) % 997;
  return tones[sum % tones.length];
}

export function OrgTile({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-2xl bg-ink text-sm font-bold tracking-wide text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
