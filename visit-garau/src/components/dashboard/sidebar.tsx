"use client";

import { Box, Building2, ChartColumn, LayoutGrid, LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "@/client/session";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutGrid, exact: true },
  { href: "/dashboard/organizations", label: "Organisations", icon: Building2 },
  { href: null, label: "Tours (coming soon)", icon: Box },
  { href: null, label: "Analytics (coming soon)", icon: ChartColumn },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export function Sidebar() {
  const pathname = usePathname();
  const { signOut } = useSession();

  return (
    <aside className="flex w-14 shrink-0 flex-col items-center py-5 sm:w-20">
      <Link
        href="/dashboard"
        className="grid size-11 place-items-center rounded-2xl bg-cream transition hover:scale-105 sm:size-14"
        aria-label="Visit Garau"
      >
        <LogoMark size={34} />
      </Link>

      <nav className="mt-10 flex flex-col gap-3">
        {nav.map(({ href, label, icon: Icon, exact }) => {
          const active = href && (exact ? pathname === href : pathname.startsWith(href));
          const classes = cn(
            "group relative grid size-11 place-items-center rounded-2xl transition",
            active ? "text-white" : "text-white/45 hover:bg-white/5 hover:text-white",
            !href && "cursor-not-allowed opacity-50 hover:bg-transparent hover:text-white/45",
          );
          const content = (
            <>
              {active && (
                <span className="absolute -left-[6px] top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r-full bg-white sm:-left-[18px]" />
              )}
              <Icon className="size-[22px]" strokeWidth={1.8} />
              <span className="pointer-events-none absolute left-full z-20 ml-3 hidden whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-lg group-hover:block">
                {label}
              </span>
            </>
          );
          return href ? (
            <Link
              key={label}
              href={href}
              className={classes}
              aria-label={label}
              aria-current={active ? "page" : undefined}
            >
              {content}
            </Link>
          ) : (
            <span key={label} className={classes} aria-label={label} aria-disabled>
              {content}
            </span>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={() => void signOut()}
        className="group relative mt-auto grid size-11 place-items-center rounded-2xl text-white/45 transition hover:bg-white/5 hover:text-white"
        aria-label="Log out"
      >
        <LogOut className="size-[22px] rotate-180" strokeWidth={1.8} />
        <span className="pointer-events-none absolute left-full z-20 ml-3 hidden whitespace-nowrap rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-ink shadow-lg group-hover:block">
          Log out
        </span>
      </button>
    </aside>
  );
}
