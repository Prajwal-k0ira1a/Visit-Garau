import Image from "next/image";
import { cn } from "@/lib/utils";

export type MascotPose =
  "wave" | "love" | "investigate" | "plan" | "vr" | "peek" | "chill" | "celebrate" | "thinking" | "sleepy";

const sizes: Record<MascotPose, [number, number]> = {
  wave: [289, 340],
  love: [269, 317],
  investigate: [275, 322],
  plan: [277, 318],
  vr: [337, 393],
  peek: [281, 339],
  chill: [313, 320],
  celebrate: [340, 355],
  thinking: [272, 362],
  sleepy: [311, 292],
};

export function Mascot({
  pose,
  width = 160,
  motion = "float",
  className,
  priority,
}: {
  pose: MascotPose;
  width?: number;
  motion?: "float" | "bob" | "none";
  className?: string;
  priority?: boolean;
}) {
  const [w, h] = sizes[pose];
  return (
    <Image
      src={`/brand/${pose}.png`}
      alt=""
      aria-hidden
      width={width}
      height={Math.round((width * h) / w)}
      priority={priority}
      className={cn(
        "pointer-events-none select-none drop-shadow-[0_18px_24px_rgba(43,71,217,0.18)]",
        motion === "float" && "animate-float",
        motion === "bob" && "animate-bob",
        className,
      )}
    />
  );
}
