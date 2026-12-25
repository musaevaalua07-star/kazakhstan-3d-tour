import React, { useMemo } from 'react';
import * as THREE from 'three';
import TerrainMesh from './TerrainMesh';
import WaterSurface from '../scene/WaterSurface';
import { InstancedRocks, InstancedShrubs } from './InstancedNature';
import { getCharynRiverCenterX, getTerrainHeight } from '../../data/landmarks';
import { fbm2D, mulberry32 } from '../../utils/noise';

/**
 * Sculpted multi-tiered red sandstone tower / hoodoo spire ("Valley of Castles")
 */
function CastleSpire({ position, scale = [1, 1, 1], rotY = 0, tiers = 4 }) {
  const palette = ['#b84c2c', '#cc6739', '#a43e25', '#d98548', '#8f3622'];
  return (
    <group position={position} rotation={[0, rotY, 0]} scale={scale}>
      {Array.from({ length: tiers }).map((_, idx) => {
        const t = idx / tiers;
        const radiusBottom = 4.2 * (1 - t * 0.58);
        const radiusTop = 3.5 * (1 - t * 0.62) + (idx === tiers - 1 ? 0.25 : 0.45);
        const height = 4.4 + (idx % 2) * 1.1;
        const yPos = idx * 4.0 + height * 0.5;
        return (
          <mesh
            key={idx}
            position={[Math.sin(idx * 1.9) * 0.45, yPos, Math.cos(idx * 2.1) * 0.4]}
            castShadow
            receiveShadow
          >
            <cylinderGeometry args={[radiusTop, radiusBottom, height, 7]} />
            <meshStandardMaterial
              color={palette[idx % palette.length]}
              roughness={0.93}
              flatShading
            />
          </mesh>
        );
      })}
    </group>
  );
}

/**
 * Iconic Charyn Canyon ("Қамалдар аңғары"):
 * Layered red/orange sandstone cliffs, Valley of Castles rock formations,
 * dusty canyon trail, warm golden sunlight, and winding turquoise Charyn River.
 */
export default function CharynCanyon({ lightingMode, preset }) {
  const isSunset = lightingMode === 'sunset';

  // Sedimentary sandstone strata vertex color function
  const colorFn = useMemo(
    () => (x, y, z, ny, outColor) => {
      const riverCenter = getCharynRiverCenterX(z) - 6.5;
      const riverDist = Math.abs(x - riverCenter);

      // Wet dark silt along river edge
      if (y < -1.0 && riverDist < 7.5) {
        outColor.set('#6e4835');
        return;
      }

      // Sedimentary horizontal bands modulated slightly by noise
      const strataNoise = fbm2D(x * 0.04, z * 0.04, 2) * 1.8;
      const band = Math.sin((y + strataNoise) * 0.72) * 0.5 + 0.5;
      const fineBand = Math.sin((y + strataNoise) * 2.3) * 0.5 + 0.5;

      if (y < 2.4 && ny > 0.86) {
        // Dusty sunlit ochre canyon trail floor
        outColor.set('#cf8c5a').lerp(new THREE.Color('#b87043'), fineBand * 0.35);
      } else {
        // Towering red / terracotta / warm burnt-orange sandstone strata
        const deepRed = new THREE.Color('#9c3b23');
        const terracotta = new THREE.Color('#c75832');
        const ochre = new THREE.Color('#de8e4e');
        const paleSand = new THREE.Color('#e6ae75');

        outColor.copy(deepRed).lerp(terracotta, band);
        if (fineBand > 0.65) {
          outColor.lerp(ochre, (fineBand - 0.65) * 1.7);
        }
        if (y > 22 && ny > 0.75) {
          outColor.lerp(paleSand, 0.38);
        }
      }
    },
    []
  );

  // Winding turquoise river ribbon geometry aligned seamlessly with getCharynRiverCenterX(z)
  const riverGeometry = useMemo(() => {
    const lengthSegs = 120;
    const widthSegs = 8;
    const zMin = -130;
    const zMax = 130;
    const halfWidth = 6.2;

    const positions = [];
    const uvs = [];
    const indices = [];

    for (let iz = 0; iz <= lengthSegs; iz++) {
      const tz = iz / lengthSegs;
      const z = zMin + tz * (zMax - zMin);
      const cx = getCharynRiverCenterX(z) - 6.5;
      const waterY = -1.35 - z * 0.012;

      for (let ix = 0; ix <= widthSegs; ix++) {
        const tx = ix / widthSegs;
        const x = cx + (tx - 0.5) * 2 * halfWidth;
        positions.push(x, waterY, z);
        uvs.push(tx, tz * 14);
      }
    }

    const row = widthSegs + 1;
    for (let iz = 0; iz < lengthSegs; iz++) {
      for (let ix = 0; ix < widthSegs; ix++) {
        const a = iz * row + ix;
        const b = a + 1;
        const c = a + row;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Valley of Castles spires flanking the canyon corridor
  const spires = useMemo(() => {
    const rand = mulberry32(4109);
    const list = [];
    const zStops = [-84, -66, -50, -34, -18, -2, 14, 32, 50];
    zStops.forEach((z, idx) => {
      const cx = getCharynRiverCenterX(z);
      // Left canyon fortress tower (deeply seated into canyon wall)
      const lx = cx - 22 - rand() * 8;
      list.push({
        pos: [lx, getTerrainHeight('charyn', lx, z) - 6.0, z],
        scale: [1.2 + rand() * 0.8, 1.35 + rand() * 0.85, 1.2 + rand() * 0.75],
        rotY: rand() * Math.PI * 2,
        tiers: 4 + (idx % 2),
      });
      // Right canyon fortress tower (deeply seated into canyon wall)
      const rx = cx + 24 + rand() * 9;
      list.push({
        pos: [rx, getTerrainHeight('charyn', rx, z) - 6.0, z + 6],
        scale: [1.15 + rand() * 0.75, 1.3 + rand() * 0.9, 1.1 + rand() * 0.75],
        rotY: rand() * Math.PI * 2,
        tiers: 4 + ((idx + 1) % 2),
      });
    });
    return list;
  }, []);

  // Natural sandstone arch framing the valley ahead of the tourist
  const archPos = useMemo(() => {
    const z = -24;
    const cx = getCharynRiverCenterX(z) + 17;
    return [cx, getTerrainHeight('charyn', cx, z) - 2.2, z];
  }, []);

  // Canyon boulders & hardy saxaul / desert shrubs
  const { rocks, shrubs } = useMemo(() => {
    const rand = mulberry32(8831);
    const rList = [];
    const sList = [];

    for (let i = 0; i < 110; i++) {
      const z = -85 + rand() * 145;
      const cx = getCharynRiverCenterX(z);
      const side = rand() > 0.45 ? 1 : -1;
      const offset = side > 0 ? 11 + rand() * 9 : -13 - rand() * 7;
      const x = cx + offset;
      // Keep tourist spawn clear
      if (Math.abs(x - 19.5) < 4.5 && Math.abs(z - 24) < 5) continue;
      const y = getTerrainHeight('charyn', x, z);
      const slopeX = Math.abs(getTerrainHeight('charyn', x + 1.5, z) - getTerrainHeight('charyn', x - 1.5, z));
      if (y > -0.8 && slopeX < 2.2) {
        rList.push({
          x,
          y: y - 0.1,
          z,
          sx: 0.6 + rand() * 1.7,
          sy: 0.45 + rand() * 1.1,
          sz: 0.6 + rand() * 1.6,
          rx: rand() * 0.3,
          ry: rand() * Math.PI * 2,
          rz: rand() * 0.3,
          shade: (rand() - 0.5) * 1.4,
        });
      }
    }

    for (let i = 0; i < 95; i++) {
      const z = -70 + rand() * 120;
      const cx = getCharynRiverCenterX(z);
      // Place sparse shrubs near riverbanks and canyon trail edges (not right in middle of spawn)
      const x = cx + (rand() > 0.35 ? 12 + rand() * 8 : -1.5 + rand() * 4.5);
      const y = getTerrainHeight('charyn', x, z);
      if (y > -1.0 && y < 5.5) {
        sList.push({
          x,
          y,
          z,
          sx: 0.55 + rand() * 0.85,
          sy: 0.45 + rand() * 0.65,
          sz: 0.55 + rand() * 0.85,
          ry: rand() * Math.PI * 2,
          hue: rand() - 0.5,
          shade: rand() - 0.5,
        });
      }
    }

    return { rocks: rList, shrubs: sList };
  }, []);

  return (
    <group name="charyn-canyon">
      <TerrainMesh landmarkId="charyn" size={280} segments={152} colorFn={colorFn} roughness={0.94} />

      {/* Winding Turquoise Charyn River */}
      <WaterSurface
        geometry={riverGeometry}
        deepColor={isSunset ? '#17545e' : '#147a87'}
        shallowColor={isSunset ? '#2f8a8c' : '#35b8b8'}
        skyColor={preset.skyHorizon}
        sunColor={preset.sunColor}
        sunPos={preset.sunPos}
        opacity={0.9}
        waveAmp={0.05}
        flowDir={[0.0, 0.85]}
        sparkle={1.25}
      />

      {/* Valley of Castles Sculpted Sandstone Spires */}
      {spires.map((sp, i) => (
        <CastleSpire key={i} position={sp.pos} scale={sp.scale} rotY={sp.rotY} tiers={sp.tiers} />
      ))}

      {/* Natural Sandstone Bridge / Archway */}
      <group position={archPos} rotation={[0, -0.35, 0]}>
        <mesh position={[-5.5, 6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.1, 3.0, 12.5, 7]} />
          <meshStandardMaterial color="#b94e2c" roughness={0.93} flatShading />
        </mesh>
        <mesh position={[5.5, 6, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[2.0, 2.9, 12.5, 7]} />
          <meshStandardMaterial color="#ae4728" roughness={0.93} flatShading />
        </mesh>
        <mesh position={[0, 12.2, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[1.8, 2.0, 13.5, 7]} />
          <meshStandardMaterial color="#cf6c3d" roughness={0.92} flatShading />
        </mesh>
      </group>

      <InstancedRocks rocks={rocks} baseColor="#b35433" roughness={0.94} />
      <InstancedShrubs shrubs={shrubs} color="#687342" />
    </group>
  );
}
