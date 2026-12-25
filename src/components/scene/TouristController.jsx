import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import TouristCharacter from './TouristCharacter';
import {
  LANDMARK_MAP,
  clampTouristPosition,
  getTerrainHeight,
} from '../../data/landmarks';
import { soundEngine } from '../../audio/SoundEngine';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _curvePoint = new THREE.Vector3();
const _curveNext = new THREE.Vector3();

/**
 * Controls the 3D tourist & camera across 3 modes:
 * - 'tourist': Third-person walking (WASD/Arrows + mouse drag orbit + scroll zoom)
 * - 'free': First-person / Free-explore fly camera (WASD/Arrows + mouse drag look + Q/E elevation)
 * - 'autowalk': Guided scenic Auto-Walk Tour along each landmark's spline path
 */
export default function TouristController({
  landmarkId,
  cameraMode,
  joystickRef,
  onFirstInteraction,
}) {
  const { camera, gl } = useThree();
  const landmark = LANDMARK_MAP[landmarkId];

  const touristGroupRef = useRef();
  const animStateRef = useRef({ speed: 0, phase: 0, walkBlend: 0 });
  const keysRef = useRef({});
  const dragRef = useRef({ active: false, lastX: 0, lastY: 0 });

  const stateRef = useRef({
    x: landmark.spawn.x,
    z: landmark.spawn.z,
    y: getTerrainHeight(landmarkId, landmark.spawn.x, landmark.spawn.z),
    yaw: landmark.spawn.yaw,
    orbitYaw: landmark.spawn.yaw,
    orbitPitch: 0.24,
    orbitDist: 6.4,
    freePos: new THREE.Vector3(...landmark.freeCamera.pos),
    freeYaw: 0,
    freePitch: -0.15,
    autoT: 0,
    lastStepCount: 0,
    initialized: false,
  });

  // Scenic looping auto-walk Catmull-Rom curve for current landmark
  const autoCurve = useMemo(() => {
    const pts = landmark.autoWalkPath.map(
      ([px, pz]) => new THREE.Vector3(px, getTerrainHeight(landmarkId, px, pz), pz)
    );
    return new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.45);
  }, [landmark, landmarkId]);

  // Reset tourist spawn & camera cleanly whenever landmark changes
  useEffect(() => {
    const s = stateRef.current;
    const spawnY = getTerrainHeight(landmarkId, landmark.spawn.x, landmark.spawn.z);
    s.x = landmark.spawn.x;
    s.z = landmark.spawn.z;
    s.y = spawnY;
    s.yaw = landmark.spawn.yaw;
    s.orbitYaw = landmark.spawn.yaw;
    s.orbitPitch = 0.22;
    s.orbitDist = 6.5;
    s.autoT = 0;
    s.lastStepCount = 0;
    animStateRef.current.speed = 0;
    animStateRef.current.phase = 0;

    // Prepare free camera orientation aimed at landmark's hero target
    const fp = new THREE.Vector3(...landmark.freeCamera.pos);
    const ft = new THREE.Vector3(...landmark.freeCamera.target);
    const dir = ft.clone().sub(fp).normalize();
    s.freePos.copy(fp);
    s.freeYaw = Math.atan2(-dir.x, -dir.z);
    s.freePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.85, 0.85));

    if (touristGroupRef.current) {
      touristGroupRef.current.position.set(s.x, s.y, s.z);
      touristGroupRef.current.rotation.y = s.yaw;
    }

    // Snap camera immediately on teleport so transition reveals fresh vista without whip-panning
    if (cameraMode === 'free') {
      camera.position.copy(s.freePos);
      camera.lookAt(ft);
    } else {
      const camX = s.x - Math.sin(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const camZ = s.z - Math.cos(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const camY = Math.max(
        s.y + 1.65 + Math.sin(s.orbitPitch) * s.orbitDist,
        getTerrainHeight(landmarkId, camX, camZ) + 1.2
      );
      camera.position.set(camX, camY, camZ);
      camera.lookAt(s.x, s.y + 1.55, s.z);
    }
    s.initialized = true;
  }, [landmarkId, landmark, camera]);

  // Smooth handoff when toggling into Free Camera mode from current view
  useEffect(() => {
    const s = stateRef.current;
    if (cameraMode === 'free' && s.initialized) {
      const fp = new THREE.Vector3(...landmark.freeCamera.pos);
      const ft = new THREE.Vector3(...landmark.freeCamera.target);
      const dir = ft.clone().sub(fp).normalize();
      s.freePos.copy(fp);
      s.freeYaw = Math.atan2(-dir.x, -dir.z);
      s.freePitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.85, 0.85));
    }
  }, [cameraMode, landmark]);

  // Keyboard, mouse drag, wheel, and touch listeners
  useEffect(() => {
    const dom = gl.domElement;

    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      keysRef.current[e.code] = true;
      onFirstInteraction?.();
    };
    const onKeyUp = (e) => {
      keysRef.current[e.code] = false;
    };

    const onPointerDown = (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      dragRef.current.active = true;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
      onFirstInteraction?.();
    };

    const onPointerMove = (e) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;

      const s = stateRef.current;
      if (cameraMode === 'free') {
        s.freeYaw -= dx * 0.0042;
        s.freePitch = THREE.MathUtils.clamp(s.freePitch - dy * 0.0038, -1.15, 1.05);
      } else {
        s.orbitYaw -= dx * 0.0052;
        s.orbitPitch = THREE.MathUtils.clamp(s.orbitPitch + dy * 0.0042, -0.05, 0.92);
      }
    };

    const onPointerUp = () => {
      dragRef.current.active = false;
      dom.style.cursor = 'grab';
    };

    const onWheel = (e) => {
      const s = stateRef.current;
      if (cameraMode === 'free') {
        // Dolly along look direction
        const dir = new THREE.Vector3(
          -Math.sin(s.freeYaw) * Math.cos(s.freePitch),
          Math.sin(s.freePitch),
          -Math.cos(s.freeYaw) * Math.cos(s.freePitch)
        );
        s.freePos.addScaledVector(dir, -e.deltaY * 0.015);
      } else {
        s.orbitDist = THREE.MathUtils.clamp(s.orbitDist + e.deltaY * 0.0045, 3.6, 15.0);
      }
    };

    const onContextMenu = (e) => e.preventDefault();

    dom.style.cursor = 'grab';
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: true });
    dom.addEventListener('contextmenu', onContextMenu);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl, cameraMode, onFirstInteraction]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const s = stateRef.current;
    const keys = keysRef.current;
    const joy = joystickRef?.current || { x: 0, y: 0, up: 0, down: 0 };

    const keyF = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const keyR = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const moveF = THREE.MathUtils.clamp(keyF + (Math.abs(joy.y) > 0.08 ? joy.y : 0), -1, 1);
    const moveR = THREE.MathUtils.clamp(keyR + (Math.abs(joy.x) > 0.08 ? joy.x : 0), -1, 1);
    const moveMag = Math.min(1, Math.hypot(moveF, moveR));
    const sprint = keys.ShiftLeft || keys.ShiftRight ? 1.55 : 1.0;

    let currentSpeed = 0;

    if (cameraMode === 'tourist') {
      if (moveMag > 0.08) {
        // Camera-relative horizontal forward/right
        _forward.set(Math.sin(s.orbitYaw), 0, Math.cos(s.orbitYaw)).normalize();
        _right.set(-_forward.z, 0, _forward.x).normalize();

        _move
          .set(0, 0, 0)
          .addScaledVector(_forward, moveF)
          .addScaledVector(_right, moveR)
          .normalize();

        const walkSpeed = 4.2 * moveMag * sprint;
        const nextX = s.x + _move.x * walkSpeed * dt;
        const nextZ = s.z + _move.z * walkSpeed * dt;
        const clamped = clampTouristPosition(landmarkId, nextX, nextZ, s.x, s.z);

        const movedDist = Math.hypot(clamped.x - s.x, clamped.z - s.z);
        s.x = clamped.x;
        s.z = clamped.z;
        s.y = getTerrainHeight(landmarkId, s.x, s.z);

        currentSpeed = movedDist / Math.max(dt, 0.001);

        // Smoothly rotate tourist toward travel direction
        const targetYaw = Math.atan2(_move.x, _move.z);
        let diff = targetYaw - s.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        s.yaw += diff * Math.min(1, dt * 10);
      } else {
        s.y = getTerrainHeight(landmarkId, s.x, s.z);
      }

      // Third-person smooth trailing camera
      const camX = s.x - Math.sin(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const camZ = s.z - Math.cos(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const groundAtCam = getTerrainHeight(landmarkId, camX, camZ);
      const waterFloor = landmark.waterLevel !== null ? landmark.waterLevel + 1.1 : -99;
      const minCamY = Math.max(groundAtCam + 1.15, waterFloor);
      const camY = Math.max(s.y + 1.65 + Math.sin(s.orbitPitch) * s.orbitDist, minCamY);

      _camGoal.set(camX, camY, camZ);
      camera.position.lerp(_camGoal, Math.min(1, dt * 8.5));
      _lookAt.set(s.x, s.y + 1.52, s.z);
      camera.lookAt(_lookAt);
    } else if (cameraMode === 'autowalk') {
      // Guided scenic tour along the landmark's Catmull-Rom path
      const pathLen = autoCurve.getLength();
      const cruiseSpeed = 3.15;
      s.autoT = (s.autoT + (cruiseSpeed * dt) / Math.max(pathLen, 1)) % 1;

      autoCurve.getPointAt(s.autoT, _curvePoint);
      autoCurve.getPointAt((s.autoT + 0.015) % 1, _curveNext);

      const clamped = clampTouristPosition(
        landmarkId,
        _curvePoint.x,
        _curvePoint.z,
        s.x,
        s.z
      );
      s.x = clamped.x;
      s.z = clamped.z;
      s.y = getTerrainHeight(landmarkId, s.x, s.z);
      currentSpeed = cruiseSpeed;

      const targetYaw = Math.atan2(_curveNext.x - _curvePoint.x, _curveNext.z - _curvePoint.z);
      let diff = targetYaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * Math.min(1, dt * 6);

      // Gentle cinematic camera follow if user isn't dragging
      if (!dragRef.current.active) {
        let orbitDiff = s.yaw - s.orbitYaw;
        while (orbitDiff > Math.PI) orbitDiff -= Math.PI * 2;
        while (orbitDiff < -Math.PI) orbitDiff += Math.PI * 2;
        s.orbitYaw += orbitDiff * Math.min(1, dt * 1.4);
      }

      const camX = s.x - Math.sin(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const camZ = s.z - Math.cos(s.orbitYaw) * Math.cos(s.orbitPitch) * s.orbitDist;
      const groundAtCam = getTerrainHeight(landmarkId, camX, camZ);
      const waterFloor = landmark.waterLevel !== null ? landmark.waterLevel + 1.2 : -99;
      const camY = Math.max(
        s.y + 1.85 + Math.sin(s.orbitPitch) * s.orbitDist,
        groundAtCam + 1.35,
        waterFloor
      );

      _camGoal.set(camX, camY, camZ);
      camera.position.lerp(_camGoal, Math.min(1, dt * 4.5));
      _lookAt.set(
        s.x + Math.sin(s.yaw) * 1.6,
        s.y + 1.55,
        s.z + Math.cos(s.yaw) * 1.6
      );
      camera.lookAt(_lookAt);
    } else if (cameraMode === 'free') {
      // First-person / Free-explore fly camera
      const flySpeed = 14.5 * sprint;
      const elev =
        (keys.KeyE || keys.Space || joy.up ? 1 : 0) -
        (keys.KeyQ || keys.KeyC || joy.down ? 1 : 0);

      _forward.set(
        -Math.sin(s.freeYaw) * Math.cos(s.freePitch),
        Math.sin(s.freePitch),
        -Math.cos(s.freeYaw) * Math.cos(s.freePitch)
      ).normalize();
      _right.set(Math.cos(s.freeYaw), 0, -Math.sin(s.freeYaw)).normalize();

      if (moveMag > 0.08 || elev !== 0) {
        s.freePos.addScaledVector(_forward, moveF * flySpeed * dt);
        s.freePos.addScaledVector(_right, moveR * flySpeed * dt);
        s.freePos.y += elev * flySpeed * 0.75 * dt;
      }

      // Clamp free camera comfortably within world bounds and above terrain/water
      s.freePos.x = THREE.MathUtils.clamp(s.freePos.x, -85, 85);
      s.freePos.z = THREE.MathUtils.clamp(s.freePos.z, -95, 78);
      const floorH = getTerrainHeight(landmarkId, s.freePos.x, s.freePos.z);
      const waterFloor = landmark.waterLevel !== null ? landmark.waterLevel + 1.2 : -99;
      s.freePos.y = THREE.MathUtils.clamp(
        s.freePos.y,
        Math.max(floorH + 1.4, waterFloor),
        68
      );

      camera.position.lerp(s.freePos, Math.min(1, dt * 10));
      _targetPos.copy(camera.position).add(_forward);
      camera.lookAt(_targetPos);
    }

    // Update tourist transform
    if (touristGroupRef.current) {
      touristGroupRef.current.position.set(s.x, s.y, s.z);
      touristGroupRef.current.rotation.y = s.yaw;
    }

    // Advance stride phase & fire synced footsteps on each foot strike
    animStateRef.current.speed = currentSpeed;
    if (currentSpeed > 0.25) {
      const freq = 2.05 * Math.max(0.7, currentSpeed / 4.0);
      animStateRef.current.phase += dt * freq * Math.PI;
      const stepCount = Math.floor((animStateRef.current.phase + Math.PI * 0.5) / Math.PI);
      if (stepCount !== s.lastStepCount) {
        s.lastStepCount = stepCount;
        soundEngine.playFootstep(landmark.terrainType, stepCount % 2 === 0);
      }
    }
  });

  return (
    <group ref={touristGroupRef}>
      <TouristCharacter animStateRef={animStateRef} />
    </group>
  );
}
