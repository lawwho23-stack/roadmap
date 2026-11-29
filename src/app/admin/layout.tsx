import Link from "next/link";
import { requireAdmin } from "@/lib/access";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user } = await requireAdmin();
  return <AppShell user={user} membershipLabel="Administrator"><div className="space-y-8"><nav aria-label="Administration" className="flex flex-wrap gap-2 border-b border-border pb-5">{[["Overview", "/admin"], ["Roadmaps", "/admin/roadmaps"], ["Resources", "/admin/resources"], ["Members", "/admin/members"], ["Settings", "/admin/settings"]].map(([label, href]) => <Link className="rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary" key={href} href={href}>{label}</Link>)}</nav>{children}</div></AppShell>;
}
