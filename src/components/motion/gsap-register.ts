"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

let registered = false;

export function ensureGsapRegistered() {
  if (!registered && typeof window !== "undefined") {
    gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
    ScrollTrigger.config({ ignoreMobileResize: true });
    registered = true;
  }
}

/** Shared motion tokens (mirror the CSS --ease-* variables). */
export const EASE = {
  outExpo: "expo.out",
  outQuint: "power4.out",
  out: "power3.out",
  inOut: "power2.inOut",
} as const;

export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const FINE_POINTER = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
