import Link from "next/link";
import { Library, Search } from "lucide-react";
import { getAdminResources } from "@/lib/admin-queries";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";

export default async function AdminResourcesPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const items = await getAdminResources(q);
  return <div className="space-y-7"><PageHeader eyebrow="Content" title="Resource library" description="Store each resource once, then reuse it across your roadmaps."><Button asChild><Link href="/admin/resources/new">Add resource</Link></Button></PageHeader>
    <form className="flex gap-3" role="search"><label className="sr-only" htmlFor="resource-search">Search resources</label><Input id="resource-search" name="q" defaultValue={q} placeholder="Search by title or creator" maxLength={160} /><Button type="submit" variant="outline"><Search className="size-4" />Search</Button></form>
    {items.length ? <Card><CardContent className="divide-y divide-border">{items.map(item => <div key={item.id} className="flex flex-wrap justify-between gap-4 py-5"><div className="min-w-0 flex-1"><Link href={`/admin/resources/${item.id}`} className="font-semibold hover:text-primary">{item.title}</Link><p className="mt-1 text-sm text-muted-foreground">{item.source} · {item.format} · {item.level}</p><div className="mt-3 flex flex-wrap gap-2"><Badge variant="outline">{item.status}</Badge>{item.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}</div></div><div className="flex items-start gap-4"><span className="pt-2 text-sm text-muted-foreground">{formatDate(item.updatedAt)}</span><Button asChild size="sm" variant="outline"><Link href={`/admin/resources/${item.id}`}>Edit</Link></Button></div></div>)}</CardContent></Card> : <EmptyState icon={Library} title={q ? "No matching resources" : "Build your curated library"} description={q ? "Try a different title or creator." : "Add a real video, article, documentation page, website, or course to get started."}><Button asChild><Link href="/admin/resources/new">Add resource</Link></Button></EmptyState>}
    {items.length === 250 && <p className="text-sm text-muted-foreground">Showing the latest 250 matches. Refine your search to find older resources.</p>}
  </div>;
}
