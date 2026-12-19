"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ChevronDown, Compass, Gift, Library, Send, ShieldCheck, Sparkles, Star, TreePine } from "lucide-react";

import { ALL_STEPS, ROADMAP_LEVELS } from "@/data/roadmap";
import { useLanguage } from "@/hooks/use-language";
import { useLearningProgress } from "@/hooks/use-learning-progress";
import { festiveYear, getFestiveCountdown, useFestive, type FestiveCountdown } from "@/hooks/use-festive";
import { dimensionState, triggerCelebration, triggerDimensionPulse, triggerSleigh } from "@/components/three/dimension-state";
import { DimensionCanvas } from "@/components/three/dimension-canvas";
import {
  ensureGsapRegistered,
  gsap,
  MOTION_OK,
  ScrollTrigger,
  SplitText,
  useGSAP,
} from "@/components/motion/gsap-register";
import { burstParticles, CursorGlow, flashClass, SnowTrail, useMagnetic, useTilt } from "@/components/motion/interactions";
import { GitHubIcon, SiteHeader, type ActiveSection } from "@/components/landing/site-header";
import { JourneyOverview } from "@/components/landing/journey-overview";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { LevelSection } from "@/components/landing/level-section";
import { ResourceExplorer } from "@/components/landing/resource-explorer";
import { cn } from "@/lib/utils";


const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};

const WAYPOINTS = [
  { at: 1 / 3, label: "L1", color: "var(--mint)" },
  { at: 2 / 3, label: "L2", color: "var(--indigo)" },
  { at: 1, label: "L3", color: "var(--violet)" },
] as const;

function Magnetic({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useMagnetic(ref);
  return (
    <div ref={ref} className={cn("inline-flex", className)}>
      {children}
    </div>
  );
}

function StatTile({ value, label, lang }: { value: string; label: string; lang: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useTilt(ref, { max: 8, lift: 4 });
  const numeric = /^\d+%?$/.test(value);
  return (
    <div
      ref={ref}
      data-hero-intro
      data-hero-stat
      className="dimension-glass glass-hover relative rounded-xl px-3.5 py-3 text-center"
    >
      <p className="font-mono text-base font-semibold tracking-tight text-foreground sm:text-lg">
        <span data-count={numeric ? value : undefined} className="tabular-nums">
          {value}
        </span>
      </p>
      <p
        className={cn(
          "mt-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground",
          lang === "my" && "font-sans normal-case tracking-normal text-[11px] leading-[1.5]",
        )}
      >
        {label}
      </p>
    </div>
  );
}

/**
 * Split a headline line into chars. Gradient-clipped text (background-clip:text) does not paint
 * through transformed children, so each char receives its own slice of the parent gradient.
 */
function splitGradientLine(line: HTMLElement) {
  const style = getComputedStyle(line);
  const bgImage = style.backgroundImage;
  const clipsText =
    bgImage !== "none" &&
    (style.backgroundClip === "text" || style.getPropertyValue("-webkit-background-clip") === "text");

  const split = SplitText.create(line, {
    type: "lines,words,chars",
    mask: "lines",
    aria: "none",
    tag: "span",
    charsClass: "split-char",
  });

  split.masks.forEach(mask => {
    const m = mask as HTMLElement;
    m.style.padding = "0.08em 0.04em 0.16em";
    m.style.margin = "-0.08em -0.04em -0.16em";
  });

  if (clipsText) {
    const rect = line.getBoundingClientRect();
    const [sx = "100%", sy = "100%"] = style.backgroundSize.split(" ");
    const toPx = (v: string, base: number) =>
      v.endsWith("%") ? (parseFloat(v) / 100) * base : v === "auto" ? base : parseFloat(v) || base;
    const bw = toPx(sx, rect.width);
    const bh = toPx(sy, rect.height);
    split.chars.forEach(char => {
      const c = char as HTMLElement;
      const r = c.getBoundingClientRect();
      c.style.backgroundImage = bgImage;
      c.style.backgroundSize = `${bw}px ${bh}px`;
      c.style.backgroundPosition = `${rect.left - r.left}px ${rect.top - r.top}px`;
      c.style.color = "transparent";
    });
    line.style.backgroundImage = "none";
  }

  return {
    split,
    revert: () => {
      split.revert();
      line.style.removeProperty("background-image");
    },
  };
}

/** Festive greeting: per-char gradient flip for Latin text, whole-line rise for Burmese (never split). */
function revealGreeting(line: HTMLElement, burmese: boolean, tl: gsap.core.Timeline, at: number) {
  if (burmese) {
    tl.from(line, { y: 14, opacity: 0, duration: 0.8, ease: "expo.out", clearProps: "transform,opacity" }, at);
    return null;
  }
  const { split, revert } = splitGradientLine(line);
  gsap.set(split.chars, { transformPerspective: 500, transformOrigin: "50% 100%" });
  tl.from(
    split.chars,
    { yPercent: 90, rotationX: -60, opacity: 0, duration: 0.8, ease: "expo.out", stagger: 0.016, onComplete: revert },
    at,
  );
  return revert;
}

export function DimensionExperience() {
  const containerRef = useRef<HTMLDivElement>(null);
  const warpSectionRef = useRef<HTMLElement>(null);
  const realmSectionRef = useRef<HTMLDivElement>(null);
  const warpOverlayRef = useRef<HTMLDivElement>(null);
  const warpBarFillRef = useRef<HTMLDivElement>(null);
  const warpPercentRef = useRef<HTMLSpanElement>(null);
  const warpAltRef = useRef<HTMLSpanElement>(null);
  const warpZoneRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const warpWaypointRefs = useRef<(HTMLDivElement | null)[]>([]);
  const warpScanRef = useRef<HTMLDivElement>(null);
  const warpVeilRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const progressChipRef = useRef<HTMLButtonElement>(null);
  const introPendingRef = useRef<boolean | null>(null);

  const [activeLevelIndex, setActiveLevelIndex] = useState(0);
  const [activeSection, setActiveSection] = useState<ActiveSection>("hero");
  const { lang, setLang, t } = useLanguage();
  const { festive, ready: festiveReady, setFestive } = useFestive();
  const greetingRef = useRef<HTMLParagraphElement>(null);
  // Rendered on the server too (no layout shift); the text is re-checked every minute on the client
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  const countdown: FestiveCountdown = getFestiveCountdown(now);
  const greetingYear = festiveYear(now);

  const countdownLabel =
    countdown.kind === "countdown"
        ? t.festive.countdown(countdown.days)
        : countdown.kind === "christmas"
          ? t.festive.christmasDay
          : t.festive.newYear(countdown.year);

  const navLevelLabels = [t.nav.level01, t.nav.level02, t.nav.level03] as const;
  const heroStats = [
    { value: "3", label: t.hero.statLevels },
    { value: String(ALL_STEPS.length), label: t.hero.statSources },
    { value: "100%", label: t.hero.statFree },
    { value: "Local", label: t.hero.statLocal },
  ] as const;

  const {
    hydrated,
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

  // All 13 complete → the header chip glows in dawn pink for 4s (never on initial load)
  const prevCompletedRef = useRef<number | null>(null);
  useEffect(() => {
    if (!hydrated) return;
    const prev = prevCompletedRef.current;
    prevCompletedRef.current = overall.completed;
    if (prev !== null && prev < overall.total && overall.completed === overall.total && overall.total > 0) {
      flashClass(progressChipRef.current, "chip-dawn", 4000);
      triggerCelebration();
      if (document.documentElement.classList.contains("festive")) triggerSleigh();
    }
  }, [hydrated, overall.completed, overall.total]);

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

      const reduceMql = window.matchMedia("(prefers-reduced-motion: reduce)");
      let lastZone = -1;

      const updateWarpHud = (progress: number) => {
        const clamped = Math.max(0, Math.min(1, progress));
        dimensionState.warpProgress = clamped;
        const reduce = reduceMql.matches;

        // Aurora Passage curve: in 0.06→0.22 (smoothstep), hold, out 0.78→0.94
        let opacity: number;
        if (reduce) {
          opacity = clamped >= 0.06 && clamped <= 0.94 ? 1 : 0;
        } else {
          opacity = smoothstep(0.06, 0.22, clamped) * (1 - smoothstep(0.78, 0.94, clamped));
        }

        const card = warpOverlayRef.current;
        if (card) {
          card.style.opacity = opacity.toFixed(3);
          if (reduce) {
            card.style.transform = "none";
          } else {
            const scale = 0.94 + opacity * 0.06;
            const parallax = 28 - 56 * clamped;
            card.style.transform = `translate3d(0, ${parallax.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          }
          const scan = warpScanRef.current;
          if (scan) {
            scan.style.transform = `translate3d(0, ${(clamped * card.offsetHeight).toFixed(1)}px, 0)`;
          }
        }

        if (warpVeilRef.current) {
          const bell = Math.max(0, 1 - Math.abs(clamped - 0.55) / 0.32);
          warpVeilRef.current.style.opacity = (0.35 * bell * bell * (3 - 2 * bell)).toFixed(3);
        }

        if (warpBarFillRef.current) {
          warpBarFillRef.current.style.transform = `scaleX(${clamped.toFixed(4)})`;
        }

        if (warpPercentRef.current) {
          warpPercentRef.current.textContent = `${Math.round(clamped * 100)}%`;
        }

        if (warpAltRef.current) {
          warpAltRef.current.textContent = String(Math.round(clamped * 320)).padStart(3, "0");
        }

        const zone = clamped < 0.35 ? 0 : clamped < 0.75 ? 1 : 2;
        if (zone !== lastZone) {
          lastZone = zone;
          warpZoneRefs.current.forEach((el, i) => {
            if (el) el.dataset.active = String(i === zone);
          });
        }

        warpWaypointRefs.current.forEach((el, i) => {
          if (!el) return;
          const lit = String(clamped >= WAYPOINTS[i].at - 0.001);
          if (el.dataset.lit !== lit) el.dataset.lit = lit;
        });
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

      // Journey overview active-section tracking (hero above it)
      const journeyEl = document.getElementById("journey");
      if (journeyEl) {
        ScrollTrigger.create({
          trigger: journeyEl,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveSection("journey"),
          onEnterBack: () => setActiveSection("journey"),
          onLeaveBack: () => setActiveSection("hero"),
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
            setActiveSection(`level-${idx}` as ActiveSection);
          },
          onEnterBack: () => {
            dimensionState.activeLevelIndex = idx;
            setActiveLevelIndex(idx);
            setActiveSection(`level-${idx}` as ActiveSection);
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

  // ACT I — hero load choreography (one timeline, motion-allowed only, plays once)
  useGSAP(
    () => {
      ensureGsapRegistered();
      const root = document.documentElement;
      const container = containerRef.current;
      if (!container) return;
      // Decide once (StrictMode re-runs this effect after the attribute is already gone)
      if (introPendingRef.current === null) introPendingRef.current = root.dataset.intro === "pending";
      const pending = introPendingRef.current;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        // If the safety net already revealed the page (slow hydration), don't hide it again.
        if (!pending) return;
        root.removeAttribute("data-intro");

        const q = (sel: string) => Array.from(container.querySelectorAll<HTMLElement>(sel));
        const header = q("[data-intro-header]");
        const eyebrow = q("[data-intro-eyebrow]");
        const intro = q("[data-intro-paragraph]");
        const stats = q("[data-hero-stat]");
        const ctas = q("[data-intro-cta]");
        const privacy = q("[data-intro-privacy]");
        const cue = q("[data-intro-cue]");
        const h1 = headlineRef.current;
        const lines = h1 ? Array.from(h1.querySelectorAll<HTMLElement>("[data-headline-line]")) : [];

        const reverts: (() => void)[] = [];
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            reverts.forEach(fn => fn());
            reverts.length = 0;
          },
        });

        tl.from(header, { y: -16, opacity: 0, duration: 0.6 }, 0);
        // Scene "dawns up" alongside the UI (the scene also self-ramps; this only gates it further)
        tl.fromTo(dimensionState, { introProgress: 0 }, { introProgress: 1, duration: 2.2, ease: "power2.out" }, 0);
        tl.from(eyebrow, { y: 12, scale: 0.96, opacity: 0, duration: 0.55 }, 0.15);
        const greeting = q("[data-intro-greeting]")[0];
        if (greeting && root.classList.contains("festive")) {
          let myLang = false;
          try {
            myLang = window.localStorage.getItem("ac-lang") === "my";
          } catch {
            myLang = false;
          }
          const revert = revealGreeting(greeting, myLang, tl, 0.25);
          if (revert) reverts.push(revert);
        }

        if (h1 && lines.length) {
          let savedLang: string | null = null;
          try {
            savedLang = window.localStorage.getItem("ac-lang");
          } catch {
            savedLang = null;
          }
          if (savedLang === "my" || h1.dataset.lang === "my") {
            // Burmese: never split by characters (breaks glyph shaping) — animate whole lines
            tl.from(lines, { yPercent: 40, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.12 }, 0.3);
          } else {
            lines.forEach((line, i) => {
              const { split, revert } = splitGradientLine(line);
              reverts.push(revert);
              gsap.set(split.chars, { transformPerspective: 600, transformOrigin: "50% 100%" });
              tl.from(
                split.chars,
                {
                  yPercent: 110,
                  rotationX: -70,
                  opacity: 0,
                  duration: 0.9,
                  ease: "expo.out",
                  stagger: 0.022,
                },
                0.3 + i * 0.25,
              );
            });
          }
        }

        tl.from(intro, { y: 16, opacity: 0, duration: 0.7 }, 0.85);
        tl.from(stats, { y: 22, scale: 0.95, opacity: 0, duration: 0.7, stagger: 0.07 }, 1.0);
        q("[data-count]").forEach((el, i) => {
          const raw = el.dataset.count ?? "";
          const target = parseInt(raw, 10);
          if (!Number.isFinite(target)) return;
          const suffix = raw.endsWith("%") ? "%" : "";
          const counter = { v: 0 };
          tl.to(
            counter,
            {
              v: target,
              duration: 0.9,
              ease: "power2.out",
              onUpdate: () => {
                el.textContent = `${Math.round(counter.v)}${suffix}`;
              },
              onComplete: () => {
                el.textContent = raw;
              },
            },
            1.0 + i * 0.07,
          );
        });
        tl.from(ctas, { y: 14, opacity: 0, duration: 0.6, stagger: 0.08, clearProps: "opacity" }, 1.2);
        tl.from(privacy, { y: 10, opacity: 0, duration: 0.6 }, 1.35);
        tl.from(cue, { opacity: 0, duration: 0.5 }, 1.7);

        return () => {
          tl.progress(1);
          reverts.forEach(fn => fn());
        };
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  // Festive greeting reveal when the user switches the festive theme ON (initial load is part of the hero intro)
  const prevFestiveRef = useRef<boolean | null>(null);
  useGSAP(
    () => {
      if (!festiveReady) return;
      const prev = prevFestiveRef.current;
      prevFestiveRef.current = festive;
      const line = greetingRef.current;
      if (prev === null || prev || !festive || !line) return;
      ensureGsapRegistered();
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => revealGreeting(line, lang === "my", gsap.timeline(), 0.05));
      return () => mm.revert();
    },
    { dependencies: [festive, festiveReady] },
  );

  const handleSleighChip = (e: React.MouseEvent<HTMLButtonElement>) => {
    triggerSleigh();
    burstParticles(e.currentTarget, "var(--gold-bright)");
  };

  // Language switch: re-reveal the headline lines (no char split, safe for Burmese)
  const firstLangRef = useRef(true);
  useGSAP(
    () => {
      if (firstLangRef.current) {
        firstLangRef.current = false;
        return;
      }
      const h1 = headlineRef.current;
      if (!h1) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from(h1.querySelectorAll("[data-headline-line]"), {
          yPercent: 30,
          opacity: 0,
          duration: 0.7,
          ease: "expo.out",
          stagger: 0.1,
          clearProps: "transform,opacity",
        });
      });
      return () => mm.revert();
    },
    { dependencies: [lang] },
  );

  return (
    <div
      ref={containerRef}
      id="portal-hero"
      className="relative min-h-screen overflow-x-clip bg-background text-foreground"
    >
      {/* Fixed 3D Dimensional Portal & Learning Realm Background */}
      <DimensionCanvas />

      {/* Readability veil + bottom fog over the WebGL sky */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(ellipse_at_50%_0%,transparent_30%,var(--background)_100%)] opacity-50"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[linear-gradient(to_top,var(--background)_0%,transparent_28%)] opacity-60"
      />
      <CursorGlow />

      <SiteHeader
        lang={lang}
        setLang={setLang}
        t={t}
        overall={overall}
        levelStats={levelStats}
        activeSection={activeSection}
        onNavigate={scrollToElement}
        onReset={resetProgress}
        chipRef={progressChipRef}
        festive={festive}
        onToggleFestive={() => setFestive(!festive)}
      />
      <SnowTrail active={festive} />

      <main className="relative z-10">
        {/* ============================================================
            ACT I — HERO THRESHOLD (min-h-[100svh])
           ============================================================ */}
        <section className="relative flex min-h-[calc(100svh-4rem)] flex-col justify-between py-12 sm:py-16">
          <div className="page-container my-auto flex flex-col items-center text-center">
            <div className="flex flex-wrap items-center justify-center gap-2">
              {/* Eyebrow Pill */}
              <span
                data-hero-intro
                data-intro-eyebrow
                className="inline-flex items-center gap-2.5 rounded-full border border-border bg-card/70 px-4 py-1.5 font-mono text-[11px] font-medium tracking-[0.06em] text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-xl"
              >
                <span className="eyebrow-dot" aria-hidden="true" />
                {t.hero.eyebrow}
              </span>
              <button
                type="button"
                onClick={handleSleighChip}
                title={t.festive.sleighHint}
                className={cn(
                  "festive-only festive-chip festive-dust relative inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-medium text-foreground shadow-xs backdrop-blur-xl transition-transform hover:-translate-y-0.5",
                  lang === "my" ? "leading-[1.6]" : "font-mono tracking-[0.04em]",
                )}
              >
                <Gift className="size-3.5 text-[var(--holly)]" aria-hidden="true" />
                <span suppressHydrationWarning>{countdownLabel}</span>
                <span className="sr-only"> — {t.festive.sleighHint}</span>
              </button>
            </div>

            <p
              key={`greeting-${lang}`}
              ref={greetingRef}
              data-hero-intro
              data-intro-greeting
              suppressHydrationWarning
              className={cn(
                "festive-only festive-greeting mt-6 max-w-3xl text-[clamp(1.5rem,3.2vw,2.1rem)] font-medium tracking-[-0.02em]",
                lang === "my" && "text-[clamp(1.3rem,2.8vw,1.8rem)] leading-[1.6] tracking-normal",
              )}
            >
              {t.festive.greeting(greetingYear)}
            </p>

            {/* Display Headline (SplitText reveal; accessible name lives on the h1) */}
            <h1
              key={lang}
              ref={headlineRef}
              data-hero-intro
              data-lang={lang}
              aria-label={`${t.hero.headlineTop} ${t.hero.headlineBottom}`}
              className={cn(
                "mt-7 max-w-4xl text-[clamp(3rem,7.4vw,5.6rem)] font-medium leading-[1.01] tracking-[-0.048em] [perspective:900px]",
                lang === "my" && "text-[clamp(2.25rem,5.8vw,4.25rem)] leading-[1.35] tracking-normal",
              )}
            >
              <span data-headline-line className="text-platinum block">
                {t.hero.headlineTop}
              </span>
              <span data-headline-line className="text-gradient-brand animate-aurora-text block pb-[0.06em]">
                {t.hero.headlineBottom}
              </span>
            </h1>

            {/* Author Intro */}
            <p
              data-hero-intro
              data-intro-paragraph
              className={cn(
                "mt-6 max-w-2xl rounded-2xl border border-border/60 bg-background/45 px-5 py-4 text-sm leading-relaxed text-muted-foreground backdrop-blur-md sm:text-[15px]",
                lang === "my" && "leading-[1.75]",
              )}
            >
              {t.hero.authorIntro}
            </p>

            {/* Stats Row */}
            <div className="mt-7 grid w-full max-w-2xl grid-cols-2 gap-2.5 [perspective:900px] sm:grid-cols-4 sm:gap-3">
              {heroStats.map(stat => (
                <StatTile key={stat.value} value={stat.value} label={stat.label} lang={lang} />
              ))}
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Magnetic className="group/cta relative rounded-full" >
                <span data-hero-intro data-intro-cta className="relative inline-flex rounded-full">
                  <span aria-hidden="true" className="cta-aurora-ring" />
                  <Button
                    type="button"
                    size="lg"
                    onClick={() => scrollToElement("journey")}
                    className="cta-aurora rounded-full px-6"
                  >
                    <Compass data-magnetic-inner className="size-4" aria-hidden="true" />
                    {t.hero.ctaPrimary}
                    <ArrowDown data-magnetic-inner className="size-4" aria-hidden="true" />
                  </Button>
                </span>
              </Magnetic>

              <Magnetic className="rounded-full">
                <span data-hero-intro data-intro-cta className="inline-flex rounded-full">
                  <Button
                    type="button"
                    size="lg"
                    variant="outline"
                    onClick={() => scrollToElement("resource-explorer")}
                    className="rounded-full px-6"
                  >
                    <Library data-magnetic-inner className="size-4" aria-hidden="true" />
                    {t.hero.ctaSecondary}
                  </Button>
                </span>
              </Magnetic>
            </div>

            {/* Privacy First Callout */}
            <div
              data-hero-intro
              data-intro-privacy
              className="mt-6 inline-flex max-w-2xl items-start gap-2.5 rounded-2xl border border-mint/25 bg-card/65 px-4 py-2.5 text-left text-xs text-muted-foreground shadow-xs backdrop-blur-md sm:items-center sm:rounded-full sm:px-5"
            >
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
          <div data-hero-intro data-intro-cue className="page-container mt-10 flex flex-col items-center">
            <button
              type="button"
              onClick={() => scrollToElement("warp-portal")}
              className="group inline-flex flex-col items-center gap-1.5 rounded-lg text-muted-foreground transition-colors hover:text-foreground"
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
          aria-label="Aurora passage transition"
          className="relative h-[125vh]"
        >
          <div className="pointer-events-none sticky top-0 flex h-screen items-center justify-center overflow-hidden px-4">
            {/* Aurora edge veil: brightens the screen edges while passing through the curtains */}
            <div
              ref={warpVeilRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_42%,color-mix(in_srgb,var(--aurora-1)_22%,transparent)_78%,color-mix(in_srgb,var(--aurora-3)_26%,transparent)_100%)]"
            />

            <div
              ref={warpOverlayRef}
              style={{ opacity: 0, transform: "translate3d(0, 28px, 0) scale(0.94)" }}
              className="dimension-glass-strong aurora-border relative w-full max-w-xl overflow-hidden rounded-3xl px-6 py-7 text-center will-change-transform sm:px-9 sm:py-8"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] accent-beam-aurora"
              />
              {/* Scan line follows the ascent */}
              <div
                ref={warpScanRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--aurora-1)_30%,var(--aurora-2)_50%,var(--aurora-3)_70%,transparent)] opacity-60"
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

              {/* Altitude telemetry */}
              <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-background/40 px-3.5 py-2 font-mono text-[11px] text-muted-foreground">
                <span className="tabular-nums">
                  <span className="uppercase tracking-[0.14em]">{t.warp.altitudeLabel}</span>{" "}
                  <span className="text-foreground">
                    <span ref={warpAltRef}>000</span> km
                  </span>
                </span>
                <span className="relative grid text-right">
                  {t.warp.zones.map((zone, i) => (
                    <span
                      key={zone}
                      ref={el => {
                        warpZoneRefs.current[i] = el;
                      }}
                      data-active={i === 0 ? "true" : "false"}
                      className="col-start-1 row-start-1 text-glacier opacity-0 transition-opacity duration-300 data-[active=true]:opacity-100"
                    >
                      {zone}
                    </span>
                  ))}
                </span>
              </div>

              {/* Ascent progress with L1/L2/L3 waypoints */}
              <div className="mt-4">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  <span>{t.warp.progressLabel}</span>
                  <span ref={warpPercentRef} className="text-mint tabular-nums">
                    0%
                  </span>
                </div>
                <div className="progress-track mt-1.5 h-1.5 w-full overflow-hidden rounded-full">
                  <div
                    ref={warpBarFillRef}
                    style={{ transform: "scaleX(0)" }}
                    className="progress-aurora h-full w-full origin-left rounded-full will-change-transform"
                  />
                </div>
                <div className="relative mt-2 h-5">
                  {WAYPOINTS.map((wp, i) => (
                    <div
                      key={wp.label}
                      ref={el => {
                        warpWaypointRefs.current[i] = el;
                      }}
                      data-lit="false"
                      style={{ left: `${wp.at * 100}%`, ["--wp-color" as string]: wp.color }}
                      className={cn(
                        "absolute top-0 flex flex-col gap-1",
                        i === WAYPOINTS.length - 1 ? "-translate-x-full items-end" : "-translate-x-1/2 items-center",
                      )}
                    >
                      <span className="waypoint-dot" />
                      <span className="waypoint-label font-mono text-[9px] tracking-[0.14em] text-muted-foreground">
                        {wp.label}
                      </span>
                    </div>
                  ))}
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
          {/* Curriculum Levels + All Resources Explorer */}
          <div className="page-container space-y-16 sm:space-y-20">
            <JourneyOverview
              t={t}
              lang={lang}
              overall={overall}
              levelStats={levelStats}
              activeLevelIndex={activeSection.startsWith("level-") ? activeLevelIndex : null}
              onNavigate={scrollToElement}
              onReset={resetProgress}
            />

            {ROADMAP_LEVELS.map((level, levelIndex) => (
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
                isActive={activeSection === `level-${levelIndex}`}
                hydrated={hydrated}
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
              <p
                className={cn(
                  "festive-only inline-flex items-center gap-1.5 text-xs font-medium text-[var(--holly)]",
                  lang === "my" && "leading-[1.75]",
                )}
              >
                <TreePine className="size-3.5 shrink-0 text-[var(--pine)]" aria-hidden="true" />
                <span>{t.festive.footer}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={t.footer.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex items-center gap-1.5 rounded-full border border-border bg-card/80 px-3.5 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-[color-mix(in_srgb,var(--aurora-2)_45%,transparent)] hover:text-foreground"
              >
                <GitHubIcon className="size-3.5" />
                <Star
                  className="size-3.5 text-dawn transition-transform duration-200 group-hover:scale-110 group-hover:rotate-12 group-hover:fill-[var(--dawn)]"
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
            <a
              href="#journey"
              onClick={e => {
                e.preventDefault();
                scrollToElement("journey");
              }}
              className="transition-colors hover:text-foreground"
            >
              {t.nav.journey}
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
