import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookMarked,
  CalendarCheck,
  Clock3,
  ExternalLink,
  Globe,
  Info,
  MessageSquareQuote,
} from "lucide-react";
import { getResource } from "@/lib/queries";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResourceActions } from "@/components/resource-actions";
import { MotionReveal, MotionStagger } from "@/components/motion/primitives";

export default async function ResourceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const resource = await getResource(id);
  if (!resource) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-7">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-3.5" aria-hidden="true" />
        Resource library
      </Link>

      <MotionReveal immediate>
        <article className="glass-panel overflow-hidden rounded-2xl">
        <div className="border-b border-border bg-surface p-6 sm:p-8">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="capitalize">
              {resource.format}
            </Badge>
            <Badge variant="secondary" className="capitalize">
              {resource.level}
            </Badge>
            {resource.completed && <Badge variant="success">Completed</Badge>}
          </div>
          <h1 className="max-w-3xl text-2xl font-semibold leading-tight tracking-[-0.03em] text-foreground sm:text-4xl">
            {resource.title}
          </h1>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-muted-foreground">
            {resource.source && (
              <Link
                href={`/library?source=${encodeURIComponent(resource.source)}`}
                className="inline-flex items-center gap-2 font-medium text-foreground hover:text-primary"
              >
                <Globe className="size-4 text-primary" aria-hidden="true" />
                {resource.source}
              </Link>
            )}
            {!!resource.durationMinutes && (
              <span className="inline-flex items-center gap-2 font-mono text-xs">
                <Clock3 className="size-4" aria-hidden="true" />
                {resource.durationMinutes} minutes
              </span>
            )}
            <span className="inline-flex items-center gap-2 text-xs">
              <CalendarCheck className="size-4" aria-hidden="true" />
              {resource.lastCheckedAt ? `Checked ${formatDate(resource.lastCheckedAt)}` : "Check date not recorded"}
            </span>
          </div>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          {resource.personalNote && (
            <section aria-label="Author's overall take" className="rounded-xl border border-note-border bg-note-bg p-5">
              <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-note-accent">
                <MessageSquareQuote className="size-4" aria-hidden="true" />
                My overall experience with this source
              </div>
              <p className="whitespace-pre-wrap text-sm leading-7 text-note-foreground sm:text-[15px]">
                {resource.personalNote}
              </p>
            </section>
          )}

          <section>
            <h2 className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Why this resource
            </h2>
            <p className="max-w-[70ch] whitespace-pre-wrap text-base leading-7 text-foreground">
              {resource.description || "Open the original resource to explore this topic."}
            </p>
          </section>

          {resource.roadmapUsages.length > 0 && (
            <section aria-labelledby="where-used-heading" className="space-y-3">
              <div className="flex items-center gap-2">
                <BookMarked className="size-4 text-primary" aria-hidden="true" />
                <h2
                  id="where-used-heading"
                  className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
                >
                  Roadmap parts I learned from this source
                </h2>
              </div>
              <MotionStagger className="space-y-3">
                {resource.roadmapUsages.map(usage => (
                  <div
                    key={`${usage.roadmapId}-${usage.sectionId}`}
                    data-motion-item
                    className="rounded-xl border border-map-border bg-map-bg p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-map-accent">
                          {usage.roadmapTitle} · Part {String(usage.sectionNumber).padStart(2, "0")}
                        </p>
                        <h3 className="mt-1 text-base font-semibold text-foreground">{usage.sectionTitle}</h3>
                      </div>
                      <Link
                        href={`/roadmaps/${usage.roadmapSlug}#part-${usage.sectionId}`}
                        className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:text-primary"
                      >
                        Go to part
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                    {usage.learnedPart && (
                      <p className="mt-3 text-sm leading-6 text-foreground">
                        <span className="font-medium text-map-accent">Exact part learned: </span>
                        {usage.learnedPart}
                      </p>
                    )}
                    {usage.whyThisSource && (
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">
                        <span className="font-medium text-foreground">Why I used it here: </span>
                        {usage.whyThisSource}
                      </p>
                    )}
                  </div>
                ))}
              </MotionStagger>
            </section>
          )}

          {resource.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {resource.tags.map(tag => (
                <Link
                  key={tag}
                  href={`/library?tag=${encodeURIComponent(tag)}`}
                  className="rounded-md border border-border bg-surface px-3 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <div
            className={`flex gap-3 rounded-xl border p-4 text-sm leading-6 ${
              resource.externalAccess === "paid"
                ? "border-note-border bg-note-bg text-note-foreground"
                : "border-border bg-surface text-muted-foreground"
            }`}
          >
            <Info aria-hidden="true" className="mt-1 size-4 shrink-0" />
            <p>
              {resource.externalAccess === "paid"
                ? "This resource requires payment on the provider's website. Your AC membership covers the curated learning path, personal notes, and library; the provider sets its own access requirements."
                : "This resource is listed as free. It opens on the original provider's website, where access requirements may change."}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-5 border-t border-border pt-6">
            <ResourceActions resourceId={resource.id} bookmarked={resource.bookmarked} completed={resource.completed} />
            <Button asChild>
              <a href={resource.url} target="_blank" rel="noopener noreferrer">
                Open original resource
                <ExternalLink className="size-4" aria-hidden="true" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </div>
        </div>
        </article>
      </MotionReveal>

      <p className="text-center text-sm text-muted-foreground">Return here to mark it complete when you finish learning.</p>
    </div>
  );
}
