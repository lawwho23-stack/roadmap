import Link from "next/link";
import { Bookmark } from "lucide-react";
import { getResources } from "@/lib/queries";
import { ResourceCard } from "@/components/resource-card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default async function BookmarksPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(typeof params.page === "string" ? params.page : "1", 10) || 1);
  const result = await getResources({ bookmarked: true, page });
  return <div className="space-y-7"><PageHeader eyebrow="SAVED FOR LATER" title="Your bookmarks." description="Keep useful references close and make time for what comes next."><Button asChild variant="outline"><Link href="/library">Browse library</Link></Button></PageHeader>
    {result.resources.length ? <><p className="text-sm text-slate-400">{result.total} saved {result.total === 1 ? "resource" : "resources"}</p><div className="space-y-3">{result.resources.map(resource => <ResourceCard key={resource.id} resource={resource} />)}</div></> : <EmptyState icon={Bookmark} title="A space for your next discovery" description="Bookmark resources in the library or a roadmap to return to them here."><Button asChild><Link href="/library">Find a resource</Link></Button></EmptyState>}
    {result.totalPages > 1 && <nav aria-label="Bookmark pages" className="flex items-center justify-between gap-4 border-t border-white/10 pt-5">{result.page > 1 ? <Button asChild variant="outline" size="sm"><Link href={`/bookmarks?page=${result.page - 1}`}>Previous</Link></Button> : <Button variant="outline" size="sm" disabled>Previous</Button>}<span className="text-sm text-slate-400">Page {result.page} of {result.totalPages}</span>{result.page < result.totalPages ? <Button asChild variant="outline" size="sm"><Link href={`/bookmarks?page=${result.page + 1}`}>Next</Link></Button> : <Button variant="outline" size="sm" disabled>Next</Button>}</nav>}
  </div>;
}
