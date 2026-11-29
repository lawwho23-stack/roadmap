import Link from "next/link";
import { BookOpen, Clock3, ExternalLink, FileText, GraduationCap, Globe, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResourceActions } from "@/components/resource-actions";
import type { ResourceView } from "@/lib/types";

const formatIcons = { video: Play, article: FileText, documentation: BookOpen, course: GraduationCap, website: Globe };

export function ResourceCard({ resource, compact = false }: { resource: ResourceView; compact?: boolean }) {
  const Icon = formatIcons[resource.format] || Globe;
  return <article className="group rounded-xl border border-white/10 bg-white/[0.025] p-5 transition-colors hover:border-blue-400/25 hover:bg-white/[0.04] sm:p-6">
    <div className="flex gap-4">
      <div className="hidden size-11 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 sm:flex"><Icon aria-hidden="true" className="size-5" /></div>
      <div className="min-w-0 flex-1">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-medium capitalize text-slate-400">
          <span>{resource.format}</span><span aria-hidden="true" className="text-slate-600">·</span><span>{resource.level}</span>
          {resource.required !== undefined && <Badge variant="outline">{resource.required ? "Required" : "Optional"}</Badge>}
          {resource.completed && <Badge className="border-emerald-400/20 bg-emerald-400/10 text-emerald-300">Completed</Badge>}
        </div>
        <h3 className="text-base font-semibold leading-snug text-slate-100 sm:text-lg"><Link className="rounded-sm hover:text-blue-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400" href={`/library/${resource.id}`}>{resource.title}</Link></h3>
        {resource.description && <p className={`mt-2 text-sm leading-6 text-slate-400 ${compact ? "line-clamp-2" : "line-clamp-3"}`}>{resource.description}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
          {resource.source && <span>{resource.source}</span>}
          {!!resource.durationMinutes && <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" className="size-3.5" />{resource.durationMinutes} min</span>}
          <span className={resource.externalAccess === "paid" ? "text-amber-300/90" : "text-slate-400"}>{resource.externalAccess === "paid" ? "External payment required" : "Free resource"}</span>
        </div>
        {resource.tags.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{resource.tags.map(tag => <Link key={tag} href={`/library?tag=${encodeURIComponent(tag)}`} className="rounded-md border border-white/[0.07] bg-white/[0.025] px-2 py-0.5 text-xs text-slate-400 hover:border-blue-400/30 hover:text-blue-300">{tag}</Link>)}</div>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
          <ResourceActions resourceId={resource.id} bookmarked={resource.bookmarked} completed={resource.completed} compact={compact} />
          <Button asChild variant="ghost" size="sm"><a href={resource.url} target="_blank" rel="noopener noreferrer">Open resource<ExternalLink aria-hidden="true" className="size-3.5" /><span className="sr-only"> (opens in a new tab)</span></a></Button>
        </div>
      </div>
    </div>
  </article>;
}
