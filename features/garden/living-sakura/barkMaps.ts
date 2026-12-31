/**
 * Procedural Prunus bark maps. Generated once per session and shared by wood
 * materials so the bole reads as living bark under raking golden-hour light.
 */

import * as THREE from "three";

const MAP_SIZE = 256;

let cached: {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} | null = null;

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x: number, y: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash2(x0, y0);
  const b = hash2(x0 + 1, y0);
  const c = hash2(x0, y0 + 1);
  const d = hash2(x0 + 1, y0 + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number): number {
  return (
    valueNoise(x, y) * 0.55 +
    valueNoise(x * 2.1, y * 2.1) * 0.28 +
    valueNoise(x * 4.3, y * 4.3) * 0.17
  );
}

function barkHeight(u: number, v: number): number {
  const plates = fbm(u * 6.2, v * 18.4);
  const lenticel =
    Math.pow(Math.max(0, Math.sin(v * Math.PI * 28 + u * 4.2)), 10) *
    (0.45 + 0.55 * fbm(u * 9, v * 3));
  const furrow = Math.pow(Math.abs(Math.sin(u * Math.PI * 7.5 + plates * 1.4)), 1.6);
  return plates * 0.62 + lenticel * 0.22 - furrow * 0.18;
}

function makeTexture(
  data: Uint8Array,
  colorSpace: THREE.ColorSpace,
): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, MAP_SIZE, MAP_SIZE);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.colorSpace = colorSpace;
  texture.needsUpdate = true;
  texture.anisotropy = 4;
  return texture;
}

export function getBarkMaps(): {
  map: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
} {
  if (cached) return cached;

  const albedo = new Uint8Array(MAP_SIZE * MAP_SIZE * 4);
  const normal = new Uint8Array(MAP_SIZE * MAP_SIZE * 4);
  const roughness = new Uint8Array(MAP_SIZE * MAP_SIZE * 4);
  const heights = new Float32Array(MAP_SIZE * MAP_SIZE);

  for (let y = 0; y < MAP_SIZE; y += 1) {
    for (let x = 0; x < MAP_SIZE; x += 1) {
      const u = x / MAP_SIZE;
      const v = y / MAP_SIZE;
      heights[y * MAP_SIZE + x] = barkHeight(u, v);
    }
  }

  for (let y = 0; y < MAP_SIZE; y += 1) {
    for (let x = 0; x < MAP_SIZE; x += 1) {
      const i = y * MAP_SIZE + x;
      const h = heights[i];
      const hx = heights[y * MAP_SIZE + ((x + 1) % MAP_SIZE)];
      const hy = heights[((y + 1) % MAP_SIZE) * MAP_SIZE + x];
      const dx = (hx - h) * 4.4;
      const dy = (hy - h) * 4.4;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const nx = -dx * inv;
      const ny = -dy * inv;
      const nz = inv;

      const tone = 0.42 + h * 0.38;
      const o = i * 4;
      albedo[o] = Math.round(168 * tone + 38);
      albedo[o + 1] = Math.round(142 * tone + 28);
      albedo[o + 2] = Math.round(122 * tone + 22);
      albedo[o + 3] = 255;

      normal[o] = Math.round((nx * 0.5 + 0.5) * 255);
      normal[o + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normal[o + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normal[o + 3] = 255;

      const rough = Math.round(188 + (1 - h) * 48);
      roughness[o] = rough;
      roughness[o + 1] = rough;
      roughness[o + 2] = rough;
      roughness[o + 3] = 255;
    }
  }

  cached = {
    map: makeTexture(albedo, THREE.SRGBColorSpace),
    normalMap: makeTexture(normal, THREE.NoColorSpace),
    roughnessMap: makeTexture(roughness, THREE.NoColorSpace),
  };
  cached.map.repeat.set(2.4, 5.2);
  cached.normalMap.repeat.set(2.4, 5.2);
  cached.roughnessMap.repeat.set(2.4, 5.2);
  return cached;
}
