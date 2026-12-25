import React, { useRef, useState } from 'react';

const MAX_RADIUS = 34;

/**
 * Tactile glassmorphic 360-degree analog virtual joystick.
 * Supports touch (including multitouch alongside camera orbit) and mouse drag.
 * Writes normalized { x, y, up, down } directly into joystickRef for zero-rerender 60 FPS control.
 */
export default function VirtualJoystick({
  joystickRef,
  cameraMode,
  onManualTakeover,
  onFirstInteraction,
}) {
  const baseRef = useRef(null);
  const pointerIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const updateFromPointer = (clientX, clientY) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }

    setKnob({ x: dx, y: dy, active: true });
    // x: right (+1) / left (-1), y: forward (+1 when dragged up) / backward (-1 when dragged down)
    joystickRef.current.x = dx / MAX_RADIUS;
    joystickRef.current.y = -dy / MAX_RADIUS;
  };

  const resetKnob = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    joystickRef.current.x = 0;
    joystickRef.current.y = 0;
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onFirstInteraction?.();
    if (cameraMode === 'autowalk') {
      onManualTakeover?.();
    }
    pointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    resetKnob();
  };

  const setElev = (key, val) => (e) => {
    e.preventDefault();
    e.stopPropagation();
    onFirstInteraction?.();
    joystickRef.current[key] = val;
  };

  return (
    <div className="joystick-cluster" id="virtual-joystick-cluster">
      {cameraMode === 'free' && (
        <div className="joystick-elev-col" aria-label="Биіктікті басқару">
          <button
            type="button"
            className="glass-panel elev-btn"
            onPointerDown={setElev('up', 1)}
            onPointerUp={setElev('up', 0)}
            onPointerLeave={setElev('up', 0)}
            onPointerCancel={setElev('up', 0)}
            aria-label="Жоғары көтерілу"
            title="Жоғары"
          >
            ▲
          </button>
          <button
            type="button"
            className="glass-panel elev-btn"
            onPointerDown={setElev('down', 1)}
            onPointerUp={setElev('down', 0)}
            onPointerLeave={setElev('down', 0)}
            onPointerCancel={setElev('down', 0)}
            aria-label="Төмен түсу"
            title="Төмен"
          >
            ▼
          </button>
        </div>
      )}

      <div
        ref={baseRef}
        id="virtual-joystick"
        className={`glass-panel joystick-base ${knob.active ? 'active' : ''}`}
        role="application"
        aria-label="Қозғалыс джойстигі"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <span className="joy-arrow joy-n" aria-hidden="true">▲</span>
        <span className="joy-arrow joy-s" aria-hidden="true">▼</span>
        <span className="joy-arrow joy-w" aria-hidden="true">◀</span>
        <span className="joy-arrow joy-e" aria-hidden="true">▶</span>
        <div
          className="joystick-knob"
          style={{
            transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          }}
        />
      </div>
    </div>
  );
}
