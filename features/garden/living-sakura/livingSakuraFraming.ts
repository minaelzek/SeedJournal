/**
 * Product home camera framing for the living sakura.
 * Keeps the companion above the bottom dock and fills mid-stage as it grows.
 */

export interface ProductTreeFraming {
  /** World-space look-at height (tree mid-crown). */
  focusY: number;
  /** Default camera distance along +Z from origin. */
  distance: number;
  /** Camera height. */
  cameraY: number;
  /** Vertical FOV degrees. */
  fov: number;
  /** Optional root lift so small trees sit above the dock ground line. */
  rootLiftY: number;
  /** Optional look-at X so the welcome seed can sit beside the card. */
  lookX?: number;
}

/** Warm courtyard air — matches living stage cream, not a greyer canvas void. */
export const COURTYARD_AIR_COLOR = "#f2e8dc";

export interface ProductCourtyardAtmosphere {
  color: string;
  fogNear: number;
  fogFar: number;
}

/**
 * Fog must start *behind* the companion. A near of 11 with the youth camera
 * at ~11.2 dissolved the seed/sprout into cream.
 */
export function productCourtyardAtmosphere(
  journalCount: number,
): ProductCourtyardAtmosphere {
  const count = Math.max(0, Math.floor(journalCount));
  if (count <= 0) {
    return { color: COURTYARD_AIR_COLOR, fogNear: 12, fogFar: 36 };
  }
  if (count < 12) {
    return { color: COURTYARD_AIR_COLOR, fogNear: 18, fogFar: 42 };
  }
  if (count < 96) {
    return { color: COURTYARD_AIR_COLOR, fogNear: 20, fogFar: 46 };
  }
  return { color: COURTYARD_AIR_COLOR, fogNear: 22, fogFar: 50 };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Mirrors the model’s stageScale bands so framing tracks densify (shipped scale).
 */
export function productStageScale(journalCount: number): number {
  const count = Math.max(0, Math.floor(journalCount));
  if (count <= 0) return 0.28;
  if (count < 3) return 0.42 + (count / 3) * 0.1;
  if (count < 12) return 0.52 + ((count - 3) / 9) * 0.14;
  if (count < 48) return 0.66 + ((count - 12) / 36) * 0.16;
  if (count < 96) return 0.82 + ((count - 48) / 48) * 0.1;
  if (count < 192) return 0.92 + ((count - 96) / 96) * 0.08;
  return 1;
}

/**
 * Home-stage framing: early companions are closer and slightly lifted so they
 * never read as under the write CTA; mature trees pull back for full crown.
 */
function frameProductTree(
  journalCount: number,
  narrow: boolean,
): ProductTreeFraming {
  const count = Math.max(0, Math.floor(journalCount));

  if (count === 0) {
    // Cherished stone sits in the soil nest — close and low, not lifted out.
    return {
      focusY: narrow ? 0.18 : 0.22,
      distance: narrow ? 4.85 : 4.2,
      cameraY: narrow ? 1.55 : 1.38,
      fov: narrow ? 32 : 28,
      rootLiftY: 0,
    };
  }

  if (count < 12) {
    // Tender sprout owns the slot — not a postage stamp on a courtyard.
    const t = (count - 1) / 11;
    return {
      focusY: 0.55 + t * 0.22,
      distance: (narrow ? 3.25 : 2.85) + t * 0.55,
      cameraY: 1.12 + t * 0.2,
      fov: narrow ? 28 : 25,
      rootLiftY: 0.16,
    };
  }

  if (count < 48) {
    // Sapling — close enough that laterals and the first tuft fill the stage.
    const t = (count - 12) / 36;
    return {
      focusY: 0.78 + t * 0.48,
      distance: (narrow ? 5.15 : 4.55) + t * 1.05,
      cameraY: 1.58 + t * 0.28,
      fov: narrow ? 32 : 29,
      rootLiftY: 0.06 * (1 - t),
    };
  }

  if (count < 96) {
    const t = (count - 48) / 48;
    return {
      focusY: 1.42 + t * 0.28,
      distance: (narrow ? 6.85 : 6.15) + t * 0.85,
      cameraY: 1.88 + t * 0.22,
      fov: narrow ? 33 : 30.5,
      rootLiftY: 0.03 * (1 - t),
    };
  }

  // Established → mature: fill the stage with the vase, not a postage stamp.
  const matureT = clamp((count - 96) / 96, 0, 1);
  return {
    focusY: 1.72 + matureT * 0.22,
    distance: (narrow ? 7.85 : 7.15) + matureT * 0.7,
    cameraY: 2.12 + matureT * 0.2,
    fov: narrow ? 33 : 30.5,
    rootLiftY: 0,
  };
}

/**
 * Growth reveal looks at the newest shoot, not the trunk in the dirt.
 * The join sits on the midline so the stem and opening flower occupy the upper half.
 */
export function revealShootFraming(
  journalCount: number,
  narrow: boolean,
): ProductTreeFraming {
  const count = Math.max(1, Math.floor(journalCount));
  let tip = 0.95;
  if (count < 12) {
    const bole = 0.78 + ((count - 1) / 10) * 0.44;
    tip = bole * 0.72 + 0.38;
  } else if (count < 48) {
    tip = 1.35 + ((count - 12) / 36) * 0.7;
  } else if (count < 96) {
    tip = 2.05 + ((count - 48) / 48) * 0.45;
  } else {
    tip = 2.55 + Math.min(0.45, (count - 96) / 400);
  }
  const join = count < 12 ? Math.max(0.02, tip * 0.08) : tip * 0.55;
  const fov = narrow ? 30 : 26;
  const half = Math.tan((fov * Math.PI) / 360);
  const span = Math.max(0.55, tip - join);
  const distance = Math.min(
    narrow ? 9.5 : 8.6,
    Math.max(narrow ? 3.6 : 3.15, (span * 1.28) / half),
  );
  return {
    focusY: join,
    distance,
    cameraY: join + Math.min(0.9, span * 0.62),
    fov,
    rootLiftY: 0,
  };
}

/**
 * Welcome hero framing. The cherry stone sits in the clear band above the
 * welcome card; the camera stays close enough that the seed, nest, and
 * gravel wash read as a Zen stage rather than a distant brown dome.
 */
export function welcomeFallbackCenterX(width: number): number {
  if (width < 896) return width / 2;
  const rem = 16;
  const card = Math.min(36 * rem, 0.4 * width);
  const padLeft = Math.max(1.5 * rem, (width - card - 8 * rem) * 0.28);
  const seedW = Math.min(0.26 * width, 20 * rem);
  return padLeft + seedW / 2;
}

export function projectWelcomePoint(
  point: { x: number; y: number; z: number },
  framing: ProductTreeFraming,
  width: number,
  height: number,
): { x: number; y: number } {
  const eye = { x: 0, y: framing.cameraY, z: framing.distance };
  const target = { x: framing.lookX ?? 0, y: framing.focusY, z: 0 };
  const forward = normalize({
    x: target.x - eye.x,
    y: target.y - eye.y,
    z: target.z - eye.z,
  });
  const worldUp = { x: 0, y: 1, z: 0 };
  const right = normalize(cross(forward, worldUp));
  const up = cross(right, forward);
  const rel = {
    x: point.x - eye.x,
    y: point.y - eye.y,
    z: point.z - eye.z,
  };
  const camX = dot(rel, right);
  const camY = dot(rel, up);
  const camZ = dot(rel, forward);
  const aspect = width / Math.max(height, 1);
  const halfH = Math.tan(((framing.fov * Math.PI) / 180) / 2);
  const halfW = halfH * aspect;
  const ndcX = camX / (camZ * halfW);
  const ndcY = camY / (camZ * halfH);
  return {
    x: ((ndcX + 1) / 2) * width,
    y: ((1 - ndcY) / 2) * height,
  };
}

function lookXForFallbackCenter(
  framing: Omit<ProductTreeFraming, "lookX">,
  width: number,
  height: number,
): number {
  const targetX = welcomeFallbackCenterX(width);
  let low = 0;
  let high = 2.4;
  for (let step = 0; step < 18; step += 1) {
    const mid = (low + high) / 2;
    const projected = projectWelcomePoint(
      { x: 0, y: 0.17, z: 0 },
      { ...framing, lookX: mid },
      width,
      height,
    );
    if (projected.x > targetX) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

function normalize(v: { x: number; y: number; z: number }) {
  const length = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / length, y: v.y / length, z: v.z / length };
}

function cross(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
) {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

export function welcomeSeedFraming(
  options: {
    narrow?: boolean;
    short?: boolean;
    beside?: boolean;
    width?: number;
    height?: number;
  } = {},
): ProductTreeFraming {
  const narrow = options.narrow === true;
  const short = options.short === true;
  const beside = options.beside === true && !narrow;
  const width = options.width ?? (beside ? 1440 : narrow ? 390 : 1280);
  const height = options.height ?? (short ? 700 : narrow ? 844 : 900);
  const distance = narrow ? (short ? 5.85 : 5.55) : short ? 4.45 : 3.85;
  const fov = narrow ? 34 : 30;
  // Higher camera looks down onto the nest so the mound never becomes a dune horizon.
  const cameraY = narrow ? 2.28 : short ? 2.12 : 2.18;
  // Wide viewports park the stone in the left garden beside the try-first card.
  // Stacked viewports keep the stone in the clear band above that card.
  const targetFromTop = beside
    ? short
      ? 0.4
      : 0.44
    : short && narrow
      ? 0.08
      : short
        ? 0.12
        : narrow
          ? 0.14
          : 0.18;
  const ndc = (0.5 - targetFromTop) * 2;
  const halfH = distance * Math.tan(((fov * Math.PI) / 180) / 2);
  const seedY = 0.17;
  const framing = {
    focusY: seedY - ndc * halfH,
    distance,
    cameraY,
    fov,
    rootLiftY: 0,
  };
  return {
    ...framing,
    lookX: beside ? lookXForFallbackCenter(framing, width, height) : 0,
  };
}

/**
 * Home-stage framing. `aboveCard` parks the stone or shoot in the clear
 * band above the journal card (~40dvh). It does not change the tree.
 */
export function productTreeFraming(
  journalCount: number,
  options: { narrow?: boolean; aboveCard?: boolean } = {},
): ProductTreeFraming {
  const narrow = options.narrow === true;
  const framing = frameProductTree(journalCount, narrow);
  if (!options.aboveCard) return framing;
  const count = Math.max(0, Math.floor(journalCount));
  const distance = Math.max(1.15, framing.distance * (narrow ? 0.95 : 0.93));
  const halfH = distance * Math.tan(((framing.fov * Math.PI) / 180) / 2);
  if (count <= 0) {
    // Stone center near 70% of the frame — above the card, still in the nest.
    const ndc = (0.7 - 0.5) * 2;
    return {
      ...framing,
      focusY: 0.14 - ndc * halfH,
      distance,
      cameraY: framing.cameraY + 0.06,
    };
  }
  if (count < 12) {
    const ndc = (0.66 - 0.5) * 2;
    return {
      ...framing,
      focusY: framing.focusY - ndc * halfH,
      distance,
      cameraY: framing.cameraY + 0.04,
    };
  }
  return {
    ...framing,
    focusY: framing.focusY - (narrow ? 0.1 : 0.2),
    distance,
    cameraY: framing.cameraY + (narrow ? 0.02 : 0.04),
  };
}
