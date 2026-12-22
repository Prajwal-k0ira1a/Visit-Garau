import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href, label = "Back" }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-field text-ink transition hover:bg-line"
    >
      <ArrowLeft className="size-[18px]" />
    </Link>
  );
}
