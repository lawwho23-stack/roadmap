import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Check, ChevronDown, Layers3 } from "lucide-react";
import { getRoadmap } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ResourceCard } from "@/components/resource-card";

export default async function RoadmapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const roadmap = await getRoadmap(slug);
  if (!roadmap) notFound();
  return <div className="space-y-7"><Link href="/roadmaps" className="inline-flex rounded-sm text-sm text-slate-400 hover:text-blue-300">All roadmaps</Link><PageHeader eyebrow="LEARNING ROADMAP" title={roadmap.title} description={roadmap.description} />
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-white/10 bg-white/[0.025] px-5 py-4 text-sm text-slate-400"><span className="inline-flex items-center gap-2"><Layers3 className="size-4" aria-hidden="true" />{roadmap.sections.length} sections</span><span className="text-slate-600" aria-hidden="true">/</span><span>Follow the recommended order, or jump to what you need.</span></div>
    {roadmap.sections.length ? <div className="space-y-4">{roadmap.sections.map((section, index) => {
      const complete = section.requiredCount > 0 && section.completedCount >= section.requiredCount;
      return <details key={section.id} open={index === 0} className="group/section rounded-xl border border-white/10 bg-white/[0.015] open:bg-white/[0.025]"><summary className="flex cursor-pointer list-none items-center gap-4 rounded-xl p-5 outline-none focus-visible:ring-2 focus-visible:ring-blue-400 sm:p-6 [&::-webkit-details-marker]:hidden"><span className={`flex size-9 shrink-0 items-center justify-center rounded-full border text-sm font-medium ${complete ? "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" : "border-white/10 bg-white/[0.04] text-slate-300"}`}>{complete ? <Check className="size-4" aria-hidden="true" /> : <span>{index + 1}</span>}</span><span className="min-w-0 flex-1"><span className="block text-base font-semibold text-slate-100">{section.title}</span><span className="mt-1 block text-sm text-slate-400">{section.resources.length} resources · {section.completedCount}/{section.requiredCount} required completed</span></span><ChevronDown className="size-4 shrink-0 text-slate-500 transition-transform group-open/section:rotate-180" aria-hidden="true" /></summary><div className="border-t border-white/[0.06] px-4 pb-4 pt-5 sm:px-6 sm:pb-6">{section.description && <p className="mb-5 whitespace-pre-wrap text-sm leading-6 text-slate-400">{section.description}</p>}{section.resources.length ? <div className="space-y-3">{section.resources.map(resource => <ResourceCard key={resource.id} resource={resource} />)}</div> : <p className="rounded-lg border border-dashed border-white/10 p-6 text-sm text-slate-400">Resources for this section are being prepared.</p>}</div></details>;
    })}</div> : <EmptyState icon={BookOpen} title="Sections are being prepared" description="The resources for this roadmap will appear here when they are published." />}
  </div>;
}
