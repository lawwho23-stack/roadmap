import Link from "next/link";
import { randomUUID } from "node:crypto";
import { Users, Search } from "lucide-react";
import { getAdminMembers, getAdminSettings } from "@/lib/admin-queries";
import { provisionMember } from "@/lib/admin-actions";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { ActionForm, Field } from "@/components/admin/action-form";
import { PaymentFields } from "@/components/admin/payment-fields";
import { formatDate } from "@/lib/utils";

export default async function AdminMembersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const [members, config] = await Promise.all([getAdminMembers(q), getAdminSettings()]);
  const now = new Date();
  return <div className="space-y-8"><PageHeader eyebrow="Membership" title="Members and access" description="Confirm payment outside AC, then create the account and activate its membership." />
    <Card><CardHeader><CardTitle>Create a paid member</CardTitle><CardDescription>The purchase email identifies one account for both Google and password sign-in. Credentials are shared manually.</CardDescription></CardHeader><CardContent><ActionForm action={provisionMember} submitLabel="Create account and activate membership"><div className="grid gap-5 sm:grid-cols-2"><Field htmlFor="member-name" label="Member name"><Input id="member-name" name="name" required maxLength={120} autoComplete="off" /></Field><Field htmlFor="member-email" label="Payment-confirmed email"><Input id="member-email" name="email" type="email" required maxLength={254} autoComplete="off" /></Field></div><PaymentFields requestId={randomUUID()} currency={config.currency} monthlyPrice={config.monthlyPrice} annualPrice={config.annualPrice} /><p className="text-sm text-muted-foreground">Create accounts only after you confirm payment. A temporary password will appear once after creation.</p></ActionForm></CardContent></Card>
    <form className="flex gap-3" role="search"><label htmlFor="member-search" className="sr-only">Search members</label><Input id="member-search" name="q" defaultValue={q} maxLength={160} placeholder="Search by email or name" /><Button variant="outline" type="submit"><Search className="size-4" />Search</Button></form>
    {members.length ? <Card><CardContent className="divide-y divide-border">{members.map(({ user, membership: m }) => { const status = user.role === "admin" ? "Admin" : !m ? "No membership" : m.revokedAt ? "Revoked" : m.startsAt > now ? "Scheduled" : m.expiresAt > now ? "Active" : "Expired"; return <div key={user.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="min-w-0"><Link href={`/admin/members/${user.id}`} className="font-semibold hover:text-primary">{user.name}</Link><p className="mt-1 break-all text-sm text-muted-foreground">{user.email}</p><p className="mt-2 text-sm text-muted-foreground">{m ? `${m.plan} · expires ${formatDate(m.expiresAt)}` : "No paid access period"}</p></div><div className="flex items-center gap-3"><Badge variant={status === "Active" ? "default" : "outline"}>{status}</Badge><Button asChild variant="outline" size="sm"><Link href={`/admin/members/${user.id}`}>Manage</Link></Button></div></div>; })}</CardContent></Card> : <EmptyState icon={Users} title="No matching accounts" description="Try another name or email, or create a member above after confirming payment." />}
    {members.length === 250 && <p className="text-sm text-muted-foreground">Showing the latest 250 matches. Search by email to find a specific member.</p>}
  </div>;
}
