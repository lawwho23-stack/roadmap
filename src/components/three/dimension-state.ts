/**
 * High-frequency mutable state bridge between GSAP ScrollTrigger / UI
 * and the Three.js requestAnimationFrame render loop (zero React re-render overhead).
 */
export type DimensionState = {
  /** Normalized overall page scroll progress [0..1] */
  scrollProgress: number;
  /** Act II "Aurora Passage" progress [0..1]: 0 = on the ice ridge (hero), 1 = in orbit above the planet */
  warpProgress: number;
  /** Normalized progress inside the Learning Realm [0..1] across Levels 01..03 */
  realmProgress: number;
  /** Currently active level index (0, 1, or 2) → biome facing the camera */
  activeLevelIndex: number;
  /** Normalized pointer coordinates [-1..1] (y up = positive) */
  pointerX: number;
  pointerY: number;
  /** Pulse intensity [0..1] decayed by the render loop when a user completes a step */
  pulseIntensity: number;
  /** Which level biome (0..2) should pulse */
  pulseLevelIndex: number;
  /**
   * Optional load "dawn-up" [0..1]. The scene already ramps itself in over ~2.2s;
   * a UI timeline may additionally tween this 0→1. Defaults to 1 (no extra gating).
   */
  introProgress?: number;
  /**
   * Overview framing [0..1]: at ~1 the camera pulls back so the whole planet with all three
   * biome zones is visible (e.g. the journey overview chapter). 0 = per-level chapter framing.
   */
  overviewFocus: number;
  /** Optional level-100% / all-complete celebration [0..1], decayed by the render loop (~2.5s). */
  celebrateIntensity?: number;
  /** Festive "Aurora Christmas" layer on/off (the scene fades it in/out smoothly). */
  festive: boolean;
  /** Increment to request one Santa sleigh fly-by (festive only). */
  sleighTrigger: number;
};

export const dimensionState: DimensionState = {
  scrollProgress: 0,
  warpProgress: 0,
  realmProgress: 0,
  activeLevelIndex: 0,
  pointerX: 0,
  pointerY: 0,
  pulseIntensity: 0,
  pulseLevelIndex: 0,
  overviewFocus: 0,
  introProgress: 1,
  celebrateIntensity: 0,
  festive: false,
  sleighTrigger: 0,
};

/** Request one sleigh fly-by across the sky (played only while festive). */
export function triggerSleigh() {
  dimensionState.sleighTrigger += 1;
}

export function triggerDimensionPulse(levelIndex: number) {
  dimensionState.pulseLevelIndex = Math.max(0, Math.min(2, levelIndex));
  dimensionState.pulseIntensity = 1;
}

/** Full "aurora corona" around the planet (level 100% or all steps complete). */
export function triggerCelebration(levelIndex?: number) {
  if (typeof levelIndex === "number") triggerDimensionPulse(levelIndex);
  dimensionState.celebrateIntensity = 1;
}
