"use client";

import { useEffect, useId, useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
import { burstParticles, flashClass, popElement } from "@/components/motion/interactions";
import { gsap } from "@/components/motion/gsap-register";
import { cn, formatDuration } from "@/lib/utils";

type StepRowProps = {
  step: RoadmapStep;
  accent: LevelAccent;
  completed: boolean;
  bookmarked: boolean;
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

const ACCENT_COLOR: Record<LevelAccent, string> = {
  mint: "var(--mint)",
  indigo: "var(--indigo)",
  violet: "var(--violet)",
};

const ACCENT_STYLES: Record<LevelAccent, { nodeCompleted: string; nodeIdle: string; callout: string; calloutLabel: string }> = {
  mint: {
    nodeCompleted:
      "border-mint bg-mint text-[var(--node-ink)] shadow-[0_0_18px_color-mix(in_srgb,var(--mint)_45%,transparent)]",
    nodeIdle: "border-border bg-card/90 text-muted-foreground hover:border-mint/60 hover:text-mint",
    callout: "border-mint/20 bg-mint-soft/75",
    calloutLabel: "text-mint",
  },
  indigo: {
    nodeCompleted:
      "border-indigo bg-indigo text-[var(--node-ink)] shadow-[0_0_18px_color-mix(in_srgb,var(--indigo)_45%,transparent)]",
    nodeIdle: "border-border bg-card/90 text-muted-foreground hover:border-indigo/60 hover:text-indigo",
    callout: "border-indigo/20 bg-indigo-soft/75",
    calloutLabel: "text-indigo",
  },
  violet: {
    nodeCompleted:
      "border-violet bg-violet text-[var(--node-ink)] shadow-[0_0_18px_color-mix(in_srgb,var(--violet)_45%,transparent)]",
    nodeIdle: "border-border bg-card/90 text-muted-foreground hover:border-violet/60 hover:text-violet",
    callout: "border-violet/20 bg-violet-soft/75",
    calloutLabel: "text-violet",
  },
};

export function StepRow({
  step,
  accent,
  completed,
  bookmarked,
  lang,
  t,
  onToggleComplete,
  onToggleBookmark,
}: StepRowProps) {
  const [expanded, setExpanded] = useState(false);
  const panelId = useId();
  const { resource } = step;
  const FormatIcon = FORMAT_ICONS[resource.format];
  const styles = ACCENT_STYLES[accent];
  const levelIndex = step.levelNumber - 1;

  const rowRef = useRef<HTMLLIElement>(null);
  const nodeRef = useRef<HTMLButtonElement>(null);
  const justCompletedRef = useRef(false);

  const handleToggle = () => {
    if (!completed) {
      justCompletedRef.current = true;
      if (nodeRef.current) {
        burstParticles(nodeRef.current, ACCENT_COLOR[accent]);
        popElement(nodeRef.current);
      }
      flashClass(rowRef.current, "aurora-border", 1600);
    }
    onToggleComplete(resource.id, levelIndex);
  };

  // Fresh completion: the check slides in
  useEffect(() => {
    if (!completed || !justCompletedRef.current) return;
    justCompletedRef.current = false;
    const check = nodeRef.current?.querySelector("svg");
    if (!check || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.from(check, { scale: 0.3, rotation: -45, duration: 0.45, ease: "back.out(2.5)", clearProps: "transform" });
  }, [completed]);

  return (
    <li
      ref={rowRef}
      data-step-row
      className={cn(
        "dimension-glass glass-hover relative rounded-2xl",
        completed && "border-mint/30",
      )}
    >
      <div className="relative flex items-center gap-3 p-3 sm:gap-4 sm:px-4">
        {/* Complete toggle (exact aria-label pattern is relied on by tests) */}
        <button
          ref={nodeRef}
          type="button"
          onClick={handleToggle}
          aria-pressed={completed}
          aria-label={
            completed
              ? `Mark step ${step.stepCode} (${resource.title}) as incomplete`
              : `Mark step ${step.stepCode} (${resource.title}) as complete`
          }
          title={completed ? t.step.completed : t.step.markComplete}
          className={cn(
            "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border-2 font-mono text-[11px] font-semibold transition-[background-color,border-color,color,box-shadow] duration-200",
            completed ? styles.nodeCompleted : styles.nodeIdle,
          )}
        >
          {completed ? <Check className="size-4 stroke-[2.6]" aria-hidden="true" /> : <span>{step.stepCode}</span>}
        </button>

        <div className="min-w-0 flex-1">
          <h3
            className={cn(
              "text-[15px] font-medium leading-snug tracking-[-0.015em] text-foreground",
              completed && "text-foreground/80",
            )}
          >
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={panelId}
              onClick={() => setExpanded(prev => !prev)}
              className="text-left after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-[var(--ring)]"
            >
              {resource.title}
            </button>
          </h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <FormatIcon className="size-3" aria-hidden="true" />
              {t.step.formats[resource.format]}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden="true" />
              {formatDuration(resource.durationMinutes)}
            </span>
            <span
              className={cn(
                "inline-flex items-center rounded-md border px-1.5 py-px text-[10px] font-medium",
                DIFFICULTY_STYLES[resource.level],
              )}
            >
              {t.step.difficulties[resource.level]}
            </span>
            <span className="hidden truncate sm:inline">{resource.source}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => onToggleBookmark(resource.id)}
          aria-pressed={bookmarked}
          aria-label={bookmarked ? t.stepRow.removeSaved(resource.title) : t.stepRow.saveStep(resource.title)}
          title={bookmarked ? t.step.saved : t.step.save}
          className={cn(
            "relative z-10 inline-flex size-8 shrink-0 items-center justify-center rounded-full border transition-colors",
            bookmarked
              ? "border-indigo/35 bg-indigo-soft text-indigo"
              : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
          )}
        >
          {bookmarked ? <BookmarkCheck className="size-4" aria-hidden="true" /> : <Bookmark className="size-4" aria-hidden="true" />}
        </button>

        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground transition-transform duration-300",
            expanded && "rotate-180 text-foreground",
          )}
          aria-hidden="true"
        />
      </div>

      {/* Expandable details */}
      <div
        id={panelId}
        className="collapse-grid"
        data-open={expanded ? "true" : "false"}
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div>
          <div className="space-y-3 border-t border-border/60 px-3 pt-3 pb-4 sm:px-4 sm:pl-[4.25rem]">
            <div className={cn("rounded-xl border px-3.5 py-3", styles.callout)}>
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

            <div className="rounded-xl border border-note-border bg-note-bg px-3.5 py-3 text-sm">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-note-accent">
                {t.step.personalNoteHeading}
              </p>
              <p className={cn("mt-1 leading-relaxed text-note-foreground", lang === "my" && "leading-[1.75]")}>
                {resource.personalNote}
              </p>
              <p className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-note-accent">
                {t.step.whyThisSourceHeading}
              </p>
              <p className={cn("mt-1 leading-relaxed text-note-foreground", lang === "my" && "leading-[1.75]")}>
                {step.whyThisSource}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {resource.tags.map(tag => (
                  <span
                    key={tag}
                    className="rounded-md border border-border bg-background/50 px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
              <Button asChild size="sm" variant="default" className="rounded-full px-4">
                <a href={resource.url} target="_blank" rel="noopener noreferrer">
                  {t.step.openResource}
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
