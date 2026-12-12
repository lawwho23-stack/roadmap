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
  const count = coarse ? 8 : 16;
  const sparks: HTMLSpanElement[] = [];
  for (let i = 0; i < count; i++) {
    const spark = document.createElement("span");
    spark.className = "burst-spark";
    const roll = Math.random();
    const color = roll < 0.7 ? accent : roll < 0.9 ? "var(--glacier)" : "var(--dawn)";
    const d = 4 + Math.random() * 2;
    Object.assign(spark.style, {
      width: `${d}px`,
      height: `${d}px`,
      marginLeft: `${-d / 2}px`,
      marginTop: `${-d / 2}px`,
      color,
    });
    layer.appendChild(spark);
    sparks.push(spark);
  }

  const tl = gsap.timeline({ onComplete: () => layer.remove() });
  tl.fromTo(ring, { scale: 1, opacity: 0.7 }, { scale: 2.6, opacity: 0, duration: 0.7, ease: "power2.out" }, 0);
  sparks.forEach((spark, i) => {
    const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
    const radius = 28 + Math.random() * 36;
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
}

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
