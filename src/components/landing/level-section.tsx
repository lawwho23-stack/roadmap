"use client";

import { useEffect, useRef } from "react";
import { Clock, Compass, Hammer, Layers, Sparkles } from "lucide-react";
import type { LevelAccent, RoadmapLevel } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { StepCard } from "@/components/landing/step-card";
import { ensureGsapRegistered, gsap, MOTION_OK, SplitText, useGSAP } from "@/components/motion/gsap-register";
import { flashClass, useTilt } from "@/components/motion/interactions";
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
  {
    beam: string;
    aura: string;
    badge: string;
    dimensionText: string;
    progressBar: string;
  }
> = {
  mint: {
    beam: "accent-beam-mint",
    aura: "bg-mint/14",
    badge: "border-mint/35 bg-mint-soft text-mint",
    dimensionText: "text-mint",
    progressBar: "progress-l1",
  },
  indigo: {
    beam: "accent-beam-indigo",
    aura: "bg-indigo/15",
    badge: "border-indigo/35 bg-indigo-soft text-indigo",
    dimensionText: "text-indigo",
    progressBar: "progress-l2",
  },
  violet: {
    beam: "accent-beam-violet",
    aura: "bg-violet/15",
    badge: "border-violet/35 bg-violet-soft text-violet",
    dimensionText: "text-violet",
    progressBar: "progress-l3",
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
  useTilt(headerRef, { max: 2, lift: 2 });
  const styles = LEVEL_ACCENT_STYLES[level.accent];
  const localized = t.levels[level.id];
  const title = localized?.title ?? level.title;
  const subtitle = localized?.subtitle;
  const description = localized?.description ?? level.description;
  const experienceNote = localized?.experienceNote ?? level.experienceNote;
  const whatIBuilt = localized?.whatIBuilt ?? level.whatIBuilt;
  const estimatedTime = localized?.estimatedTime ?? level.estimatedTime;
  const difficultyRange = localized?.difficultyRange ?? level.difficultyRange;
  const dimensionLabel = localized?.dimensionLabel ?? level.dimensionLabel;

  // Header reveal: card rises, accent beam sweeps from centre, corner aura blooms, title words stagger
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
        tl.from(header, { y: 24, opacity: 0, duration: 0.8, ease: "power3.out" }, 0);
        if (beamRef.current) {
          tl.from(beamRef.current, { scaleX: 0, transformOrigin: "50% 50%", duration: 0.9, ease: "expo.out" }, 0.15);
        }
        if (auraRef.current) {
          tl.from(auraRef.current, { opacity: 0, scale: 0.7, duration: 1.2, ease: "power2.out" }, 0.1);
        }
        if (titleRef.current) {
          split = SplitText.create(titleRef.current, { type: "words", aria: "auto", tag: "span" });
          tl.from(split.words, { yPercent: 60, opacity: 0, duration: 0.7, ease: "expo.out", stagger: 0.03 }, 0.2);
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

  // Level reaches 100% → beam sweep + aurora seam for 3s (never on initial load)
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
      data-level-index={level.number - 1}
      aria-labelledby={`${level.id}-title`}
      className="scroll-mt-36 space-y-6"
    >
      {/* Level Header Card */}
      <div
        ref={headerRef}
        className={cn(
          "dimension-glass-strong relative overflow-hidden rounded-3xl p-6 sm:p-8",
          isActive && "aurora-border",
        )}
      >
        {/* Accent top beam */}
        <div
          ref={beamRef}
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-x-0 top-0 h-[2px]", styles.beam)}
        />
        {/* Ambient corner glow */}
        <div
          ref={auraRef}
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -top-24 -right-20 h-56 w-56 rounded-full blur-3xl",
            styles.aura,
          )}
        />

        <div className="relative">
          {/* Top Metadata Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em]",
                  styles.badge,
                )}
              >
                {t.level.levelPrefix} {level.code}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.14em]",
                  styles.dimensionText,
                )}
              >
                <Sparkles className="size-3" aria-hidden="true" />
                {dimensionLabel}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
                <Clock className="size-3" aria-hidden="true" />
                {estimatedTime}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2.5 py-1">
                <Layers className="size-3" aria-hidden="true" />
                {difficultyRange}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-3 py-1 font-semibold text-foreground">
                {t.level.completedOf(stats.completed, stats.total)}
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <div className="mt-5">
            <h2
              key={lang}
              ref={titleRef}
              id={`${level.id}-title`}
              className={cn(
                "text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl",
                lang === "my" && "leading-[1.55] tracking-normal",
              )}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className={cn(
                  "mt-1.5 text-sm font-medium text-foreground/80 sm:text-[15px]",
                  lang === "my" && "leading-[1.75]",
                )}
              >
                {subtitle}
              </p>
            )}
            <p
              className={cn(
                "mt-2.5 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]",
                lang === "my" && "leading-[1.75]",
              )}
            >
              {description}
            </p>
          </div>

          {/* Level Progress Bar */}
          <div className="mt-5">
            <div
              role="progressbar"
              aria-label={`${title} progress`}
              aria-valuenow={stats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="progress-track h-1.5 w-full overflow-hidden rounded-full"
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
          </div>

          {/* My Experience & What I Built 2-Column Grid */}
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-border/80 bg-background/45 p-4 sm:p-5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-indigo">
                <Compass className="size-3.5" aria-hidden="true" />
                {t.level.myExperience}
              </p>
              <p
                className={cn(
                  "mt-2 text-sm leading-relaxed text-foreground/88",
                  lang === "my" && "leading-[1.75]",
                )}
              >
                {experienceNote}
              </p>
            </div>

            <div className="rounded-2xl border border-border/80 bg-background/45 p-4 sm:p-5">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.15em] text-mint">
                <Hammer className="size-3.5" aria-hidden="true" />
                {t.level.whatIBuilt}
              </p>
              <p
                className={cn(
                  "mt-2 text-sm leading-relaxed text-foreground/88",
                  lang === "my" && "leading-[1.75]",
                )}
              >
                {whatIBuilt}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Ordered Step-by-Step Spine */}
      <div className="pl-0.5 sm:pl-2">
        {level.steps.map((step, index) => (
          <StepCard
            key={step.resource.id}
            step={step}
            accent={level.accent}
            completed={completedSet.has(step.resource.id)}
            bookmarked={bookmarkedSet.has(step.resource.id)}
            isLast={index === level.steps.length - 1}
            lang={lang}
            t={t}
            onToggleComplete={onToggleComplete}
            onToggleBookmark={onToggleBookmark}
          />
        ))}
      </div>
    </section>
  );
}
