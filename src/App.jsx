import React, { useCallback, useEffect, useRef, useState } from 'react';
import WorldScene from './components/scene/WorldScene';
import TourHUD from './components/ui/TourHUD';
import { LANDMARKS } from './data/landmarks';
import { soundEngine } from './audio/SoundEngine';

export default function App() {
  const [landmarkId, setLandmarkId] = useState('charyn');
  const [cameraMode, setCameraMode] = useState('tourist'); // 'tourist' | 'free' | 'autowalk'
  const [lightingMode, setLightingMode] = useState('day'); // 'day' | 'sunset'
  const [volume, setVolume] = useState(0.68);
  const [muted, setMuted] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState(null);

  const transitionTimersRef = useRef([]);
  const joystickRef = useRef({ x: 0, y: 0, up: 0, down: 0 });

  const unlockAudio = useCallback(() => {
    soundEngine.unlock(landmarkId);
    setAudioUnlocked(true);
  }, [landmarkId]);

  const handleSelectLandmark = useCallback(
    (nextId) => {
      if (nextId === landmarkId || transitionTarget) return;

      // Clear any pending timers
      transitionTimersRef.current.forEach((t) => clearTimeout(t));
      transitionTimersRef.current = [];

      setTransitionTarget(nextId);

      // Begin smooth Web Audio crossfade immediately
      soundEngine.switchLandmark(nextId);

      // Swap 3D environment at peak fade
      const t1 = setTimeout(() => {
        setLandmarkId(nextId);
      }, 280);

      // Reveal new landmark smoothly
      const t2 = setTimeout(() => {
        setTransitionTarget(null);
      }, 640);

      transitionTimersRef.current.push(t1, t2);
    },
    [landmarkId, transitionTarget]
  );

  const handleChangeVolume = useCallback((nextVol) => {
    setVolume(nextVol);
    if (nextVol > 0 && muted) {
      setMuted(false);
      soundEngine.setMuted(false);
    }
    soundEngine.setVolume(nextVol);
  }, [muted]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts: 1-6 to switch landmarks, M to mute
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key >= '1' && e.key <= '6') {
        const target = LANDMARKS[parseInt(e.key, 10) - 1];
        if (target) {
          soundEngine.unlock(target.id);
          setAudioUnlocked(true);
          handleSelectLandmark(target.id);
        }
      } else if (e.code === 'KeyM') {
        unlockAudio();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectLandmark, handleToggleMute, unlockAudio]);

  useEffect(() => {
    return () => {
      transitionTimersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  return (
    <main className="app-root">
      <WorldScene
        landmarkId={landmarkId}
        cameraMode={cameraMode}
        lightingMode={lightingMode}
        joystickRef={joystickRef}
        onFirstInteraction={unlockAudio}
      />

      <TourHUD
        landmarkId={landmarkId}
        onSelectLandmark={handleSelectLandmark}
        cameraMode={cameraMode}
        onChangeCameraMode={setCameraMode}
        lightingMode={lightingMode}
        onToggleLighting={setLightingMode}
        volume={volume}
        onChangeVolume={handleChangeVolume}
        muted={muted}
        onToggleMute={handleToggleMute}
        audioUnlocked={audioUnlocked}
        onUnlockAudio={unlockAudio}
        transitionTarget={transitionTarget}
        joystickRef={joystickRef}
      />
    </main>
  );
}
