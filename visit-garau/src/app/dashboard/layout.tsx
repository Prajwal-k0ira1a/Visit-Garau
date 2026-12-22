import { SessionProvider } from "@/client/session";
import { Sidebar } from "@/components/dashboard/sidebar";

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <SessionProvider>
      <div className="flex h-dvh bg-ink">
        <Sidebar />
        <main className="flex-1 overflow-y-auto bg-white px-5 py-6 sm:px-8 lg:px-12 lg:py-8">{children}</main>
      </div>
    </SessionProvider>
  );
}
