import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { LANDMARK_MAP } from '../../data/landmarks';
import SkyAndLighting from './SkyAndLighting';
import AtmosphereParticles from './AtmosphereParticles';
import TouristController from './TouristController';
import CharynCanyon from '../landmarks/CharynCanyon';
import KaindyLake from '../landmarks/KaindyLake';
import BurabayZhumbaktas from '../landmarks/BurabayZhumbaktas';
import BigAlmatyLake from '../landmarks/BigAlmatyLake';
import BozzhyraCanyon from '../landmarks/BozzhyraCanyon';
import KolsaiLakes from '../landmarks/KolsaiLakes';

function ActiveLandmarkEnvironment({ landmarkId, lightingMode, preset }) {
  switch (landmarkId) {
    case 'charyn':
      return <CharynCanyon lightingMode={lightingMode} preset={preset} />;
    case 'kaindy':
      return <KaindyLake lightingMode={lightingMode} preset={preset} />;
    case 'burabay':
      return <BurabayZhumbaktas lightingMode={lightingMode} preset={preset} />;
    case 'bal':
      return <BigAlmatyLake lightingMode={lightingMode} preset={preset} />;
    case 'bozzhyra':
      return <BozzhyraCanyon lightingMode={lightingMode} preset={preset} />;
    case 'kolsai':
      return <KolsaiLakes lightingMode={lightingMode} preset={preset} />;
    default:
      return <CharynCanyon lightingMode={lightingMode} preset={preset} />;
  }
}

export default function WorldScene({
  landmarkId,
  cameraMode,
  lightingMode,
  joystickRef,
  onFirstInteraction,
}) {
  const landmark = LANDMARK_MAP[landmarkId];
  const preset = landmark.lighting[lightingMode] || landmark.lighting.day;

  return (
    <div className="canvas-stage" id="tour-canvas-container">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 56, near: 0.2, far: 650, position: [0, 8, 30] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: lightingMode === 'sunset' ? 1.06 : 1.02,
        }}
      >
        <Suspense fallback={null}>
          <SkyAndLighting landmark={landmark} lightingMode={lightingMode} />

          <ActiveLandmarkEnvironment
            landmarkId={landmarkId}
            lightingMode={lightingMode}
            preset={preset}
          />

          <AtmosphereParticles landmarkId={landmarkId} lightingMode={lightingMode} />

          <TouristController
            landmarkId={landmarkId}
            cameraMode={cameraMode}
            joystickRef={joystickRef}
            onFirstInteraction={onFirstInteraction}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}
