"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { ensureGsapRegistered, gsap, ScrollTrigger, useGSAP } from "./gsap-register";
import { MotionProgressBar } from "./primitives";
import { cn } from "@/lib/utils";

export function RoadmapHandbookMotion({ children }: { children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const root = scopeRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const intro = root.querySelector<HTMLElement>("[data-handbook-intro]");
        if (intro) {
          gsap.from(intro, {
            y: 12,
            opacity: 0,
            duration: 0.5,
            ease: "power3.out",
            clearProps: "transform,opacity",
          });
        }

        root.querySelectorAll<HTMLElement>("[data-roadmap-part]").forEach((part, index) => {
          gsap.from(part, {
            y: 16,
            duration: 0.5,
            delay: index === 0 ? 0.05 : 0,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "transform",
            scrollTrigger: {
              trigger: part,
              start: "top 92%",
              once: true,
              fastScrollEnd: true,
            },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: scopeRef },
  );

  // Recalibrate ScrollSpy positions whenever a <details> section expands or collapses
  useEffect(() => {
    const root = scopeRef.current;
    if (!root) return;
    const handleToggle = () => window.requestAnimationFrame(() => ScrollTrigger.refresh());
    const details = root.querySelectorAll("details[data-roadmap-part]");
    details.forEach(node => node.addEventListener("toggle", handleToggle));
    return () => {
      details.forEach(node => node.removeEventListener("toggle", handleToggle));
    };
  }, []);

  return <div ref={scopeRef}>{children}</div>;
}

export type RoadmapTocItem = {
  id: string;
  title: string;
  partNumber: string;
  completedCount: number;
  requiredCount: number;
  complete: boolean;
};

export function RoadmapScrollSpyToc({
  roadmapTitle,
  overallPercent,
  items,
}: {
  roadmapTitle: string;
  overallPercent: number;
  items: RoadmapTocItem[];
}) {
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");

  useEffect(() => {
    ensureGsapRegistered();
    if (!items.length) return;

    const triggers = items
      .map(item => {
        const target = document.getElementById(`part-${item.id}`);
        if (!target) return null;
        return ScrollTrigger.create({
          trigger: target,
          start: "top 34%",
          end: "bottom 34%",
          onEnter: () => setActiveId(item.id),
          onEnterBack: () => setActiveId(item.id),
        });
      })
      .filter((t): t is ScrollTrigger => t !== null);

    return () => {
      triggers.forEach(t => t.kill());
    };
  }, [items]);

  return (
    <aside className="hidden xl:sticky xl:top-24 xl:block" aria-label="Roadmap parts navigation">
      <div className="glass-panel rounded-xl p-5">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">On this roadmap</p>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">{overallPercent}%</span>
          </div>
          <MotionProgressBar percentage={overallPercent} label={`${roadmapTitle} overall completion`} className="mt-2" />
        </div>

        <ol className="mt-5 space-y-1.5 border-t border-border pt-4">
          {items.map(item => {
            const isActive = activeId === item.id;
            return (
              <li key={item.id}>
                <a
                  href={`#part-${item.id}`}
                  aria-current={isActive ? "location" : undefined}
                  onClick={() => setActiveId(item.id)}
                  className={cn(
                    "group flex items-start gap-2.5 rounded-lg border-l-2 px-2.5 py-2 text-xs transition-colors",
                    isActive
                      ? "border-primary bg-mint-soft text-primary"
                      : "border-transparent text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border font-mono text-[10px] font-semibold transition-colors",
                      item.complete
                        ? "border-success-border bg-success-bg text-success-foreground"
                        : isActive
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-border bg-surface text-muted-foreground",
                    )}
                  >
                    {item.complete ? <Check className="size-3" aria-hidden="true" /> : item.partNumber}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block leading-snug transition-colors",
                        isActive ? "font-semibold text-foreground" : "font-medium text-foreground/85 group-hover:text-foreground",
                      )}
                    >
                      {item.title}
                    </span>
                    <span className="mt-0.5 block font-mono text-[10px] text-muted-foreground">
                      {item.completedCount}/{item.requiredCount} required
                    </span>
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      </div>
    </aside>
  );
}
