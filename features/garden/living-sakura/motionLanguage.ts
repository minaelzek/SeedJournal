/**
 * Living Sakura motion language.
 *
 * One shared vocabulary for idle life, weather, and the growth ceremony.
 * Durations stay in seconds. Easing is named so scene code never invents a
 * one-off curve. Reduced-motion callers keep the same end state and skip
 * travel, sway, and petal release.
 */

export const MOTION = Object.freeze({
  /** Product ease: slow-in, slower-out. Matches Apple's default UI curve family. */
  easeStandard: "cubic-bezier(0.22, 1, 0.36, 1)",
  /** Camera and ceremony travel. */
  easeEmphasized: "cubic-bezier(0.16, 1, 0.3, 1)",
  /** Soft settle after a blossom opens. */
  easeSettle: "cubic-bezier(0.33, 0, 0.2, 1)",
  duration: Object.freeze({
    instant: 0.12,
    short: 0.28,
    medium: 0.56,
    ceremony: 4.2,
    cameraDolly: 3.6,
    blossomOpen: 1.15,
    petalRelease: 0.9,
    idleBreath: 2.4,
    reducedDissolve: 0.45,
  }),
  spring: Object.freeze({
    /** Gentle UI settle — critically damped enough to avoid bounce on a journal. */
    settle: Object.freeze({ stiffness: 168, damping: 22, mass: 1 }),
    /** Blossom unfurl — a little overshoot, never a cartoon pop. */
    blossom: Object.freeze({ stiffness: 142, damping: 16, mass: 0.92 }),
    /** Camera dolly — heavy, gallery-like. */
    camera: Object.freeze({ stiffness: 78, damping: 18, mass: 1.15 }),
  }),
  wind: Object.freeze({
    trunkDeg: 0.32,
    leaderDeg: 0.72,
    primaryDeg: 1.18,
    secondaryDeg: 1.86,
    twigDeg: 3.2,
    basePeriodMin: 8,
    basePeriodMax: 14,
    gustPeriodMin: 25,
    gustPeriodMax: 45,
  }),
});

export function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Smoothstep — default product ease for ceremony samples. */
export function easeSmooth(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

/** Emphasized ease-out for camera dolly and blossom opening. */
export function easeOutEmphasized(value: number): number {
  const t = clamp01(value);
  return 1 - (1 - t) ** 3.15;
}

/** Soft ease-in-out for idle breathing. */
export function easeInOutSine(value: number): number {
  const t = clamp01(value);
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/**
 * Critically-aware spring step. Returns the next value and velocity.
 * Used by camera and blossom opening so motion feels physical, not linear.
 */
export function springStep(
  current: number,
  target: number,
  velocity: number,
  deltaSeconds: number,
  spring: { stiffness: number; damping: number; mass: number },
): { value: number; velocity: number } {
  const dt = Math.min(0.05, Math.max(0, deltaSeconds));
  const force = -spring.stiffness * (current - target) - spring.damping * velocity;
  const nextVelocity = velocity + (force / spring.mass) * dt;
  return {
    value: current + nextVelocity * dt,
    velocity: nextVelocity,
  };
}

/** Ceremony camera progress across the 4.2s reveal. Reduced motion snaps to 1. */
export function ceremonyCameraProgress(
  elapsedSeconds: number,
  reducedMotion: boolean,
): number {
  if (reducedMotion) return 1;
  return easeOutEmphasized(elapsedSeconds / MOTION.duration.cameraDolly);
}
