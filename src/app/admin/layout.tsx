import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

const adminTabs = [
  ["Overview", "/admin"],
  ["Roadmaps", "/admin/roadmaps"],
  ["Resources", "/admin/resources"],
  ["Members", "/admin/members"],
  ["Settings", "/admin/settings"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return (
    <AppShell user={user} membershipLabel="Administrator">
      <div className="space-y-8">
        <nav aria-label="Administration" className="flex flex-wrap gap-2 border-b border-border pb-5">
          {adminTabs.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="rounded-lg border border-border bg-card/80 px-3.5 py-2 text-xs font-medium text-muted-foreground transition-colors hover:border-indigo/40 hover:text-foreground"
            >
              {label}
            </Link>
          ))}
        </nav>
        {children}
      </div>
    </AppShell>
  );
}
