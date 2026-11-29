import Link from "next/link";
import { BookOpen, Library, Users, ShieldCheck, Activity } from "lucide-react";
import { getAdminOverview } from "@/lib/admin-queries";
import { PageHeader } from "@/components/ui/page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";

export default async function AdminPage() {
  const data = await getAdminOverview();
  return <div className="space-y-8"><PageHeader eyebrow="Administration" title="Keep the learning path clear." description="Curate your resources, organise roadmaps, and manage member access." />
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{ title: "Roadmaps", value: data.roadmaps, Icon: BookOpen }, { title: "Resources", value: data.resources, Icon: Library }, { title: "Accounts", value: data.users, Icon: Users }, { title: "Active memberships", value: data.activeMemberships, Icon: ShieldCheck }].map(({ title, value, Icon }) => <Card key={title}><CardContent className="pt-6"><div className="flex items-center justify-between text-muted-foreground"><span className="text-sm">{title}</span><Icon className="size-4" /></div><p className="mt-4 text-3xl font-semibold tracking-tight">{value}</p></CardContent></Card>)}</div>
    <div className="flex flex-wrap gap-3"><Button asChild><Link href="/admin/resources/new">Add a resource</Link></Button><Button variant="outline" asChild><Link href="/admin/members">Create a member</Link></Button><Button variant="outline" asChild><Link href="/admin/roadmaps">Manage roadmaps</Link></Button></div>
    <Card><CardHeader><CardTitle>Recent activity</CardTitle></CardHeader><CardContent>{data.events.length ? <div className="divide-y divide-border">{data.events.map(event => <div key={event.id} className="flex flex-wrap justify-between gap-2 py-4 text-sm"><div><p className="font-medium">{event.action.replaceAll(".", " · ").replaceAll("-", " ")}</p><p className="mt-1 text-muted-foreground">{event.actorEmail ?? "Administrator"}</p></div><time className="text-muted-foreground" dateTime={event.createdAt.toISOString()}>{formatDate(event.createdAt)}</time></div>)}</div> : <EmptyState title="A clean slate" description="Your content and membership changes will appear here." icon={Activity} />}</CardContent></Card>
  </div>;
}
