import type { ReactNode } from "react";
import { Mascot, type MascotPose } from "@/components/brand/mascot";

export function EmptyState({
  pose,
  title,
  text,
  action,
}: {
  pose: MascotPose;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-4xl bg-field/60 px-6 py-10 text-center">
      <Mascot pose={pose} width={110} />
      <h3 className="mt-2 text-lg font-bold text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-muted">{text}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
