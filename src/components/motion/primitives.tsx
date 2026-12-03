"use client";

import { useRef, type ReactNode } from "react";
import { ensureGsapRegistered, gsap, useGSAP } from "./gsap-register";
import { cn } from "@/lib/utils";

export function MotionReveal({
  children,
  className,
  y = 20,
  delay = 0,
  duration = 0.6,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  delay?: number;
  duration?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const el = ref.current;
      if (!el) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from(el, {
          y,
          ...(immediate ? { opacity: 0 } : { immediateRender: false }),
          duration,
          delay,
          ease: "power3.out",
          clearProps: "transform,opacity",
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: el,
                  start: "top 92%",
                  once: true,
                  fastScrollEnd: true,
                },
              }),
        });
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [y, delay, duration, immediate] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function MotionStagger({
  children,
  className,
  stagger = 0.06,
  y = 16,
  duration = 0.55,
  immediate = false,
}: {
  children: ReactNode;
  className?: string;
  stagger?: number;
  y?: number;
  duration?: number;
  immediate?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const container = ref.current;
      if (!container) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const flagged = container.querySelectorAll<HTMLElement>("[data-motion-item]");
        const targets = flagged.length > 0 ? Array.from(flagged) : Array.from(container.children);
        if (!targets.length) return;

        gsap.from(targets, {
          y,
          ...(immediate ? { opacity: 0 } : { immediateRender: false }),
          duration,
          stagger,
          ease: "power3.out",
          clearProps: "transform,opacity",
          ...(immediate
            ? {}
            : {
                scrollTrigger: {
                  trigger: container,
                  start: "top 92%",
                  once: true,
                  fastScrollEnd: true,
                },
              }),
        });
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [stagger, y, duration, immediate] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export function MotionCounter({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const el = ref.current;
      if (!el || value <= 0) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const counter = { current: 0 };
        gsap.to(counter, {
          current: value,
          duration: 0.8,
          ease: "power2.out",
          snap: { current: 1 },
          onUpdate: () => {
            if (el) el.textContent = String(Math.round(counter.current));
          },
          scrollTrigger: {
            trigger: el,
            start: "top 95%",
            once: true,
          },
        });
      });

      return () => mm.revert();
    },
    { scope: ref, dependencies: [value] },
  );

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {value}
    </span>
  );
}

export function MotionProgressBar({
  percentage,
  label,
  className,
}: {
  percentage: number;
  label: string;
  className?: string;
}) {
  const fillRef = useRef<HTMLDivElement>(null);
  const clamped = Math.min(100, Math.max(0, percentage));

  useGSAP(
    () => {
      ensureGsapRegistered();
      const fill = fillRef.current;
      if (!fill) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          fill,
          { scaleX: 0 },
          {
            scaleX: 1,
            duration: 0.75,
            ease: "power3.out",
            clearProps: "transform",
            scrollTrigger: {
              trigger: fill,
              start: "top 96%",
              once: true,
              fastScrollEnd: true,
            },
          },
        );
      });

      return () => mm.revert();
    },
    { scope: fillRef, dependencies: [clamped] },
  );

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1.5 overflow-hidden rounded-full bg-surface", className)}
    >
      <div
        ref={fillRef}
        className="h-full origin-left rounded-full bg-gradient-to-r from-indigo to-primary transition-[width] duration-500 ease-out"
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
