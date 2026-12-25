import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import WaterSurface from '../scene/WaterSurface';
import { InstancedConiferForest, InstancedRocks } from './InstancedNature';
import { getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

const _dummy = new THREE.Object3D();

/**
 * Iconic bleached-white submerged Tian Shan spruce trunks rising vertically
 * out of Kaindy Lake's clear turquoise water (with visible underwater trunks & branch stubs).
 */
function SubmergedSpruceTrunks() {
  const trunkRef = useRef();
  const branchRef = useRef();

  const { trunks, branches } = useMemo(() => {
    const rand = mulberry32(2019);
    const tList = [];
    const bList = [];

    for (let i = 0; i < 44; i++) {
      // Distribute naturally inside the turquoise lake basin
      const angle = rand() * Math.PI * 2;
      const rad = Math.sqrt(rand()) * 0.84;
      const x = Math.cos(angle) * rad * 29;
      const z = -14 + Math.sin(angle) * rad * 23;
      const bedY = getTerrainHeight('kaindy', x, z);

      if (bedY < -1.2) {
        const aboveWater = 5.5 + rand() * 11.5;
        const totalH = Math.abs(bedY) + aboveWater;
        const radius = 0.22 + rand() * 0.16;
        const tiltX = (rand() - 0.5) * 0.08;
        const tiltZ = (rand() - 0.5) * 0.08;

        tList.push({
          x,
          y: bedY + totalH * 0.5,
          z,
          radius,
          totalH,
          tiltX,
          tiltZ,
        });

        // Add weathered vertical-angled dead spruce branch stubs near upper trunk
        const stubCount = 3 + Math.floor(rand() * 4);
        for (let k = 0; k < stubCount; k++) {
          const by = 1.6 + rand() * (aboveWater - 2.2);
          const bAngle = rand() * Math.PI * 2;
          const bLen = 0.65 + rand() * 1.05;
          bList.push({
            x: x + Math.cos(bAngle) * (bLen * 0.42),
            y: by,
            z: z + Math.sin(bAngle) * (bLen * 0.42),
            rotY: -bAngle,
            rotZ: 1.05 + rand() * 0.35,
            len: bLen,
          });
        }
      }
    }
    return { trunks: tList, branches: bList };
  }, []);

  useLayoutEffect(() => {
    if (trunkRef.current) {
      trunks.forEach((t, i) => {
        _dummy.position.set(t.x, t.y, t.z);
        _dummy.rotation.set(t.tiltX, i * 0.7, t.tiltZ);
        _dummy.scale.set(t.radius, t.totalH, t.radius);
        _dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, _dummy.matrix);
      });
      trunkRef.current.instanceMatrix.needsUpdate = true;
    }
    if (branchRef.current) {
      branches.forEach((b, i) => {
        _dummy.position.set(b.x, b.y, b.z);
        _dummy.rotation.set(0, b.rotY, b.rotZ);
        _dummy.scale.set(0.055, b.len, 0.055);
        _dummy.updateMatrix();
        branchRef.current.setMatrixAt(i, _dummy.matrix);
      });
      branchRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [trunks, branches]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[null, null, trunks.length]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 1.0, 1.0, 8]} />
        <meshStandardMaterial color="#d8d6cf" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={branchRef} args={[null, null, branches.length]} castShadow>
        <cylinderGeometry args={[0.4, 0.9, 1.0, 5]} />
        <meshStandardMaterial color="#cbc8bf" roughness={0.92} />
      </instancedMesh>
    </group>
  );
}

/**
 * Kaindy Lake ("Қайыңды көлі"):
 * Vibrant turquoise mountain lake with iconic submerged white spruce trunks,
 * dense surrounding Tian Shan spruce forest, mossy shore trail, and rustic wooden overlook deck.
 */
export default function KaindyLake({ lightingMode, preset }) {
  const isSunset = lightingMode === 'sunset';

  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const n = fbm2D(x * 0.05, z * 0.05, 3) * 0.5 + 0.5;
      if (y < -0.3) {
        // Pale limestone lakebed giving Kaindy its vivid turquoise glow
        outColor.set('#78b5b2').lerp(new THREE.Color('#4d8585'), Math.min(1, -y / 9));
      } else if (y < 1.1) {
        // Pebble & limestone shore
        outColor.set('#9ea398').lerp(new THREE.Color('#6f7a68'), n * 0.6);
      } else if (ny < 0.68) {
        // Steep exposed Tian Shan granite/limestone mountain rock
        outColor.set('#6b706e').lerp(new THREE.Color('#535957'), n);
      } else {
        // Lush alpine spruce forest floor & mossy mountain meadow
        outColor.set('#375a3c').lerp(new THREE.Color('#4f7347'), n);
      }
    },
    []
  );

  // Dense Tian Shan spruce forest encircling the mountain valley (leaving shore trail clear)
  const { trees, rocks } = useMemo(() => {
    const rand = mulberry32(5502);
    const tList = [];
    const rList = [];

    for (let i = 0; i < 340; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 34 + rand() * 82;
      const x = Math.cos(angle) * dist;
      const z = -12 + Math.sin(angle) * dist * 0.92;

      // Keep southern tourist trail & immediate camera line-of-sight clear
      if (z > 14 && z < 32 && Math.abs(x) < 28) continue;

      const y = getTerrainHeight('kaindy', x, z);
      if (y > 1.2 && y < 38) {
        tList.push({
          x,
          y: y - 0.3,
          z,
          scale: 0.95 + rand() * 0.85,
          heightScale: 1.15 + rand() * 0.65,
          rotY: rand() * Math.PI * 2,
          hueShift: rand() - 0.5,
          shade: rand(),
        });
      }
    }

    // Shoreline limestone rocks
    for (let i = 0; i < 85; i++) {
      const angle = rand() * Math.PI * 2;
      const x = Math.cos(angle) * (31 + rand() * 14);
      const z = -14 + Math.sin(angle) * (26 + rand() * 12);
      // Keep main spawn path unobstructed
      if (z > 18 && z < 26 && Math.abs(x - 4) < 6) continue;
      const y = getTerrainHeight('kaindy', x, z);
      if (y > -0.4 && y < 12) {
        rList.push({
          x,
          y: y + 0.1,
          z,
          sx: 0.6 + rand() * 1.5,
          sy: 0.4 + rand() * 0.9,
          sz: 0.6 + rand() * 1.4,
          ry: rand() * Math.PI * 2,
          shade: rand() - 0.5,
        });
      }
    }

    return { trees: tList, rocks: rList };
  }, []);

  // Small scenic wooden viewing dock at the southern water edge
  const deckY = useMemo(() => getTerrainHeight('kaindy', 4, 15.5) + 0.45, []);

  return (
    <group name="kaindy-lake">
      <TerrainMesh landmarkId="kaindy" size={280} segments={148} colorFn={colorFn} roughness={0.92} />

      {/* Translucent Vibrant Turquoise Mountain Lake */}
      <WaterSurface
        position={[0, 0.0, -14]}
        size={[88, 74]}
        deepColor={isSunset ? '#0c5c66' : '#088894'}
        shallowColor={isSunset ? '#25a19d' : '#26dcd4'}
        skyColor={preset.skyHorizon}
        sunColor={preset.sunColor}
        sunPos={preset.sunPos}
        opacity={0.78}
        waveAmp={0.045}
        sparkle={1.15}
      />

      {/* Iconic Submerged White Spruce Trunks */}
      <SubmergedSpruceTrunks />

      {/* Rustic Wooden Overlook Pier */}
      <group position={[4, Math.max(0.42, deckY), 15.8]}>
        {[-1.5, -0.75, 0, 0.75, 1.5].map((dz, idx) => (
          <mesh key={idx} position={[0, 0, dz]} castShadow receiveShadow>
            <boxGeometry args={[4.4, 0.14, 0.62]} />
            <meshStandardMaterial color="#7d5c3f" roughness={0.9} />
          </mesh>
        ))}
        {[
          [-1.9, -1.6],
          [1.9, -1.6],
          [-1.9, 1.5],
          [1.9, 1.5],
        ].map(([px, pz], idx) => (
          <mesh key={idx} position={[px, -0.6, pz]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 1.6, 7]} />
            <meshStandardMaterial color="#59402b" roughness={0.94} />
          </mesh>
        ))}
      </group>

      <InstancedConiferForest trees={trees} variant="spruce" />
      <InstancedRocks rocks={rocks} baseColor="#848983" roughness={0.92} />
    </group>
  );
}
