"use client";

import { useEffect, useRef } from "react";

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  hue: "indigo" | "sky" | "mint";
  phase: number;
};

/**
 * Studio Obsidian Motion Background:
 * - Volumetric drifting Indigo / Sky / Mint aurora ribbons
 * - Optical light-beam traces gliding cleanly along the architectural grid
 * - Lightweight DPR-aware floating micro-particle field on <canvas>
 * Automatically pauses when tab is hidden or prefers-reduced-motion is set.
 */
export function AmbientMotionBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(48, Math.max(22, Math.floor((width * height) / 28000)));
      const hues: Particle["hue"][] = ["indigo", "sky", "mint"];
      particles = Array.from({ length: count }, (_, idx) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.08 - Math.random() * 0.24,
        r: 0.9 + Math.random() * 1.4,
        alpha: 0.22 + Math.random() * 0.45,
        hue: hues[idx % hues.length],
        phase: Math.random() * Math.PI * 2,
      }));
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const colorFor = (hue: Particle["hue"], dark: boolean) => {
      if (dark) {
        if (hue === "indigo") return "165, 180, 252";
        if (hue === "sky") return "125, 211, 252";
        return "94, 234, 212";
      }
      if (hue === "indigo") return "79, 70, 229";
      if (hue === "sky") return "14, 165, 233";
      return "5, 150, 105";
    };

    const drawFrame = (time: number) => {
      const dark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        if (!reduceMotion) {
          p.x += p.vx + Math.sin(time * 0.0004 + p.phase) * 0.08;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }

        const twinkle = reduceMotion ? 1 : 0.65 + 0.35 * Math.sin(time * 0.0014 + p.phase);
        const opacity = p.alpha * twinkle * (dark ? 0.72 : 0.32);
        const rgb = colorFor(p.hue, dark);

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgb}, ${opacity.toFixed(3)})`;
        ctx.fill();
      }

      if (!reduceMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(rafId);
      } else if (!reduceMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Drifting studio aurora light fields */}
      <div className="ambient-orb-1 absolute -top-40 left-1/2 h-[520px] w-[760px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-indigo/25 via-sky-400/12 to-mint/20 blur-[110px] dark:from-indigo/28 dark:via-sky-400/15 dark:to-mint/20" />
      <div className="ambient-orb-2 absolute top-16 -right-32 h-[380px] w-[480px] rounded-full bg-gradient-to-bl from-mint/18 via-teal-400/10 to-transparent blur-[100px] dark:from-mint/18 dark:via-cyan-400/10" />
      <div className="ambient-orb-3 absolute top-24 -left-32 h-[360px] w-[460px] rounded-full bg-gradient-to-br from-indigo/20 via-violet-500/10 to-transparent blur-[100px] dark:from-indigo/22" />

      {/* Masked architectural grid */}
      <div className="masked-grid absolute inset-0 opacity-85" />

      {/* Optical light-beam traces gliding smoothly across the grid */}
      <span className="grid-beam-h-1 absolute top-[22%] left-0 h-px w-48 bg-gradient-to-r from-transparent via-indigo/70 to-transparent opacity-60 dark:via-indigo/80" />
      <span className="grid-beam-h-2 absolute top-[58%] left-0 h-px w-56 bg-gradient-to-r from-transparent via-mint/65 to-transparent opacity-55 dark:via-mint/75" />
      <span className="grid-beam-v-1 absolute top-0 left-[24%] h-40 w-px bg-gradient-to-b from-transparent via-sky-400/60 to-transparent opacity-50" />
      <span className="grid-beam-v-2 absolute top-0 right-[24%] h-44 w-px bg-gradient-to-b from-transparent via-mint/60 to-transparent opacity-50" />

      {/* Soft floating micro-particles */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
