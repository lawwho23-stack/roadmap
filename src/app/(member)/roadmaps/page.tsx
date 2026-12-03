import Link from "next/link";
import { ArrowRight, BookMarked, Layers3, Route } from "lucide-react";
import { getRoadmaps } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { MotionProgressBar, MotionStagger } from "@/components/motion/primitives";

export default async function RoadmapsPage() {
  const roadmaps = await getRoadmaps();
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="STRUCTURED LEARNING"
        title="Find your next direction."
        description="Field-tested Agentic Coding paths connecting every part with personal experience notes and exact learning sources."
      />
      {roadmaps.length ? (
        <MotionStagger immediate className="grid gap-5 lg:grid-cols-2">
          {roadmaps.map(roadmap => {
            const required = roadmap.requiredCount;
            const percentage = required ? Math.min(100, Math.round((roadmap.completedCount / required) * 100)) : 0;
            return (
              <Link
                key={roadmap.id}
                href={`/roadmaps/${roadmap.slug}`}
                data-motion-item
                className="glass-panel group flex flex-col rounded-xl p-6 transition-colors hover:border-indigo/35 sm:p-7"
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div className="flex size-11 items-center justify-center rounded-xl border border-indigo/25 bg-indigo-soft text-indigo">
                    <Route className="size-5" aria-hidden="true" />
                  </div>
                  <span className="rounded-md border border-border bg-surface px-2.5 py-1 font-mono text-xs text-muted-foreground">
                    {percentage ? `${percentage}% complete` : "Ready to start"}
                  </span>
                </div>

                <h2 className="text-xl font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
                  {roadmap.title}
                </h2>
                <p className="mt-2.5 text-sm leading-6 text-muted-foreground">{roadmap.description}</p>

                {roadmap.authorIntro && (
                  <p className="mt-4 line-clamp-2 rounded-lg border border-note-border bg-note-bg px-3.5 py-2.5 text-xs leading-5 text-note-foreground">
                    <span className="font-semibold text-note-accent">Author note: </span>
                    {roadmap.authorIntro}
                  </p>
                )}

                {roadmap.sourceNames.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {roadmap.sourceNames.slice(0, 5).map(src => (
                      <span
                        key={src}
                        className="rounded-md border border-map-border bg-map-bg px-2 py-0.5 font-mono text-[11px] text-map-accent"
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-4">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers3 className="size-3.5" aria-hidden="true" />
                        {roadmap.sectionCount} {roadmap.sectionCount === 1 ? "part" : "parts"}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <BookMarked className="size-3.5" aria-hidden="true" />
                        {roadmap.resourceCount} {roadmap.resourceCount === 1 ? "source" : "sources"}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium text-primary">
                      Open guide
                      <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                  <MotionProgressBar percentage={percentage} label={`${roadmap.title} progress`} className="mt-4" />
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {roadmap.completedCount} of {required} required sources completed
                  </p>
                </div>
              </Link>
            );
          })}
        </MotionStagger>
      ) : (
        <EmptyState
          icon={Route}
          title="Your first roadmap is being prepared"
          description="When your curator publishes a learning path, you can explore its parts, experience notes, and mapped sources here."
        />
      )}
    </div>
  );
}
