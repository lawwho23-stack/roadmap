"use client";

import { useRef, useState } from "react";
import { Check } from "lucide-react";
import { ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from "@/components/motion/gsap-register";
import { cn } from "@/lib/utils";

type Stage = {
  part: string;
  title: string;
  focus: string;
  sourceCount: number;
  sources: string[];
  threshold: number;
};

const STAGES: Stage[] = [
  {
    part: "01",
    title: "Basic and Foundations",
    focus: "Claude Code workflows, CLAUDE.md, Skills, Hooks, MCP & UI craft.",
    sourceCount: 5,
    sources: ["Claude Code Docs", "Panaversity", "freeCodeCamp"],
    threshold: 0.14,
  },
  {
    part: "02",
    title: "Software, Web and Stacks",
    focus: "Next.js + Supabase, System Design, React Native + Neon & CI/CD.",
    sourceCount: 4,
    sources: ["Next.js & Supabase", "System Design", "React Native", "Deploy & CI/CD"],
    threshold: 0.5,
  },
  {
    part: "03",
    title: "Deep Technical and Agentic AI",
    focus: "AI engineering from scratch, Hugging Face Agents, Odin & Andrew Ng.",
    sourceCount: 4,
    sources: ["AI Eng from Scratch", "Hugging Face", "The Odin Project", "DeepLearning.AI"],
    threshold: 0.82,
  },
];

export function StudioRoadmap() {
  const containerRef = useRef<HTMLDivElement>(null);
  const spineFillRef = useRef<HTMLDivElement>(null);
  const beaconRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [completedAll, setCompletedAll] = useState(false);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const container = containerRef.current;
      const spineFill = spineFillRef.current;
      const beacon = beaconRef.current;
      if (!container || !spineFill || !beacon) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const update = (progress: number) => {
          const clamped = Math.max(0, Math.min(1, progress));
          spineFill.style.transform = `scaleY(${clamped})`;
          beacon.style.top = `${clamped * 100}%`;

          let idx = 0;
          for (let i = 0; i < STAGES.length; i++) {
            if (clamped >= STAGES[i].threshold) idx = i;
          }
          setActiveIndex(prev => (prev === idx ? prev : idx));
          setCompletedAll(prev => {
            const done = clamped >= 0.96;
            return prev === done ? prev : done;
          });
        };

        update(0.04);

        const trigger = ScrollTrigger.create({
          trigger: container,
          start: "top 68%",
          end: "bottom 58%",
          scrub: 0.35,
          onUpdate: self => update(self.progress),
        });

        container.querySelectorAll<HTMLElement>("[data-stage-row]").forEach(row => {
          gsap.from(row, {
            y: 18,
            duration: 0.55,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "transform",
            scrollTrigger: {
              trigger: row,
              start: "top 90%",
              once: true,
              fastScrollEnd: true,
            },
          });
        });

        return () => trigger.kill();
      });

      mm.add("(prefers-reduced-motion: reduce)", () => {
        spineFill.style.transform = "scaleY(1)";
        beacon.style.top = "100%";
      });

      return () => mm.revert();
    },
    { scope: containerRef },
  );

  return (
    <div className="relative">
      {/* Minimal architectural section header */}
      <div className="mb-12 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Roadmap</p>
          <h2 className="mt-2.5 text-2xl font-medium tracking-[-0.03em] text-foreground sm:text-3xl">
            3 stages. 13 real sources.
          </h2>
        </div>
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/75 px-3.5 py-1.5 font-mono text-xs text-muted-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <span className="size-1.5 rounded-full bg-mint shadow-[0_0_8px_var(--mint)]" aria-hidden="true" />
          <span>
            Stage <strong className="font-medium text-foreground">{STAGES[activeIndex].part}</strong> / 03
          </span>
        </div>
      </div>

      {/* Illuminated Scroll-Spine Editorial Timeline */}
      <div ref={containerRef} className="relative pl-9 sm:pl-12">
        {/* Precision Vertical Track */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-4 bottom-4 left-[13px] w-px bg-border sm:left-[17px]"
        >
          {/* Glowing Indigo -> Sky -> Mint progress beam */}
          <div
            ref={spineFillRef}
            className="h-full w-full origin-top scale-y-0 bg-gradient-to-b from-indigo via-sky-400 to-mint shadow-[0_0_14px_rgba(52,211,153,0.55)] will-change-transform"
          />
          {/* Traveling luminous comet head */}
          <div
            ref={beaconRef}
            className="absolute left-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-mint shadow-[0_0_16px_4px_rgba(52,211,153,0.65)] will-change-[top]"
            style={{ top: "4%" }}
          />
        </div>

        <div className="divide-y divide-border border-y border-border">
          {STAGES.map((stage, idx) => {
            const passed = idx < activeIndex || completedAll;
            const active = idx === activeIndex && !completedAll;

            return (
              <article
                key={stage.part}
                data-stage-row
                className={cn(
                  "group relative py-8 transition-colors duration-300 sm:py-10",
                  active && "bg-gradient-to-r from-indigo/[0.04] via-mint/[0.03] to-transparent",
                )}
              >
                {/* Node perched directly on the left scroll spine */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-9 -left-9 flex size-7 items-center justify-center rounded-full border font-mono text-[11px] font-medium transition-all duration-300 sm:top-10 sm:-left-12 sm:size-9 sm:text-xs",
                    passed
                      ? "border-mint/60 bg-gradient-to-b from-emerald-400 to-emerald-600 text-emerald-950 shadow-[0_0_18px_rgba(52,211,153,0.4)]"
                      : active
                        ? "border-mint/70 bg-card text-mint shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_22px_rgba(52,211,153,0.38)]"
                        : "border-border bg-card text-muted-foreground",
                  )}
                >
                  {passed ? <Check className="size-3.5 sm:size-4" /> : stage.part}
                </span>

                {/* Subtle top specular light sweep when active */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 -top-px h-px transition-opacity duration-300",
                    active
                      ? "bg-gradient-to-r from-mint/70 via-indigo/40 to-transparent opacity-100"
                      : "opacity-0",
                  )}
                />

                <div className="grid gap-5 pl-1 sm:pl-2 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-10">
                  <div>
                    <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em]">
                      <span className={cn(active || passed ? "text-mint" : "text-indigo")}>Part {stage.part}</span>
                      <span aria-hidden="true" className="text-border">
                        /
                      </span>
                      <span className="text-muted-foreground">{stage.sourceCount} sources</span>
                    </div>
                    <h3
                      className={cn(
                        "mt-2 text-xl font-medium tracking-[-0.025em] transition-colors sm:text-2xl",
                        active ? "text-foreground" : "text-foreground/90 group-hover:text-foreground",
                      )}
                    >
                      {stage.title}
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                      {stage.focus}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 lg:justify-end">
                    {stage.sources.map(src => (
                      <span
                        key={src}
                        className={cn(
                          "rounded-full border px-3 py-1 font-mono text-[11px] transition-colors",
                          active
                            ? "border-mint/25 bg-card/90 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                            : "border-border bg-card/60 text-muted-foreground",
                        )}
                      >
                        {src}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
