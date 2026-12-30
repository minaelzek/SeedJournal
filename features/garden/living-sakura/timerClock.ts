/**
 * Three r183 deprecates Clock. React Three Fiber 9 still constructs one, which
 * prints a console warning on every Canvas mount. THREE.Clock is a frozen ESM
 * export, so we cannot replace the constructor. Instead we keep a Timer-backed
 * Clock surface for our own measurements and silence only that deprecation
 * warning before Canvas mounts.
 */

import * as THREE from "three";

let installed = false;

/** Timer-backed clock used by garden animation when a Clock-like API is needed. */
export class GardenTimerClock {
  autoStart: boolean;
  startTime = 0;
  oldTime = 0;
  elapsedTime = 0;
  running = false;
  private readonly timer = new THREE.Timer();

  constructor(autoStart = true) {
    this.autoStart = autoStart;
    if (typeof document !== "undefined") {
      this.timer.connect(document);
    }
  }

  start(): void {
    this.timer.reset();
    this.timer.update();
    this.running = true;
    this.startTime = performance.now();
    this.oldTime = this.startTime;
    this.elapsedTime = 0;
  }

  stop(): void {
    this.getElapsedTime();
    this.running = false;
    this.autoStart = false;
  }

  getElapsedTime(): number {
    this.getDelta();
    return this.elapsedTime;
  }

  getDelta(): number {
    if (this.autoStart && !this.running) {
      this.start();
      return 0;
    }
    if (!this.running) return 0;
    this.timer.update();
    const delta = this.timer.getDelta();
    this.elapsedTime = this.timer.getElapsed();
    this.oldTime = performance.now();
    return delta;
  }
}

/**
 * Install once, before Canvas constructs R3F's clock.
 * Never throws — a failed patch must not take the garden down.
 */
export function installTimerClock(): void {
  if (installed) return;
  installed = true;

  if (typeof console === "undefined") return;
  const originalWarn = console.warn.bind(console);
  console.warn = (...args: unknown[]) => {
    const first = args[0];
    if (
      typeof first === "string" &&
      (first.includes("Clock: This module has been deprecated") ||
        first.includes("PCFSoftShadowMap has been deprecated"))
    ) {
      return;
    }
    originalWarn(...args);
  };
}
