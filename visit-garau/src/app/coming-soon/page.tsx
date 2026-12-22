import type { Metadata } from "next";
import { SessionProvider } from "@/client/session";
import { ComingSoon } from "@/components/coming-soon";

export const metadata: Metadata = { title: "Coming soon" };

export default function ComingSoonPage() {
  return (
    <SessionProvider>
      <ComingSoon />
    </SessionProvider>
  );
}
