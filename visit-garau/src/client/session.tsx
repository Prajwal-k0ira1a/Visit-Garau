"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BrandLoading } from "@/components/landing/GalleryLoader";
import { useAuthStore } from "./auth-store";

export function SessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const status = useAuthStore((s) => s.status);
  const load = useAuthStore((s) => s.load);

  useEffect(() => {
    if (status === "idle") void load();
    if (status === "signedOut") router.replace("/login");
  }, [status, load, router]);

  if (status !== "signedIn") return <BrandLoading label="Loading your account" />;
  return <>{children}</>;
}

export function useSession() {
  const user = useAuthStore((s) => s.user);
  const organizations = useAuthStore((s) => s.organizations);
  const load = useAuthStore((s) => s.load);
  const logout = useAuthStore((s) => s.logout);
  if (!user) throw new Error("useSession must be used inside <SessionProvider>");
  return { user, organizations, reload: load, signOut: logout };
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join("") || "?";
