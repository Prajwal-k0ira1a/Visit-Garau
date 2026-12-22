"use client";

import { Box, Building2, LogOut, MonitorSmartphone, UsersRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/client/session";
import { Logo } from "@/components/brand/logo";
import { Mascot } from "@/components/brand/mascot";
import { Avatar } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";

const upcoming = [
  { icon: Box, text: "360° and 3D tours of your spaces" },
  { icon: Building2, text: "Buildings, rooms and listings" },
  { icon: UsersRound, text: "Owner and staff roles for your team" },
];

export function ComingSoon() {
  const router = useRouter();
  const { user, signOut } = useSession();
  const [leaving, setLeaving] = useState(false);

  async function leave(everywhere: boolean) {
    setLeaving(true);
    await signOut(everywhere);
    router.replace("/login");
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute -left-40 top-24 h-[140%] w-px rotate-[28deg] bg-white/70" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-[140%] w-px -rotate-[18deg] bg-white/70" />

      <header className="relative z-10 flex items-center justify-between px-6 py-5 md:px-12">
        <Logo height={34} />
        <div className="flex items-center gap-3 rounded-full bg-white py-1.5 pl-1.5 pr-4 shadow-sm">
          <Avatar name={user.displayName} />
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-semibold text-ink">{user.displayName}</p>
            <p className="text-xs text-muted">{user.email}</p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-6 pb-12 md:px-12 lg:grid-cols-[1.1fr_1fr]">
        <section className="animate-fade-up">
          <span className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-1.5 text-xs font-bold tracking-[0.2em] text-white">
            <span className="size-1.5 animate-pulse rounded-full bg-[#7ea2ff]" />
            COMING SOON
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl">
            Something big is
            <br />
            on its way.
          </h1>
          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Hi {user.displayName.split(" ")[0]}, you are signed in. We are building your dashboard and virtual
            tours now. They will appear here as soon as they are ready.
          </p>

          <ul className="mt-8 flex flex-col gap-3">
            {upcoming.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm font-medium text-ink">
                <span className="grid size-10 place-items-center rounded-2xl bg-white shadow-sm">
                  <Icon className="size-[18px]" />
                </span>
                {text}
              </li>
            ))}
          </ul>

          <div className="mt-10 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => void leave(false)} disabled={leaving}>
              <LogOut /> Log out
            </Button>
            <Button size="lg" variant="ghost" onClick={() => void leave(true)} disabled={leaving}>
              <MonitorSmartphone /> Log out of all devices
            </Button>
          </div>
        </section>

        <section className="relative mx-auto grid aspect-square w-full max-w-[440px] place-items-center">
          <div className="absolute inset-6 rounded-full bg-lavender" />
          <div className="absolute inset-0 rounded-full border border-dashed border-[#c9bff0]" />
          <Mascot pose="vr" width={300} priority className="relative" />
        </section>
      </main>

      <footer className="relative z-10 pb-6 text-center text-xs font-semibold tracking-[0.25em] text-[#3b55d9]/70">
        CAPTURE · EXPLORE · EXPERIENCE
      </footer>
    </div>
  );
}
