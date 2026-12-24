import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createLivingSakuraModel } from "../features/garden/living-sakura/livingSakuraModel";
import {
  projectWelcomePoint,
  welcomeFallbackCenterX,
  welcomeSeedFraming,
} from "../features/garden/living-sakura/livingSakuraFraming";

const VIEWPORTS = [
  { width: 1440, height: 900, cardTop: 78 },
  { width: 1440, height: 700, cardTop: 78 },
  { width: 896, height: 900, cardTop: 78 },
  { width: 430, height: 932, cardTop: 350 },
  { width: 390, height: 844, cardTop: 350 },
  { width: 375, height: 667, cardTop: 246 },
  { width: 360, height: 640, cardTop: 246 },
] as const;

function framingFor(width: number, height: number) {
  const narrow = width / Math.max(height, 1) < 0.82;
  const short = height < 760;
  const beside = !narrow && width >= 896;
  return welcomeSeedFraming({ narrow, short, beside, width, height });
}

function nestBounds(width: number, height: number) {
  const framing = framingFor(width, height);
  const model = createLivingSakuraModel({
    rootSeed: "welcome-framing",
    journalCount: 0,
    newestGrowthUnits: 2,
    welcomeBloom: true,
  });
  const box = new THREE.Box3().setFromObject(model.root);
  const corners: Array<{ x: number; y: number }> = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        corners.push(projectWelcomePoint({ x, y, z }, framing, width, height));
      }
    }
  }
  const seed = projectWelcomePoint({ x: 0, y: 0.17, z: 0 }, framing, width, height);
  model.dispose();
  return {
    framing,
    seed,
    left: Math.min(...corners.map((corner) => corner.x)),
    right: Math.max(...corners.map((corner) => corner.x)),
    bottom: Math.max(...corners.map((corner) => corner.y)),
  };
}

describe("welcome sakura framing", () => {
  it("aligns the desktop living seed with the fallback and keeps phones clear", () => {
    const report: Record<string, unknown> = {};
    for (const view of VIEWPORTS) {
      const bounds = nestBounds(view.width, view.height);
      report[`${view.width}x${view.height}`] = {
        lookX: Number((bounds.framing.lookX ?? 0).toFixed(3)),
        seedX: Number(bounds.seed.x.toFixed(1)),
        seedY: Number(bounds.seed.y.toFixed(1)),
        nestLeft: Number(bounds.left.toFixed(1)),
        nestRight: Number(bounds.right.toFixed(1)),
        nestBottom: Number(bounds.bottom.toFixed(1)),
        fallbackX: Number(welcomeFallbackCenterX(view.width).toFixed(1)),
        cardTop: view.cardTop,
      };

      if (view.width >= 896) {
        expect(Math.abs(bounds.seed.x - welcomeFallbackCenterX(view.width))).toBeLessThanOrEqual(15);
        expect(bounds.right).toBeLessThan(view.width === 896 ? 506 : 800);
      } else {
        expect(bounds.left).toBeGreaterThan(8);
        expect(bounds.right).toBeLessThan(view.width - 8);
        expect(bounds.bottom).toBeLessThan(view.cardTop - 4);
      }
    }
    console.log(JSON.stringify(report, null, 2));
  });
});
