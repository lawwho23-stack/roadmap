import { AppShell } from "@/components/app-shell";
import { getMemberContext } from "@/lib/access";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function MemberLayout({ children }: { children: React.ReactNode }) {
  const context = await getMemberContext();
  const membershipLabel = context.isAdmin ? "Administrator" : context.active ? `Member until ${formatDate(context.membership?.expiresAt)}` : "Membership inactive";
  return <AppShell user={context.user} membershipLabel={membershipLabel}>{children}</AppShell>;
}
