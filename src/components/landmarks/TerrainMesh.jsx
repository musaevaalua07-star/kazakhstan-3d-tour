import React, { useMemo } from 'react';
import * as THREE from 'three';
import { getTerrainHeight } from '../../data/landmarks';

/**
 * Generates a vertex-colored, shadow-receiving terrain mesh directly from
 * getTerrainHeight() so visual ground and tourist physics match 1:1.
 */
export default function TerrainMesh({
  landmarkId,
  size = 280,
  segments = 148,
  colorFn,
  roughness = 0.92,
  metalness = 0.02,
}) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const count = pos.count;

    // 1. Displace every vertex from deterministic height function
    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(landmarkId, x, z);
      pos.setY(i, y);
    }

    // 2. Compute smooth normals so slope-based vertex coloring works accurately
    geo.computeVertexNormals();

    // 3. Assign per-vertex geological colors (strata, snowlines, moss, trails)
    const normals = geo.attributes.normal;
    const colors = new Float32Array(count * 3);
    const tmpColor = new THREE.Color();

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ny = normals.getY(i);
      colorFn(x, y, z, ny, tmpColor);
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [landmarkId, size, segments, colorFn]);

  return (
    <mesh geometry={geometry} receiveShadow castShadow>
      <meshStandardMaterial
        vertexColors
        roughness={roughness}
        metalness={metalness}
        flatShading={false}
      />
    </mesh>
  );
}
