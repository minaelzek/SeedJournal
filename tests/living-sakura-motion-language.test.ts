import { describe, expect, it } from "vitest";
import {
  MOTION,
  ceremonyCameraProgress,
  easeOutEmphasized,
  easeSmooth,
  springStep,
} from "../features/garden/living-sakura/motionLanguage";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("living sakura motion language", () => {
  it("documents ceremony, camera, and reduced-motion timings", () => {
    expect(MOTION.duration.ceremony).toBe(4.2);
    expect(MOTION.duration.cameraDolly).toBeGreaterThanOrEqual(3);
    expect(MOTION.duration.cameraDolly).toBeLessThanOrEqual(4.2);
    expect(MOTION.duration.reducedDissolve).toBe(0.45);
    expect(MOTION.spring.camera.damping).toBeGreaterThan(MOTION.spring.blossom.damping);
  });

  it("eases from rest to rest without overshooting the unit interval", () => {
    expect(easeSmooth(0)).toBe(0);
    expect(easeSmooth(1)).toBe(1);
    expect(easeOutEmphasized(0)).toBe(0);
    expect(easeOutEmphasized(1)).toBe(1);
    expect(easeOutEmphasized(0.5)).toBeGreaterThan(0.5);
  });

  it("snaps the reveal camera under reduced motion and otherwise dollies", () => {
    expect(ceremonyCameraProgress(0, true)).toBe(1);
    expect(ceremonyCameraProgress(0, false)).toBe(0);
    expect(ceremonyCameraProgress(4.2, false)).toBe(1);
  });

  it("settles a spring toward its target", () => {
    let value = 0;
    let velocity = 0;
    for (let step = 0; step < 90; step += 1) {
      const next = springStep(value, 1, velocity, 1 / 60, MOTION.spring.settle);
      value = next.value;
      velocity = next.velocity;
    }
    expect(value).toBeGreaterThan(0.95);
    expect(value).toBeLessThan(1.05);
  });

  it("keeps Clock construction off the living canvas path", () => {
    const scene = readFileSync(
      resolve("features/garden/living-sakura/LivingSakuraScene.tsx"),
      "utf8",
    );
    const timer = readFileSync(
      resolve("features/garden/living-sakura/timerClock.ts"),
      "utf8",
    );
    expect(scene).toContain("installTimerClock");
    expect(scene).toContain("AgXToneMapping");
    expect(scene).toContain('shadows={!compactGarden && !reducedMotion ? "percentage" : false}');
    expect(scene).not.toContain("PCFSoftShadowMap");
    expect(timer).toContain("THREE.Timer");
  });
});
