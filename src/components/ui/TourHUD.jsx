import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  Info,
  MapPin,
  Mountain,
  Navigation,
  Sun,
  Sunset,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { LANDMARKS, LANDMARK_MAP } from '../../data/landmarks';
import VirtualJoystick from './VirtualJoystick';

const CAMERA_MODES = [
  { id: 'tourist', label: 'Турист', icon: User },
  { id: 'free', label: 'Еркін камера', icon: Camera },
  { id: 'autowalk', label: 'Авто-серуен', icon: Navigation },
];

export default function TourHUD({
  landmarkId,
  onSelectLandmark,
  cameraMode,
  onChangeCameraMode,
  lightingMode,
  onToggleLighting,
  volume,
  onChangeVolume,
  muted,
  onToggleMute,
  audioUnlocked,
  onUnlockAudio,
  transitionTarget,
  joystickRef,
}) {
  const [infoExpanded, setInfoExpanded] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= 900
  );
  const current = LANDMARK_MAP[landmarkId];
  const transitionLandmark = transitionTarget ? LANDMARK_MAP[transitionTarget] : null;

  const controlsHintText =
    cameraMode === 'tourist'
      ? 'WASD / Бағыт пернелері — жүру • Shift — жылдам • Тінтуірмен сүйреу — камераны бұру • 1–6 — орын ауыстыру'
      : cameraMode === 'free'
        ? 'WASD / Бағыт пернелері — еркін ұшу • Q / E — биіктік • Тінтуірмен сүйреу — айналаны шолу'
        : 'Авто-серуен қосулы — турист көркем маршрутпен жүріп келеді • Тінтуірмен жан-жаққа қарауға болады';

  return (
    <>
      <div className="hud-layer" aria-label="Виртуалды саяхат басқару тақтасы">
        {/* TOP BAR */}
        <header className="hud-top">
          {/* Top-Left: Landmark Title & Collapsible Kazakh Info Card */}
          <section className="glass-panel info-card" id="landmark-info-card">
            <div className="info-header">
              <div className="info-title-block">
                <div className="info-kicker">
                  <MapPin size={12} />
                  <span>Қазақстан 3D Саяхаты</span>
                </div>
                <h1 className="info-title" id="current-landmark-title">
                  {current.name}
                </h1>
                <p className="info-subtitle">{current.subtitle}</p>
              </div>

              <button
                type="button"
                id="toggle-info-card-btn"
                className="info-toggle-btn"
                onClick={() => setInfoExpanded((prev) => !prev)}
                aria-expanded={infoExpanded}
                title={infoExpanded ? 'Мәліметті жасыру' : 'Мәліметті ашу'}
              >
                <Info size={13} />
                <span>{infoExpanded ? 'Жасыру' : 'Деректер'}</span>
                {infoExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            </div>

            <div className="info-meta-row">
              <span className="meta-chip">
                <Mountain size={12} />
                <span>Биіктігі: {current.elevation}</span>
              </span>
              <span className="meta-chip">
                <Compass size={12} />
                <span>{current.coordinates}</span>
              </span>
            </div>

            <div className={`info-body ${infoExpanded ? '' : 'collapsed'}`}>
              <ul className="facts-list">
                {current.facts.map((fact, idx) => (
                  <li key={idx} className="fact-item">
                    {fact}
                  </li>
                ))}
              </ul>
              <div className="terrain-note">
                <Footprints size={13} />
                <span>Жер бедері: {current.terrainLabel}</span>
              </div>
            </div>
          </section>

          {/* Top-Right: Camera Mode, Lighting Toggle, and Audio Controls */}
          <div className="controls-stack">
            <div className="controls-row">
              {/* Camera Mode Switch */}
              <div
                className="glass-panel segmented-pill"
                role="group"
                aria-label="Камера режимі"
                id="camera-mode-switcher"
              >
                {CAMERA_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = cameraMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      id={`camera-mode-${mode.id}`}
                      type="button"
                      className={`segment-btn ${active ? 'active' : ''}`}
                      onClick={() => {
                        onUnlockAudio();
                        onChangeCameraMode(mode.id);
                      }}
                    >
                      <Icon size={14} />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Day / Sunset Lighting Toggle */}
              <div
                className="glass-panel segmented-pill"
                role="group"
                aria-label="Жарық режимі"
                id="lighting-mode-switcher"
              >
                <button
                  id="lighting-day-btn"
                  type="button"
                  className={`segment-btn ${lightingMode === 'day' ? 'active' : ''}`}
                  onClick={() => onToggleLighting('day')}
                >
                  <Sun size={14} />
                  <span>Күндіз</span>
                </button>
                <button
                  id="lighting-sunset-btn"
                  type="button"
                  className={`segment-btn ${lightingMode === 'sunset' ? 'active' : ''}`}
                  onClick={() => onToggleLighting('sunset')}
                >
                  <Sunset size={14} />
                  <span>Күн батуы</span>
                </button>
              </div>
            </div>

            <div className="controls-row">
              {!audioUnlocked && (
                <button
                  id="unlock-audio-btn"
                  type="button"
                  className="audio-unlock-btn"
                  onClick={onUnlockAudio}
                >
                  <Volume2 size={14} />
                  <span>Табиғат дыбысын қосу</span>
                </button>
              )}

              {/* Audio Volume & Mute Controls */}
              <div className="glass-panel audio-panel" id="audio-controls-panel">
                <button
                  id="audio-mute-btn"
                  type="button"
                  className={`icon-circle-btn ${muted ? 'muted' : ''}`}
                  onClick={() => {
                    onUnlockAudio();
                    onToggleMute();
                  }}
                  aria-label={muted ? 'Дыбысты қосу' : 'Дыбысты өшіру'}
                  title={muted ? 'Дыбысты қосу' : 'Дыбысты өшіру'}
                >
                  {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                </button>
                <div className="volume-wrap">
                  <input
                    id="audio-volume-slider"
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={muted ? 0 : volume}
                    onChange={(e) => {
                      onUnlockAudio();
                      onChangeVolume(parseFloat(e.target.value));
                    }}
                    className="volume-slider"
                    aria-label="Дыбыс деңгейі"
                  />
                  <span className="volume-label">
                    {muted ? '0%' : `${Math.round(volume * 100)}%`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ON-SCREEN 360-DEGREE VIRTUAL JOYSTICK */}
        <VirtualJoystick
          joystickRef={joystickRef}
          cameraMode={cameraMode}
          onManualTakeover={() => onChangeCameraMode('tourist')}
          onFirstInteraction={onUnlockAudio}
        />

        {/* BOTTOM DOCK: Controls Guide & 6 Landmark Switcher Cards */}
        <footer className="hud-bottom">
          <div className="controls-hint" id="controls-hint">
            <span>{controlsHintText}</span>
          </div>

          <nav
            className="glass-panel landmark-dock"
            aria-label="Қазақстанның 6 табиғи кереметі"
            id="landmark-dock"
          >
            {LANDMARKS.map((item) => {
              const isActive = item.id === landmarkId;
              return (
                <button
                  key={item.id}
                  id={`landmark-card-${item.id}`}
                  type="button"
                  className={`landmark-card ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    onUnlockAudio();
                    onSelectLandmark(item.id);
                  }}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span
                    className="landmark-swatch"
                    style={{ background: item.cardGradient }}
                    aria-hidden="true"
                  >
                    {item.order}
                  </span>
                  <span className="landmark-card-text">
                    <span className="landmark-card-name">{item.name}</span>
                    <span className="landmark-card-elev">{item.elevation}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </footer>
      </div>

      {/* Seamless Teleport Fade Curtain */}
      <div
        className={`teleport-overlay ${transitionTarget ? 'visible' : ''}`}
        aria-hidden={!transitionTarget}
      >
        {transitionLandmark && (
          <>
            <span className="teleport-kicker">Келесі бағыт</span>
            <span className="teleport-title">{transitionLandmark.name}</span>
            <span className="teleport-subtitle">{transitionLandmark.subtitle}</span>
          </>
        )}
      </div>
    </>
  );
}
