import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookMarked,
  BookOpen,
  Check,
  ChevronDown,
  Clock3,
  Hammer,
  Layers3,
  MessageSquareQuote,
} from "lucide-react";
import { getRoadmap } from "@/lib/queries";
import { PageHeader } from "@/components/ui/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { ResourceCard } from "@/components/resource-card";
import { RoadmapHandbookMotion, RoadmapScrollSpyToc } from "@/components/motion/roadmap-motion";

export default async function RoadmapPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const roadmap = await getRoadmap(slug);
  if (!roadmap) notFound();

  const totalRequired = roadmap.requiredCount;
  const overallPercent = totalRequired ? Math.min(100, Math.round((roadmap.completedCount / totalRequired) * 100)) : 0;

  const tocItems = roadmap.sections.map((section, index) => ({
    id: section.id,
    title: section.title,
    partNumber: String(index + 1).padStart(2, "0"),
    completedCount: section.completedCount,
    requiredCount: section.requiredCount,
    complete: section.requiredCount > 0 && section.completedCount >= section.requiredCount,
  }));

  return (
    <RoadmapHandbookMotion>
      <div className="space-y-8">
        <Link
          href="/roadmaps"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          All roadmaps
        </Link>

        <div className="grid gap-10 xl:grid-cols-[minmax(0,1fr)_272px] xl:items-start">
          <div className="min-w-0 space-y-8">
            <PageHeader eyebrow="AGENTIC CODING HANDBOOK" title={roadmap.title} description={roadmap.description} />

            {roadmap.authorIntro && (
              <section
                data-handbook-intro
                aria-label="Author's introduction"
                className="rounded-xl border border-note-border bg-note-bg p-5 sm:p-6"
              >
                <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-note-accent">
                  <MessageSquareQuote className="size-4" aria-hidden="true" />
                  How I walked this roadmap
                </div>
                <p className="max-w-[70ch] whitespace-pre-wrap text-sm leading-7 text-note-foreground sm:text-[15px]">
                  {roadmap.authorIntro}
                </p>
              </section>
            )}

            <div className="glass-panel rounded-xl p-5">
              <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Layers3 className="size-4 text-primary" aria-hidden="true" />
                    {roadmap.sections.length} {roadmap.sections.length === 1 ? "part" : "parts"}
                  </span>
                  <span aria-hidden="true" className="text-border">
                    /
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <BookMarked className="size-4 text-primary" aria-hidden="true" />
                    {roadmap.uniqueResourceCount} mapped {roadmap.uniqueResourceCount === 1 ? "source" : "sources"}
                  </span>
                </div>
                <span className="font-mono text-xs text-muted-foreground">
                  {roadmap.completedCount}/{totalRequired} required · {overallPercent}%
                </span>
              </div>

              {roadmap.uniqueSources.length > 0 && (
                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-4">
                  <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Sources covered:
                  </span>
                  {roadmap.uniqueSources.map(source => (
                    <Link
                      key={source}
                      href={`/library?source=${encodeURIComponent(source)}`}
                      className="rounded-md border border-map-border bg-map-bg px-2 py-0.5 font-mono text-[11px] font-medium text-map-accent transition-opacity hover:opacity-80"
                    >
                      {source}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {roadmap.sections.length ? (
              <div className="space-y-6">
                {roadmap.sections.map((section, index) => {
                  const complete = section.requiredCount > 0 && section.completedCount >= section.requiredCount;
                  const partNumber = String(index + 1).padStart(2, "0");

                  return (
                    <details
                      id={`part-${section.id}`}
                      key={section.id}
                      data-roadmap-part
                      open={index === 0 || !complete}
                      className="glass-panel group/section scroll-mt-24 overflow-hidden rounded-xl"
                    >
                      <summary className="flex cursor-pointer list-none items-start gap-4 p-5 outline-none transition-colors hover:bg-accent/40 sm:p-6 [&::-webkit-details-marker]:hidden">
                        <span
                          className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold ${
                            complete
                              ? "border-success-border bg-success-bg text-success-foreground"
                              : "border-indigo/25 bg-indigo-soft text-indigo"
                          }`}
                        >
                          {complete ? <Check className="size-4" aria-hidden="true" /> : partNumber}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                              Part {partNumber}
                            </span>
                            {section.estimatedTime && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                                <Clock3 className="size-3" aria-hidden="true" />
                                {section.estimatedTime}
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block text-xl font-semibold tracking-tight text-foreground">
                            {section.title}
                          </span>
                          <span className="mt-1 block font-mono text-xs text-muted-foreground">
                            {section.resources.length} mapped {section.resources.length === 1 ? "source" : "sources"} ·{" "}
                            {section.completedCount}/{section.requiredCount} required completed
                          </span>
                        </span>
                        <ChevronDown
                          className="mt-2 size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-open/section:rotate-180"
                          aria-hidden="true"
                        />
                      </summary>

                      <div className="space-y-6 border-t border-border px-5 pt-5 pb-6 sm:px-6">
                        {section.description && (
                          <p className="max-w-[70ch] whitespace-pre-wrap text-sm leading-7 text-muted-foreground sm:text-[15px]">
                            {section.description}
                          </p>
                        )}

                        {section.experienceNote && (
                          <div className="rounded-xl border border-note-border bg-note-bg p-4 sm:p-5">
                            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-note-accent">
                              <MessageSquareQuote className="size-4" aria-hidden="true" />
                              My experience · what clicked &amp; traps to avoid
                            </div>
                            <p className="max-w-[70ch] whitespace-pre-wrap text-sm leading-7 text-note-foreground">
                              {section.experienceNote}
                            </p>
                          </div>
                        )}

                        {section.whatIBuilt && (
                          <div className="flex items-start gap-3 rounded-xl border border-border bg-surface/70 p-4 text-sm">
                            <Hammer className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                            <div>
                              <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                What I built / practiced to lock this in
                              </p>
                              <p className="mt-1 leading-6 text-foreground">{section.whatIBuilt}</p>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Where I learned this part
                            </h3>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {section.resources.length} {section.resources.length === 1 ? "source" : "sources"}
                            </span>
                          </div>
                          {section.resources.length ? (
                            <div className="space-y-3">
                              {section.resources.map(resource => (
                                <ResourceCard key={resource.id} resource={resource} />
                              ))}
                            </div>
                          ) : (
                            <p className="rounded-lg border border-dashed border-border bg-surface p-6 text-sm text-muted-foreground">
                              Sources for this part are being mapped.
                            </p>
                          )}
                        </div>
                      </div>
                    </details>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="Parts are being prepared"
                description="The roadmap parts, experience notes, and mapped sources will appear here when published."
              />
            )}
          </div>

          {tocItems.length > 0 && (
            <RoadmapScrollSpyToc roadmapTitle={roadmap.title} overallPercent={overallPercent} items={tocItems} />
          )}
        </div>
      </div>
    </RoadmapHandbookMotion>
  );
}
