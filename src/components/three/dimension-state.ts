/**
 * High-frequency mutable state bridge between GSAP ScrollTrigger / UI
 * and the Three.js requestAnimationFrame render loop (zero React re-render overhead).
 */
export type DimensionState = {
  /** Normalized overall page scroll progress [0..1] */
  scrollProgress: number;
  /** Normalized first-scroll warp rift progress [0..1]: 0 = Hero Threshold, 1 = Inside Learning Dimension */
  warpProgress: number;
  /** Normalized progress inside the Learning Dimension [0..1] across Levels 01..03 */
  realmProgress: number;
  /** Currently active level index (0, 1, or 2) */
  activeLevelIndex: number;
  /** Normalized pointer coordinates [-1..1] */
  pointerX: number;
  pointerY: number;
  /** Pulse intensity [0..1] decayed by the render loop when a user completes a step */
  pulseIntensity: number;
  /** Which level cluster (0..2) should pulse */
  pulseLevelIndex: number;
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
};

export function triggerDimensionPulse(levelIndex: number) {
  dimensionState.pulseLevelIndex = Math.max(0, Math.min(2, levelIndex));
  dimensionState.pulseIntensity = 1;
}
