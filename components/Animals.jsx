'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useBox } from '@react-three/cannon';

/**
 * Low-poly farm animals. Each has a static body collider so the car bumps
 * into them (can't drive over or through). Heads bob gently — visual only,
 * driven by a single shared frame loop.
 */

function Cow({ position, color = '#f4f1ea', spot = '#3a3a3a', headRef }) {
  return (
    <group position={position}>
      {/* body */}
      <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 1.6, 3.2]} />
        <meshStandardMaterial color={color} roughness={0.85} />
      </mesh>
      {/* spots */}
      <mesh position={[0.6, 2.0, 0.6]}>
        <boxGeometry args={[0.9, 0.7, 1.0]} />
        <meshStandardMaterial color={spot} roughness={0.85} />
      </mesh>
      <mesh position={[-0.55, 1.5, -0.8]}>
        <boxGeometry args={[0.8, 0.7, 0.9]} />
        <meshStandardMaterial color={spot} roughness={0.85} />
      </mesh>
      {/* head */}
      <group ref={headRef} position={[0, 2.0, 1.9]}>
        <mesh castShadow>
          <boxGeometry args={[1.0, 1.0, 1.1]} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.2, 0.6]}>
          <boxGeometry args={[0.7, 0.5, 0.4]} />
          <meshStandardMaterial color="#d79b9b" roughness={0.8} />
        </mesh>
        {[-0.4, 0.4].map((x) => (
          <mesh key={x} position={[x, 0.7, -0.1]} rotation={[0, 0, x > 0 ? -0.4 : 0.4]}>
            <coneGeometry args={[0.12, 0.5, 6]} />
            <meshStandardMaterial color="#e8e2d2" roughness={0.7} />
          </mesh>
        ))}
      </group>
      {/* legs */}
      {[[-0.6, 1.1], [0.6, 1.1], [-0.6, -1.1], [0.6, -1.1]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.55, z]}>
          <boxGeometry args={[0.35, 1.2, 0.35]} />
          <meshStandardMaterial color="#3a3a3a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Sheep({ position, headRef }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <icosahedronGeometry args={[1.25, 1]} />
        <meshStandardMaterial color="#f3f1ec" roughness={1} flatShading />
      </mesh>
      <group ref={headRef} position={[0, 1.6, 1.35]}>
        <mesh castShadow>
          <boxGeometry args={[0.7, 0.8, 0.7]} />
          <meshStandardMaterial color="#2f2b2a" roughness={0.9} />
        </mesh>
        {[-0.28, 0.28].map((x) => (
          <mesh key={x} position={[x, 0.45, 0]}>
            <boxGeometry args={[0.22, 0.3, 0.22]} />
            <meshStandardMaterial color="#2f2b2a" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {[[-0.5, 0.7], [0.5, 0.7], [-0.5, -0.7], [0.5, -0.7]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.5, z]}>
          <boxGeometry args={[0.28, 1.0, 0.28]} />
          <meshStandardMaterial color="#2f2b2a" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function Animal({ data, headRef }) {
  // static collider sized to the body — tall enough the car can't ride over
  useBox(() => ({
    type: 'Static',
    args: [2.2, 2.6, 3.6],
    position: [data.position[0], 1.3, data.position[2]],
    rotation: [0, data.rot, 0],
    material: 'ground',
  }));
  return (
    <group rotation={[0, data.rot, 0]} position={[data.position[0], 0, data.position[2]]}>
      {data.kind === 'sheep'
        ? <Sheep position={[0, 0, 0]} headRef={headRef} />
        : <Cow position={[0, 0, 0]} headRef={headRef} />}
    </group>
  );
}

const ANIMALS = [
  { kind: 'cow', position: [-22, 0, 60], rot: 0.6 },
  { kind: 'cow', position: [30, 0, -10], rot: -1.2 },
  { kind: 'sheep', position: [-50, 0, 50], rot: 0.2 },
  { kind: 'sheep', position: [-44, 0, 58], rot: 1.1 },
  { kind: 'sheep', position: [55, 0, -45], rot: -0.5 },
  { kind: 'cow', position: [90, 0, 95], rot: 2.0 },
];

export default function Animals() {
  const heads = useRef([]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    heads.current.forEach((h, i) => {
      if (h) h.rotation.x = Math.sin(t * 1.3 + i) * 0.18 - 0.05;
    });
  });

  return (
    <group>
      {ANIMALS.map((a, i) => (
        <Animal key={i} data={a} headRef={(o) => { if (o) heads.current[i] = o; }} />
      ))}
    </group>
  );
}
