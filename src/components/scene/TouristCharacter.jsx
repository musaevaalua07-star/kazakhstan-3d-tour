import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Stylized-realistic 3D tourist character with hiking jacket, backpack, boots, and cap.
 * Local origin (y = 0) sits exactly at the bottom of the hiking boots.
 */
export default function TouristCharacter({ animStateRef }) {
  const rootRef = useRef();
  const bodyRef = useRef();
  const torsoRef = useRef();
  const headRef = useRef();
  const packRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftKneeRef = useRef();
  const rightKneeRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const leftForearmRef = useRef();
  const rightForearmRef = useRef();

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const anim = animStateRef.current;
    const speedRatio = THREE.MathUtils.clamp(anim.speed / 4.2, 0, 1.35);
    const walkWeight = THREE.MathUtils.lerp(
      anim.walkBlend || 0,
      speedRatio > 0.05 ? Math.min(1, speedRatio) : 0,
      Math.min(1, dt * 10)
    );
    anim.walkBlend = walkWeight;

    const phase = anim.phase || 0;
    const stride = Math.sin(phase);
    const strideCos = Math.cos(phase);

    // Subtle body bounce while walking + gentle breathing when idle
    if (bodyRef.current) {
      const walkBob = Math.abs(stride) * 0.048 * walkWeight;
      const idleBreath = Math.sin(t * 2.1) * 0.008 * (1 - walkWeight);
      bodyRef.current.position.y = walkBob + idleBreath;
      bodyRef.current.rotation.z = strideCos * 0.025 * walkWeight + Math.sin(t * 0.9) * 0.012 * (1 - walkWeight);
    }

    // Torso twist & slight forward trekking lean
    if (torsoRef.current) {
      torsoRef.current.rotation.y = -stride * 0.09 * walkWeight;
      torsoRef.current.rotation.x = 0.065 * walkWeight + Math.sin(t * 2.1) * 0.01 * (1 - walkWeight);
    }

    // Backpack gentle spring motion
    if (packRef.current) {
      packRef.current.position.y = 0.25 + Math.abs(strideCos) * 0.014 * walkWeight;
      packRef.current.rotation.x = -0.03 * walkWeight;
    }

    // Legs & knees
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = stride * 0.56 * walkWeight;
      rightLegRef.current.rotation.x = -stride * 0.56 * walkWeight;
    }
    if (leftKneeRef.current && rightKneeRef.current) {
      const leftFlex = Math.max(0, -Math.sin(phase + 0.55)) * 0.72 * walkWeight;
      const rightFlex = Math.max(0, Math.sin(phase + 0.55)) * 0.72 * walkWeight;
      leftKneeRef.current.rotation.x = leftFlex;
      rightKneeRef.current.rotation.x = rightFlex;
    }

    // Arms & elbows swinging naturally opposite legs
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = -stride * 0.48 * walkWeight + 0.05 * (1 - walkWeight);
      rightArmRef.current.rotation.x = stride * 0.48 * walkWeight + 0.05 * (1 - walkWeight);
      leftArmRef.current.rotation.z = 0.09 + Math.sin(t * 1.4) * 0.018 * (1 - walkWeight);
      rightArmRef.current.rotation.z = -0.09 - Math.sin(t * 1.4) * 0.018 * (1 - walkWeight);
    }
    if (leftForearmRef.current && rightForearmRef.current) {
      leftForearmRef.current.rotation.x = -0.22 - Math.max(0, stride) * 0.34 * walkWeight;
      rightForearmRef.current.rotation.x = -0.22 - Math.max(0, -stride) * 0.34 * walkWeight;
    }

    // Head looking curiously around landscape when idle, steady when walking
    if (headRef.current) {
      const idleLookY = Math.sin(t * 0.55) * 0.28 * (1 - walkWeight);
      const idleLookX = (Math.sin(t * 0.38 + 1.2) * 0.08 - 0.03) * (1 - walkWeight);
      headRef.current.rotation.y = idleLookY + stride * 0.04 * walkWeight;
      headRef.current.rotation.x = idleLookX - 0.03 * walkWeight;
    }
  });

  return (
    <group ref={rootRef} name="tourist-character">
      <group ref={bodyRef}>
        {/* Pelvis / Hips */}
        <mesh position={[0, 0.88, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.32, 0.16, 0.21]} />
          <meshStandardMaterial color="#3c4740" roughness={0.85} />
        </mesh>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.095, 0.84, 0]}>
          {/* Upper leg */}
          <mesh position={[0, -0.21, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.072, 0.28, 6, 12]} />
            <meshStandardMaterial color="#46534a" roughness={0.84} />
          </mesh>
          {/* Knee pivot */}
          <group ref={leftKneeRef} position={[0, -0.41, 0]}>
            {/* Lower leg */}
            <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.06, 0.24, 6, 12]} />
              <meshStandardMaterial color="#3d4841" roughness={0.85} />
            </mesh>
            {/* Hiking boot ankle cuff */}
            <mesh position={[0, -0.33, 0.01]} castShadow>
              <cylinderGeometry args={[0.064, 0.068, 0.09, 10]} />
              <meshStandardMaterial color="#96653d" roughness={0.82} />
            </mesh>
            {/* Hiking boot leather upper */}
            <mesh position={[0, -0.375, 0.045]} castShadow receiveShadow>
              <boxGeometry args={[0.115, 0.085, 0.23]} />
              <meshStandardMaterial color="#523724" roughness={0.78} />
            </mesh>
            {/* Lugged rubber sole */}
            <mesh position={[0, -0.415, 0.045]} castShadow receiveShadow>
              <boxGeometry args={[0.125, 0.032, 0.245]} />
              <meshStandardMaterial color="#1f1d1c" roughness={0.92} />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.095, 0.84, 0]}>
          <mesh position={[0, -0.21, 0]} castShadow receiveShadow>
            <capsuleGeometry args={[0.072, 0.28, 6, 12]} />
            <meshStandardMaterial color="#46534a" roughness={0.84} />
          </mesh>
          <group ref={rightKneeRef} position={[0, -0.41, 0]}>
            <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
              <capsuleGeometry args={[0.06, 0.24, 6, 12]} />
              <meshStandardMaterial color="#3d4841" roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.33, 0.01]} castShadow>
              <cylinderGeometry args={[0.064, 0.068, 0.09, 10]} />
              <meshStandardMaterial color="#96653d" roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.375, 0.045]} castShadow receiveShadow>
              <boxGeometry args={[0.115, 0.085, 0.23]} />
              <meshStandardMaterial color="#523724" roughness={0.78} />
            </mesh>
            <mesh position={[0, -0.415, 0.045]} castShadow receiveShadow>
              <boxGeometry args={[0.125, 0.032, 0.245]} />
              <meshStandardMaterial color="#1f1d1c" roughness={0.92} />
            </mesh>
          </group>
        </group>

        {/* Upper Torso + Jacket + Backpack + Arms + Head */}
        <group ref={torsoRef} position={[0, 0.94, 0]}>
          {/* Hiking jacket main shell (burnt amber-terracotta) */}
          <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.39, 0.5, 0.24]} />
            <meshStandardMaterial color="#d45d31" roughness={0.68} />
          </mesh>
          {/* Technical dark shoulder yoke */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.41, 0.14, 0.25]} />
            <meshStandardMaterial color="#2a353d" roughness={0.72} />
          </mesh>
          {/* Jacket storm-flap zipper */}
          <mesh position={[0, 0.24, 0.124]}>
            <boxGeometry args={[0.032, 0.46, 0.012]} />
            <meshStandardMaterial color="#242c33" roughness={0.8} />
          </mesh>
          {/* Jacket chest pocket */}
          <mesh position={[0.1, 0.31, 0.124]}>
            <boxGeometry args={[0.095, 0.1, 0.014]} />
            <meshStandardMaterial color="#b94c24" roughness={0.72} />
          </mesh>
          {/* High windproof collar */}
          <mesh position={[0, 0.52, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.115, 0.09, 12]} />
            <meshStandardMaterial color="#2a353d" roughness={0.75} />
          </mesh>
          {/* Backpack shoulder straps (front) */}
          <mesh position={[-0.12, 0.29, 0.128]}>
            <boxGeometry args={[0.048, 0.36, 0.02]} />
            <meshStandardMaterial color="#1c272e" roughness={0.85} />
          </mesh>
          <mesh position={[0.12, 0.29, 0.128]}>
            <boxGeometry args={[0.048, 0.36, 0.02]} />
            <meshStandardMaterial color="#1c272e" roughness={0.85} />
          </mesh>
          {/* Chest sternum clip */}
          <mesh position={[0, 0.33, 0.132]}>
            <boxGeometry args={[0.24, 0.025, 0.014]} />
            <meshStandardMaterial color="#1b2228" roughness={0.85} />
          </mesh>

          {/* Expedition Hiking Backpack */}
          <group ref={packRef} position={[0, 0.25, -0.21]}>
            {/* Main rucksack */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.33, 0.48, 0.2]} />
              <meshStandardMaterial color="#214854" roughness={0.78} />
            </mesh>
            {/* Top flap lid */}
            <mesh position={[0, 0.25, -0.01]} castShadow>
              <boxGeometry args={[0.35, 0.1, 0.22]} />
              <meshStandardMaterial color="#18353f" roughness={0.8} />
            </mesh>
            {/* Accent buckle straps */}
            <mesh position={[-0.08, 0.08, -0.105]}>
              <boxGeometry args={[0.032, 0.34, 0.014]} />
              <meshStandardMaterial color="#d8a24a" roughness={0.7} />
            </mesh>
            <mesh position={[0.08, 0.08, -0.105]}>
              <boxGeometry args={[0.032, 0.34, 0.014]} />
              <meshStandardMaterial color="#d8a24a" roughness={0.7} />
            </mesh>
            {/* Side steel water bottle */}
            <mesh position={[0.195, -0.08, 0]} castShadow>
              <cylinderGeometry args={[0.038, 0.038, 0.18, 10]} />
              <meshStandardMaterial color="#c9d6de" metalness={0.55} roughness={0.3} />
            </mesh>
            {/* Rolled camp sleeping pad underneath */}
            <mesh position={[0, -0.26, -0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.068, 0.068, 0.35, 12]} />
              <meshStandardMaterial color="#c9ae82" roughness={0.88} />
            </mesh>
          </group>

          {/* Left Arm */}
          <group ref={leftArmRef} position={[-0.245, 0.43, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.2, 6, 10]} />
              <meshStandardMaterial color="#d45d31" roughness={0.7} />
            </mesh>
            <group ref={leftForearmRef} position={[0, -0.27, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.17, 6, 10]} />
                <meshStandardMaterial color="#c45329" roughness={0.72} />
              </mesh>
              {/* Hand */}
              <mesh position={[0, -0.23, 0.01]} castShadow>
                <sphereGeometry args={[0.048, 10, 10]} />
                <meshStandardMaterial color="#e6b89c" roughness={0.68} />
              </mesh>
            </group>
          </group>

          {/* Right Arm */}
          <group ref={rightArmRef} position={[0.245, 0.43, 0]}>
            <mesh position={[0, -0.13, 0]} castShadow>
              <capsuleGeometry args={[0.056, 0.2, 6, 10]} />
              <meshStandardMaterial color="#d45d31" roughness={0.7} />
            </mesh>
            <group ref={rightForearmRef} position={[0, -0.27, 0]}>
              <mesh position={[0, -0.11, 0]} castShadow>
                <capsuleGeometry args={[0.048, 0.17, 6, 10]} />
                <meshStandardMaterial color="#c45329" roughness={0.72} />
              </mesh>
              <mesh position={[0, -0.23, 0.01]} castShadow>
                <sphereGeometry args={[0.048, 10, 10]} />
                <meshStandardMaterial color="#e6b89c" roughness={0.68} />
              </mesh>
            </group>
          </group>

          {/* Head & Hiking Cap */}
          <group ref={headRef} position={[0, 0.59, 0]}>
            {/* Neck */}
            <mesh position={[0, -0.02, 0]} castShadow>
              <cylinderGeometry args={[0.055, 0.062, 0.09, 10]} />
              <meshStandardMaterial color="#dfa989" roughness={0.7} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 0.11, 0]} castShadow receiveShadow>
              <sphereGeometry args={[0.125, 16, 14]} />
              <meshStandardMaterial color="#e6b89c" roughness={0.65} />
            </mesh>
            {/* Hair (back/sides under cap) */}
            <mesh position={[0, 0.105, -0.035]} castShadow>
              <sphereGeometry args={[0.122, 12, 10]} />
              <meshStandardMaterial color="#2a211c" roughness={0.88} />
            </mesh>
            {/* Eyes */}
            <mesh position={[-0.042, 0.12, 0.112]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshStandardMaterial color="#1d1b1a" roughness={0.3} />
            </mesh>
            <mesh position={[0.042, 0.12, 0.112]}>
              <sphereGeometry args={[0.014, 8, 8]} />
              <meshStandardMaterial color="#1d1b1a" roughness={0.3} />
            </mesh>
            {/* Hiking Cap Dome */}
            <mesh position={[0, 0.165, -0.005]} castShadow>
              <sphereGeometry args={[0.132, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color="#24384d" roughness={0.76} />
            </mesh>
            {/* Cap curved brim */}
            <mesh position={[0, 0.158, 0.12]} rotation={[0.16, 0, 0]} castShadow>
              <boxGeometry args={[0.19, 0.018, 0.13]} />
              <meshStandardMaterial color="#1b2c3d" roughness={0.78} />
            </mesh>
            {/* Small Kazakh gold emblem dot on cap front */}
            <mesh position={[0, 0.21, 0.125]}>
              <boxGeometry args={[0.045, 0.024, 0.01]} />
              <meshStandardMaterial color="#e8b84b" roughness={0.5} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}
