"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Clock, Compass, Hammer, Layers, NotebookPen } from "lucide-react";
import type { LevelAccent, RoadmapLevel } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { StepRow } from "@/components/landing/step-row";
import { ProgressRing } from "@/components/ui/progress-ring";
import { ensureGsapRegistered, gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/components/motion/gsap-register";
import { flashClass } from "@/components/motion/interactions";
import { triggerCelebration } from "@/components/three/dimension-state";
import { cn } from "@/lib/utils";

type LevelSectionProps = {
  level: RoadmapLevel;
  stats: { completed: number; total: number; percent: number };
  completedSet: ReadonlySet<string>;
  bookmarkedSet: ReadonlySet<string>;
  lang: Language;
  t: UiCopy;
  isActive?: boolean;
  hydrated?: boolean;
  onToggleComplete: (resourceId: string, levelIndex: number) => void;
  onToggleBookmark: (resourceId: string) => void;
};

const LEVEL_ACCENT_STYLES: Record<
  LevelAccent,
  { beam: string; aura: string; badge: string; dimensionText: string; progressBar: string; color: string; spine: string }
> = {
  mint: {
    beam: "accent-beam-mint",
    aura: "bg-mint/14",
    badge: "border-mint/35 bg-mint-soft text-mint",
    dimensionText: "text-mint",
    progressBar: "progress-l1",
    color: "var(--mint)",
    spine: "from-mint/70 via-mint/30 to-transparent",
  },
  indigo: {
    beam: "accent-beam-indigo",
    aura: "bg-indigo/15",
    badge: "border-indigo/35 bg-indigo-soft text-indigo",
    dimensionText: "text-indigo",
    progressBar: "progress-l2",
    color: "var(--indigo)",
    spine: "from-indigo/70 via-indigo/30 to-transparent",
  },
  violet: {
    beam: "accent-beam-violet",
    aura: "bg-violet/15",
    badge: "border-violet/35 bg-violet-soft text-violet",
    dimensionText: "text-violet",
    progressBar: "progress-l3",
    color: "var(--violet)",
    spine: "from-violet/70 via-violet/30 to-transparent",
  },
};

export function LevelSection({
  level,
  stats,
  completedSet,
  bookmarkedSet,
  lang,
  t,
  isActive = false,
  hydrated = false,
  onToggleComplete,
  onToggleBookmark,
}: LevelSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const beamRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const spineRef = useRef<HTMLSpanElement>(null);
  const [notesOpen, setNotesOpen] = useState(false);
  const notesId = useId();

  const styles = LEVEL_ACCENT_STYLES[level.accent];
  const levelIndex = level.number - 1;
  const localized = t.levels[level.id];
  const title = localized?.title ?? level.title;
  const subtitle = localized?.subtitle;
  const description = localized?.description ?? level.description;
  const experienceNote = localized?.experienceNote ?? level.experienceNote;
  const whatIBuilt = localized?.whatIBuilt ?? level.whatIBuilt;
  const estimatedTime = localized?.estimatedTime ?? level.estimatedTime;
  const difficultyRange = localized?.difficultyRange ?? level.difficultyRange;
  const zone = t.journey.zones[levelIndex] ?? localized?.dimensionLabel ?? level.dimensionLabel;
  const my = lang === "my";

  // Intro reveal (beam sweep, aura bloom, title words) + step rows batch-reveal + spine scrub
  useGSAP(
    () => {
      ensureGsapRegistered();
      const header = headerRef.current;
      if (!header) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        let split: SplitText | null = null;
        const tl = gsap.timeline({
          scrollTrigger: { trigger: header, start: "top 85%", once: true },
          onComplete: () => {
            split?.revert();
            split = null;
          },
        });
        tl.from(header, { y: 24, opacity: 0, duration: 0.8, ease: "power3.out", clearProps: "opacity,transform" }, 0);
        if (beamRef.current) {
          tl.from(beamRef.current, { scaleX: 0, transformOrigin: "0% 50%", duration: 0.9, ease: "expo.out" }, 0.15);
        }
        if (auraRef.current) {
          tl.from(auraRef.current, { opacity: 0, scale: 0.7, duration: 1.2, ease: "power2.out" }, 0.1);
        }
        // Words only, and only for Latin scripts: Burmese is never split
        if (titleRef.current && lang !== "my") {
          split = SplitText.create(titleRef.current, { type: "words", aria: "auto", tag: "span" });
          tl.from(split.words, { yPercent: 60, opacity: 0, duration: 0.7, ease: "expo.out", stagger: 0.03 }, 0.2);
        }

        const rows = listRef.current ? gsap.utils.toArray<HTMLElement>("[data-step-row]", listRef.current) : [];
        if (rows.length) {
          gsap.set(rows, { opacity: 0, y: 18 });
          ScrollTrigger.batch(rows, {
            start: "top 92%",
            once: true,
            onEnter: els =>
              gsap.to(els, {
                opacity: 1,
                y: 0,
                duration: 0.6,
                ease: "power3.out",
                stagger: 0.06,
                overwrite: true,
                clearProps: "opacity,transform",
              }),
          });
        }

        if (spineRef.current && listRef.current) {
          gsap.fromTo(
            spineRef.current,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: "none",
              transformOrigin: "50% 0%",
              scrollTrigger: { trigger: listRef.current, start: "top 75%", end: "bottom 55%", scrub: 0.5 },
            },
          );
        }

        return () => {
          split?.revert();
          split = null;
        };
      });
      return () => mm.revert();
    },
    { scope: sectionRef },
  );

  // Chapter reaches 100% → beam sweep + aurora seam for 3s (never on initial load)
  const prevCompletedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const prev = prevCompletedRef.current;
    prevCompletedRef.current = stats.completed;
    if (prev === null || stats.total === 0) return;
    if (prev < stats.total && stats.completed === stats.total) {
      triggerCelebration(level.number - 1);
      flashClass(headerRef.current, "aurora-border", 3000);
      const beam = beamRef.current;
      if (beam && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.fromTo(
          beam,
          { scaleX: 0, opacity: 1 },
          { scaleX: 1, duration: 1.1, ease: "expo.out", transformOrigin: "0% 50%", clearProps: "transform" },
        );
      }
    }
  }, [hydrated, stats.completed, stats.total, level.number]);

  return (
    <section
      ref={sectionRef}
      id={level.id}
      data-level-index={levelIndex}
      aria-labelledby={`${level.id}-title`}
      className="scroll-mt-20 lg:w-[60%] lg:pr-4"
    >
      {/* Chapter intro */}
      <div
        ref={headerRef}
        className={cn(
          "dimension-glass-strong relative overflow-hidden rounded-3xl p-5 sm:p-7",
          isActive && "aurora-border",
        )}
      >
        <div
          ref={beamRef}
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-x-0 top-0 h-[2px]", styles.beam)}
        />
        <div
          ref={auraRef}
          aria-hidden="true"
          className={cn("pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full blur-3xl", styles.aura)}
        />

        <div className="relative">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p
                className={cn(
                  "flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]",
                  styles.dimensionText,
                  my && "tracking-normal leading-[1.75]",
                )}
              >
                <span className={cn("rounded-full border px-2.5 py-0.5", styles.badge)}>
                  {t.chapter.label} {level.code}
                </span>
                <span aria-hidden="true" className="text-muted-foreground">·</span>
                <span>{zone}</span>
              </p>
              <h2
                key={lang}
                ref={titleRef}
                id={`${level.id}-title`}
                className={cn(
                  "mt-3 text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-[28px]",
                  my && "leading-[1.55] tracking-normal",
                )}
              >
                {title}
              </h2>
              {subtitle && (
                <p className={cn("mt-1 text-sm font-medium text-foreground/80 sm:text-[15px]", my && "leading-[1.75]")}>
                  {subtitle}
                </p>
              )}
            </div>
            <ProgressRing percent={stats.percent} size={56} stroke={4} color={styles.color} className="shrink-0">
              <span className="font-mono text-[11px] font-semibold text-foreground">{stats.percent}%</span>
            </ProgressRing>
          </div>

          <p className={cn("mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]", my && "leading-[1.75]")}>
            {description}
          </p>

          {/* Meta + chapter progress */}
          <div className="mt-4 flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
              <Clock className="size-3" aria-hidden="true" />
              {estimatedTime}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
              <Layers className="size-3" aria-hidden="true" />
              {difficultyRange}
            </span>
            <span className="ml-auto font-semibold text-foreground">{t.level.completedOf(stats.completed, stats.total)}</span>
          </div>
          <div
            role="progressbar"
            aria-label={`${t.chapter.progressLabel}: ${title}`}
            aria-valuenow={stats.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="progress-track mt-2.5 h-1.5 w-full overflow-hidden rounded-full"
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(.22,1,.36,1)]",
                styles.progressBar,
                stats.percent === 0 && "progress-static",
              )}
              style={{ width: `${stats.percent}%` }}
            />
          </div>

          {/* Collapsible author's notes */}
          <div className="mt-4 rounded-2xl border border-border/80 bg-background/40">
            <button
              type="button"
              aria-expanded={notesOpen}
              aria-controls={notesId}
              onClick={() => setNotesOpen(v => !v)}
              className="flex w-full items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-left text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className={cn("flex items-center gap-2", my && "leading-[1.75]")}>
                <NotebookPen className="size-3.5 shrink-0 text-indigo" aria-hidden="true" />
                {t.chapter.notesToggle}
                <span className="hidden text-muted-foreground/70 sm:inline">
                  · {t.level.myExperience} / {t.level.whatIBuilt}
                </span>
              </span>
              <ChevronDown
                className={cn("size-4 shrink-0 transition-transform duration-300", notesOpen && "rotate-180")}
                aria-hidden="true"
              />
            </button>
            <div
              id={notesId}
              className="collapse-grid"
              data-open={notesOpen ? "true" : "false"}
              aria-hidden={!notesOpen}
              inert={!notesOpen}
            >
              <div>
                <div className="grid gap-3 px-4 pb-4 md:grid-cols-2">
                  <div>
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-indigo">
                      <Compass className="size-3.5" aria-hidden="true" />
                      {t.level.myExperience}
                    </p>
                    <p className={cn("mt-1.5 text-sm leading-relaxed text-foreground/88", my && "leading-[1.75]")}>
                      {experienceNote}
                    </p>
                  </div>
                  <div>
                    <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-mint">
                      <Hammer className="size-3.5" aria-hidden="true" />
                      {t.level.whatIBuilt}
                    </p>
                    <p className={cn("mt-1.5 text-sm leading-relaxed text-foreground/88", my && "leading-[1.75]")}>
                      {whatIBuilt}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Steps */}
      <div className="relative mt-4">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 bottom-3 left-[1.875rem] w-[2px] rounded-full bg-border/40 sm:left-[2.125rem]"
        />
        <span
          ref={spineRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute top-3 bottom-3 left-[1.875rem] w-[2px] origin-top rounded-full bg-gradient-to-b sm:left-[2.125rem]",
            styles.spine,
          )}
        />
        <ol ref={listRef} aria-label={`${t.chapter.stepsHeading}: ${title}`} className="relative space-y-2.5">
          {level.steps.map(step => (
            <StepRow
              key={step.resource.id}
              step={step}
              accent={level.accent}
              completed={completedSet.has(step.resource.id)}
              bookmarked={bookmarkedSet.has(step.resource.id)}
              lang={lang}
              t={t}
              onToggleComplete={onToggleComplete}
              onToggleBookmark={onToggleBookmark}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
