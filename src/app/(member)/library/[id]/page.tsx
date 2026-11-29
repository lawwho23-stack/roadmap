import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck, Clock3, ExternalLink, Globe, Info } from "lucide-react";
import { getResource } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResourceActions } from "@/components/resource-actions";

export default async function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resource = await getResource(id);
  if (!resource) notFound();
  return <div className="mx-auto max-w-4xl space-y-7"><Link href="/library" className="inline-flex rounded-sm text-sm text-slate-400 hover:text-blue-300">Resource library</Link><article className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025]"><div className="border-b border-white/[0.07] p-6 sm:p-9"><div className="mb-5 flex flex-wrap gap-2"><Badge variant="outline" className="capitalize">{resource.format}</Badge><Badge variant="secondary" className="capitalize">{resource.level}</Badge>{resource.completed && <Badge variant="success">Completed</Badge>}</div><h1 className="max-w-3xl text-2xl font-semibold leading-tight tracking-tight text-slate-100 sm:text-4xl">{resource.title}</h1><div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 text-sm text-slate-400">{resource.source && <span className="inline-flex items-center gap-2"><Globe className="size-4" aria-hidden="true" />{resource.source}</span>}{!!resource.durationMinutes && <span className="inline-flex items-center gap-2"><Clock3 className="size-4" aria-hidden="true" />{resource.durationMinutes} minutes</span>}<span className="inline-flex items-center gap-2"><CalendarCheck className="size-4" aria-hidden="true" />{resource.lastCheckedAt ? `Checked ${formatDate(resource.lastCheckedAt)}` : "Check date not recorded"}</span></div></div>
      <div className="space-y-7 p-6 sm:p-9"><section><h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-500">Why this resource</h2><p className="whitespace-pre-wrap text-base leading-8 text-slate-300">{resource.description || "Open the original resource to explore this topic."}</p></section>{resource.tags.length > 0 && <div className="flex flex-wrap gap-2">{resource.tags.map(tag => <Link key={tag} href={`/library?tag=${encodeURIComponent(tag)}`} className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-400 hover:border-blue-400/30 hover:text-blue-300">{tag}</Link>)}</div>}
        <div className={`flex gap-3 rounded-xl border p-4 text-sm leading-6 ${resource.externalAccess === "paid" ? "border-amber-400/20 bg-amber-400/[0.05] text-amber-200/90" : "border-white/10 bg-white/[0.025] text-slate-400"}`}><Info aria-hidden="true" className="mt-1 size-4 shrink-0" /><p>{resource.externalAccess === "paid" ? "This resource requires payment on the provider's website. Your AC membership covers the curated learning path and library; the provider sets its own access requirements." : "This resource is listed as free. It opens on the original provider's website, where access requirements may change."}</p></div>
        <div className="flex flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-6"><ResourceActions resourceId={resource.id} bookmarked={resource.bookmarked} completed={resource.completed} /><Button asChild><a href={resource.url} target="_blank" rel="noopener noreferrer">Open original resource<ExternalLink className="size-4" aria-hidden="true" /><span className="sr-only"> (opens in a new tab)</span></a></Button></div>
      </div></article><p className="text-center text-sm text-slate-500">Return here to mark it complete when you finish learning.</p></div>;
}
