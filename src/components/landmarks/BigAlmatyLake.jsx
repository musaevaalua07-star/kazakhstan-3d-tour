import React, { useMemo } from 'react';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import WaterSurface from '../scene/WaterSurface';
import { InstancedConiferForest, InstancedRocks, InstancedShrubs } from './InstancedNature';
import { getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

/**
 * Sculpted jagged snow-capped alpine peak with dramatic snow-mantled upper facets
 * and dark slate/granite exposed ridge faces.
 */
function SnowCappedPeak({ position, radius = 34, height = 68, seed = 1 }) {
  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, height, 14, 9);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const snowCol = new THREE.Color('#f4f9ff');
    const iceCol = new THREE.Color('#cbe2f2');
    const slateCol = new THREE.Color('#4a5461');
    const graniteCol = new THREE.Color('#6b737d');
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const hNorm = (y + height * 0.5) / height; // 0 at base, 1 at summit
      const angle = Math.atan2(z, x);
      const ridge =
        Math.sin(angle * 3 + seed * 1.7) * 0.16 +
        Math.cos(angle * 5 - seed * 2.3) * 0.1 +
        fbm2D(x * 0.04 + seed, z * 0.04 - seed, 3) * 0.22;

      const radialWarp = 1 + ridge * (1 - hNorm * 0.65);
      x *= radialWarp;
      z *= radialWarp;
      // Add craggy vertical relief
      y += fbm2D(x * 0.05 + seed, z * 0.05, 2) * 3.5 * (1 - hNorm * 0.5);
      pos.setXYZ(i, x, y, z);

      // Snowline around 48% up the peak, jagged along ridges
      const snowThreshold = 0.44 + Math.sin(angle * 4 + seed) * 0.09;
      if (hNorm > snowThreshold) {
        const t = Math.min(1, (hNorm - snowThreshold) / 0.22);
        c.copy(iceCol).lerp(snowCol, t);
      } else {
        const rockMix = fbm2D(x * 0.08, z * 0.08, 2) * 0.5 + 0.5;
        c.copy(slateCol).lerp(graniteCol, rockMix);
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
      <meshStandardMaterial vertexColors roughness={0.86} flatShading />
    </mesh>
  );
}

/**
 * Big Almaty Lake ("Үлкен Алматы көлі"):
 * High-altitude glacial lake (2,511 m) with bright luminous turquoise water,
 * monumental snow-capped Zailiyskiy Alatau peaks, rocky granite shoreline,
 * and sparse hardy subalpine spruces.
 */
export default function BigAlmatyLake({ lightingMode, preset }) {
  const isSunset = lightingMode === 'sunset';

  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const n = fbm2D(x * 0.045, z * 0.045, 3) * 0.5 + 0.5;
      const snowLine = 32 + fbm2D(x * 0.03, z * 0.03, 2) * 7;

      if (y < -0.3) {
        // Glacial silt lakebed
        outColor.set('#6cbec9').lerp(new THREE.Color('#2c7d91'), Math.min(1, -y / 10));
      } else if (y > snowLine && ny > 0.42) {
        // High-altitude snowfields & glacial caps
        outColor.set('#eef6fc').lerp(new THREE.Color('#cde3f2'), (1 - ny) * 0.7);
      } else if (y < 4.5 && ny > 0.76) {
        // Rocky granite moraine shoreline & alpine gravel path
        outColor.set('#8c8c88').lerp(new THREE.Color('#6b7268'), n * 0.55);
      } else if (ny < 0.62) {
        // Steep dark alpine slate & granite cliff faces
        outColor.set('#4e555e').lerp(new THREE.Color('#6b7178'), n * 0.7);
      } else {
        // Sparse alpine tundra moss & weathered scree
        outColor.set('#5e6b58').lerp(new THREE.Color('#7a7d72'), n * 0.7);
      }
    },
    []
  );

  // Sparse subalpine spruces, granite shoreline boulders, and alpine shrubs
  const { trees, rocks, shrubs } = useMemo(() => {
    const rand = mulberry32(6142);
    const tList = [];
    const rList = [];
    const sList = [];

    // Hardy subalpine Tian Shan spruces on lower flanking slopes
    for (let i = 0; i < 95; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 42 + rand() * 44;
      const x = Math.cos(angle) * dist;
      const z = -20 + Math.sin(angle) * dist * 0.85;
      if (z > 14 && z < 35 && Math.abs(x) < 28) continue;
      const y = getTerrainHeight('bal', x, z);
      if (y > 1.5 && y < 18) {
        tList.push({
          x,
          y: y - 0.25,
          z,
          scale: 0.75 + rand() * 0.65,
          heightScale: 1.05 + rand() * 0.45,
          rotY: rand() * Math.PI * 2,
          hueShift: rand() - 0.5,
          shade: rand(),
        });
      }
    }

    // Abundant rocky granite shoreline boulders (grounded on gentle-to-moderate slopes)
    for (let i = 0; i < 130; i++) {
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * (41 + rand() * 15);
      const z = -22 + Math.sin(angle) * (32 + rand() * 13);
      if (z > 20 && z < 29 && Math.abs(x + 4) < 7) continue;
      const y = getTerrainHeight('bal', x, z);
      const slope =
        Math.abs(getTerrainHeight('bal', x + 1.5, z) - getTerrainHeight('bal', x - 1.5, z)) +
        Math.abs(getTerrainHeight('bal', x, z + 1.5) - getTerrainHeight('bal', x, z - 1.5));
      if (y > 0.1 && y < 10 && slope < 2.2) {
        rList.push({
          x,
          y: y - 0.12,
          z,
          sx: 0.75 + rand() * 1.9,
          sy: 0.45 + rand() * 1.15,
          sz: 0.75 + rand() * 1.8,
          ry: rand() * Math.PI * 2,
          shade: (rand() - 0.5) * 1.2,
        });
      }
    }

    // Hardy alpine juniper shrubs
    for (let i = 0; i < 70; i++) {
      const x = -38 + rand() * 76;
      const z = 14 + rand() * 26;
      if (Math.abs(x + 4) < 5 && z > 20 && z < 28) continue;
      const y = getTerrainHeight('bal', x, z);
      if (y > 1.2 && y < 10) {
        sList.push({
          x,
          y,
          z,
          sx: 0.65 + rand() * 0.9,
          sy: 0.35 + rand() * 0.5,
          sz: 0.65 + rand() * 0.9,
          ry: rand() * Math.PI * 2,
          hue: rand() - 0.5,
          shade: rand() - 0.5,
        });
      }
    }

    return { trees: tList, rocks: rList, shrubs: sList };
  }, []);

  return (
    <group name="big-almaty-lake">
      <TerrainMesh landmarkId="bal" size={300} segments={154} colorFn={colorFn} roughness={0.9} />

      {/* Bright Glacial Turquoise High-Altitude Lake */}
      <WaterSurface
        position={[0, 0.0, -24]}
        size={[104, 86]}
        deepColor={isSunset ? '#12647d' : '#0b93b3'}
        shallowColor={isSunset ? '#35b4c2' : '#2ee0e8'}
        skyColor={preset.skyHorizon}
        sunColor={preset.sunColor}
        sunPos={preset.sunPos}
        opacity={0.86}
        waveAmp={0.055}
        sparkle={1.35}
      />

      {/* Monumental Snow-Capped Zailiyskiy Alatau Peaks Encircling the Lake */}
      <SnowCappedPeak position={[-56, 36, -98]} radius={42} height={74} seed={11} />
      <SnowCappedPeak position={[2, 42, -118]} radius={48} height={88} seed={23} />
      <SnowCappedPeak position={[62, 39, -95]} radius={44} height={80} seed={37} />
      <SnowCappedPeak position={[-96, 28, -48]} radius={36} height={60} seed={49} />
      <SnowCappedPeak position={[98, 30, -45]} radius={38} height={64} seed={61} />

      <InstancedConiferForest trees={trees} variant="spruce" />
      <InstancedRocks rocks={rocks} baseColor="#7c8084" roughness={0.92} />
      <InstancedShrubs shrubs={shrubs} color="#4d6346" />
    </group>
  );
}
