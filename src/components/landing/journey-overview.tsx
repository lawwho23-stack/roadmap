"use client";

import { useRef } from "react";
import { ArrowRight, Clock, Layers, RotateCcw } from "lucide-react";
import { ROADMAP_LEVELS } from "@/data/roadmap";
import type { Language, UiCopy } from "@/data/i18n";
import { dimensionState } from "@/components/three/dimension-state";
import { ensureGsapRegistered, gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/components/motion/gsap-register";
import { useTilt } from "@/components/motion/interactions";
import { ProgressRing } from "@/components/ui/progress-ring";
import { cn } from "@/lib/utils";

type Stats = { completed: number; total: number; percent: number };

const LEVEL_COLORS = ["var(--mint)", "var(--indigo)", "var(--violet)"] as const;
const LEVEL_TEXT = ["text-mint", "text-indigo", "text-violet"] as const;
/** Festive ornament tints: holly red, gold, aurora violet. */
const BAUBLE_COLORS = ["#ff4d6d", "#e0a526", "#8b8cff"] as const;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function JourneyNode({
  index,
  stats,
  lang,
  t,
  active,
  onNavigate,
}: {
  index: number;
  stats: Stats;
  lang: Language;
  t: UiCopy;
  active: boolean;
  onNavigate: (id: string) => void;
}) {
  const level = ROADMAP_LEVELS[index];
  const ref = useRef<HTMLAnchorElement>(null);
  useTilt(ref, { max: 5, lift: 3 });
  const localized = t.levels[level.id];
  const title = localized?.title ?? level.title;
  const estimatedTime = localized?.estimatedTime ?? level.estimatedTime;
  const color = LEVEL_COLORS[index];

  return (
    <li data-journey-node className="relative flex gap-4 lg:flex-col lg:items-center lg:gap-0">
      {/* Marker sits on the path */}
      <span
        className="journey-bauble relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full bg-background/80 backdrop-blur-md"
        style={{ ["--bauble" as string]: BAUBLE_COLORS[index], ["--sway-delay" as string]: `${index * -1.4}s` }}
      >
        <ProgressRing percent={stats.percent} size={52} stroke={3} color={color}>
          <span className={cn("font-mono text-sm font-semibold", LEVEL_TEXT[index])}>{level.code}</span>
        </ProgressRing>
      </span>

      <a
        ref={ref}
        href={`#${level.id}`}
        onClick={e => {
          e.preventDefault();
          onNavigate(level.id);
        }}
        className={cn(
          "dimension-glass glass-hover group relative block min-w-0 flex-1 rounded-2xl p-4 text-left outline-offset-4 lg:mt-4 lg:w-full lg:text-center sm:p-5",
          active && "aurora-border",
        )}
        style={{ ["--wp-color" as string]: color }}
      >
        <span
          className={cn(
            "block font-mono text-[10px] font-semibold uppercase tracking-[0.16em]",
            LEVEL_TEXT[index],
            lang === "my" && "normal-case tracking-normal text-[11px] leading-[1.7]",
          )}
        >
          {t.journey.zones[index]}
        </span>
        <span
          className={cn(
            "mt-1.5 block text-base font-medium tracking-[-0.02em] text-foreground sm:text-lg",
            lang === "my" && "leading-[1.6] tracking-normal",
          )}
        >
          {title}
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground lg:justify-center">
          <span className="inline-flex items-center gap-1">
            <Layers className="size-3" aria-hidden="true" />
            {t.journey.stepsCount(stats.total)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-3" aria-hidden="true" />
            {estimatedTime}
          </span>
        </span>
        <span className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3 font-mono text-[11px] lg:justify-center lg:gap-4">
          <span className="text-foreground/85 tabular-nums">{t.level.completedOf(stats.completed, stats.total)}</span>
          <span className={cn("inline-flex items-center gap-1 font-medium", LEVEL_TEXT[index])}>
            {t.journey.openChapter}
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </span>
      </a>
    </li>
  );
}

export function JourneyOverview({
  t,
  lang,
  overall,
  levelStats,
  activeLevelIndex,
  onNavigate,
  onReset,
}: {
  t: UiCopy;
  lang: Language;
  overall: Stats;
  levelStats: Record<string, Stats>;
  activeLevelIndex: number | null;
  onNavigate: (id: string) => void;
  onReset: () => void;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const lineRef = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const section = sectionRef.current;
      if (!section) return;

      // 3D contract: overviewFocus 0..1, plateau while the section is centred (user-driven → always on)
      const focusTrigger = ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onUpdate: self => {
          const p = self.progress;
          dimensionState.overviewFocus = smoothstep(0.12, 0.4, p) * (1 - smoothstep(0.6, 0.88, p));
        },
        onLeave: () => {
          dimensionState.overviewFocus = 0;
        },
        onLeaveBack: () => {
          dimensionState.overviewFocus = 0;
        },
      });

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const scrub = { trigger: section, start: "top 78%", end: "center 50%", scrub: 0.6 };
        if (pathRef.current) {
          gsap.fromTo(pathRef.current, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: scrub });
        }
        if (lineRef.current) {
          gsap.fromTo(
            lineRef.current,
            { scaleY: 0 },
            { scaleY: 1, ease: "none", transformOrigin: "50% 0%", scrollTrigger: scrub },
          );
        }
        const nodes = section.querySelectorAll<HTMLElement>("[data-journey-node]");
        gsap.from(nodes, {
          y: 28,
          opacity: 0,
          duration: 0.8,
          ease: "expo.out",
          stagger: 0.12,
          clearProps: "opacity",
          scrollTrigger: { trigger: section, start: "top 72%", once: true },
        });
        const head = section.querySelectorAll<HTMLElement>("[data-journey-head]");
        gsap.from(head, {
          y: 20,
          opacity: 0,
          duration: 0.7,
          ease: "power3.out",
          stagger: 0.06,
          scrollTrigger: { trigger: section, start: "top 82%", once: true },
        });
      });

      return () => {
        focusTrigger.kill();
        dimensionState.overviewFocus = 0;
        mm.revert();
      };
    },
    { scope: sectionRef },
  );

  return (
    <section
      ref={sectionRef}
      id="journey"
      aria-labelledby="journey-title"
      className="scroll-mt-20 pt-16 sm:pt-20"
    >
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p data-journey-head className={cn("eyebrow", lang === "my" && "normal-case tracking-normal text-xs")}>
            {t.journey.eyebrow}
          </p>
          <h2
            data-journey-head
            id="journey-title"
            className={cn(
              "mt-2 text-3xl font-medium tracking-[-0.035em] text-foreground sm:text-4xl",
              lang === "my" && "leading-[1.5] tracking-normal",
            )}
          >
            {t.journey.title}
          </h2>
          <p
            data-journey-head
            className={cn("mt-2 text-sm text-muted-foreground sm:text-[15px]", lang === "my" && "leading-[1.75]")}
          >
            {t.journey.subtitle}
          </p>
        </div>

        {/* Overall progress */}
        <div data-journey-head className="dimension-glass w-full rounded-2xl px-4 py-3 md:w-80">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-semibold whitespace-nowrap text-foreground tabular-nums">
              {overall.percent}% {t.hud.completeLabel}
            </span>
            {overall.completed > 0 && (
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset local learning progress"
                title={t.hud.reset}
                className="festive-dust inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-card/60 px-2 py-0.5 font-mono text-[10px] whitespace-nowrap text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
              >
                <RotateCcw className="size-3" aria-hidden="true" />
                {t.hud.reset}
              </button>
            )}
          </div>
          <div
            role="progressbar"
            aria-label="Overall learning progress"
            aria-valuenow={overall.percent}
            aria-valuemin={0}
            aria-valuemax={100}
            className="progress-track mt-2 h-1.5 w-full overflow-hidden rounded-full"
          >
            <div
              className={cn(
                "progress-aurora h-full rounded-full transition-[width] duration-500 ease-[cubic-bezier(.22,1,.36,1)]",
                overall.percent === 0 && "progress-static",
              )}
              style={{ width: `${overall.percent}%` }}
            />
          </div>
          <p className="mt-1.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {overall.completed} / {overall.total} {t.hud.stepsWord}
          </p>
        </div>
      </div>

      {/* Path + nodes */}
      <div className="relative mt-10">
        {/* Desktop: horizontal aurora curve through the three markers */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 hidden h-14 w-full lg:block"
          viewBox="0 0 600 56"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="journey-gradient" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="var(--aurora-1)" />
              <stop offset="50%" stopColor="var(--aurora-2)" />
              <stop offset="100%" stopColor="var(--aurora-3)" />
            </linearGradient>
          </defs>
          <path
            d="M100 28 C 170 -6, 230 62, 300 28 S 430 -6, 500 28"
            fill="none"
            stroke="var(--border)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            ref={pathRef}
            className="journey-path"
            d="M100 28 C 170 -6, 230 62, 300 28 S 430 -6, 500 28"
            fill="none"
            stroke="url(#journey-gradient)"
            strokeWidth="2.5"
            strokeLinecap="round"
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            style={{ filter: "drop-shadow(0 0 6px color-mix(in srgb, var(--aurora-2) 60%, transparent))" }}
          />
          {/* Festive garland of light dots along the path */}
          <path
            className="journey-garland"
            d="M100 33 C 170 -1, 230 67, 300 33 S 430 -1, 500 33"
            fill="none"
            stroke="var(--gold-bright)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="0 22"
            vectorEffect="non-scaling-stroke"
            style={{ filter: "drop-shadow(0 0 4px var(--gold-bright))" }}
          />
          <path
            className="journey-garland journey-garland-alt"
            d="M100 33 C 170 -1, 230 67, 300 33 S 430 -1, 500 33"
            fill="none"
            stroke="#ff4d6d"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="0 22"
            strokeDashoffset="11"
            vectorEffect="non-scaling-stroke"
            style={{ filter: "drop-shadow(0 0 4px #ff4d6d)" }}
          />
        </svg>

        {/* Mobile/tablet: vertical line behind the markers */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-7 bottom-7 left-7 w-px -translate-x-1/2 bg-border lg:hidden"
        />
        <span
          ref={lineRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-7 bottom-7 left-7 w-[2px] -translate-x-1/2 bg-[linear-gradient(180deg,var(--aurora-1),var(--aurora-2),var(--aurora-3))] lg:hidden"
        />

        <span
          aria-hidden="true"
          className="journey-garland journey-garland-v pointer-events-none absolute top-7 bottom-7 left-7 w-1 -translate-x-1/2 bg-[radial-gradient(circle,var(--gold-bright)_1.6px,transparent_2.2px)] bg-[length:4px_18px] lg:hidden"
        />

        <ol className="relative grid gap-5 lg:grid-cols-3 lg:gap-6">
          {ROADMAP_LEVELS.map((level, index) => (
            <JourneyNode
              key={level.id}
              index={index}
              stats={levelStats[level.id] ?? { completed: 0, total: level.steps.length, percent: 0 }}
              lang={lang}
              t={t}
              active={activeLevelIndex === index}
              onNavigate={onNavigate}
            />
          ))}
        </ol>
      </div>
    </section>
  );
}
