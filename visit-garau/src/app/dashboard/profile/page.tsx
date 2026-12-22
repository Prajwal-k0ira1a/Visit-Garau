"use client";

import { LogOut, Mail, MonitorSmartphone, ShieldCheck } from "lucide-react";
import { useSession } from "@/client/session";
import { Mascot } from "@/components/brand/mascot";
import { Avatar, PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";

export default function ProfilePage() {
  const { user, organizations, signOut } = useSession();
  return (
    <div className="animate-fade-up">
      <PageHeader title="Profile" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="relative overflow-hidden rounded-4xl bg-sky p-7">
          <Avatar name={user.displayName} className="size-16 text-lg" />
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">{user.displayName}</h2>
          <p className="mt-1 flex items-center gap-2 text-sm text-ink/60">
            <Mail className="size-4" /> {user.email}
          </p>
          <div className="mt-6 flex flex-wrap gap-6 text-sm">
            <div>
              <p className="text-ink/50">Member since</p>
              <p className="font-bold text-ink">
                {new Date(user.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}
              </p>
            </div>
            <div>
              <p className="text-ink/50">Organisations</p>
              <p className="font-bold text-ink">{organizations.length}</p>
            </div>
          </div>
          <Mascot pose="chill" width={130} className="absolute -bottom-2 right-4" />
        </section>

        <section className="flex flex-col gap-4 rounded-4xl border border-line p-7">
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-2xl bg-field">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <h3 className="font-bold text-ink">Sessions</h3>
              <p className="text-sm text-muted">Control where you are signed in.</p>
            </div>
          </div>
          <Button variant="outline" className="justify-start" onClick={() => void signOut()}>
            <LogOut /> Log out of this device
          </Button>
          <Button variant="danger" className="justify-start" onClick={() => void signOut(true)}>
            <MonitorSmartphone /> Log out of all devices
          </Button>
          <p className="text-xs text-muted">
            &ldquo;All devices&rdquo; signs you out everywhere at once, including the mobile app.
          </p>
        </section>
      </div>
    </div>
  );
}
