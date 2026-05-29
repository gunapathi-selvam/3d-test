'use client';

import { useProgress } from '@react-three/drei';
import { useEffect, useState } from 'react';
import { setControl, requestReset } from '@/lib/controls';

export function LoadingScreen() {
  const { progress, active } = useProgress();
  const [hidden, setHidden] = useState(false);
  const [forceDone, setForceDone] = useState(false);
  const done = forceDone || (!active && progress >= 100);

  // Safety net: never let the loading screen get stuck.
  useEffect(() => {
    const t = setTimeout(() => setForceDone(true), 8000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (done) {
      const t = setTimeout(() => setHidden(true), 900);
      return () => clearTimeout(t);
    }
  }, [done]);

  if (hidden) return null;
  return (
    <div className={`loading${done ? ' done' : ''}`}>
      <div className="loader-inner">
        <div className="logo">DRIVE&nbsp;FOLIO</div>
        <div className="bar"><span style={{ width: `${Math.max(8, progress)}%` }} /></div>
        <div className="hint">{done ? 'Ready — start driving!' : 'Loading the world…'}</div>
      </div>
    </div>
  );
}

export function ControlsHint() {
  return (
    <div className="controls">
      <div className="key-row">
        <span className="key">W</span><span className="key">A</span><span className="key">S</span><span className="key">D</span>
        <span className="label">/ Arrows — drive</span>
      </div>
      <div className="key-row">
        <span className="key">Space</span><span className="label">— brake</span>
        <span className="key wide">R</span><span className="label">— reset</span>
      </div>
      <div className="key-row sub">Drive up to a model to read about it.</div>
    </div>
  );
}

export function Toggles({ isNight, onToggleNight }) {
  return (
    <div className="toggles">
      <button className="toggle-btn" onClick={onToggleNight}>
        {isNight ? '☀️ Day' : '🌙 Night'}
      </button>
    </div>
  );
}

export function Panel({ section, onClose }) {
  if (!section) return null;
  return (
    <div className="panel">
      <button className="close" aria-label="Close" onClick={onClose}>×</button>
      <h2>{section.title}</h2>
      <p>{section.body}</p>
      {section.link && (
        <a className="link" href={section.link} target="_blank" rel="noopener noreferrer">
          Open ↗
        </a>
      )}
    </div>
  );
}

function TouchButton({ control, glyph, big }) {
  const on = (e) => { e.preventDefault(); setControl(control, true); };
  const off = (e) => { e.preventDefault(); setControl(control, false); };
  return (
    <button
      className={`t-btn${big ? ' big' : ''}`}
      onTouchStart={on}
      onTouchEnd={off}
      onMouseDown={on}
      onMouseUp={off}
      onMouseLeave={off}
    >
      {glyph}
    </button>
  );
}

export function TouchControls() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    setShow('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);
  if (!show) return null;
  return (
    <div className="touch">
      <div className="pad left">
        <TouchButton control="left" glyph="◀" />
        <TouchButton control="right" glyph="▶" />
      </div>
      <div className="pad right">
        <button className="t-btn" onClick={requestReset}>⟳</button>
        <TouchButton control="back" glyph="▼" />
        <TouchButton control="forward" glyph="▲" big />
      </div>
    </div>
  );
}
