import React, { useMemo } from 'react';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import { InstancedRocks, InstancedShrubs } from './InstancedNature';
import { getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

/**
 * Iconic sculpted Mangystau White Chalk "Fang" Peak (Бозжыра азулары).
 * Features razor-sharp vertical wind-fluted ridges, sweeping chalk talus apron,
 * and pale ivory / warm cream sedimentary strata.
 */
function ChalkFangPeak({
  position,
  baseRadius = 15,
  height = 48,
  leanX = 0,
  rotY = 0,
  seed = 1,
}) {
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.45, baseRadius, height, 18, 16);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const pureChalk = new THREE.Color('#f4f0e6');
    const creamLimestone = new THREE.Color('#dfd5c3');
    const ochreBand = new THREE.Color('#c7b194');
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      const hNorm = (y + height * 0.5) / height; // 0 at base, 1 at spire tip
      const angle = Math.atan2(z, x);

      // Concave exponential sweep: broad apron at bottom tapering sharply into a towering fang blade
      const taperProfile = Math.pow(1 - hNorm, 1.55) / Math.max(0.08, 1 - hNorm);
      const bladeAspectX = 1.0 - hNorm * 0.15;
      const bladeAspectZ = 0.62 - hNorm * 0.18;

      // Vertical wind-carved chalk fluting
      const flutes =
        1 +
        Math.sin(angle * 7 + seed) * 0.14 * (1 - hNorm * 0.4) +
        Math.cos(angle * 11 - seed * 2) * 0.08 +
        fbm2D(x * 0.08 + seed, y * 0.08, 2) * 0.12;

      x = x * taperProfile * bladeAspectX * flutes + hNorm * hNorm * leanX;
      z = z * taperProfile * bladeAspectZ * flutes;

      pos.setXYZ(i, x, y, z);

      // Crisp horizontal chalk & warm marl bands
      const band = Math.sin(y * 0.62 + seed) * 0.5 + 0.5;
      const fine = Math.sin(y * 1.9) * 0.5 + 0.5;
      c.copy(creamLimestone).lerp(pureChalk, band * 0.85);
      if (fine > 0.72 && hNorm < 0.78) {
        c.lerp(ochreBand, (fine - 0.72) * 1.4);
      }
      if (hNorm > 0.7) {
        c.lerp(pureChalk, (hNorm - 0.7) * 2.5);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, [baseRadius, height, leanX, seed]);

  return (
    <mesh position={position} rotation={[0, rotY, 0]} geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.92} flatShading />
    </mesh>
  );
}

/**
 * Iconic flat-topped Mangystau chalk mesa / Ustyurt escarpment buttress ("Yurt / Ship Rock").
 */
function ChalkMesa({ position, scale = [1, 1, 1], rotY = 0 }) {
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {/* Broad white talus skirt */}
      <mesh position={[0, 4.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[7.2, 13.5, 9, 9]} />
        <meshStandardMaterial color="#e4dbcb" roughness={0.94} flatShading />
      </mesh>
      {/* Middle sheer ivory cliff */}
      <mesh position={[0, 12.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[6.4, 7.3, 6.5, 9]} />
        <meshStandardMaterial color="#f2ede2" roughness={0.92} flatShading />
      </mesh>
      {/* Warm ochre limestone caprock */}
      <mesh position={[0, 16.0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[6.8, 6.4, 2.2, 9]} />
        <meshStandardMaterial color="#d2bfa4" roughness={0.93} flatShading />
      </mesh>
    </group>
  );
}

/**
 * Bozzhyra Canyon ("Бозжыра шатқалы", Mangystau):
 * Surreal Martian-like white chalk cliffs, iconic Twin "Fang" peaks soaring from
 * the desert plateau, stepped Ustyurt escarpments, and open steppe horizon.
 */
export default function BozzhyraCanyon() {
  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const n = fbm2D(x * 0.035, z * 0.035, 3) * 0.5 + 0.5;
      const strata = Math.sin(y * 0.85 + n * 1.4) * 0.5 + 0.5;

      const chalkWhite = new THREE.Color('#f2ede2');
      const warmIvory = new THREE.Color('#ded3be');
      const desertClay = new THREE.Color('#c7b092');
      const ochreSteppe = new THREE.Color('#b89a78');

      if (y > 9) {
        // Towering white chalk cliffs with crisp pale strata
        outColor.copy(warmIvory).lerp(chalkWhite, strata * 0.85);
        if (ny > 0.88 && y > 24) {
          // Flat plateau rim caprock
          outColor.lerp(desertClay, 0.55);
        }
      } else if (ny < 0.78) {
        // Exposed eroded chalk slopes
        outColor.copy(warmIvory).lerp(chalkWhite, 0.65);
      } else {
        // Vast pale arid plateau & desert steppe floor
        outColor.copy(desertClay).lerp(warmIvory, n * 0.62);
        if (z > 12) {
          // Slightly warmer dusty overlook limestone
          outColor.lerp(ochreSteppe, 0.25 * (1 - n));
        }
      }
    },
    []
  );

  // Scattered chalk limestone slabs & sparse hardy steppe wormwood
  const { rocks, shrubs } = useMemo(() => {
    const rand = mulberry32(9904);
    const rList = [];
    const sList = [];

    for (let i = 0; i < 120; i++) {
      const x = -56 + rand() * 112;
      const z = -54 + rand() * 94;
      // Keep tourist overlook spawn clean
      if (Math.abs(x - 2) < 6 && z > 24 && z < 36) continue;
      const y = getTerrainHeight('bozzhyra', x, z);
      const slope =
        Math.abs(getTerrainHeight('bozzhyra', x + 1.5, z) - getTerrainHeight('bozzhyra', x - 1.5, z)) +
        Math.abs(getTerrainHeight('bozzhyra', x, z + 1.5) - getTerrainHeight('bozzhyra', x, z - 1.5));
      if (y < 7 && slope < 1.5) {
        rList.push({
          x,
          y: y - 0.1,
          z,
          sx: 0.7 + rand() * 2.2,
          sy: 0.3 + rand() * 0.75,
          sz: 0.7 + rand() * 2.0,
          ry: rand() * Math.PI * 2,
          shade: (rand() - 0.5) * 0.9,
        });
      }
    }

    for (let i = 0; i < 65; i++) {
      const x = -52 + rand() * 104;
      const z = -34 + rand() * 76;
      if (Math.abs(x - 2) < 6 && z > 24 && z < 36) continue;
      const y = getTerrainHeight('bozzhyra', x, z);
      if (y < 7) {
        sList.push({
          x,
          y,
          z,
          sx: 0.45 + rand() * 0.7,
          sy: 0.3 + rand() * 0.45,
          sz: 0.45 + rand() * 0.7,
          ry: rand() * Math.PI * 2,
          hue: rand() - 0.5,
          shade: rand() - 0.5,
        });
      }
    }

    return { rocks: rList, shrubs: sList };
  }, []);

  // Ground elevations for hero chalk peaks (positioned for dramatic framing with sky headroom)
  const fang1Y = useMemo(() => getTerrainHeight('bozzhyra', -11, -56), []);
  const fang2Y = useMemo(() => getTerrainHeight('bozzhyra', 12, -62), []);
  const mesaLeftY = useMemo(() => getTerrainHeight('bozzhyra', -54, -44), []);
  const mesaRightY = useMemo(() => getTerrainHeight('bozzhyra', 56, -38), []);

  return (
    <group name="bozzhyra-canyon">
      <TerrainMesh landmarkId="bozzhyra" size={310} segments={154} colorFn={colorFn} roughness={0.94} />

      {/* Iconic Twin "Fang" Peaks (Бозжыра азулары) */}
      <ChalkFangPeak
        position={[-11, fang1Y + 20, -56]}
        baseRadius={17}
        height={45}
        leanX={3.2}
        rotY={0.28}
        seed={14}
      />
      <ChalkFangPeak
        position={[12, fang2Y + 17.5, -62]}
        baseRadius={14.5}
        height={39}
        leanX={-2.6}
        rotY={-0.36}
        seed={29}
      />

      {/* Dramatic Secondary Chalk Spire Ridge Flanking the Twin Fangs */}
      <ChalkFangPeak
        position={[-30, getTerrainHeight('bozzhyra', -30, -68) + 12.5, -68]}
        baseRadius={12}
        height={28}
        leanX={1.2}
        rotY={0.7}
        seed={43}
      />

      {/* Flat-topped Ustyurt Chalk Mesas ("Yurt Rock" & Escarpment Buttresses) */}
      <ChalkMesa position={[-54, mesaLeftY - 3, -44]} scale={[1.35, 1.45, 1.1]} rotY={0.4} />
      <ChalkMesa position={[56, mesaRightY - 3, -38]} scale={[1.25, 1.25, 1.05]} rotY={-0.5} />
      <ChalkMesa
        position={[32, getTerrainHeight('bozzhyra', 32, -78) - 3, -78]}
        scale={[1.5, 1.65, 1.2]}
        rotY={0.18}
      />

      <InstancedRocks rocks={rocks} baseColor="#e6dfd1" roughness={0.93} />
      <InstancedShrubs shrubs={shrubs} color="#8a8f6a" />
    </group>
  );
}
