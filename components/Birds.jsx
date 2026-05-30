'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * A small flock of low-poly birds that circle overhead and flap their wings.
 * Purely visual — lives outside the physics world. All birds are animated from
 * one shared frame loop (instead of one useFrame per bird) to keep it cheap.
 */
function Bird({ data, isNight, groupRef, wingLRef, wingRRef }) {
  const color = isNight ? '#20242c' : '#2b2f36';
  return (
    <group ref={groupRef} scale={data.scale}>
      {/* body */}
      <mesh>
        <capsuleGeometry args={[0.18, 0.7, 4, 8]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      {/* wings */}
      <mesh ref={wingLRef}>
        <boxGeometry args={[1.4, 0.05, 0.5]} />
        <meshStandardMaterial color={color} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={wingRRef}>
        <boxGeometry args={[1.4, 0.05, 0.5]} />
        <meshStandardMaterial color={color} roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

export default function Birds({ count = 12, isNight = false }) {
  const groups = useRef([]);
  const wingsL = useRef([]);
  const wingsR = useRef([]);

  const birds = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const r = () => Math.sin(i * 12.9898 + 78.233) * 43758.5453 % 1;
      arr.push({
        radius: 30 + Math.abs(r()) * 60,
        height: 35 + Math.abs(Math.sin(i * 3.1)) * 25,
        speed: 0.12 + Math.abs(Math.cos(i * 2.3)) * 0.18,
        phase: i * 1.7,
        cx: Math.sin(i * 5.5) * 50,
        cz: Math.cos(i * 4.2) * 50,
        scale: 1.4 + Math.abs(Math.sin(i)) * 1.0,
      });
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < birds.length; i++) {
      const d = birds[i];
      const a = t * d.speed + d.phase;
      const g = groups.current[i];
      if (g) {
        g.position.set(d.cx + Math.cos(a) * d.radius, d.height + Math.sin(t * 0.8 + d.phase) * 2, d.cz + Math.sin(a) * d.radius);
        g.rotation.y = -a + Math.PI / 2; // face along travel
      }
      const flap = Math.sin(t * 9 + d.phase) * 0.7;
      if (wingsL.current[i]) wingsL.current[i].rotation.z = 0.2 + flap;
      if (wingsR.current[i]) wingsR.current[i].rotation.z = -0.2 - flap;
    }
  });

  return (
    <group>
      {birds.map((b, i) => (
        <Bird
          key={i}
          data={b}
          isNight={isNight}
          groupRef={(o) => { if (o) groups.current[i] = o; }}
          wingLRef={(o) => { if (o) wingsL.current[i] = o; }}
          wingRRef={(o) => { if (o) wingsR.current[i] = o; }}
        />
      ))}
    </group>
  );
}
