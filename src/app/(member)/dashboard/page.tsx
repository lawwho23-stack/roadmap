import Link from "next/link";
import { ArrowRight, Bookmark, BookOpen, CheckCheck, Compass, Library, Route } from "lucide-react";
import { getDashboard } from "@/lib/queries";
import { getMemberContext } from "@/lib/access";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ResourceCard } from "@/components/resource-card";
import { MotionCounter, MotionProgressBar, MotionStagger } from "@/components/motion/primitives";
import type { RoadmapView } from "@/lib/types";

function RoadmapProgress({ roadmap }: { roadmap: RoadmapView }) {
  const required = roadmap.requiredCount;
  const percentage = required ? Math.min(100, Math.round((roadmap.completedCount / required) * 100)) : 0;

  return (
    <Link
      href={`/roadmaps/${roadmap.slug}`}
      data-motion-item
      className="glass-panel group flex flex-col rounded-xl p-6 transition-colors hover:border-indigo/35"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex size-10 items-center justify-center rounded-lg border border-indigo/25 bg-indigo-soft text-indigo">
          <Route className="size-4" aria-hidden="true" />
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          {roadmap.sectionCount} {roadmap.sectionCount === 1 ? "part" : "parts"} · {roadmap.resourceCount}{" "}
          {roadmap.resourceCount === 1 ? "source" : "sources"}
        </span>
      </div>

      <h3 className="text-lg font-semibold tracking-tight text-foreground transition-colors group-hover:text-primary">
        {roadmap.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{roadmap.description}</p>

      {roadmap.sourceNames.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {roadmap.sourceNames.slice(0, 4).map(source => (
            <span
              key={source}
              className="rounded-md border border-map-border bg-map-bg px-2 py-0.5 font-mono text-[11px] text-map-accent"
            >
              {source}
            </span>
          ))}
          {roadmap.sourceNames.length > 4 && (
            <span className="rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
              +{roadmap.sourceNames.length - 4} more
            </span>
          )}
        </div>
      )}

      <div className="mt-auto pt-6">
        <div className="flex items-center justify-between text-xs">
          <span className="text-muted-foreground">
            {roadmap.completedCount} of {required} required complete
          </span>
          <span className="font-mono font-semibold tabular-nums text-foreground">{percentage}%</span>
        </div>
        <MotionProgressBar percentage={percentage} label={`${roadmap.title} completion`} className="mt-2" />
      </div>
    </Link>
  );
}

export default async function DashboardPage() {
  const [dashboard, context] = await Promise.all([getDashboard(), getMemberContext()]);
  const firstName = context.user.name?.trim().split(/\s+/)[0] || "there";
  const stats = [
    { label: "Learning paths", value: dashboard.roadmaps.length, Icon: Route },
    { label: "Resources completed", value: dashboard.completedCount, Icon: CheckCheck },
    { label: "Saved resources", value: dashboard.bookmarkCount, Icon: Bookmark },
  ];

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="YOUR WORKSPACE"
        title={`Welcome back, ${firstName}.`}
        description="Follow the Agentic Coding roadmap in order, read my notes for each part, and jump straight to the exact sources."
      >
        <Button asChild variant="outline">
          <Link href="/library">
            <Library className="size-4" aria-hidden="true" />
            Browse library
          </Link>
        </Button>
      </PageHeader>

      <MotionStagger immediate className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon }) => (
          <div key={label} data-motion-item className="glass-panel rounded-xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
              <Icon className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="text-3xl font-semibold tracking-tight text-foreground">
              <MotionCounter value={value} />
            </p>
          </div>
        ))}
      </MotionStagger>

      <section aria-labelledby="learning-paths">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="learning-paths" className="text-lg font-semibold tracking-tight text-foreground">
              Your learning paths
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every part includes personal experience notes and mapped sources.
            </p>
          </div>
          <Link href="/roadmaps" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            View all roadmaps
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {dashboard.roadmaps.length ? (
          <MotionStagger className="grid gap-4 xl:grid-cols-2">
            {dashboard.roadmaps.slice(0, 4).map(roadmap => (
              <RoadmapProgress key={roadmap.id} roadmap={roadmap} />
            ))}
          </MotionStagger>
        ) : (
          <EmptyState
            icon={Compass}
            title="Your learning paths are on the way"
            description="Published roadmaps will appear here when your curator adds them."
          >
            <Button asChild variant="outline">
              <Link href="/library">Explore the library</Link>
            </Button>
          </EmptyState>
        )}
      </section>

      <section aria-labelledby="latest-resources">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="latest-resources" className="text-lg font-semibold tracking-tight text-foreground">
              Recently added sources
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">Curated articles, docs, and videos in your library.</p>
          </div>
          <Link href="/library" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
            Open library
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {dashboard.recentResources.length ? (
          <MotionStagger className="space-y-3">
            {dashboard.recentResources.map(resource => (
              <ResourceCard key={resource.id} resource={resource} compact />
            ))}
          </MotionStagger>
        ) : (
          <EmptyState
            icon={BookOpen}
            title="A thoughtful library starts here"
            description="Your curator is preparing the first collection. New resources will appear here."
          />
        )}
      </section>
    </div>
  );
}
