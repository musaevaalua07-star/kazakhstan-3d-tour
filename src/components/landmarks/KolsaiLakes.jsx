import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import WaterSurface from '../scene/WaterSurface';
import { InstancedConiferForest, InstancedRocks, InstancedShrubs } from './InstancedNature';
import { getKolsaiGorgeCenterX, getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

/**
 * Gently bobbing wooden rowboat moored along the Kolsai-1 timber pier.
 */
function MooredRowboat({ position, rotY = 0, hullColor = '#c84b31', phase = 0 }) {
  const ref = useRef();

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime + phase;
    ref.current.position.y = position[1] + Math.sin(t * 1.45) * 0.06;
    ref.current.rotation.z = Math.sin(t * 1.1) * 0.04;
    ref.current.rotation.x = Math.cos(t * 0.95) * 0.03;
  });

  return (
    <group ref={ref} position={position} rotation={[0, rotY, 0]}>
      {/* Boat hull */}
      <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.35, 0.42, 3.1]} />
        <meshStandardMaterial color={hullColor} roughness={0.78} />
      </mesh>
      {/* Pointed bow */}
      <mesh position={[0, 0.19, -1.78]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <boxGeometry args={[0.96, 0.38, 0.96]} />
        <meshStandardMaterial color={hullColor} roughness={0.78} />
      </mesh>
      {/* Inner deck */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.08, 0.22, 2.75]} />
        <meshStandardMaterial color="#8f6845" roughness={0.9} />
      </mesh>
      {/* Wooden benches */}
      <mesh position={[0, 0.37, -0.55]} castShadow>
        <boxGeometry args={[1.18, 0.07, 0.32]} />
        <meshStandardMaterial color="#b3885c" roughness={0.88} />
      </mesh>
      <mesh position={[0, 0.37, 0.55]} castShadow>
        <boxGeometry args={[1.18, 0.07, 0.32]} />
        <meshStandardMaterial color="#b3885c" roughness={0.88} />
      </mesh>
    </group>
  );
}

/**
 * Distant snow-dusted Kungei Alatau summit closing the far end of the Kolsai gorge.
 */
function DistantAlatauPeak({ position, radius = 36, height = 66, seed = 1 }) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, height, 12, 8);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const snow = new THREE.Color('#eef6fc');
    const rock = new THREE.Color('#4a575b');
    const forest = new THREE.Color('#274736');
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);
      const hNorm = (y + height * 0.5) / height;
      const ang = Math.atan2(z, x);
      const warp = 1 + (Math.sin(ang * 3 + seed) * 0.16 + fbm2D(x * 0.04 + seed, z * 0.04, 2) * 0.2) * (1 - hNorm * 0.6);
      x *= warp;
      z *= warp;
      pos.setXYZ(i, x, y, z);

      if (hNorm > 0.62 + Math.sin(ang * 4 + seed) * 0.07) {
        c.copy(snow);
      } else if (hNorm > 0.32) {
        c.copy(rock).lerp(snow, Math.max(0, (hNorm - 0.52) * 3));
      } else {
        c.copy(forest).lerp(rock, hNorm * 2.5);
      }
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [radius, height, seed]);

  return (
    <mesh position={position} geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.9} flatShading />
    </mesh>
  );
}

/**
 * Kolsai Lakes ("Көлсай көлдері — Тянь-Шань маржаны"):
 * Elongated deep emerald-sapphire alpine gorge lake in the Kungei Alatau,
 * rustic timber boat pier with moored rowboats, dense Tian Shan spruce slopes,
 * and distant snow-dusted ridges.
 */
export default function KolsaiLakes({ lightingMode, preset }) {
  const isSunset = lightingMode === 'sunset';

  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const n = fbm2D(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
      if (y < -0.3) {
        outColor.set('#226b6e').lerp(new THREE.Color('#0c3845'), Math.min(1, -y / 11));
      } else if (y < 1.1) {
        // Dark alpine river pebbles along lake shore
        outColor.set('#7a8078').lerp(new THREE.Color('#5a6357'), n * 0.6);
      } else if (y > 42 && ny > 0.45) {
        // High ridge snow dusting
        outColor.set('#e8f2f7').lerp(new THREE.Color('#9fb3bf'), 0.3);
      } else if (ny < 0.64) {
        // Steep exposed Kungei Alatau canyon granite
        outColor.set('#5a6263').lerp(new THREE.Color('#454d4e'), n);
      } else {
        // Lush deep-green Tian Shan alpine meadow & forest floor
        outColor.set('#2b5236').lerp(new THREE.Color('#456e43'), n * 0.85);
      }
    },
    []
  );

  // Dense spruce forest clothing both canyon walls, shoreline boulders, and alpine shrubs
  const { trees, rocks, shrubs } = useMemo(() => {
    const rand = mulberry32(8421);
    const tList = [];
    const rList = [];
    const sList = [];

    for (let i = 0; i < 330; i++) {
      const z = -98 + rand() * 145;
      const cx = getKolsaiGorgeCenterX(z);
      const side = rand() > 0.5 ? 1 : -1;
      const x = cx + side * (22 + rand() * 68);

      // Keep southern tourist promenade & pier view corridor open
      if (z > 13 && z < 34 && Math.abs(x) < 26) continue;

      const y = getTerrainHeight('kolsai', x, z);
      if (y > 1.0 && y < 38) {
        tList.push({
          x,
          y: y - 0.3,
          z,
          scale: 0.95 + rand() * 0.85,
          heightScale: 1.15 + rand() * 0.6,
          rotY: rand() * Math.PI * 2,
          hueShift: rand() - 0.5,
          shade: rand(),
        });
      }
    }

    // Shoreline boulders on gentle slopes
    for (let i = 0; i < 85; i++) {
      const z = -65 + rand() * 102;
      const cx = getKolsaiGorgeCenterX(z);
      const side = rand() > 0.5 ? 1 : -1;
      const x = z > 14 ? -28 + rand() * 56 : cx + side * (19 + rand() * 12);
      if (z > 18 && z < 28 && Math.abs(x + 2) < 8) continue;
      const y = getTerrainHeight('kolsai', x, z);
      const slope =
        Math.abs(getTerrainHeight('kolsai', x + 1.5, z) - getTerrainHeight('kolsai', x - 1.5, z)) +
        Math.abs(getTerrainHeight('kolsai', x, z + 1.5) - getTerrainHeight('kolsai', x, z - 1.5));
      if (y > 0.1 && y < 9 && slope < 2.1) {
        rList.push({
          x,
          y: y - 0.12,
          z,
          sx: 0.65 + rand() * 1.6,
          sy: 0.4 + rand() * 0.95,
          sz: 0.65 + rand() * 1.5,
          ry: rand() * Math.PI * 2,
          shade: rand() - 0.5,
        });
      }
    }

    // Lush foreground alpine shrubs along the southern shore trail
    for (let i = 0; i < 65; i++) {
      const x = -30 + rand() * 60;
      const z = 16 + rand() * 20;
      if (Math.abs(x + 2) < 6 && z > 19 && z < 28) continue;
      const y = getTerrainHeight('kolsai', x, z);
      if (y > 0.8 && y < 8) {
        sList.push({
          x,
          y,
          z,
          sx: 0.55 + rand() * 0.85,
          sy: 0.35 + rand() * 0.55,
          sz: 0.55 + rand() * 0.85,
          ry: rand() * Math.PI * 2,
          hue: rand() - 0.5,
          shade: rand() - 0.5,
        });
      }
    }

    return { trees: tList, rocks: rList, shrubs: sList };
  }, []);

  return (
    <group name="kolsai-lakes">
      <TerrainMesh landmarkId="kolsai" size={290} segments={152} colorFn={colorFn} roughness={0.92} />

      {/* Deep Emerald-Sapphire Elongated Alpine Gorge Lake */}
      <WaterSurface
        position={[0, 0.0, -40]}
        size={[78, 122]}
        deepColor={isSunset ? '#0a3f4a' : '#085b66'}
        shallowColor={isSunset ? '#1f7f78' : '#14b39e'}
        skyColor={preset.skyHorizon}
        sunColor={preset.sunColor}
        sunPos={preset.sunPos}
        opacity={0.86}
        waveAmp={0.042}
        sparkle={1.25}
      />

      {/* Iconic Rustic Wooden Boat Pier & Timber Railing */}
      <group position={[2.5, 0.48, 13.5]}>
        {/* Main pier deck extending into the emerald lake */}
        <mesh position={[0, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[3.4, 0.18, 9.2]} />
          <meshStandardMaterial color="#7d5c3e" roughness={0.9} />
        </mesh>
        {/* Cross T-dock head */}
        <mesh position={[0, 0, -4.6]} castShadow receiveShadow>
          <boxGeometry args={[8.4, 0.18, 2.2]} />
          <meshStandardMaterial color="#876444" roughness={0.9} />
        </mesh>
        {/* Support pilings into water */}
        {[
          [-1.5, -3.5], [1.5, -3.5],
          [-1.5, 0], [1.5, 0],
          [-1.5, 3.5], [1.5, 3.5],
          [-3.8, -4.6], [3.8, -4.6],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, -0.95, pz]} castShadow>
            <cylinderGeometry args={[0.11, 0.13, 2.1, 7]} />
            <meshStandardMaterial color="#523b28" roughness={0.95} />
          </mesh>
        ))}
        {/* Rustic side railing posts & top bar */}
        {[-3.2, -1.2, 0.8, 2.8].map((pz, idx) => (
          <mesh key={idx} position={[-1.55, 0.55, pz]} castShadow>
            <boxGeometry args={[0.1, 1.0, 0.1]} />
            <meshStandardMaterial color="#6e5036" roughness={0.92} />
          </mesh>
        ))}
        <mesh position={[-1.55, 1.02, -0.2]} castShadow>
          <boxGeometry args={[0.12, 0.08, 6.4]} />
          <meshStandardMaterial color="#8c6848" roughness={0.9} />
        </mesh>
      </group>

      {/* Gently Bobbing Moored Wooden Rowboats */}
      <MooredRowboat position={[-2.2, 0.04, 7.6]} rotY={0.28} hullColor="#c94b34" phase={0} />
      <MooredRowboat position={[6.8, 0.04, 7.2]} rotY={-0.35} hullColor="#256d85" phase={1.7} />
      <MooredRowboat position={[9.4, 0.04, 5.4]} rotY={-0.62} hullColor="#d49b38" phase={3.1} />

      {/* Distant Snow-Dusted Kungei Alatau Peaks Closing the Gorge */}
      <DistantAlatauPeak position={[-14, 34, -124]} radius={44} height={74} seed={17} />
      <DistantAlatauPeak position={[24, 38, -132]} radius={48} height={82} seed={31} />

      <InstancedConiferForest trees={trees} variant="spruce" />
      <InstancedRocks rocks={rocks} baseColor="#727a78" roughness={0.92} />
      <InstancedShrubs shrubs={shrubs} color="#3d613e" />
    </group>
  );
}
