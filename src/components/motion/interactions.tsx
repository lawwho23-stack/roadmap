"use client";

import { useEffect, useRef, type RefObject } from "react";
import { ensureGsapRegistered, FINE_POINTER, gsap } from "./gsap-register";

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isFormField = (el: Element | null) =>
  !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT");

/**
 * Pointer-driven 3D tilt with a moving glare highlight.
 * Desktop only: (hover:hover) and (pointer:fine), no reduced motion. Transform/opacity only.
 */
export function useTilt<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { max = 6, lift = 3, glare = true }: { max?: number; lift?: number; glare?: boolean } = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add(FINE_POINTER, () => {
      gsap.set(el, { transformPerspective: 900 });
      const rx = gsap.quickTo(el, "rotationX", { duration: 0.5, ease: "power3" });
      const ry = gsap.quickTo(el, "rotationY", { duration: 0.5, ease: "power3" });
      const ty = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });

      let clip: HTMLSpanElement | null = null;
      let glareEl: HTMLSpanElement | null = null;
      let gx: ((v: number) => void) | null = null;
      let gy: ((v: number) => void) | null = null;
      if (glare) {
        clip = document.createElement("span");
        clip.className = "tilt-clip";
        clip.setAttribute("aria-hidden", "true");
        glareEl = document.createElement("span");
        glareEl.className = "tilt-glare";
        clip.appendChild(glareEl);
        el.appendChild(clip);
        gx = gsap.quickTo(glareEl, "x", { duration: 0.45, ease: "power3" });
        gy = gsap.quickTo(glareEl, "y", { duration: 0.45, ease: "power3" });
      }

      const reset = () => {
        rx(0);
        ry(0);
        ty(0);
        if (glareEl) gsap.to(glareEl, { opacity: 0, duration: 0.4, overwrite: "auto" });
      };

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        if (isFormField(document.activeElement) && el.contains(document.activeElement)) {
          reset();
          return;
        }
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return;
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        ry(px * 2 * max);
        rx(-py * 2 * max);
        ty(-lift);
        if (gx && gy) {
          gx(px * r.width);
          gy(py * r.height);
        }
      };
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        if (glareEl) gsap.to(glareEl, { opacity: 1, duration: 0.3, overwrite: "auto" });
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointerleave", reset);
      el.addEventListener("focusin", reset);

      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointerleave", reset);
        el.removeEventListener("focusin", reset);
        clip?.remove();
        gsap.set(el, { clearProps: "transform" });
      };
    });

    return () => mm.revert();
  }, [ref, max, lift, glare]);
}

/**
 * Magnetic pull toward the pointer (clamped), children marked [data-magnetic-inner] drift further.
 */
export function useMagnetic<T extends HTMLElement>(
  ref: RefObject<T | null>,
  { strength = 0.25, maxShift = 8 }: { strength?: number; maxShift?: number } = {},
) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add(FINE_POINTER, () => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.4, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.4, ease: "power3" });
      const inner = Array.from(el.querySelectorAll<HTMLElement>("[data-magnetic-inner]"));
      const innerX = inner.map(node => gsap.quickTo(node, "x", { duration: 0.4, ease: "power3" }));
      const innerY = inner.map(node => gsap.quickTo(node, "y", { duration: 0.4, ease: "power3" }));
      const clamp = gsap.utils.clamp(-maxShift, maxShift);

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const r = el.getBoundingClientRect();
        // Measure against the untransformed centre so the pull stays stable
        const cx = r.left + r.width / 2 - Number(gsap.getProperty(el, "x"));
        const cy = r.top + r.height / 2 - Number(gsap.getProperty(el, "y"));
        const dx = clamp((e.clientX - cx) * strength);
        const dy = clamp((e.clientY - cy) * strength);
        xTo(dx);
        yTo(dy);
        innerX.forEach(fn => fn(dx * 0.4));
        innerY.forEach(fn => fn(dy * 0.4));
      };
      // Release: separate elastic quickTos (overwriting a quickTo tween would detach it)
      const xRel = gsap.quickTo(el, "x", { duration: 0.7, ease: "elastic.out(1,0.5)" });
      const yRel = gsap.quickTo(el, "y", { duration: 0.7, ease: "elastic.out(1,0.5)" });
      const onLeave = () => {
        xTo(0);
        yTo(0);
        xRel(0);
        yRel(0);
        innerX.forEach(fn => fn(0));
        innerY.forEach(fn => fn(0));
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      return () => {
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        gsap.set([el, ...inner], { clearProps: "transform" });
      };
    });

    return () => mm.revert();
  }, [ref, strength, maxShift]);
}

/**
 * Completion celebration: ripple ring + spark burst from the centre of `host` (must be positioned).
 * `accent` is a CSS colour (e.g. "var(--mint)"). Reduced motion → a short opacity flash only.
 */
export function burstParticles(host: HTMLElement, accent: string) {
  if (typeof window === "undefined") return;
  ensureGsapRegistered();

  const layer = document.createElement("span");
  layer.className = "burst-layer";
  layer.setAttribute("aria-hidden", "true");
  host.appendChild(layer);

  const size = Math.max(host.offsetWidth, host.offsetHeight) || 36;
  const ring = document.createElement("span");
  ring.className = "burst-ring";
  Object.assign(ring.style, {
    width: `${size}px`,
    height: `${size}px`,
    left: `${-size / 2}px`,
    top: `${-size / 2}px`,
    color: accent,
  });
  layer.appendChild(ring);

  if (prefersReducedMotion()) {
    gsap.fromTo(
      ring,
      { opacity: 0.8 },
      { opacity: 0, duration: 0.3, ease: "none", onComplete: () => layer.remove() },
    );
    return;
  }

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const festive = document.documentElement.classList.contains("festive");
  const count = coarse ? (festive ? 12 : 8) : festive ? 22 : 16;
  const sparks: HTMLSpanElement[] = [];
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    const roll = Math.random();
    if (festive) {
      // Festive confetti: holly / gold / pine ribbons, snowflakes and a few accent sparks
      if (roll < 0.5) {
        spark.className = "burst-confetti";
        const w = 3 + Math.random() * 2;
        const h = 6 + Math.random() * 4;
        Object.assign(spark.style, {
          width: `${w}px`,
          height: `${h}px`,
          marginLeft: `${-w / 2}px`,
          marginTop: `${-h / 2}px`,
          color: FESTIVE_CONFETTI[i % FESTIVE_CONFETTI.length],
        });
      } else if (roll < 0.8) {
        spark.className = "burst-flake";
      } else {
        spark.className = "burst-spark";
        Object.assign(spark.style, { width: "5px", height: "5px", marginLeft: "-2.5px", marginTop: "-2.5px", color: accent });
      }
    } else {
      spark.className = "burst-spark";
      const color = roll < 0.7 ? accent : roll < 0.9 ? "var(--glacier)" : "var(--dawn)";
      const d = 4 + Math.random() * 2;
      Object.assign(spark.style, {
        width: `${d}px`,
        height: `${d}px`,
        marginLeft: `${-d / 2}px`,
        marginTop: `${-d / 2}px`,
        color,
      });
    }
    layer.appendChild(spark);
    sparks.push(spark);
  }

  const tl = gsap.timeline({ onComplete: () => layer.remove() });
  tl.fromTo(ring, { scale: 1, opacity: 0.7 }, { scale: 2.6, opacity: 0, duration: 0.7, ease: "power2.out" }, 0);
  sparks.forEach((spark, i) => {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const radius = (festive ? 34 : 28) + Math.random() * (festive ? 44 : 36);
    if (festive) {
      // Burst out, then flutter down a little like real confetti
      const dx = Math.cos(angle) * radius;
      const dy = Math.sin(angle) * radius;
      tl.fromTo(
        spark,
        { x: 0, y: 0, scale: 0.4, rotation: 0, opacity: 1 },
        { x: dx, y: dy, scale: 1, rotation: (Math.random() - 0.5) * 540, duration: 0.55, ease: "power3.out" },
        i * 0.008,
      );
      tl.to(spark, { y: dy + 18 + Math.random() * 16, x: dx + (Math.random() - 0.5) * 14, opacity: 0, duration: 0.7, ease: "sine.in" }, i * 0.008 + 0.5);
      return;
    }
    tl.fromTo(
      spark,
      { x: 0, y: 0, scale: 1, opacity: 1 },
      {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        scale: 0,
        opacity: 0,
        duration: 0.7 + Math.random() * 0.2,
        ease: "power2.out",
      },
      i * 0.01,
    );
  });

  if (festive) {
    // A tiny gift pops out of the node
    const gift = document.createElement("span");
    gift.className = "burst-gift";
    gift.innerHTML = GIFT_SVG;
    layer.appendChild(gift);
    tl.fromTo(gift, { y: 0, scale: 0, rotation: -20, opacity: 1 }, { y: -30, scale: 1, rotation: 8, duration: 0.5, ease: "back.out(2.6)" }, 0.05);
    tl.to(gift, { y: -42, opacity: 0, duration: 0.45, ease: "power2.in" }, 0.75);
  }
}

const FESTIVE_CONFETTI = ["var(--holly)", "var(--gold-bright)", "var(--pine)", "#ff4d6d", "#ffd166"] as const;
const GIFT_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></svg>';

/** Pop a node: scale .7 → 1 with an overshoot. */
export function popElement(el: HTMLElement | null) {
  if (!el || prefersReducedMotion()) return;
  ensureGsapRegistered();
  gsap.fromTo(el, { scale: 0.72 }, { scale: 1, duration: 0.5, ease: "back.out(3)", clearProps: "transform" });
}

/** Temporarily add a class (e.g. "aurora-border") for `ms` milliseconds. */
export function flashClass(el: HTMLElement | null, className: string, ms: number) {
  if (!el || el.classList.contains(className)) return;
  el.classList.add(className);
  window.setTimeout(() => el.classList.remove(className), ms);
}

/**
 * Soft aurora glow that trails the cursor. Desktop + capable hardware only.
 */
export function CursorGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if ((navigator.hardwareConcurrency ?? 8) <= 4) return;
    ensureGsapRegistered();
    const mm = gsap.matchMedia();

    mm.add(FINE_POINTER, () => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.8, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.8, ease: "power3" });
      let first = true;

      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        if (first) {
          gsap.set(el, { x: e.clientX, y: e.clientY });
          first = false;
        }
        xTo(e.clientX);
        yTo(e.clientY);
        el.dataset.visible = "true";
      };
      const onLeave = () => {
        el.dataset.visible = "false";
      };

      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        el.dataset.visible = "false";
      };
    });

    return () => mm.revert();
  }, []);

  return <div ref={ref} aria-hidden="true" className="cursor-glow" data-visible="false" />;
}

/**
 * Festive cursor trail: tiny snowflakes drift down from the pointer.
 * Desktop fine pointer only, never under reduced motion; capped at 18 live flakes.
 */
export function SnowTrail({ active }: { active: boolean }) {
  useEffect(() => {
    if (!active) return;
    ensureGsapRegistered();
    const mm = gsap.matchMedia();
    mm.add(FINE_POINTER, () => {
      let live = 0;
      let last = 0;
      let lastX = 0;
      let lastY = 0;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType !== "mouse") return;
        const now = performance.now();
        const dist = Math.hypot(e.clientX - lastX, e.clientY - lastY);
        if (now - last < 45 || dist < 14 || live >= 18) return;
        last = now;
        lastX = e.clientX;
        lastY = e.clientY;
        const flake = document.createElement("span");
        flake.className = "snow-trail-flake";
        flake.setAttribute("aria-hidden", "true");
        document.body.appendChild(flake);
        live++;
        const s = 0.5 + Math.random() * 0.7;
        gsap.fromTo(
          flake,
          { x: e.clientX, y: e.clientY, scale: s, rotation: Math.random() * 90, opacity: 0.95 },
          {
            x: e.clientX + (Math.random() - 0.5) * 36,
            y: e.clientY + 34 + Math.random() * 30,
            rotation: "+=120",
            opacity: 0,
            duration: 1 + Math.random() * 0.5,
            ease: "sine.out",
            onComplete: () => {
              flake.remove();
              live--;
            },
          },
        );
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.querySelectorAll(".snow-trail-flake").forEach(el => el.remove());
      };
    });
    return () => mm.revert();
  }, [active]);

  return null;
}
