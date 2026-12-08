"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ALL_STEPS, ROADMAP_LEVELS, calculateCompletionStats } from "@/data/roadmap";

const STORAGE_KEY = "ac-roadmap-progress-v1";

type PersistedState = {
  completedIds: string[];
  bookmarkedIds: string[];
};

const EMPTY_STATE: PersistedState = {
  completedIds: [],
  bookmarkedIds: [],
};

const VALID_IDS = new Set(ALL_STEPS.map(step => step.resource.id));

function readPersistedState(): PersistedState {
  if (typeof window === "undefined") return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const completedIds = Array.isArray(parsed.completedIds)
      ? parsed.completedIds.filter((id): id is string => typeof id === "string" && VALID_IDS.has(id))
      : [];
    const bookmarkedIds = Array.isArray(parsed.bookmarkedIds)
      ? parsed.bookmarkedIds.filter((id): id is string => typeof id === "string" && VALID_IDS.has(id))
      : [];
    return {
      completedIds: Array.from(new Set(completedIds)),
      bookmarkedIds: Array.from(new Set(bookmarkedIds)),
    };
  } catch {
    return EMPTY_STATE;
  }
}

export function useLearningProgress() {
  const [state, setState] = useState<PersistedState>(EMPTY_STATE);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setState(readPersistedState());
    setHydrated(true);
  }, []);

  const persist = useCallback((next: PersistedState) => {
    setState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }, []);

  const toggleComplete = useCallback(
    (resourceId: string) => {
      if (!VALID_IDS.has(resourceId)) return false;
      let nowCompleted = false;
      setState(prev => {
        const exists = prev.completedIds.includes(resourceId);
        nowCompleted = !exists;
        const completedIds = exists
          ? prev.completedIds.filter(id => id !== resourceId)
          : [...prev.completedIds, resourceId];
        const next = { ...prev, completedIds };
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      return nowCompleted;
    },
    [],
  );

  const toggleBookmark = useCallback((resourceId: string) => {
    if (!VALID_IDS.has(resourceId)) return;
    setState(prev => {
      const exists = prev.bookmarkedIds.includes(resourceId);
      const bookmarkedIds = exists
        ? prev.bookmarkedIds.filter(id => id !== resourceId)
        : [...prev.bookmarkedIds, resourceId];
      const next = { ...prev, bookmarkedIds };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    persist(EMPTY_STATE);
  }, [persist]);

  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds]);
  const bookmarkedSet = useMemo(() => new Set(state.bookmarkedIds), [state.bookmarkedIds]);

  const overall = useMemo(
    () =>
      calculateCompletionStats(
        state.completedIds,
        ALL_STEPS.map(s => s.resource.id),
      ),
    [state.completedIds],
  );

  const levelStats = useMemo(() => {
    const map: Record<string, { completed: number; total: number; percent: number }> = {};
    for (const level of ROADMAP_LEVELS) {
      map[level.id] = calculateCompletionStats(
        state.completedIds,
        level.steps.map(s => s.resource.id),
      );
    }
    return map;
  }, [state.completedIds]);

  return {
    hydrated,
    completedIds: state.completedIds,
    bookmarkedIds: state.bookmarkedIds,
    completedSet,
    bookmarkedSet,
    overall,
    levelStats,
    toggleComplete,
    toggleBookmark,
    resetProgress,
  };
}
