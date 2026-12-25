import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mulberry32 } from '../../utils/noise';

const SKY_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SKY_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDir;
  uniform vec3 uSunGlow;
  uniform float uTime;
  uniform float uSunsetFactor;

  varying vec3 vWorldDir;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p = p * 2.04 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Smooth atmospheric vertical gradient
    vec3 sky = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    sky = mix(sky, uTopColor, smoothstep(0.22, 0.85, h));

    // Sun disc + Mie scattering halo
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float sunHalo = pow(sunDot, 10.0) * 0.42 + pow(sunDot, 72.0) * 0.65;
    float sunDisc = smoothstep(0.9985, 0.9996, sunDot) * 1.45;
    sky += uSunGlow * (sunHalo + sunDisc);

    // Subtle procedural high-altitude clouds
    if (dir.y > 0.03) {
      vec2 uv = dir.xz / (dir.y + 0.16) * 1.35 + vec2(uTime * 0.008, uTime * 0.003);
      float c = fbm(uv);
      float cloudMask = smoothstep(0.52, 0.78, c) * smoothstep(0.03, 0.25, dir.y) * (1.0 - smoothstep(0.68, 0.98, dir.y));
      vec3 cloudBase = mix(vec3(0.97, 0.98, 1.0), uSunGlow * 1.05, uSunsetFactor * 0.72);
      vec3 cloudLit = mix(cloudBase, uSunGlow * 1.15, pow(sunDot, 3.0) * 0.55);
      sky = mix(sky, cloudLit, cloudMask * 0.52);
    }

    // Subtle twilight stars near zenith during sunset
    if (uSunsetFactor > 0.2 && dir.y > 0.35) {
      vec2 starCell = floor(dir.xz * 260.0);
      float s = hash(starCell);
      if (s > 0.9965) {
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + s * 100.0);
        sky += vec3(0.95, 0.92, 1.0) * twinkle * smoothstep(0.35, 0.78, dir.y) * uSunsetFactor * 0.45;
      }
    }

    gl_FragColor = vec4(sky, 1.0);
  }
`;

function DriftingClouds({ isSunset, seed }) {
  const groupRef = useRef();
  const clouds = useMemo(() => {
    const rand = mulberry32(seed);
    const list = [];
    for (let i = 0; i < 16; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 55 + rand() * 115;
      list.push({
        x: Math.cos(angle) * dist,
        y: 44 + rand() * 26,
        z: Math.sin(angle) * dist - 20,
        scaleX: 11 + rand() * 14,
        scaleY: 2.8 + rand() * 3.0,
        scaleZ: 6 + rand() * 8,
        speed: 0.45 + rand() * 0.55,
      });
    }
    return list;
  }, [seed]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (!groupRef.current) return;
    const children = groupRef.current.children;
    for (let i = 0; i < children.length; i++) {
      children[i].position.x += clouds[i].speed * dt;
      if (children[i].position.x > 180) children[i].position.x = -180;
    }
  });

  const cloudColor = isSunset ? '#f7b28a' : '#f8fbff';

  return (
    <group ref={groupRef}>
      {clouds.map((c, idx) => (
        <group key={idx} position={[c.x, c.y, c.z]}>
          <mesh scale={[c.scaleX, c.scaleY, c.scaleZ]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshLambertMaterial color={cloudColor} transparent opacity={0.78} depthWrite={false} />
          </mesh>
          <mesh
            position={[c.scaleX * 0.42, -0.4, c.scaleZ * 0.12]}
            scale={[c.scaleX * 0.65, c.scaleY * 0.8, c.scaleZ * 0.72]}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshLambertMaterial color={cloudColor} transparent opacity={0.72} depthWrite={false} />
          </mesh>
          <mesh
            position={[-c.scaleX * 0.38, -0.3, -c.scaleZ * 0.1]}
            scale={[c.scaleX * 0.58, c.scaleY * 0.75, c.scaleZ * 0.7]}
          >
            <sphereGeometry args={[1, 10, 8]} />
            <meshLambertMaterial color={cloudColor} transparent opacity={0.7} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export default function SkyAndLighting({ landmark, lightingMode }) {
  const preset = landmark.lighting[lightingMode] || landmark.lighting.day;
  const isSunset = lightingMode === 'sunset';
  const skyMatRef = useRef();

  const uniforms = useMemo(
    () => ({
      uTopColor: { value: new THREE.Color(preset.skyTop) },
      uMidColor: { value: new THREE.Color(preset.skyMid) },
      uHorizonColor: { value: new THREE.Color(preset.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
      uSunGlow: { value: new THREE.Color(preset.sunGlow) },
      uTime: { value: 0 },
      uSunsetFactor: { value: isSunset ? 1.0 : 0.0 },
    }),
    []
  );

  // Smoothly interpolate sky colors when switching Day <-> Sunset or landmarks
  const targetTop = useMemo(() => new THREE.Color(preset.skyTop), [preset.skyTop]);
  const targetMid = useMemo(() => new THREE.Color(preset.skyMid), [preset.skyMid]);
  const targetHorizon = useMemo(() => new THREE.Color(preset.skyHorizon), [preset.skyHorizon]);
  const targetGlow = useMemo(() => new THREE.Color(preset.sunGlow), [preset.sunGlow]);
  const targetSunDir = useMemo(() => new THREE.Vector3(...preset.sunPos).normalize(), [preset.sunPos]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const lerpRate = Math.min(1, dt * 4.5);
    if (skyMatRef.current) {
      const u = skyMatRef.current.uniforms;
      u.uTime.value = state.clock.elapsedTime;
      u.uTopColor.value.lerp(targetTop, lerpRate);
      u.uMidColor.value.lerp(targetMid, lerpRate);
      u.uHorizonColor.value.lerp(targetHorizon, lerpRate);
      u.uSunGlow.value.lerp(targetGlow, lerpRate);
      u.uSunDir.value.lerp(targetSunDir, lerpRate).normalize();
      u.uSunsetFactor.value = THREE.MathUtils.lerp(
        u.uSunsetFactor.value,
        isSunset ? 1.0 : 0.0,
        lerpRate
      );
    }
  });

  return (
    <>
      <fog attach="fog" args={[preset.fogColor, preset.fogNear, preset.fogFar]} />

      {/* Custom Atmospheric Sky Dome */}
      <mesh scale={[340, 340, 340]} frustumCulled={false}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          ref={skyMatRef}
          side={THREE.BackSide}
          depthWrite={false}
          vertexShader={SKY_VERTEX_SHADER}
          fragmentShader={SKY_FRAGMENT_SHADER}
          uniforms={uniforms}
        />
      </mesh>

      {/* Soft Drifting 3D Sky Clouds */}
      <DriftingClouds isSunset={isSunset} seed={landmark.order * 1337} />

      {/* Dynamic Sunlight with Crisp Soft Shadows */}
      <directionalLight
        position={preset.sunPos}
        color={preset.sunColor}
        intensity={preset.sunIntensity}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={10}
        shadow-camera-far={240}
        shadow-camera-left={-65}
        shadow-camera-right={65}
        shadow-camera-top={65}
        shadow-camera-bottom={-65}
        shadow-bias={-0.0005}
      />

      {/* Atmospheric Hemisphere & Fill Lights */}
      <hemisphereLight
        args={[preset.hemiSky, preset.hemiGround, preset.hemiIntensity]}
      />
      <ambientLight color={preset.ambientColor} intensity={preset.ambientIntensity * 0.45} />
    </>
  );
}
