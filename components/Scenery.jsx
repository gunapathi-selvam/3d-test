'use client';

import { useRef } from 'react';
import { useBox } from '@react-three/cannon';

function StaticBox({ args, position, rotation = [0, 0, 0], color }) {
  const [ref] = useBox(() => ({ type: 'Static', args, position, rotation, material: 'ground' }));
  return (
    <mesh ref={ref} receiveShadow castShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.7} />
    </mesh>
  );
}

function Crate({ position, size, color }) {
  const ref = useRef();
  useBox(() => ({ mass: size * 2, args: [size, size, size], position, material: 'ground' }), ref);
  return (
    <mesh ref={ref} castShadow receiveShadow>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial color={color} roughness={0.6} metalness={0.05} />
    </mesh>
  );
}

const CRATE_COLORS = ['#ff7a45', '#ffd166', '#06d6a0', '#ef476f', '#8338ec'];

// Deterministic pseudo-random so server/client markup matches (avoids hydration drift).
function rand(seed) {
  const x = Math.sin(seed * 99.13) * 43758.5453;
  return x - Math.floor(x);
}

export default function Scenery() {
  const L = 90, h = 4, t = 2, wall = '#3aa0bb';

  const crates = [];
  for (let i = 0; i < 36; i++) {
    const size = 1 + rand(i + 1) * 1.6;
    crates.push({
      position: [(rand(i + 2) - 0.5) * 120, size / 2 + 0.3, (rand(i + 3) - 0.5) * 120],
      size,
      color: CRATE_COLORS[i % CRATE_COLORS.length],
    });
  }

  return (
    <group>
      {/* boundary walls */}
      <StaticBox args={[L * 2, h, t]} position={[0, h / 2, -L]} color={wall} />
      <StaticBox args={[L * 2, h, t]} position={[0, h / 2, L]} color={wall} />
      <StaticBox args={[t, h, L * 2]} position={[-L, h / 2, 0]} color={wall} />
      <StaticBox args={[t, h, L * 2]} position={[L, h / 2, 0]} color={wall} />

      {/* ramps */}
      <StaticBox args={[12, 1.2, 9]} position={[-30, 2.2, -22]} rotation={[0.28, 0, 0]} color="#f4a261" />
      <StaticBox args={[12, 1.2, 9]} position={[34, 2.2, 26]} rotation={[-0.28, Math.PI, 0]} color="#f4a261" />

      {crates.map((c, i) => (
        <Crate key={i} {...c} />
      ))}
    </group>
  );
}
