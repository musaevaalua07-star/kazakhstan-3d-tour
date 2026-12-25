import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

/**
 * High-performance InstancedMesh Tian Shan spruce / Scots pine forest renderer.
 * Renders hundreds of layered trees in just 4 draw calls for smooth 60 FPS.
 */
export function InstancedConiferForest({
  trees,
  variant = 'spruce', // 'spruce' (tall narrow Tian Shan) | 'pine' (Burabay lush pine)
}) {
  const trunkRef = useRef();
  const tier1Ref = useRef();
  const tier2Ref = useRef();
  const tier3Ref = useRef();

  const count = trees.length;
  const isSpruce = variant === 'spruce';

  useLayoutEffect(() => {
    if (!count || !trunkRef.current) return;

    for (let i = 0; i < count; i++) {
      const t = trees[i];
      const s = t.scale;
      const h = t.heightScale || 1;

      // Trunk (extended downward so steep mountain slopes never show gaps beneath trunks)
      _dummy.position.set(t.x, t.y + 0.75 * s * h, t.z);
      _dummy.rotation.set(t.tiltX || 0, t.rotY, t.tiltZ || 0);
      _dummy.scale.set(s * 0.85, s * h, s * 0.85);
      _dummy.updateMatrix();
      trunkRef.current.setMatrixAt(i, _dummy.matrix);

      // Foliage tiers
      const tierOffsets = isSpruce ? [2.8, 4.7, 6.4] : [3.2, 4.7, 5.9];
      const tierWidths = isSpruce ? [1.25, 0.96, 0.65] : [1.75, 1.38, 0.92];
      const tierHeights = isSpruce ? [2.6, 2.4, 2.2] : [1.8, 1.65, 1.5];

      const refs = [tier1Ref.current, tier2Ref.current, tier3Ref.current];
      for (let k = 0; k < 3; k++) {
        _dummy.position.set(t.x, t.y + tierOffsets[k] * s * h, t.z);
        _dummy.rotation.set(t.tiltX || 0, t.rotY + k * 0.9, t.tiltZ || 0);
        _dummy.scale.set(tierWidths[k] * s, tierHeights[k] * s * h, tierWidths[k] * s);
        _dummy.updateMatrix();
        refs[k].setMatrixAt(i, _dummy.matrix);

        // Subtle organic color variation per tree
        if (isSpruce) {
          _color.setHSL(0.41 + t.hueShift * 0.04, 0.42, 0.16 + t.shade * 0.07 + k * 0.02);
        } else {
          _color.setHSL(0.34 + t.hueShift * 0.05, 0.44, 0.21 + t.shade * 0.08 + k * 0.025);
        }
        refs[k].setColorAt(i, _color);
      }
    }

    trunkRef.current.instanceMatrix.needsUpdate = true;
    [tier1Ref, tier2Ref, tier3Ref].forEach((r) => {
      r.current.instanceMatrix.needsUpdate = true;
      if (r.current.instanceColor) r.current.instanceColor.needsUpdate = true;
    });
  }, [trees, count, isSpruce]);

  if (!count) return null;

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[null, null, count]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.26, 4.8, 6]} />
        <meshStandardMaterial color={isSpruce ? '#4c382a' : '#734b30'} roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={tier1Ref} args={[null, null, count]} castShadow receiveShadow>
        <coneGeometry args={[1, 1.8, 7]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={tier2Ref} args={[null, null, count]} castShadow receiveShadow>
        <coneGeometry args={[1, 1.7, 7]} />
        <meshStandardMaterial roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={tier3Ref} args={[null, null, count]} castShadow receiveShadow>
        <coneGeometry args={[1, 1.65, 7]} />
        <meshStandardMaterial roughness={0.86} />
      </instancedMesh>
    </group>
  );
}

/**
 * Instanced sculpted boulders/rocks with organic per-instance tinting.
 */
export function InstancedRocks({ rocks, baseColor = '#7d7a74', roughness = 0.92 }) {
  const ref = useRef();
  const count = rocks.length;

  const geo = useMemo(() => {
    const g = new THREE.DodecahedronGeometry(1, 1);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const bump = 1 + 0.16 * Math.sin(vx * 3.7 + vy * 2.3) * Math.cos(vz * 4.1);
      pos.setXYZ(i, vx * bump, vy * bump * 0.78, vz * bump);
    }
    g.computeVertexNormals();
    return g;
  }, []);

  useLayoutEffect(() => {
    if (!count || !ref.current) return;
    const base = new THREE.Color(baseColor);
    for (let i = 0; i < count; i++) {
      const r = rocks[i];
      _dummy.position.set(r.x, r.y - r.sy * 0.28, r.z);
      _dummy.rotation.set(r.rx || 0, r.ry || 0, r.rz || 0);
      _dummy.scale.set(r.sx, r.sy, r.sz);
      _dummy.updateMatrix();
      ref.current.setMatrixAt(i, _dummy.matrix);

      _color.copy(base).offsetHSL(0, 0, (r.shade || 0) * 0.1);
      ref.current.setColorAt(i, _color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [rocks, count, baseColor]);

  if (!count) return null;

  return (
    <instancedMesh ref={ref} args={[geo, null, count]} castShadow receiveShadow>
      <meshStandardMaterial roughness={roughness} flatShading />
    </instancedMesh>
  );
}

/**
 * Instanced hardy steppe/canyon scrub bushes.
 */
export function InstancedShrubs({ shrubs, color = '#5e7043' }) {
  const ref = useRef();
  const count = shrubs.length;

  useLayoutEffect(() => {
    if (!count || !ref.current) return;
    const base = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      const b = shrubs[i];
      _dummy.position.set(b.x, b.y + b.sy * 0.35, b.z);
      _dummy.rotation.set(0, b.ry || 0, 0);
      _dummy.scale.set(b.sx, b.sy, b.sz);
      _dummy.updateMatrix();
      ref.current.setMatrixAt(i, _dummy.matrix);

      _color.copy(base).offsetHSL((b.hue || 0) * 0.04, 0, (b.shade || 0) * 0.08);
      ref.current.setColorAt(i, _color);
    }
    ref.current.instanceMatrix.needsUpdate = true;
    if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true;
  }, [shrubs, count, color]);

  if (!count) return null;

  return (
    <instancedMesh ref={ref} args={[null, null, count]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.7, 0]} />
      <meshStandardMaterial roughness={0.92} flatShading />
    </instancedMesh>
  );
}
