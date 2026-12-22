"use client";

import { Bell, ChevronDown, LogOut, MonitorSmartphone, UserRound } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { initials, useSession } from "@/client/session";
import { cn } from "@/lib/utils";

function useClickOutside(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);
  return ref;
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#4f6ef7] to-[#2b47d9] text-xs font-bold text-white",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function PageHeader({
  title,
  back,
  actions,
}: {
  title: string;
  back?: ReactNode;
  actions?: ReactNode;
}) {
  const { user, signOut } = useSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const menuRef = useClickOutside(() => setMenuOpen(false));
  const bellRef = useClickOutside(() => setBellOpen(false));

  return (
    <header className="mb-8 flex flex-wrap items-center gap-4">
      <div className="mr-auto flex min-w-0 items-center gap-3">
        {back}
        <h1 className="truncate text-2xl font-extrabold tracking-tight text-ink sm:text-[32px]">{title}</h1>
      </div>
      {actions}
      <div ref={bellRef} className="relative">
        <button
          type="button"
          onClick={() => setBellOpen((v) => !v)}
          className="grid size-11 place-items-center rounded-full bg-field text-ink transition hover:bg-line"
          aria-label="Notifications"
        >
          <Bell className="size-[18px]" />
        </button>
        {bellOpen && (
          <div className="absolute right-0 z-30 mt-2 w-64 animate-fade-up rounded-2xl border border-line bg-white p-4 text-sm shadow-soft">
            <p className="font-semibold text-ink">You&apos;re all caught up</p>
            <p className="mt-1 text-muted">Notifications about your organisations will appear here.</p>
          </div>
        )}
      </div>
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="flex items-center gap-2.5 rounded-full bg-field py-1 pl-1 pr-3 transition hover:bg-line"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
        >
          <Avatar name={user.displayName} />
          <span className="hidden max-w-32 truncate text-sm font-semibold text-ink sm:block">
            {user.displayName}
          </span>
          <ChevronDown className="size-4 text-muted" />
        </button>
        {menuOpen && (
          <div
            role="menu"
            className="absolute right-0 z-30 mt-2 w-60 animate-fade-up rounded-2xl border border-line bg-white p-2 shadow-soft"
          >
            <div className="px-3 py-2">
              <p className="truncate text-sm font-semibold text-ink">{user.displayName}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <div className="my-1 h-px bg-line" />
            <Link
              role="menuitem"
              href="/dashboard/profile"
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-field"
            >
              <UserRound className="size-4" /> Profile
            </Link>
            <button
              role="menuitem"
              type="button"
              onClick={() => void signOut()}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-field"
            >
              <LogOut className="size-4" /> Log out
            </button>
            <button
              role="menuitem"
              type="button"
              onClick={() => void signOut(true)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-danger hover:bg-danger/5"
            >
              <MonitorSmartphone className="size-4" /> Log out of all devices
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
