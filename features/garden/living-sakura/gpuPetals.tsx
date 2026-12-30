"use client";

/**
 * GPU drifting petals. Instance attributes carry rest pose; the vertex shader
 * advects each petal so the CPU does not rewrite matrices every frame.
 */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

import { gardenLifeForWeather } from "@/features/garden/lifeState";
import type { GardenWeatherKind } from "@/features/reflection";

function hashUnit(seed: number): number {
  const value = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  return ((value >>> 0) % 10_000) / 10_000;
}

function createPetalGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.09);
  shape.quadraticCurveTo(0.048, 0.055, 0.04, 0.012);
  shape.quadraticCurveTo(0.014, -0.012, 0, -0.008);
  shape.quadraticCurveTo(-0.014, -0.012, -0.04, 0.012);
  shape.quadraticCurveTo(-0.048, 0.055, 0, 0.09);
  const geometry = new THREE.ShapeGeometry(shape, 8);
  geometry.center();
  return geometry;
}

const PETAL_VERTEX = /* glsl */ `
  attribute vec3 aRest;
  attribute vec4 aMotion;
  uniform float uTime;
  uniform float uWind;
  uniform float uDrift;
  varying vec2 vUv;
  varying float vFade;

  void main() {
    vUv = uv;
    float phase = aMotion.x;
    float speed = aMotion.y;
    float tumble = aMotion.z;
    float size = aMotion.w;
    float cycle = fract((uTime * speed * (0.55 + uWind * 0.2) + phase));
    float y = mix(6.2, 0.04, cycle);
    float x = aRest.x + sin(uTime * 0.55 + phase * 6.0) * 0.28 * uWind * uDrift;
    float z = aRest.z + cos(uTime * 0.37 + phase * 4.0) * 0.16 * uWind;
    float spin = uTime * tumble + phase * 6.2831;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 local = position * size;
    vec3 spun = vec3(
      local.x * cs - local.y * sn,
      local.x * sn + local.y * cs,
      local.z + sin(spin * 0.7) * size * 0.35
    );
    vFade = smoothstep(0.0, 0.08, cycle) * (1.0 - smoothstep(0.9, 1.0, cycle));
    vec4 world = modelMatrix * vec4(x + spun.x, y + spun.y, z + spun.z, 1.0);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const PETAL_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying float vFade;
  uniform vec3 uColor;
  void main() {
    float edge = smoothstep(0.0, 0.18, vUv.x) * smoothstep(1.0, 0.82, vUv.x);
    float tip = smoothstep(0.0, 0.12, vUv.y);
    float alpha = 0.9 * vFade * mix(0.72, 1.0, edge * tip);
    if (alpha < 0.04) discard;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

export function GpuFallingPetals({
  journalCount,
  weatherKind,
  reducedMotion,
}: {
  journalCount: number;
  weatherKind: GardenWeatherKind;
  reducedMotion: boolean;
}) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const life = gardenLifeForWeather(weatherKind);
  const count = Math.min(
    life.petalCap,
    journalCount < 1
      ? 0
      : journalCount < 12
        ? 6
        : journalCount < 48
          ? 10
          : journalCount < 96
            ? 14
            : Math.min(18, life.petalCap),
  );

  const geometry = useMemo(() => {
    if (count <= 0) return null;
    const petal = createPetalGeometry();
    const instanced = new THREE.InstancedBufferGeometry();
    instanced.index = petal.index;
    instanced.attributes = petal.attributes;
    const rest = new Float32Array(count * 3);
    const motion = new Float32Array(count * 4);
    for (let index = 0; index < count; index += 1) {
      rest[index * 3] = (hashUnit(index + 8) - 0.5) * 5.2;
      rest[index * 3 + 1] = 0;
      rest[index * 3 + 2] = (hashUnit(index + 34) - 0.5) * 4.0;
      motion[index * 4] = hashUnit(index + 109);
      motion[index * 4 + 1] = 0.16 + hashUnit(index + 83) * 0.22;
      motion[index * 4 + 2] = 0.35 + hashUnit(index + 59) * 1.1;
      motion[index * 4 + 3] = 0.05 + hashUnit(index + 97) * 0.035;
    }
    instanced.setAttribute("aRest", new THREE.InstancedBufferAttribute(rest, 3));
    instanced.setAttribute(
      "aMotion",
      new THREE.InstancedBufferAttribute(motion, 4),
    );
    instanced.instanceCount = count;
    petal.dispose();
    return instanced;
  }, [count]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uWind: { value: life.windScale },
          uDrift: { value: reducedMotion ? 0.15 : 1 },
          uColor: { value: new THREE.Color("#f0c2cb") },
        },
        vertexShader: PETAL_VERTEX,
        fragmentShader: PETAL_FRAGMENT,
      }),
    [life.windScale, reducedMotion],
  );

  useEffect(() => {
    materialRef.current = material;
    return () => {
      geometry?.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state) => {
    const shader = materialRef.current;
    if (!shader) return;
    shader.uniforms.uTime.value = reducedMotion ? 0.8 : state.clock.elapsedTime;
    shader.uniforms.uWind.value = life.windScale;
  });

  if (!geometry || count === 0) return null;

  return (
    <mesh
      geometry={geometry}
      material={material}
      frustumCulled={false}
      raycast={() => undefined}
      name="Falling petals"
    />
  );
}
