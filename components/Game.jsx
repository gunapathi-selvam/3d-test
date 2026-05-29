'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import Scene from './Scene';
import { LoadingScreen, ControlsHint, Toggles, Panel, TouchControls } from './UI';
import { attachKeyboard } from '@/lib/controls';
import { SECTIONS } from '@/lib/sections';

// Preload models during the loading screen.
SECTIONS.forEach((s) => useGLTF.preload(s.model));

export default function Game() {
  const carState = useRef({ pos: new THREE.Vector3(0, 4, 14), quat: new THREE.Quaternion() });
  const [isNight, setIsNight] = useState(false);
  const [active, setActive] = useState(null);

  useEffect(() => attachKeyboard(), []);

  const onEnter = useCallback((section) => setActive(section), []);
  const onLeave = useCallback(() => {}, []);
  const toggleNight = useCallback(() => setIsNight((n) => !n), []);

  return (
    <>
      <Canvas
        id="root-canvas"
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true }}
        camera={{ fov: 55, near: 0.1, far: 1000, position: [0, 12, 30] }}
      >
        <Suspense fallback={null}>
          <Scene carState={carState} isNight={isNight} onEnter={onEnter} onLeave={onLeave} />
        </Suspense>
      </Canvas>

      <LoadingScreen />
      <ControlsHint />
      <Toggles isNight={isNight} onToggleNight={toggleNight} />
      <Panel section={active} onClose={() => setActive(null)} />
      <TouchControls />

      <div className={`credit${isNight ? ' night' : ''}`}>
        Inspired by bruno-simon.com · Next.js + three.js (R3F) + cannon-es
      </div>
    </>
  );
}
