"use client";

import { useRef, type ReactNode } from "react";
import { ensureGsapRegistered, gsap, useGSAP } from "./gsap-register";

export function LandingMotion({ children }: { children: ReactNode }) {
  const scopeRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      ensureGsapRegistered();
      const root = scopeRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const heroItems = root.querySelectorAll("[data-hero-item]");
        if (heroItems.length) {
          gsap.from(heroItems, {
            y: 12,
            duration: 0.42,
            stagger: 0.04,
            ease: "power3.out",
            clearProps: "transform",
          });
        }

        const cta = root.querySelector<HTMLElement>("[data-cta-banner]");
        if (cta) {
          gsap.from(cta, {
            y: 18,
            duration: 0.55,
            ease: "power3.out",
            immediateRender: false,
            clearProps: "transform",
            scrollTrigger: {
              trigger: cta,
              start: "top 92%",
              once: true,
              fastScrollEnd: true,
            },
          });
        }
      });

      return () => mm.revert();
    },
    { scope: scopeRef },
  );

  return <div ref={scopeRef}>{children}</div>;
}
