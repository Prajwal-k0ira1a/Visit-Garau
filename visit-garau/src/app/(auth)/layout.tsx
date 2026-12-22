import Link from "next/link";
import { Logo } from "@/components/brand/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-canvas">
      <div className="pointer-events-none absolute -left-40 top-24 h-[140%] w-px rotate-[28deg] bg-white/70" />
      <div className="pointer-events-none absolute -right-20 -top-20 h-[140%] w-px -rotate-[18deg] bg-white/70" />
      <header className="relative z-10 px-6 py-6 md:px-10">
        <Link href="/login" aria-label="Visit Garau home">
          <Logo height={36} />
        </Link>
      </header>
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 pb-16 pt-24">
        {children}
      </main>
      <footer className="relative z-10 pb-6 text-center text-xs font-semibold tracking-[0.25em] text-[#3b55d9]/70">
        CAPTURE · EXPLORE · EXPERIENCE
      </footer>
    </div>
  );
}
