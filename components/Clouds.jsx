'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

/**
 * A handful of soft low-poly clouds that drift slowly across the sky.
 * Visual only; no shadows.
 */
const PUFFS = [
  [0, 0, 0, 4],
  [4.5, -0.6, 0.5, 3],
  [-4, -0.4, -0.6, 3.2],
  [2, 1.2, -1, 2.6],
  [-2.2, 0.9, 0.8, 2.4],
];

function Cloud({ data, groupRef }) {
  return (
    <group ref={groupRef} position={[data.x, data.y, data.z]} scale={data.scale}>
      {PUFFS.map((p, i) => (
        <mesh key={i} position={[p[0], p[1], p[2]]}>
          <icosahedronGeometry args={[p[3], 1]} />
          <meshStandardMaterial color="#ffffff" roughness={1} metalness={0} flatShading transparent opacity={0.9} />
        </mesh>
      ))}
    </group>
  );
}

export default function Clouds() {
  const refs = useRef([]);
  const clouds = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        x: (i / 6) * 320 - 160,
        y: 60 + (i % 3) * 12,
        z: -60 + ((i * 53) % 220),
        scale: 2.2 + (i % 3),
        speed: 0.5 + (i % 4) * 0.2,
      })),
    [],
  );

  // One shared loop drifts every cloud (cheaper than a loop per cloud).
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    for (let i = 0; i < clouds.length; i++) {
      const g = refs.current[i];
      if (!g) continue;
      let x = clouds[i].x + t * clouds[i].speed * 6;
      x = ((x + 180) % 360 + 360) % 360 - 180; // wrap into [-180, 180]
      g.position.x = x;
    }
  });

  return (
    <group>
      {clouds.map((c, i) => (
        <Cloud key={i} data={c} groupRef={(o) => { if (o) refs.current[i] = o; }} />
      ))}
    </group>
  );
}
