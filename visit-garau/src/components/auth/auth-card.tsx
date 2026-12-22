import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "@/components/brand/mascot";

export function AuthCard({
  pose,
  title,
  subtitle,
  children,
  footer,
}: {
  pose: MascotPose;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="relative w-full max-w-[420px] animate-fade-up">
      <div className="absolute -top-[118px] left-1/2 -translate-x-1/2">
        <Mascot pose={pose} width={132} priority />
      </div>
      <div className="relative rounded-[32px] bg-white px-7 pb-7 pt-9 shadow-soft md:px-9">
        <h1 className="text-center text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
        <p className="mt-1.5 text-center text-sm text-muted">{subtitle}</p>
        <div className="mt-7">{children}</div>
      </div>
      <p className="mt-6 text-center text-sm text-muted">{footer}</p>
    </div>
  );
}
