import Link from "next/link";
import { Layers3, Route } from "lucide-react";
import { getRoadmaps } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default async function RoadmapsPage() {
  const roadmaps = await getRoadmaps();
  return <div className="space-y-8"><PageHeader eyebrow="STRUCTURED LEARNING" title="Find your next direction." description="Curated learning paths that connect the right resources in the right order." />
    {roadmaps.length ? <div className="grid gap-5 lg:grid-cols-2">{roadmaps.map(roadmap => {
      const required = roadmap.requiredCount;
      const percentage = required ? Math.min(100, Math.round(roadmap.completedCount / required * 100)) : 0;
      return <Link key={roadmap.id} href={`/roadmaps/${roadmap.slug}`} className="group flex flex-col rounded-xl border border-white/10 bg-white/[0.025] p-6 transition-colors hover:border-blue-400/35 hover:bg-white/[0.04] sm:p-7"><div className="mb-6 flex items-start justify-between"><div className="flex size-12 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-400/10"><Route className="size-5 text-blue-300" aria-hidden="true" /></div><span className="rounded-md border border-white/10 px-2 py-1 text-xs text-slate-400">{percentage ? `${percentage}% complete` : "Ready to start"}</span></div><h2 className="text-xl font-semibold text-slate-100 group-hover:text-blue-300">{roadmap.title}</h2><p className="mt-3 flex-1 text-sm leading-6 text-slate-400">{roadmap.description}</p><div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-400"><span className="inline-flex items-center gap-1.5"><Layers3 className="size-4" aria-hidden="true" />{roadmap.sectionCount} sections</span><span>{roadmap.resourceCount} resources</span></div><div role="progressbar" aria-label={`${roadmap.title} progress`} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-blue-400" style={{ width: `${percentage}%` }} /></div><p className="mt-2 text-xs text-slate-500">{roadmap.completedCount} of {required} required resources completed</p></Link>;
    })}</div> : <EmptyState icon={Route} title="Your first roadmap is being prepared" description="When your curator publishes a learning path, you can explore its sections and start learning here." />}
  </div>;
}
