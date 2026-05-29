'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Sky, Stars } from '@react-three/drei';
import * as THREE from 'three';

const DAY = {
  bg: new THREE.Color('#6dd5ed'),
  sunC: new THREE.Color('#ffffff'),
  sunI: 2.2,
  skyC: new THREE.Color('#ffffff'),
  groundC: new THREE.Color('#6dd5ed'),
  hemiI: 0.75,
};
const NIGHT = {
  bg: new THREE.Color('#0b1026'),
  sunC: new THREE.Color('#9db4ff'),
  sunI: 0.55,
  skyC: new THREE.Color('#2a3b66'),
  groundC: new THREE.Color('#0a0f1f'),
  hemiI: 0.28,
};

export default function Environment({ isNight, carState }) {
  const sunRef = useRef();
  const hemiRef = useRef();
  const target = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    if (sunRef.current) sunRef.current.target = target;
  }, [target]);

  useFrame((state, dt) => {
    const k = Math.min(1, dt * 2.5);
    const t = isNight ? NIGHT : DAY;

    if (sunRef.current) {
      sunRef.current.intensity += (t.sunI - sunRef.current.intensity) * k;
      sunRef.current.color.lerp(t.sunC, k);
      // keep the sun (and its shadow frustum) centred on the car
      const p = carState.current.pos;
      sunRef.current.position.set(p.x + 30, 55, p.z + 20);
      target.position.set(p.x, 0, p.z);
      target.updateMatrixWorld();
    }
    if (hemiRef.current) {
      hemiRef.current.intensity += (t.hemiI - hemiRef.current.intensity) * k;
      hemiRef.current.color.lerp(t.skyC, k);
      hemiRef.current.groundColor.lerp(t.groundC, k);
    }
    // background + fog
    if (state.scene.background) state.scene.background.lerp(t.bg, k);
    if (state.scene.fog) state.scene.fog.color.lerp(t.bg, k);
  });

  return (
    <>
      <color attach="background" args={['#6dd5ed']} />
      <fog attach="fog" args={['#6dd5ed', 70, 185]} />

      <hemisphereLight ref={hemiRef} args={['#ffffff', '#6dd5ed', 0.75]} />
      <directionalLight
        ref={sunRef}
        position={[30, 55, 20]}
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-near={1}
        shadow-camera-far={170}
        shadow-camera-left={-90}
        shadow-camera-right={90}
        shadow-camera-top={90}
        shadow-camera-bottom={-90}
        shadow-bias={-0.0005}
      />
      <primitive object={target} />

      {isNight ? (
        <Stars radius={200} depth={60} count={4000} factor={5} fade speed={1} />
      ) : (
        <Sky distance={450} sunPosition={[60, 40, -40]} turbidity={6} rayleigh={1.2} />
      )}
    </>
  );
}
