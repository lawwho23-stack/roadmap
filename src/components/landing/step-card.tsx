"use client";

import { useId, useState } from "react";
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  GraduationCap,
  PlayCircle,
  Sparkles,
} from "lucide-react";
import type { DifficultyLevel, LevelAccent, ResourceFormat, RoadmapStep } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatDuration } from "@/lib/utils";

type StepCardProps = {
  step: RoadmapStep;
  accent: LevelAccent;
  completed: boolean;
  bookmarked: boolean;
  isLast: boolean;
  lang: Language;
  t: UiCopy;
  onToggleComplete: (resourceId: string, levelIndex: number) => void;
  onToggleBookmark: (resourceId: string) => void;
};

const FORMAT_ICONS: Record<ResourceFormat, typeof PlayCircle> = {
  video: PlayCircle,
  documentation: FileText,
  course: GraduationCap,
  article: BookOpen,
  website: Globe,
};

const DIFFICULTY_STYLES: Record<DifficultyLevel, string> = {
  beginner: "border-mint/30 bg-mint-soft text-mint",
  intermediate: "border-indigo/30 bg-indigo-soft text-indigo",
  advanced: "border-violet/30 bg-violet-soft text-violet",
};

const ACCENT_STYLES: Record<
  LevelAccent,
  {
    nodeCompleted: string;
    nodeIdle: string;
    spineActive: string;
    stepBadge: string;
    callout: string;
    calloutLabel: string;
  }
> = {
  mint: {
    nodeCompleted:
      "border-mint bg-mint text-[#031812] shadow-[0_0_20px_rgba(52,211,153,0.45)]",
    nodeIdle:
      "border-border bg-card/90 text-muted-foreground hover:border-mint/60 hover:text-mint",
    spineActive: "from-mint/70 via-mint/35 to-border/40",
    stepBadge: "border-mint/30 bg-mint-soft text-mint",
    callout: "border-mint/20 bg-mint-soft/75",
    calloutLabel: "text-mint",
  },
  indigo: {
    nodeCompleted:
      "border-indigo bg-indigo text-white shadow-[0_0_20px_rgba(129,140,248,0.45)]",
    nodeIdle:
      "border-border bg-card/90 text-muted-foreground hover:border-indigo/60 hover:text-indigo",
    spineActive: "from-indigo/70 via-indigo/35 to-border/40",
    stepBadge: "border-indigo/30 bg-indigo-soft text-indigo",
    callout: "border-indigo/20 bg-indigo-soft/75",
    calloutLabel: "text-indigo",
  },
  violet: {
    nodeCompleted:
      "border-violet bg-violet text-white shadow-[0_0_20px_rgba(167,139,250,0.45)]",
    nodeIdle:
      "border-border bg-card/90 text-muted-foreground hover:border-violet/60 hover:text-violet",
    spineActive: "from-violet/70 via-violet/35 to-border/40",
    stepBadge: "border-violet/30 bg-violet-soft text-violet",
    callout: "border-violet/20 bg-violet-soft/75",
    calloutLabel: "text-violet",
  },
};

export function StepCard({
  step,
  accent,
  completed,
  bookmarked,
  isLast,
  lang,
  t,
  onToggleComplete,
  onToggleBookmark,
}: StepCardProps) {
  const [expanded, setExpanded] = useState(false);
  const notesPanelId = useId();
  const { resource } = step;
  const FormatIcon = FORMAT_ICONS[resource.format];
  const formatLabel = t.step.formats[resource.format];
  const difficultyClassName = DIFFICULTY_STYLES[resource.level];
  const difficultyLabel = t.step.difficulties[resource.level];
  const styles = ACCENT_STYLES[accent];
  const levelIndex = step.levelNumber - 1;

  return (
    <div className="relative flex gap-3.5 sm:gap-5">
      {/* Vertical Illuminated Progress Spine */}
      <div className="relative flex shrink-0 flex-col items-center pt-1">
        <button
          type="button"
          onClick={() => onToggleComplete(resource.id, levelIndex)}
          aria-pressed={completed}
          aria-label={
            completed
              ? `Mark step ${step.stepCode} (${resource.title}) as incomplete`
              : `Mark step ${step.stepCode} (${resource.title}) as complete`
          }
          title={completed ? "Completed — click to undo" : "Mark step complete"}
          className={cn(
            "relative z-10 flex size-9 items-center justify-center rounded-full border-2 font-mono text-xs font-semibold transition-all duration-200 sm:size-10",
            completed ? styles.nodeCompleted : styles.nodeIdle,
          )}
        >
          {completed ? (
            <Check className="size-4 stroke-[2.6]" aria-hidden="true" />
          ) : (
            <span>{step.stepCode}</span>
          )}
        </button>

        {!isLast && (
          <div
            aria-hidden="true"
            className={cn(
              "mt-2 w-[2px] flex-1 rounded-full bg-gradient-to-b transition-colors duration-300",
              completed ? styles.spineActive : "from-border via-border/60 to-border/25",
            )}
          />
        )}
      </div>

      {/* Step Content Card */}
      <article
        className={cn(
          "dimension-glass group relative mb-5 flex-1 rounded-2xl p-5 transition-all duration-200 sm:p-6",
          completed
            ? "border-mint/30 ring-1 ring-mint/15"
            : "hover:border-foreground/18",
          isLast && "mb-0",
        )}
      >
        {/* Top Meta Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-[0.04em]",
              styles.stepBadge,
            )}
          >
            {t.step.stepPrefix} {step.stepCode}
          </span>

          <Badge variant="outline" className="gap-1.5 bg-background/50">
            <FormatIcon className="size-3" aria-hidden="true" />
            {formatLabel}
          </Badge>

          <span
            className={cn(
              "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium",
              difficultyClassName,
            )}
          >
            {difficultyLabel}
          </span>

          <Badge variant="outline" className="gap-1 bg-background/50">
            <Clock className="size-3" aria-hidden="true" />
            {formatDuration(resource.durationMinutes)}
          </Badge>

          <Badge variant="success" className="uppercase tracking-[0.04em]">
            {resource.externalAccess === "free" ? t.step.free : "Paid"}
          </Badge>

          {completed && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-success-border bg-success-bg px-2.5 py-0.5 font-mono text-[11px] font-medium text-success-foreground">
              <Check className="size-3" aria-hidden="true" />
              {t.step.completed}
            </span>
          )}
        </div>

        {/* Title & Source */}
        <div className="mt-3.5">
          <h3 className="text-lg font-medium leading-snug tracking-[-0.02em] text-foreground sm:text-[19px]">
            <a
              href={resource.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-baseline gap-1.5 transition-colors hover:text-primary"
            >
              <span>{resource.title}</span>
              <ArrowUpRight
                className="inline size-4 shrink-0 translate-y-0.5 text-muted-foreground transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </a>
          </h3>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{resource.source}</p>
        </div>

        {/* What You'll Learn Callout */}
        <div className={cn("mt-4 rounded-xl border px-3.5 py-3", styles.callout)}>
          <p
            className={cn(
              "flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em]",
              styles.calloutLabel,
              lang === "my" && "leading-[1.75]",
            )}
          >
            <Sparkles className="size-3" aria-hidden="true" />
            {t.step.whatYouLearn}
          </p>
          <p className={cn("mt-1 text-sm leading-relaxed text-foreground/90", lang === "my" && "leading-[1.75]")}>
            {step.learnedPart}
          </p>
        </div>

        {/* Expandable Author's Note & Why This Source */}
        <div className="mt-3.5">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={notesPanelId}
            onClick={() => setExpanded(prev => !prev)}
            className="flex w-full items-center justify-between gap-2 rounded-xl border border-border/80 bg-background/40 px-3.5 py-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            <span className={cn("flex items-center gap-2", lang === "my" && "leading-[1.75]")}>
              <BookOpen className="size-3.5 shrink-0 text-indigo" aria-hidden="true" />
              {t.step.authorNoteToggle}
            </span>
            <ChevronDown
              className={cn(
                "size-4 shrink-0 transition-transform duration-200",
                expanded && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>

          {expanded && (
            <div
              id={notesPanelId}
              className="mt-2.5 space-y-3 rounded-xl border border-note-border bg-note-bg p-4 text-sm"
            >
              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-note-accent">
                  {t.step.personalNoteHeading}
                </p>
                <p className={cn("mt-1 leading-relaxed text-note-foreground", lang === "my" && "leading-[1.75]")}>
                  {resource.personalNote}
                </p>
              </div>

              <div className="h-px bg-note-border/70" aria-hidden="true" />

              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-note-accent">
                  {t.step.whyThisSourceHeading}
                </p>
                <p className={cn("mt-1 leading-relaxed text-note-foreground", lang === "my" && "leading-[1.75]")}>
                  {step.whyThisSource}
                </p>
              </div>

              <div className="h-px bg-note-border/70" aria-hidden="true" />

              <div>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  {t.step.overviewHeading}
                </p>
                <p className={cn("mt-1 text-[13px] leading-relaxed text-muted-foreground", lang === "my" && "leading-[1.75]")}>
                  {resource.description}
                </p>
              </div>

              {resource.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {resource.tags.map(tag => (
                    <span
                      key={tag}
                      className="rounded-md border border-border bg-background/60 px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Row */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="default" className="rounded-full px-4">
              <a href={resource.url} target="_blank" rel="noopener noreferrer">
                {t.step.openResource}
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </Button>

            <Button
              type="button"
              size="sm"
              variant={bookmarked ? "secondary" : "outline"}
              onClick={() => onToggleBookmark(resource.id)}
              aria-pressed={bookmarked}
              className={cn(
                "rounded-full px-3.5",
                bookmarked && "border-indigo/35 bg-indigo-soft text-indigo hover:bg-indigo-soft/80",
              )}
            >
              {bookmarked ? (
                <>
                  <BookmarkCheck className="size-3.5" aria-hidden="true" />
                  {t.step.saved}
                </>
              ) : (
                <>
                  <Bookmark className="size-3.5" aria-hidden="true" />
                  {t.step.save}
                </>
              )}
            </Button>
          </div>

          <button
            type="button"
            onClick={() => onToggleComplete(resource.id, levelIndex)}
            aria-pressed={completed}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium transition-colors",
              completed
                ? "border-success-border bg-success-bg text-success-foreground hover:opacity-85"
                : "border-border bg-background/40 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
            )}
          >
            <Check className="size-3" aria-hidden="true" />
            {completed ? t.step.completed : t.step.markComplete}
          </button>
        </div>
      </article>
    </div>
  );
}
