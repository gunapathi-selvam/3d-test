'use client';

import { useFrame } from '@react-three/fiber';
import { useBox } from '@react-three/cannon';

/**
 * Buses that roam the world on circular routes. They're kinematic bodies, so
 * the player's car collides with them but they aren't shoved off course.
 * The bus body is local +Z forward (matches the heading maths below).
 */
function Bus({ center, radius, speed, phase, color }) {
  const [ref, api] = useBox(() => ({
    type: 'Kinematic',
    args: [3, 3, 9],
    position: [center[0] + radius, 2.0, center[1]],
    material: 'ground',
  }));

  useFrame((state) => {
    const t = state.clock.elapsedTime * speed + phase;
    api.position.set(center[0] + Math.cos(t) * radius, 2.0, center[1] + Math.sin(t) * radius);
    // face along the velocity (tangent): yaw = -t for this parametrisation
    const yaw = -t;
    api.quaternion.set(0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
  });

  return (
    <group ref={ref}>
      {/* body */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[3, 3, 9]} />
        <meshStandardMaterial color={color} roughness={0.5} metalness={0.1} />
      </mesh>
      {/* roof cap */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <boxGeometry args={[2.8, 0.4, 8.6]} />
        <meshStandardMaterial color="#f2f2f2" roughness={0.6} />
      </mesh>
      {/* side window strips */}
      {[-1.52, 1.52].map((x) => (
        <mesh key={x} position={[x, 0.6, 0]}>
          <boxGeometry args={[0.06, 1.0, 7.2]} />
          <meshStandardMaterial color="#bfe6f2" emissive="#bfe6f2" emissiveIntensity={0.15} transparent opacity={0.8} />
        </mesh>
      ))}
      {/* windscreen */}
      <mesh position={[0, 0.6, 4.56]}>
        <boxGeometry args={[2.6, 1.2, 0.06]} />
        <meshStandardMaterial color="#bfe6f2" transparent opacity={0.8} />
      </mesh>
      {/* headlights (front +Z) */}
      {[-0.9, 0.9].map((x) => (
        <mesh key={x} position={[x, -0.6, 4.56]}>
          <boxGeometry args={[0.5, 0.4, 0.08]} />
          <meshStandardMaterial color="#fff6d5" emissive="#fff2c2" emissiveIntensity={1.0} />
        </mesh>
      ))}
      {/* wheels */}
      {[[-1.45, 2.8], [1.45, 2.8], [-1.45, -2.8], [1.45, -2.8]].map(([x, z], i) => (
        <mesh key={i} position={[x, -1.2, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.8, 0.8, 0.4, 16]} />
          <meshStandardMaterial color="#15191f" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

// Wide loops that stay well clear of the car's spawn point so the bus never
// clips the player at the start.
const BUSES = [
  { center: [0, 20], radius: 62, speed: 0.12, phase: 0, color: '#e63946' },
  { center: [-55, -55], radius: 32, speed: -0.16, phase: 2.1, color: '#2a9d8f' },
];

export default function Buses() {
  return (
    <group>
      {BUSES.map((b, i) => (
        <Bus key={i} {...b} />
      ))}
    </group>
  );
}
