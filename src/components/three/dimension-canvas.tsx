"use client";

import { useEffect, useRef, useState } from "react";
import { DimensionScene } from "./dimension-scene";
import { dimensionState } from "./dimension-state";

export function DimensionCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isDarkInitial = document.documentElement.classList.contains("dark");

    let scene: DimensionScene | null = null;
    try {
      scene = new DimensionScene(canvas, {
        isDark: isDarkInitial,
        reducedMotion: motionQuery.matches,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const handleResize = () => {
      scene?.resize(window.innerWidth, window.innerHeight);
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      scene?.setReducedMotion(event.matches);
    };

    const handlePointerMove = (event: PointerEvent) => {
      const width = window.innerWidth || 1;
      const height = window.innerHeight || 1;
      dimensionState.pointerX = (event.clientX / width) * 2 - 1;
      dimensionState.pointerY = (event.clientY / height) * 2 - 1;
    };

    const themeObserver = new MutationObserver(() => {
      const isDark = document.documentElement.classList.contains("dark");
      scene?.setTheme(isDark);
    });

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    window.addEventListener("resize", handleResize, { passive: true });
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      themeObserver.disconnect();
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      motionQuery.removeEventListener("change", handleMotionChange);
      scene?.dispose();
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.14),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(129,140,248,0.12),transparent_55%),linear-gradient(180deg,#f8fafc_0%,#eef5fc_50%,#f5f0fc_100%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(56,189,248,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(192,132,252,0.14),transparent_55%),linear-gradient(180deg,#040712_0%,#07071c_55%,#0c061c_100%)]"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
