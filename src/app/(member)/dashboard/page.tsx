import Link from "next/link";
import { Bookmark, BookOpen, CheckCheck, Compass, Library, Route } from "lucide-react";
import { getDashboard } from "@/lib/queries";
import { getMemberContext } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ResourceCard } from "@/components/resource-card";
import type { RoadmapView } from "@/lib/types";

function RoadmapProgress({ roadmap }: { roadmap: RoadmapView }) {
  const required = roadmap.requiredCount;
  const percentage = required ? Math.min(100, Math.round(roadmap.completedCount / required * 100)) : 0;
  return <Link href={`/roadmaps/${roadmap.slug}`} className="group rounded-xl border border-white/10 bg-white/[0.025] p-6 transition-colors hover:border-blue-400/30 hover:bg-white/[0.04]">
    <div className="mb-5 flex items-center justify-between"><div className="flex size-10 items-center justify-center rounded-lg border border-blue-400/20 bg-blue-400/10 text-blue-300"><Route className="size-5" aria-hidden="true" /></div><span className="text-sm text-slate-400">{roadmap.sectionCount} {roadmap.sectionCount === 1 ? "section" : "sections"}</span></div>
    <h3 className="font-semibold text-slate-100 group-hover:text-blue-300">{roadmap.title}</h3><p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-400">{roadmap.description}</p>
    <div className="mt-6 flex items-center justify-between text-sm"><span className="text-slate-400">{roadmap.completedCount} of {required} required complete</span><span className="font-medium text-slate-200">{percentage}%</span></div>
    <div role="progressbar" aria-label={`${roadmap.title} completion`} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/[0.06]"><div className="h-full rounded-full bg-blue-400" style={{ width: `${percentage}%` }} /></div>
  </Link>;
}

export default async function DashboardPage() {
  const [dashboard, context] = await Promise.all([getDashboard(), getMemberContext()]);
  const firstName = context.user.name?.trim().split(/\s+/)[0] || "there";
  const stats = [{ label: "Learning paths", value: dashboard.roadmaps.length, Icon: Route }, { label: "Resources completed", value: dashboard.completedCount, Icon: CheckCheck }, { label: "Saved resources", value: dashboard.bookmarkCount, Icon: Bookmark }];
  return <div className="space-y-9">
    <PageHeader eyebrow="YOUR WORKSPACE" title={`Welcome back, ${firstName}.`} description="A clear next step for everything you want to build."><Button asChild variant="outline"><Link href="/library"><Library className="size-4" aria-hidden="true" />Browse library</Link></Button></PageHeader>
    <div className="grid gap-4 sm:grid-cols-3">{stats.map(({ label, value, Icon }) => <div key={label} className="rounded-xl border border-white/10 bg-white/[0.025] p-5"><div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-400">{label}</p><Icon className="size-4 text-slate-500" aria-hidden="true" /></div><p className="text-3xl font-semibold tracking-tight text-slate-100">{value}</p></div>)}</div>
    <section aria-labelledby="learning-paths"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 id="learning-paths" className="text-lg font-semibold text-slate-100">Your learning paths</h2><p className="mt-1 text-sm text-slate-400">Follow the sequence or pick up where you left off.</p></div><Link href="/roadmaps" className="text-sm font-medium text-blue-300 hover:text-blue-200">View all roadmaps</Link></div>
      {dashboard.roadmaps.length ? <div className="grid gap-4 xl:grid-cols-2">{dashboard.roadmaps.slice(0, 4).map(roadmap => <RoadmapProgress key={roadmap.id} roadmap={roadmap} />)}</div> : <EmptyState icon={Compass} title="Your learning paths are on the way" description="Published roadmaps will appear here when your curator adds them."><Button asChild variant="outline"><Link href="/library">Explore the library</Link></Button></EmptyState>}
    </section>
    <section aria-labelledby="latest-resources"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 id="latest-resources" className="text-lg font-semibold text-slate-100">Recently added</h2><p className="mt-1 text-sm text-slate-400">Fresh resources selected for your learning journey.</p></div><Link href="/library" className="text-sm font-medium text-blue-300 hover:text-blue-200">Open library</Link></div>
      {dashboard.recentResources.length ? <div className="space-y-3">{dashboard.recentResources.map(resource => <ResourceCard key={resource.id} resource={resource} compact />)}</div> : <EmptyState icon={BookOpen} title="A thoughtful library starts here" description="Your curator is preparing the first collection. New resources will appear here." />}
    </section>
  </div>;
}
