import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({
  size = 32,
  light,
  className,
}: {
  size?: number;
  light?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={light ? "/brand/mark-white.png" : "/brand/mark-ink.png"}
      alt="Visit Garau"
      width={size}
      height={size}
      className={className}
    />
  );
}

export function Logo({
  height = 30,
  light,
  className,
}: {
  height?: number;
  light?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={light ? "/brand/wordmark-white.png" : "/brand/wordmark-ink.png"}
      alt="Visit Garau"
      width={Math.round(height * 2.507)}
      height={height}
      priority
      className={cn("select-none", className)}
    />
  );
}
