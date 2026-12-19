"use client";

import { useCallback, useEffect, useState } from "react";
import { dimensionState, triggerSleigh } from "@/components/three/dimension-state";

export const FESTIVE_STORAGE_KEY = "ac-festive";

/** Festive season: Dec 1 → Jan 6 (local date). */
export function isFestiveSeason(date = new Date()) {
  const month = date.getMonth();
  return month === 11 || (month === 0 && date.getDate() <= 6);
}

export type FestiveCountdown =
  | { kind: "countdown"; days: number }
  | { kind: "christmas" }
  | { kind: "newyear"; year: number };

/** "N days until Christmas" → Dec 25 "Merry Christmas!" → Dec 26–Jan 6 "Happy New Year {year}". */
export function getFestiveCountdown(date = new Date()): FestiveCountdown {
  const y = date.getFullYear();
  const m = date.getMonth();
  const d = date.getDate();
  if (m === 11 && d === 25) return { kind: "christmas" };
  if (m === 11 && d > 25) return { kind: "newyear", year: y + 1 };
  if (m === 0 && d <= 6) return { kind: "newyear", year: y };
  const today = new Date(y, m, d);
  const christmas = new Date(y, 11, 25);
  const days = Math.round((christmas.getTime() - today.getTime()) / 86_400_000);
  return { kind: "countdown", days };
}

/** The New Year the greeting celebrates (Dec → next year, Jan 1–6 → this year). */
export function festiveYear(date = new Date()) {
  return date.getMonth() === 0 ? date.getFullYear() : date.getFullYear() + 1;
}

/**
 * Stored override format: "on:<festiveYear>" | "off:<festiveYear>". An override only counts during the
 * season it was made in, so the seasonal default comes back every December and never leaks into summer.
 * Must stay in sync with the inline head script in src/app/layout.tsx.
 */
export function resolveFestive(stored: string | null, date = new Date()): boolean {
  const inSeason = isFestiveSeason(date);
  if (!inSeason) return false;
  const match = stored ? /^(on|off):(\d{4})$/.exec(stored) : null;
  if (match && Number(match[2]) === festiveYear(date)) return match[1] === "on";
  return true;
}

/**
 * Seasonal festive theme with a season-scoped user override (`ac-festive`, see resolveFestive).
 * Mirrors the state onto <html class="festive"> (CSS) and dimensionState.festive (3D scene).
 * The inline head script applies the class before hydration, so there is no flash.
 */
export function useFestive() {
  const [festive, setFestiveState] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let pref: string | null = null;
    try {
      pref = window.localStorage.getItem(FESTIVE_STORAGE_KEY);
    } catch {
      pref = null;
    }
    const on = resolveFestive(pref);
    dimensionState.festive = on;
    setFestiveState(on);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("festive", festive);
    dimensionState.festive = festive;
  }, [festive, ready]);

  const setFestive = useCallback((next: boolean) => {
    // Apply the class synchronously so layout effects that run on this re-render
    // (e.g. the greeting reveal) can already measure the now-visible festive elements.
    document.documentElement.classList.toggle("festive", next);
    setFestiveState(next);
    try {
      const now = new Date();
      // Outside the season a choice is not persisted for the next one.
      const tag = isFestiveSeason(now) ? String(festiveYear(now)) : "off-season";
      window.localStorage.setItem(FESTIVE_STORAGE_KEY, `${next ? "on" : "off"}:${tag}`);
    } catch {
      // Ignore storage errors
    }
    if (next) {
      dimensionState.festive = true;
      triggerSleigh();
    }
  }, []);

  return { festive, ready, setFestive };
}
