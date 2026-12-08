"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ChevronDown,
  Compass,
  Library,
  Map,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";

function GitHubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}
import { ALL_STEPS, ROADMAP_LEVELS } from "@/data/roadmap";
import { useLanguage } from "@/hooks/use-language";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { dimensionState, triggerDimensionPulse } from "@/components/three/dimension-state";
import { DimensionCanvas } from "@/components/three/dimension-canvas";
import { ensureGsapRegistered, ScrollTrigger, useGSAP } from "@/components/motion/gsap-register";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { LevelSection } from "@/components/landing/level-section";
import { ResourceExplorer } from "@/components/landing/resource-explorer";
import { cn } from "@/lib/utils";

export function DimensionExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const warpSectionRef = useRef<HTMLElement>(null);
  const realmSectionRef = useRef<HTMLDivElement>(null);
  const warpOverlayRef = useRef<HTMLDivElement>(null);
  const warpBarFillRef = useRef<HTMLDivElement>(null);
  const warpPercentRef = useRef<HTMLSpanElement>(null);

  const [activeLevelIndex, setActiveLevelIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<"roadmap" | "resources">("roadmap");
  const { lang, setLang, t } = useLanguage();

  const navLevelLabels = [t.nav.level01, t.nav.level02, t.nav.level03] as const;
  const heroStats = [
    { value: "3", label: t.hero.statLevels },
    { value: String(ALL_STEPS.length), label: t.hero.statSources },
    { value: "100%", label: t.hero.statFree },
    { value: "Local", label: t.hero.statLocal },
  ] as const;

  const {
    completedSet,
    bookmarkedSet,
    overall,
    levelStats,
    toggleComplete,
    toggleBookmark,
    resetProgress,
  } = useLearningProgress();

  const handleToggleComplete = useCallback(
    (resourceId: string, levelIndex: number) => {
      const nowCompleted = toggleComplete(resourceId);
      if (nowCompleted) {
        triggerDimensionPulse(levelIndex);
      }
    },
    [toggleComplete],
  );

  const scrollToElement = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  // Track pointer position for subtle 3D parallax in DimensionCanvas
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      dimensionState.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      dimensionState.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const handlePointerLeave = () => {
      dimensionState.pointerX = 0;
      dimensionState.pointerY = 0;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  // GSAP ScrollTrigger orchestration bridging DOM scroll to Three.js dimensionState
  useGSAP(
    () => {
      ensureGsapRegistered();

      const updateWarpHud = (progress: number) => {
        const clamped = Math.max(0, Math.min(1, progress));
        dimensionState.warpProgress = clamped;

        // Bell-like smooth fade: enters 0.12->0.30, holds 0.30->0.72, exits 0.72->0.90
        let opacity = 0;
        if (clamped >= 0.12 && clamped < 0.3) {
          opacity = (clamped - 0.12) / 0.18;
        } else if (clamped >= 0.3 && clamped <= 0.72) {
          opacity = 1;
        } else if (clamped > 0.72 && clamped <= 0.9) {
          opacity = 1 - (clamped - 0.72) / 0.18;
        }

        if (warpOverlayRef.current) {
          warpOverlayRef.current.style.opacity = String(opacity);
          const scale = 0.94 + opacity * 0.06;
          warpOverlayRef.current.style.transform = `scale(${scale.toFixed(3)})`;
        }

        if (warpBarFillRef.current) {
          warpBarFillRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
        }

        if (warpPercentRef.current) {
          warpPercentRef.current.textContent = `${Math.round(clamped * 100)}%`;
        }
      };

      // Overall page scroll progress [0..1]
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top top",
        end: "bottom bottom",
        onUpdate: self => {
          dimensionState.scrollProgress = self.progress;
        },
      });

      // Act II: First-Scroll Dimensional Warp Rift
      if (warpSectionRef.current) {
        ScrollTrigger.create({
          trigger: warpSectionRef.current,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
          onUpdate: self => {
            updateWarpHud(self.progress);
          },
          onLeave: () => {
            updateWarpHud(1);
          },
          onLeaveBack: () => {
            updateWarpHud(0);
          },
        });
      }

      // Act III: Learning Dimension realmProgress [0..1]
      if (realmSectionRef.current) {
        ScrollTrigger.create({
          trigger: realmSectionRef.current,
          start: "top center",
          end: "bottom bottom",
          scrub: true,
          onUpdate: self => {
            dimensionState.realmProgress = self.progress;
          },
        });
      }

      // Per-level active sector tracking
      const levelElements = containerRef.current?.querySelectorAll<HTMLElement>("[data-level-index]");
      levelElements?.forEach(el => {
        const idx = Number(el.dataset.levelIndex ?? 0);
        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => {
            dimensionState.activeLevelIndex = idx;
            setActiveLevelIndex(idx);
            setActiveSection("roadmap");
          },
          onEnterBack: () => {
            dimensionState.activeLevelIndex = idx;
            setActiveLevelIndex(idx);
            setActiveSection("roadmap");
          },
        });
      });

      // Resource explorer active section tracking
      const explorerEl = document.getElementById("resource-explorer");
      if (explorerEl) {
        ScrollTrigger.create({
          trigger: explorerEl,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveSection("resources"),
          onEnterBack: () => setActiveSection("resources"),
        });
      }
    },
    { scope: containerRef },
  );

  return (
    <div
      ref={containerRef}
      id="portal-hero"
      className="relative min-h-screen overflow-x-clip bg-background text-foreground"
    >
      {/* Fixed 3D Dimensional Portal & Learning Realm Background */}
      <DimensionCanvas />

      {/* Subtle readability gradient veil over WebGL canvas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_at_top,transparent_25%,var(--background)_100%)] opacity-55"
      />

      {/* Floating Glass Header */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/70 backdrop-blur-xl">
        <div className="page-container flex h-16 items-center justify-between gap-2 sm:gap-4">
          <Logo href="#portal-hero" />

          <nav
            aria-label="Roadmap navigation"
            className="hidden items-center gap-6 text-[13px] font-medium text-muted-foreground md:flex"
          >
            {ROADMAP_LEVELS.map((level, index) => {
              const isActive = activeSection === "roadmap" && activeLevelIndex === index;
              return (
                <a
                  key={level.id}
                  href={`#${level.id}`}
                  onClick={e => {
                    e.preventDefault();
                    scrollToElement(level.id);
                  }}
                  className={cn(
                    "transition-colors hover:text-foreground",
                    isActive && "text-foreground",
                  )}
                >
                  {navLevelLabels[index] ?? `${t.level.levelPrefix} ${level.code}`}
                </a>
              );
            })}
            <a
              href="#resource-explorer"
              onClick={e => {
                e.preventDefault();
                scrollToElement("resource-explorer");
              }}
              className={cn(
                "transition-colors hover:text-foreground",
                activeSection === "resources" && "text-foreground",
              )}
            >
              {t.nav.allResources}
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollToElement("dimension-realm")}
              aria-label={`Learning progress: ${overall.completed} of ${overall.total} steps completed`}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/75 px-3 py-1.5 font-mono text-[11px] font-medium text-foreground shadow-xs backdrop-blur-md transition-colors hover:border-primary/40"
            >
              <span
                className="size-1.5 rounded-full bg-mint shadow-[0_0_8px_var(--mint)]"
                aria-hidden="true"
              />
              <span>
                {overall.completed} / {overall.total} {t.nav.stepsLabel}
              </span>
            </button>

            <a
              href={t.footer.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.footer.starOnGithub}
              className="group hidden items-center gap-1.5 rounded-full border border-border bg-card/75 px-3 py-1.5 font-mono text-[11px] font-medium text-muted-foreground shadow-xs backdrop-blur-md transition-colors hover:border-primary/40 hover:text-foreground sm:inline-flex"
            >
              <GitHubIcon className="size-3.5 text-foreground" />
              <Star
                className="size-3 text-amber-400 transition-transform duration-200 group-hover:scale-110 group-hover:fill-amber-400"
                aria-hidden="true"
              />
              <span>{t.footer.githubShort}</span>
            </a>

            <a
              href={t.footer.contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${t.footer.contactLabel} ${t.footer.contactHandle}`}
              className="hidden items-center gap-1.5 rounded-full border border-border bg-card/75 px-3 py-1.5 font-mono text-[11px] font-medium text-muted-foreground shadow-xs backdrop-blur-md transition-colors hover:border-primary/40 hover:text-foreground md:inline-flex"
            >
              <Send className="size-3 text-mint" aria-hidden="true" />
              <span>{t.footer.contactHandle}</span>
            </a>

            <div
              role="group"
              aria-label="Switch language"
              className="inline-flex items-center rounded-full border border-border bg-card/75 p-0.5 shadow-xs backdrop-blur-md"
            >
              <button
                type="button"
                onClick={() => setLang("en")}
                aria-pressed={lang === "en"}
                className={cn(
                  "rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                  lang === "en"
                    ? "bg-secondary text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("my")}
                aria-pressed={lang === "my"}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  lang === "my"
                    ? "bg-secondary text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                မြန်မာ
              </button>
            </div>

            <ThemeToggle />
          </div>
        </div>
        <div className="hairline-beam" aria-hidden="true" />
      </header>

      <main className="relative z-10">
        {/* ============================================================
            ACT I — HERO THRESHOLD (min-h-[100svh])
           ============================================================ */}
        <section className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-between py-12 sm:py-16">
          <div className="page-container my-auto flex flex-col items-center text-center">
            {/* Eyebrow Pill */}
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-4 py-1.5 font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl">
              <span
                className="size-2 rounded-full bg-mint shadow-[0_0_10px_var(--mint)]"
                aria-hidden="true"
              />
              {t.hero.eyebrow}
            </span>

            {/* Display Headline */}
            <h1
              className={cn(
                "mt-7 max-w-4xl text-[clamp(3rem,7.4vw,5.6rem)] font-medium leading-[1.01] tracking-[-0.048em]",
                lang === "my" && "text-[clamp(2.25rem,5.8vw,4.25rem)] leading-[1.35] tracking-normal",
              )}
            >
              <span className="text-platinum">{t.hero.headlineTop}</span>
              <br />
              <span className="text-gradient-brand">{t.hero.headlineBottom}</span>
            </h1>

            {/* Author Intro */}
            <p
              className={cn(
                "mt-6 max-w-2xl rounded-2xl border border-border/60 bg-background/45 px-5 py-4 text-sm leading-relaxed text-muted-foreground backdrop-blur-md sm:text-[15px]",
                lang === "my" && "leading-[1.75]",
              )}
            >
              {t.hero.authorIntro}
            </p>

            {/* Stats Row */}
            <div className="mt-7 grid w-full max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
              {heroStats.map(stat => (
                <div
                  key={stat.value}
                  className="dimension-glass rounded-xl px-3.5 py-3 text-center"
                >
                  <p className="font-mono text-base font-semibold tracking-tight text-foreground sm:text-lg">
                    {stat.value}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground",
                      lang === "my" && "font-sans normal-case tracking-normal text-[11px] leading-[1.5]",
                    )}
                  >
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Button
                type="button"
                size="lg"
                onClick={() => scrollToElement("dimension-realm")}
                className="rounded-full px-6"
              >
                <Compass className="size-4" aria-hidden="true" />
                {t.hero.ctaPrimary}
                <ArrowDown className="size-4" aria-hidden="true" />
              </Button>

              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => scrollToElement("resource-explorer")}
                className="rounded-full px-6"
              >
                <Library className="size-4" aria-hidden="true" />
                {t.hero.ctaSecondary}
              </Button>
            </div>

            {/* Privacy First Callout */}
            <div className="mt-6 inline-flex max-w-2xl items-start gap-2.5 rounded-2xl border border-mint/25 bg-card/65 px-4 py-2.5 text-left text-xs text-muted-foreground shadow-xs backdrop-blur-md sm:items-center sm:rounded-full sm:px-5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-mint sm:mt-0" aria-hidden="true" />
              <p className={cn("leading-relaxed", lang === "my" && "leading-[1.75]")}>
                <span className="mr-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-mint">
                  {t.privacy.badge}
                </span>
                <span className="text-foreground/85">{t.privacy.full}</span>
              </p>
            </div>
          </div>

          {/* Bottom Scroll Cue */}
          <div className="page-container mt-10 flex flex-col items-center">
            <button
              type="button"
              onClick={() => scrollToElement("warp-portal")}
              className="group inline-flex flex-col items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <span
                className={cn(
                  "font-mono text-[11px] uppercase tracking-[0.16em]",
                  lang === "my" && "font-sans normal-case tracking-normal text-xs leading-[1.75]",
                )}
              >
                {t.hero.scrollCue}
              </span>
              <ChevronDown
                className="animate-scroll-cue size-4 text-mint"
                aria-hidden="true"
              />
            </button>
          </div>
        </section>

        {/* ============================================================
            ACT II — FIRST-SCROLL DIMENSIONAL WARP SECTION (h-[125vh])
           ============================================================ */}
        <section
          ref={warpSectionRef}
          id="warp-portal"
          aria-label="Dimensional shift transition"
          className="relative h-[125vh]"
        >
          <div className="pointer-events-none sticky top-0 flex h-screen items-center justify-center px-4">
            <div
              ref={warpOverlayRef}
              style={{ opacity: 0, transform: "scale(0.94)" }}
              className="dimension-glass-strong relative w-full max-w-xl overflow-hidden rounded-3xl px-6 py-7 text-center will-change-transform sm:px-9 sm:py-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] accent-beam-mint"
              />

              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-mint">
                <Sparkles className="size-3.5" aria-hidden="true" />
                {t.warp.eyebrow}
              </p>

              <p
                className={cn(
                  "mt-3 text-xl font-medium tracking-[-0.03em] text-foreground sm:text-2xl",
                  lang === "my" && "leading-[1.55] tracking-normal",
                )}
              >
                {t.warp.title}
              </p>

              <p
                className={cn(
                  "mt-1.5 text-xs text-muted-foreground sm:text-sm",
                  lang === "my" && "leading-[1.75]",
                )}
              >
                {t.warp.subtitle}
              </p>

              {/* Glowing Warp Progress Bar */}
              <div className="mt-5">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <span>{t.warp.progressLabel}</span>
                  <span ref={warpPercentRef} className="text-mint">
                    0%
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary/80">
                  <div
                    ref={warpBarFillRef}
                    style={{ transform: "scaleX(0)" }}
                    className="h-full w-full origin-left rounded-full bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 shadow-[0_0_16px_rgba(52,211,153,0.65)] will-change-transform"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            ACT III — THE LEARNING DIMENSION (#dimension-realm)
           ============================================================ */}
        <div
          ref={realmSectionRef}
          id="dimension-realm"
          className="relative scroll-mt-20 pb-24"
        >
          {/* Sticky Dimensional HUD Bar */}
          <div className="sticky top-16 z-20 border-y border-border/80 bg-background/78 backdrop-blur-xl">
            <div className="page-container flex flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between">
              {/* Level Quick-Jump Tabs */}
              <div
                className="flex flex-wrap items-center gap-1.5"
                role="navigation"
                aria-label="Jump to curriculum level"
              >
                {ROADMAP_LEVELS.map((level, index) => {
                  const stats = levelStats[level.id] ?? {
                    completed: 0,
                    total: level.steps.length,
                    percent: 0,
                  };
                  const isActive = activeSection === "roadmap" && activeLevelIndex === index;

                  return (
                    <button
                      key={level.id}
                      type="button"
                      onClick={() => {
                        setActiveLevelIndex(index);
                        setActiveSection("roadmap");
                        scrollToElement(level.id);
                      }}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] font-medium transition-all",
                        isActive
                          ? "border-primary/45 bg-mint-soft text-foreground shadow-xs"
                          : "border-border bg-card/55 text-muted-foreground hover:border-foreground/20 hover:text-foreground",
                      )}
                    >
                      <span>{t.hud.levelShort[index] ?? `${t.level.levelPrefix} ${level.code}`}</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px]",
                          stats.completed === stats.total && stats.total > 0
                            ? "bg-success-bg text-success-foreground"
                            : "bg-background/70 text-muted-foreground",
                        )}
                      >
                        {stats.completed}/{stats.total}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Cluster: View Toggle + Overall Progress + Reset */}
              <div className="flex flex-wrap items-center justify-between gap-3 lg:justify-end">
                {/* View Mode Quick-Jump Toggle */}
                <div
                  className="inline-flex items-center rounded-full border border-border bg-card/65 p-0.5"
                  role="group"
                  aria-label="Section view jump"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection("roadmap");
                      scrollToElement(ROADMAP_LEVELS[activeLevelIndex]?.id ?? "level-01-foundations");
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors",
                      activeSection === "roadmap"
                        ? "bg-secondary text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Map className="size-3" aria-hidden="true" />
                    {t.hud.roadmapPath}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSection("resources");
                      scrollToElement("resource-explorer");
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors",
                      activeSection === "resources"
                        ? "bg-secondary text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Library className="size-3" aria-hidden="true" />
                    {t.hud.allResources}
                  </button>
                </div>

                {/* Overall Progress Bar + Reset */}
                <div className="flex items-center gap-2.5">
                  <div className="min-w-[155px]">
                    <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                      <span className="font-semibold text-foreground">
                        {overall.percent}% {t.hud.completeLabel}
                      </span>
                      <span>
                        {overall.completed} / {overall.total} {t.hud.stepsWord}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-indigo-400 transition-all duration-500 ease-out"
                        style={{ width: `${overall.percent}%` }}
                      />
                    </div>
                  </div>

                  {overall.completed > 0 && (
                    <button
                      type="button"
                      onClick={resetProgress}
                      aria-label="Reset local learning progress"
                      title={t.hud.reset}
                      className="inline-flex items-center gap-1 rounded-full border border-border bg-card/60 px-2.5 py-1 font-mono text-[10px] text-muted-foreground transition-colors hover:border-destructive/40 hover:text-destructive"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      {t.hud.reset}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Curriculum Levels + All Resources Explorer */}
          <div className="page-container mt-12 space-y-20">
            {ROADMAP_LEVELS.map(level => (
              <LevelSection
                key={level.id}
                level={level}
                stats={
                  levelStats[level.id] ?? {
                    completed: 0,
                    total: level.steps.length,
                    percent: 0,
                  }
                }
                completedSet={completedSet}
                bookmarkedSet={bookmarkedSet}
                lang={lang}
                t={t}
                onToggleComplete={handleToggleComplete}
                onToggleBookmark={toggleBookmark}
              />
            ))}

            <ResourceExplorer
              steps={ALL_STEPS}
              completedSet={completedSet}
              bookmarkedSet={bookmarkedSet}
              lang={lang}
              t={t}
              onToggleComplete={handleToggleComplete}
              onToggleBookmark={toggleBookmark}
            />
          </div>
        </div>
      </main>

      {/* Clean Open-Access Footer */}
      <footer className="relative z-10 bg-background/85 backdrop-blur-xl">
        <div className="hairline-beam" aria-hidden="true" />
        <div className="page-container flex flex-col gap-5 py-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-3">
                <Logo compact href="#portal-hero" />
                <span className={cn("text-xs text-muted-foreground", lang === "my" && "leading-[1.75]")}>
                  {t.footer.tagline}
                </span>
              </div>
              <p className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground/90", lang === "my" && "leading-[1.75]")}>
                <ShieldCheck className="size-3.5 shrink-0 text-mint" aria-hidden="true" />
                <span>{t.privacy.short}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={t.footer.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-primary/50 hover:text-primary"
              >
                <GitHubIcon className="size-3.5" />
                <Star
                  className="size-3.5 text-amber-400 transition-transform duration-200 group-hover:scale-110 group-hover:fill-amber-400"
                  aria-hidden="true"
                />
                <span>{t.footer.starOnGithub}</span>
              </a>

              <a
                href={t.footer.contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-mint/30 bg-mint-soft/70 px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-mint/60 hover:text-mint"
              >
                <Send className="size-3.5 text-mint" aria-hidden="true" />
                <span>
                  {t.footer.contactLabel} {t.footer.contactHandle}
                </span>
              </a>
            </div>
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center gap-5 border-t border-border/60 pt-4 text-xs text-muted-foreground"
          >
            <a
              href="#portal-hero"
              onClick={e => {
                e.preventDefault();
                scrollToElement("portal-hero");
              }}
              className="transition-colors hover:text-foreground"
            >
              {t.footer.backToPortal}
            </a>
            {ROADMAP_LEVELS.map((level, index) => (
              <a
                key={level.id}
                href={`#${level.id}`}
                onClick={e => {
                  e.preventDefault();
                  scrollToElement(level.id);
                }}
                className="transition-colors hover:text-foreground"
              >
                {navLevelLabels[index] ?? `${t.level.levelPrefix} ${level.code}`}
              </a>
            ))}
            <a
              href="#resource-explorer"
              onClick={e => {
                e.preventDefault();
                scrollToElement("resource-explorer");
              }}
              className="transition-colors hover:text-foreground"
            >
              {t.nav.allResources}
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
