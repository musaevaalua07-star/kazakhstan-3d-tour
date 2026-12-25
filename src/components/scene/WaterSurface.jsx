import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  uniform vec2 uFlowDir;

  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec4 world = modelMatrix * vec4(pos, 1.0);

    float w1 = sin(world.x * 0.38 + uTime * 1.6 + uFlowDir.x * uTime * 2.0);
    float w2 = cos(world.z * 0.44 - uTime * 1.3 + uFlowDir.y * uTime * 2.0);
    float w3 = sin((world.x + world.z) * 0.25 + uTime * 1.1);
    float wave = (w1 + w2 * 0.8 + w3 * 0.6) * uWaveAmp;

    pos.z += wave; // PlaneGeometry lies in XY before -PI/2 X rotation
    world = modelMatrix * vec4(pos, 1.0);
    vWorldPos = world.xyz;
    vWave = wave;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSkyColor;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  uniform vec2 uFlowDir;
  uniform float uSparkle;

  varying vec3 vWorldPos;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vec2 p = vWorldPos.xz * 0.28 + uFlowDir * uTime * 0.85;
    float r1 = sin(p.x * 2.4 + uTime * 1.7) * cos(p.y * 2.1 - uTime * 1.3);
    float r2 = sin((p.x * 1.6 - p.y * 2.3) + uTime * 2.2);
    float r3 = cos((p.x * 3.8 + p.y * 3.2) - uTime * 2.6) * 0.5;

    vec3 normal = normalize(vec3(
      (r1 + r2 * 0.6 + r3 * 0.35) * 0.14,
      1.0,
      (r2 - r1 * 0.7 + r3 * 0.4) * 0.14
    ));

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.0);

    // Subtle color blend across wave crests and viewing angle
    vec3 waterCol = mix(uDeepColor, uShallowColor, clamp(0.45 + vWave * 2.2 + r1 * 0.18, 0.0, 1.0));
    vec3 col = mix(waterCol, uSkyColor, clamp(fresnel * 0.78 + 0.08, 0.0, 0.86));

    // Crisp sun specular reflection
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float spec = pow(max(dot(normal, halfVec), 0.0), 110.0) * uSparkle;
    float broadSpec = pow(max(dot(normal, halfVec), 0.0), 18.0) * 0.22 * uSparkle;
    col += uSunColor * (spec + broadSpec);

    // Subtle foam shimmer on flowing river or ripples
    float foam = smoothstep(0.68, 0.96, abs(r1 + r2) * 0.55) * length(uFlowDir) * 0.22;
    col = mix(col, vec3(0.92, 0.98, 1.0), foam);

    // Atmospheric distance fade into horizon fog color
    float dist = length(cameraPosition - vWorldPos);
    float fogT = smoothstep(70.0, 235.0, dist);
    col = mix(col, uSkyColor, fogT * 0.65);

    gl_FragColor = vec4(col, uOpacity);
  }
`;

export default function WaterSurface({
  position = [0, 0, 0],
  size = [120, 120],
  deepColor = '#0c5f73',
  shallowColor = '#1ec2c4',
  skyColor = '#9fd3eb',
  sunColor = '#fff6df',
  sunPos = [60, 60, 40],
  opacity = 0.88,
  waveAmp = 0.08,
  flowDir = [0, 0],
  sparkle = 1.15,
  geometry = null,
}) {
  const matRef = useRef();

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveAmp: { value: waveAmp },
      uDeepColor: { value: new THREE.Color(deepColor) },
      uShallowColor: { value: new THREE.Color(shallowColor) },
      uSkyColor: { value: new THREE.Color(skyColor) },
      uSunColor: { value: new THREE.Color(sunColor) },
      uSunDir: { value: new THREE.Vector3(...sunPos).normalize() },
      uOpacity: { value: opacity },
      uFlowDir: { value: new THREE.Vector2(...flowDir) },
      uSparkle: { value: sparkle },
    }),
    []
  );

  const tDeep = useMemo(() => new THREE.Color(deepColor), [deepColor]);
  const tShallow = useMemo(() => new THREE.Color(shallowColor), [shallowColor]);
  const tSky = useMemo(() => new THREE.Color(skyColor), [skyColor]);
  const tSun = useMemo(() => new THREE.Color(sunColor), [sunColor]);
  const tSunDir = useMemo(() => new THREE.Vector3(...sunPos).normalize(), [sunPos]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!matRef.current) return;
    const u = matRef.current.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uDeepColor.value.lerp(tDeep, Math.min(1, dt * 5));
    u.uShallowColor.value.lerp(tShallow, Math.min(1, dt * 5));
    u.uSkyColor.value.lerp(tSky, Math.min(1, dt * 5));
    u.uSunColor.value.lerp(tSun, Math.min(1, dt * 5));
    u.uSunDir.value.lerp(tSunDir, Math.min(1, dt * 5)).normalize();
  });

  if (geometry) {
    return (
      <mesh geometry={geometry} position={position} renderOrder={2}>
        <shaderMaterial
          ref={matRef}
          transparent
          vertexShader={WATER_VERTEX_SHADER}
          fragmentShader={WATER_FRAGMENT_SHADER}
          uniforms={uniforms}
        />
      </mesh>
    );
  }

  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
      <planeGeometry args={[size[0], size[1], 72, 72]} />
      <shaderMaterial
        ref={matRef}
        transparent
        vertexShader={WATER_VERTEX_SHADER}
        fragmentShader={WATER_FRAGMENT_SHADER}
        uniforms={uniforms}
      />
    </mesh>
  );
}
