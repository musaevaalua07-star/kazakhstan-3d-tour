import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '../../utils/noise';

const PARTICLE_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  uniform float uTime;
  uniform vec3 uVelocity;
  uniform vec3 uBounds;
  uniform vec3 uCenter;

  varying float vAlpha;

  void main() {
    vec3 p = position + uVelocity * uTime;
    // Wrap seamlessly within bounding box
    p = mod(p - uCenter + uBounds * 0.5, uBounds) - uBounds * 0.5 + uCenter;
    p.y += sin(uTime * 0.7 + aPhase) * 0.45;
    p.x += cos(uTime * 0.45 + aPhase * 1.3) * 0.35;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = clamp(aSize * (220.0 / max(-mvPos.z, 1.0)), 2.0, 96.0);

    float distFade = 1.0 - smoothstep(45.0, 125.0, -mvPos.z);
    vAlpha = distFade * (0.55 + 0.45 * sin(uTime * 0.9 + aPhase));
  }
`;

const PARTICLE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float soft = pow(1.0 - d * 2.0, 1.9);
    gl_FragColor = vec4(uColor, soft * uOpacity * vAlpha);
  }
`;

const PRESETS = {
  charyn: {
    count: 260,
    colorDay: '#f3c79b',
    colorSunset: '#ffaa73',
    opacity: 0.45,
    sizeRange: [1.4, 3.6],
    velocity: [0.8, 0.14, -0.55],
    bounds: [75, 22, 95],
    center: [0, 8, 0],
  },
  kaindy: {
    count: 140,
    colorDay: '#e6f7f5',
    colorSunset: '#ffd8be',
    opacity: 0.28,
    sizeRange: [8.0, 19.0],
    velocity: [0.55, 0.05, 0.2],
    bounds: [76, 8, 65],
    center: [0, 2.8, -8],
  },
  burabay: {
    count: 150,
    colorDay: '#eef7f7',
    colorSunset: '#ffcfb5',
    opacity: 0.26,
    sizeRange: [9.0, 22.0],
    velocity: [0.65, 0.04, 0.18],
    bounds: [95, 7, 82],
    center: [0, 2.4, -14],
  },
  bal: {
    count: 240,
    colorDay: '#ffffff',
    colorSunset: '#ffe0cc',
    opacity: 0.42,
    sizeRange: [1.2, 3.2],
    velocity: [2.2, -0.18, 0.65],
    bounds: [90, 24, 90],
    center: [0, 10, -5],
  },
  bozzhyra: {
    count: 280,
    colorDay: '#f5ead6',
    colorSunset: '#ffb885',
    opacity: 0.42,
    sizeRange: [1.6, 4.2],
    velocity: [3.2, 0.12, -0.8],
    bounds: [105, 18, 105],
    center: [0, 6.5, -10],
  },
  kolsai: {
    count: 155,
    colorDay: '#e8faf6',
    colorSunset: '#ffd8be',
    opacity: 0.27,
    sizeRange: [8.5, 20.0],
    velocity: [0.5, 0.05, -0.25],
    bounds: [74, 8, 92],
    center: [0, 2.6, -24],
  },
};

export default function AtmosphereParticles({ landmarkId, lightingMode }) {
  const matRef = useRef();
  const cfg = PRESETS[landmarkId] || PRESETS.charyn;
  const isSunset = lightingMode === 'sunset';

  const geometry = useMemo(() => {
    const rand = mulberry32(landmarkId.length * 917 + 42);
    const positions = new Float32Array(cfg.count * 3);
    const sizes = new Float32Array(cfg.count);
    const phases = new Float32Array(cfg.count);

    for (let i = 0; i < cfg.count; i++) {
      positions[i * 3] = cfg.center[0] + (rand() - 0.5) * cfg.bounds[0];
      positions[i * 3 + 1] = cfg.center[1] + (rand() - 0.5) * cfg.bounds[1];
      positions[i * 3 + 2] = cfg.center[2] + (rand() - 0.5) * cfg.bounds[2];
      sizes[i] = cfg.sizeRange[0] + rand() * (cfg.sizeRange[1] - cfg.sizeRange[0]);
      phases[i] = rand() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    return geo;
  }, [landmarkId, cfg]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uVelocity: { value: new THREE.Vector3(...cfg.velocity) },
      uBounds: { value: new THREE.Vector3(...cfg.bounds) },
      uCenter: { value: new THREE.Vector3(...cfg.center) },
      uColor: { value: new THREE.Color(isSunset ? cfg.colorSunset : cfg.colorDay) },
      uOpacity: { value: cfg.opacity },
    }),
    [landmarkId]
  );

  const targetColor = useMemo(
    () => new THREE.Color(isSunset ? cfg.colorSunset : cfg.colorDay),
    [isSunset, cfg]
  );

  useFrame((state, rawDelta) => {
    if (!matRef.current) return;
    matRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    matRef.current.uniforms.uColor.value.lerp(targetColor, Math.min(1, rawDelta * 4));
  });

  return (
    <points key={landmarkId} geometry={geometry} frustumCulled={false} renderOrder={4}>
      <shaderMaterial
        ref={matRef}
        transparent
        depthWrite={false}
        vertexShader={PARTICLE_VERTEX}
        fragmentShader={PARTICLE_FRAGMENT}
        uniforms={uniforms}
      />
    </points>
  );
}
