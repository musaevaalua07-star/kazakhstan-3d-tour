import React, { useMemo } from 'react';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import WaterSurface from '../scene/WaterSurface';
import { InstancedConiferForest, InstancedRocks } from './InstancedNature';
import { getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

/**
 * Iconic Zhumbaktas ("Жұмбақтас" — Mysterious Sphinx Rock) island in the center of Lake Burabay.
 * Sculpted from layered horizontally weathered granite slabs with tiny summit pine tufts.
 */
function ZhumbaktasIsland() {
  return (
    <group position={[0, -0.4, -14]} name="zhumbaktas-rock">
      {/* Broad submerged-to-emergent granite base */}
      <mesh position={[0, 1.1, 0]} scale={[7.2, 2.2, 5.2]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#7f7c75" roughness={0.92} flatShading />
      </mesh>
      {/* Layered horizontal granite plates */}
      <mesh position={[-0.6, 2.9, 0.2]} scale={[5.6, 1.5, 3.8]} rotation={[0.04, 0.2, -0.05]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#8f8a80" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[1.4, 4.4, -0.1]} scale={[4.4, 1.35, 3.1]} rotation={[-0.03, -0.15, 0.08]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#9a9488" roughness={0.89} flatShading />
      </mesh>
      {/* Iconic sphinx / windswept silhouette brow */}
      <mesh position={[2.8, 6.2, -0.15]} scale={[2.9, 1.9, 2.2]} rotation={[0, 0.1, 0.18]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#a69f92" roughness={0.88} flatShading />
      </mesh>
      {/* Flowing windswept tail ridge on left */}
      <mesh position={[-3.2, 4.1, 0.15]} scale={[3.4, 1.2, 2.4]} rotation={[0, 0.3, -0.22]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#878279" roughness={0.9} flatShading />
      </mesh>
      {/* Hardy little Burabay pine growing from a rock crevice */}
      <group position={[-1.4, 5.1, 0.3]}>
        <mesh position={[0, 0.7, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.12, 1.5, 6]} />
          <meshStandardMaterial color="#6e4b31" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.8, 0]} castShadow>
          <coneGeometry args={[0.9, 1.8, 7]} />
          <meshStandardMaterial color="#2e5937" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Dramatic Okzhetpes ("Оқжетпес") granite cliff massif towering behind Lake Burabay,
 * crowned with its legendary elephant-head peak and lone pine silhouette.
 */
function OkzhetpesCliff() {
  return (
    <group position={[14, -1, -76]} name="okzhetpes-cliff">
      {/* Massive stepped granite flank */}
      <mesh position={[-10, 14, 2]} scale={[19, 17, 14]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#878177" roughness={0.92} flatShading />
      </mesh>
      <mesh position={[12, 16, -2]} scale={[21, 19, 15]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#7e7970" roughness={0.93} flatShading />
      </mesh>
      {/* Central towering sheer spire */}
      <mesh position={[0, 26, 0]} scale={[14, 22, 11]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#968f83" roughness={0.9} flatShading />
      </mesh>
      {/* Iconic rounded elephant-head summit cap */}
      <mesh position={[-1.5, 42, 0.5]} scale={[7.2, 6.2, 5.8]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#a69e90" roughness={0.88} flatShading />
      </mesh>
      {/* Legendary lone pine on the summit */}
      <group position={[-1.5, 47.4, 0.5]}>
        <mesh position={[0, 1.4, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.28, 3.0, 6]} />
          <meshStandardMaterial color="#66452e" roughness={0.95} />
        </mesh>
        <mesh position={[0, 3.3, 0]} castShadow>
          <coneGeometry args={[1.9, 3.4, 7]} />
          <meshStandardMaterial color="#2a5738" roughness={0.88} />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Burabay — Zhumbaktas ("Бурабай — Жұмбақтас"):
 * Calm alpine lake with Zhumbaktas island in the center, Okzhetpes granite cliffs
 * behind, lush pine groves, granite shore boulders, and soft floating lake mist.
 */
export default function BurabayZhumbaktas({ lightingMode, preset }) {
  const isSunset = lightingMode === 'sunset';

  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const n = fbm2D(x * 0.045, z * 0.045, 3) * 0.5 + 0.5;
      if (y < -0.25) {
        outColor.set('#5a7d7d').lerp(new THREE.Color('#2d4b52'), Math.min(1, -y / 6));
      } else if (y < 0.85) {
        // Warm golden-grey granite shoreline sand & pebbles
        outColor.set('#c4b494').lerp(new THREE.Color('#9c8f78'), n * 0.5);
      } else if (ny < 0.72) {
        // Exposed Burabay weathered granite
        outColor.set('#8c857b').lerp(new THREE.Color('#6f6a63'), n);
      } else {
        // Lush green pine forest meadow
        outColor.set('#436b43').lerp(new THREE.Color('#63874f'), n * 0.8);
      }
    },
    []
  );

  const { trees, rocks } = useMemo(() => {
    const rand = mulberry32(7331);
    const tList = [];
    const rList = [];

    // Lush Scots pine forest framing the lake & hills
    for (let i = 0; i < 310; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 48 + rand() * 78;
      const x = Math.cos(angle) * dist * 1.1;
      const z = -18 + Math.sin(angle) * dist * 0.82;

      // Keep southern tourist promenade & clear view corridor to Zhumbaktas open
      if (z > 15 && z < 35 && Math.abs(x) < 32) continue;

      const y = getTerrainHeight('burabay', x, z);
      if (y > 0.9 && y < 32) {
        tList.push({
          x,
          y: y - 0.2,
          z,
          scale: 0.95 + rand() * 0.85,
          heightScale: 1.0 + rand() * 0.5,
          rotY: rand() * Math.PI * 2,
          hueShift: rand() - 0.5,
          shade: rand(),
        });
      }
    }

    // Scenic pine clusters framing the left and right edges of the tourist promenade
    for (let i = 0; i < 32; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (26 + rand() * 18);
      const z = 18 + rand() * 18;
      const y = getTerrainHeight('burabay', x, z);
      if (y > 0.6) {
        tList.push({
          x,
          y: y - 0.2,
          z,
          scale: 1.0 + rand() * 0.65,
          heightScale: 1.05 + rand() * 0.4,
          rotY: rand() * Math.PI * 2,
          hueShift: rand() - 0.5,
          shade: rand(),
        });
      }
    }

    // Rounded Burabay granite shoreline boulders
    for (let i = 0; i < 90; i++) {
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * (50 + rand() * 12);
      const z = -20 + Math.sin(angle) * (37 + rand() * 10);
      if (z > 20 && z < 30 && Math.abs(x) < 10) continue;
      const y = getTerrainHeight('burabay', x, z);
      if (y > -0.4 && y < 8) {
        rList.push({
          x,
          y: y + 0.15,
          z,
          sx: 0.9 + rand() * 2.2,
          sy: 0.55 + rand() * 1.15,
          sz: 0.85 + rand() * 2.0,
          ry: rand() * Math.PI * 2,
          shade: rand() - 0.5,
        });
      }
    }

    return { trees: tList, rocks: rList };
  }, []);

  return (
    <group name="burabay-zhumbaktas">
      <TerrainMesh landmarkId="burabay" size={290} segments={148} colorFn={colorFn} roughness={0.91} />

      {/* Calm Mirror-Like Lake Burabay */}
      <WaterSurface
        position={[0, 0.0, -20]}
        size={[126, 96]}
        deepColor={isSunset ? '#1b475c' : '#1b6e82'}
        shallowColor={isSunset ? '#3a7d87' : '#3eaab0'}
        skyColor={preset.skyHorizon}
        sunColor={preset.sunColor}
        sunPos={preset.sunPos}
        opacity={0.86}
        waveAmp={0.04}
        sparkle={1.2}
      />

      <ZhumbaktasIsland />
      <OkzhetpesCliff />
      <InstancedConiferForest trees={trees} variant="pine" />
      <InstancedRocks rocks={rocks} baseColor="#948e84" roughness={0.9} />
    </group>
  );
}
