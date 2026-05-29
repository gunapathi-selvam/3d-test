'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF, useAnimations, Html } from '@react-three/drei';
import { useCylinder } from '@react-three/cannon';
import * as THREE from 'three';

const PEDESTAL_H = 1.0;
const TARGET_HEIGHT = 3.4; // models are auto-scaled to roughly this tall

function Model({ url }) {
  const { scene, animations } = useGLTF(url);
  const { actions } = useAnimations(animations, scene);

  // Play the first animation, if any.
  useEffect(() => {
    const first = Object.values(actions)[0];
    if (first) first.reset().fadeIn(0.3).play();
    return () => first?.fadeOut(0.2);
  }, [actions]);

  // Auto-fit: scale to a consistent height and rest the base on the pedestal.
  const { scale, offsetY } = useMemo(() => {
    scene.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    const box = new THREE.Box3().setFromObject(scene);
    const size = new THREE.Vector3();
    box.getSize(size);
    const s = TARGET_HEIGHT / (size.y || 1);
    return { scale: s, offsetY: -box.min.y * s };
  }, [scene]);

  return <primitive object={scene} scale={scale} position={[0, offsetY, 0]} />;
}

export default function Section({ data, carState, onEnter, onLeave, isNight }) {
  const groupRef = useRef();
  const entered = useRef(false);
  const [x, , z] = data.pos;

  // Static collider so the car bumps the pedestal.
  useCylinder(() => ({
    type: 'Static',
    args: [2.4, 2.4, PEDESTAL_H, 16],
    position: [x, PEDESTAL_H / 2, z],
    material: 'ground',
  }));

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = PEDESTAL_H + Math.sin(t * 1.4) * 0.12;
      if (data.spin) groupRef.current.rotation.y = t * 0.6;
    }
    // proximity trigger
    const p = carState.current.pos;
    const dist = Math.hypot(p.x - x, p.z - z);
    if (dist < 7 && !entered.current) {
      entered.current = true;
      onEnter(data);
    } else if (dist > 13 && entered.current) {
      entered.current = false;
      onLeave(data.id);
    }
  });

  return (
    <group>
      {/* glowing pedestal */}
      <mesh position={[x, PEDESTAL_H / 2, z]} castShadow receiveShadow>
        <cylinderGeometry args={[2.4, 2.6, PEDESTAL_H, 24]} />
        <meshStandardMaterial
          color={data.color}
          emissive={data.color}
          emissiveIntensity={isNight ? 0.9 : 0.35}
          roughness={0.4}
          metalness={0.2}
        />
      </mesh>

      {/* the model bobs above the pedestal */}
      <group ref={groupRef} position={[x, PEDESTAL_H, z]}>
        <Model url={data.model} />
      </group>

      {/* floating label */}
      <Html position={[x, PEDESTAL_H + 5.2, z]} center distanceFactor={26}>
        <div
          style={{
            background: 'rgba(28,43,58,0.85)',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 12,
            fontWeight: 800,
            letterSpacing: 2,
            fontSize: 22,
            whiteSpace: 'nowrap',
            fontFamily: '"Trebuchet MS", sans-serif',
            userSelect: 'none',
            pointerEvents: 'none',
          }}
        >
          {data.label}
        </div>
      </Html>
    </group>
  );
}
