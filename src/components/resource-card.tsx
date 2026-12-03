import Link from "next/link";
import { BookMarked, BookOpen, Clock3, ExternalLink, FileText, Globe, GraduationCap, MessageSquareQuote, Play } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ResourceActions } from "@/components/resource-actions";
import type { ResourceView } from "@/lib/types";

const formatIcons = {
  video: Play,
  article: FileText,
  documentation: BookOpen,
  course: GraduationCap,
  website: Globe,
};

export function ResourceCard({ resource, compact = false }: { resource: ResourceView; compact?: boolean }) {
  const Icon = formatIcons[resource.format] || Globe;
  const hasPartMapping = Boolean(resource.learnedPart || resource.whyThisSource);

  return (
    <article
      data-motion-item
      className="glass-panel group rounded-xl p-5 transition-colors hover:border-indigo/30 sm:p-6"
    >
      <div className="flex gap-4">
        <div className="hidden size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-primary sm:flex">
          <Icon aria-hidden="true" className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            {resource.source && (
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground">
                {resource.source}
              </span>
            )}
            {resource.source && (
              <span aria-hidden="true" className="text-border">
                /
              </span>
            )}
            <span className="capitalize">{resource.format}</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span className="capitalize">{resource.level}</span>
            {resource.required !== undefined && (
              <Badge variant={resource.required ? "default" : "outline"}>{resource.required ? "Required" : "Optional"}</Badge>
            )}
            {resource.completed && <Badge variant="success">Completed</Badge>}
          </div>

          <h3 className="text-base font-semibold leading-snug tracking-tight text-foreground sm:text-lg">
            <Link className="rounded-sm transition-colors hover:text-primary" href={`/library/${resource.id}`}>
              {resource.title}
            </Link>
          </h3>

          {hasPartMapping && (
            <div className="mt-3.5 rounded-lg border border-map-border bg-map-bg p-3.5 text-sm">
              {resource.learnedPart && (
                <div className="flex items-start gap-2.5">
                  <BookMarked className="mt-0.5 size-4 shrink-0 text-map-accent" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-map-accent">
                      Exact part learned here
                    </span>
                    <p className="mt-0.5 font-medium leading-snug text-foreground">{resource.learnedPart}</p>
                  </div>
                </div>
              )}
              {resource.whyThisSource && (
                <p
                  className={`text-sm leading-6 text-muted-foreground ${
                    resource.learnedPart ? "mt-2.5 border-t border-map-border pt-2.5" : ""
                  }`}
                >
                  <span className="font-medium text-foreground">Why this source: </span>
                  {resource.whyThisSource}
                </p>
              )}
            </div>
          )}

          {!hasPartMapping && resource.personalNote && (
            <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-note-border bg-note-bg px-3.5 py-2.5 text-sm">
              <MessageSquareQuote className="mt-0.5 size-4 shrink-0 text-note-accent" aria-hidden="true" />
              <p className={`leading-6 text-note-foreground ${compact ? "line-clamp-2" : "line-clamp-3"}`}>
                <span className="font-medium text-note-accent">My note: </span>
                {resource.personalNote}
              </p>
            </div>
          )}

          {resource.description && (
            <p className={`mt-3 text-sm leading-6 text-muted-foreground ${compact ? "line-clamp-2" : "line-clamp-3"}`}>
              {resource.description}
            </p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
            {!!resource.durationMinutes && (
              <span className="inline-flex items-center gap-1.5 font-mono">
                <Clock3 aria-hidden="true" className="size-3.5" />
                {resource.durationMinutes} min
              </span>
            )}
            <span className={resource.externalAccess === "paid" ? "font-medium text-note-accent" : "text-muted-foreground"}>
              {resource.externalAccess === "paid" ? "External payment required" : "Free resource"}
            </span>
          </div>

          {resource.tags.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {resource.tags.map(tag => (
                <Link
                  key={tag}
                  href={`/library?tag=${encodeURIComponent(tag)}`}
                  className="rounded-md border border-border bg-surface/70 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <ResourceActions resourceId={resource.id} bookmarked={resource.bookmarked} completed={resource.completed} compact={compact} />
            <Button asChild variant="ghost" size="sm">
              <a href={resource.url} target="_blank" rel="noopener noreferrer">
                Open resource
                <ExternalLink aria-hidden="true" className="size-3.5" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
