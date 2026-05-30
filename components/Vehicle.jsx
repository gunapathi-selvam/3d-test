'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useBox, useCylinder, useRaycastVehicle } from '@react-three/cannon';
import { controls } from '@/lib/controls';

const CHASSIS = { w: 2, h: 0.7, l: 4 };
const WHEEL_RADIUS = 0.6;
const MAX_FORCE = 700;
const MAX_STEER = 0.55;
// Spawn high enough that the car *falls* through the suspension's ground-contact
// zone so all four wheels establish proper contact. Spawning too low (≈1.4)
// leaves the suspension raycasts barely reaching the ground, so the wheels never
// grip and the car settles on its chassis box — nose-up and unable to drive.
const START = [0, 4, 14];

function Wheel({ wheelRef, radius = WHEEL_RADIUS }) {
  useCylinder(
    () => ({
      mass: 1,
      type: 'Kinematic',
      material: 'wheel',
      collisionFilterGroup: 0, // wheels are visual-only; raycasts handle ground
      args: [radius, radius, 0.4, 16],
    }),
    wheelRef,
  );
  return (
    <group ref={wheelRef}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        {/* tire */}
        <cylinderGeometry args={[radius, radius, 0.4, 28]} />
        <meshStandardMaterial color="#15191f" roughness={0.95} />
        {/* hub / rim */}
        <mesh>
          <cylinderGeometry args={[radius * 0.55, radius * 0.55, 0.44, 20]} />
          <meshStandardMaterial color="#d7dee6" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* rim centre cap */}
        <mesh>
          <cylinderGeometry args={[radius * 0.2, radius * 0.2, 0.46, 12]} />
          <meshStandardMaterial color="#8a96a3" metalness={0.7} roughness={0.4} />
        </mesh>
        {/* spokes */}
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} rotation={[0, (i / 5) * Math.PI * 2, 0]}>
            <boxGeometry args={[radius * 0.9, 0.45, 0.08]} />
            <meshStandardMaterial color="#aeb8c2" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
      </mesh>
    </group>
  );
}

export default function Vehicle({ carState, isNight = false }) {
  const chassis = useRef(null);
  const wheels = [useRef(null), useRef(null), useRef(null), useRef(null)];

  const [chassisRef, chassisApi] = useBox(
    () => ({
      mass: 160,
      args: [CHASSIS.w, CHASSIS.h, CHASSIS.l],
      position: START,
      angularDamping: 0.4,
      allowSleep: false,
    }),
    chassis,
  );

  const halfX = CHASSIS.w / 2 + 0.05;
  const wheelZ = 1.35;
  const wheelInfo = {
    radius: WHEEL_RADIUS,
    directionLocal: [0, -1, 0],
    axleLocal: [1, 0, 0],
    suspensionStiffness: 32,
    suspensionRestLength: 0.45,
    maxSuspensionForce: 100000,
    maxSuspensionTravel: 0.3,
    dampingRelaxation: 2.3,
    dampingCompression: 4.4,
    frictionSlip: 4,
    rollInfluence: 0.05,
    customSlidingRotationalSpeed: -30,
    useCustomSlidingRotationalSpeed: true,
  };
  const wheelInfos = [
    { ...wheelInfo, chassisConnectionPointLocal: [halfX, 0, -wheelZ], isFrontWheel: true },
    { ...wheelInfo, chassisConnectionPointLocal: [-halfX, 0, -wheelZ], isFrontWheel: true },
    { ...wheelInfo, chassisConnectionPointLocal: [halfX, 0, wheelZ], isFrontWheel: false },
    { ...wheelInfo, chassisConnectionPointLocal: [-halfX, 0, wheelZ], isFrontWheel: false },
  ];

  const [vehicleRef, vehicleApi] = useRaycastVehicle(() => ({
    chassisBody: chassis,
    wheels,
    wheelInfos,
    indexForwardAxis: 2,
    indexRightAxis: 0,
    indexUpAxis: 1,
  }));

  // Keep the latest chassis transform in the shared carState ref (no re-renders).
  useEffect(() => {
    const unsubP = chassisApi.position.subscribe((p) => carState.current.pos.set(p[0], p[1], p[2]));
    const unsubQ = chassisApi.quaternion.subscribe((q) => carState.current.quat.set(q[0], q[1], q[2], q[3]));
    return () => { unsubP(); unsubQ(); };
  }, [chassisApi, carState]);

  const steer = useRef(0);

  // Night headlamps: two spotlights + glowing lenses, eased in at night.
  const lampL = useRef();
  const lampR = useRef();
  const lampTargetL = useRef();
  const lampTargetR = useRef();
  const headGlow = useRef();
  const tailGlow = useRef();

  useEffect(() => {
    if (lampL.current && lampTargetL.current) lampL.current.target = lampTargetL.current;
    if (lampR.current && lampTargetR.current) lampR.current.target = lampTargetR.current;
  }, []);

  useFrame((_, dt) => {
    // engine (rear-wheel drive)
    const engine = controls.forward ? -MAX_FORCE : controls.back ? MAX_FORCE : 0;
    vehicleApi.applyEngineForce(engine, 2);
    vehicleApi.applyEngineForce(engine, 3);

    // smooth steering on front wheels
    const target = controls.left ? MAX_STEER : controls.right ? -MAX_STEER : 0;
    steer.current += (target - steer.current) * 0.2;
    vehicleApi.setSteeringValue(steer.current, 0);
    vehicleApi.setSteeringValue(steer.current, 1);

    // brake
    const brake = controls.brake ? 25 : 0;
    for (let i = 0; i < 4; i++) vehicleApi.setBrake(brake, i);

    // reset (edge-triggered)
    if (controls.resetRequested) {
      controls.resetRequested = false;
      chassisApi.position.set(...START);
      chassisApi.quaternion.set(0, 0, 0, 1);
      chassisApi.velocity.set(0, 0, 0);
      chassisApi.angularVelocity.set(0, 0, 0);
      // clear steering + engine so it doesn't drive off crooked after a reset
      steer.current = 0;
      vehicleApi.setSteeringValue(0, 0);
      vehicleApi.setSteeringValue(0, 1);
      for (let i = 0; i < 4; i++) vehicleApi.setBrake(0, i);
    }

    // Headlamps glow / spotlights ease on at night.
    const k = Math.min(1, dt * 4);
    const lamp = isNight ? 1 : 0;
    if (lampL.current) lampL.current.intensity += (lamp * 22 - lampL.current.intensity) * k;
    if (lampR.current) lampR.current.intensity += (lamp * 22 - lampR.current.intensity) * k;
    if (headGlow.current) {
      const t = 0.6 + lamp * 2.6;
      headGlow.current.material.emissiveIntensity += (t - headGlow.current.material.emissiveIntensity) * k;
    }
    if (tailGlow.current) {
      const t = 0.4 + lamp * 1.6;
      tailGlow.current.material.emissiveIntensity += (t - tailGlow.current.material.emissiveIntensity) * k;
    }
  });

  return (
    <group ref={vehicleRef}>
      {/* Chassis — front of the car faces local -Z (the driving direction). */}
      <group ref={chassisRef}>
        {/* lower body / floor pan */}
        <mesh castShadow position={[0, -0.05, 0]}>
          <boxGeometry args={[CHASSIS.w, CHASSIS.h * 0.7, CHASSIS.l]} />
          <meshStandardMaterial color="#d23b1f" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* sculpted upper body (rounded look via a slightly wider, taller deck) */}
        <mesh castShadow position={[0, 0.28, 0.05]}>
          <boxGeometry args={[CHASSIS.w * 1.02, 0.45, CHASSIS.l * 0.96]} />
          <meshStandardMaterial color="#ef4823" metalness={0.45} roughness={0.3} />
        </mesh>
        {/* hood */}
        <mesh castShadow position={[0, 0.42, -1.15]}>
          <boxGeometry args={[CHASSIS.w * 0.92, 0.22, CHASSIS.l * 0.34]} />
          <meshStandardMaterial color="#ef4823" metalness={0.45} roughness={0.3} />
        </mesh>
        {/* trunk */}
        <mesh castShadow position={[0, 0.42, 1.4]}>
          <boxGeometry args={[CHASSIS.w * 0.92, 0.24, CHASSIS.l * 0.26]} />
          <meshStandardMaterial color="#ef4823" metalness={0.45} roughness={0.3} />
        </mesh>
        {/* cabin */}
        <mesh castShadow position={[0, 0.92, 0.2]}>
          <boxGeometry args={[CHASSIS.w * 0.82, 0.62, CHASSIS.l * 0.42]} />
          <meshStandardMaterial color="#b62f17" metalness={0.4} roughness={0.35} />
        </mesh>
        {/* windshield (front) */}
        <mesh position={[0, 0.95, -0.62]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[CHASSIS.w * 0.78, 0.55, 0.05]} />
          <meshStandardMaterial color="#bfe6f2" metalness={0.1} roughness={0.05} transparent opacity={0.55} />
        </mesh>
        {/* rear window */}
        <mesh position={[0, 0.95, 1.0]} rotation={[0.4, 0, 0]}>
          <boxGeometry args={[CHASSIS.w * 0.78, 0.5, 0.05]} />
          <meshStandardMaterial color="#bfe6f2" metalness={0.1} roughness={0.05} transparent opacity={0.55} />
        </mesh>
        {/* side windows */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * CHASSIS.w * 0.42, 0.95, 0.2]}>
            <boxGeometry args={[0.04, 0.42, CHASSIS.l * 0.34]} />
            <meshStandardMaterial color="#bfe6f2" metalness={0.1} roughness={0.05} transparent opacity={0.5} />
          </mesh>
        ))}
        {/* front + rear bumpers */}
        <mesh castShadow position={[0, 0.0, -CHASSIS.l / 2 - 0.05]}>
          <boxGeometry args={[CHASSIS.w * 1.04, 0.3, 0.2]} />
          <meshStandardMaterial color="#2b2f36" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh castShadow position={[0, 0.0, CHASSIS.l / 2 + 0.05]}>
          <boxGeometry args={[CHASSIS.w * 1.04, 0.3, 0.2]} />
          <meshStandardMaterial color="#2b2f36" metalness={0.5} roughness={0.5} />
        </mesh>
        {/* grille */}
        <mesh position={[0, 0.18, -CHASSIS.l / 2 - 0.02]}>
          <boxGeometry args={[CHASSIS.w * 0.6, 0.22, 0.05]} />
          <meshStandardMaterial color="#16181c" metalness={0.6} roughness={0.4} />
        </mesh>

        {/* headlight lenses (front, -Z) */}
        <mesh ref={headGlow} position={[0, 0.2, -CHASSIS.l / 2 - 0.06]}>
          <boxGeometry args={[CHASSIS.w * 0.95, 0.18, 0.06]} />
          <meshStandardMaterial color="#fff6d5" emissive="#fff2c2" emissiveIntensity={0.6} />
        </mesh>
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} position={[x, 0.2, -CHASSIS.l / 2 - 0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 0.04, 16]} />
            <meshStandardMaterial color="#fffdf2" emissive="#fff2c2" emissiveIntensity={1.0} />
          </mesh>
        ))}
        {/* taillights (rear, +Z) */}
        <mesh ref={tailGlow} position={[0, 0.25, CHASSIS.l / 2 + 0.06]}>
          <boxGeometry args={[CHASSIS.w * 0.9, 0.16, 0.06]} />
          <meshStandardMaterial color="#ff3b30" emissive="#ff2d22" emissiveIntensity={0.4} />
        </mesh>

        {/* headlamp spotlights — off by day, eased on at night */}
        <spotLight
          ref={lampL}
          position={[-0.62, 0.3, -CHASSIS.l / 2]}
          angle={0.6}
          penumbra={0.5}
          distance={45}
          intensity={0}
          color="#fff3cf"
          castShadow={false}
        />
        <spotLight
          ref={lampR}
          position={[0.62, 0.3, -CHASSIS.l / 2]}
          angle={0.6}
          penumbra={0.5}
          distance={45}
          intensity={0}
          color="#fff3cf"
          castShadow={false}
        />
        <object3D ref={lampTargetL} position={[-1.2, -1.2, -16]} />
        <object3D ref={lampTargetR} position={[1.2, -1.2, -16]} />
      </group>

      <Wheel wheelRef={wheels[0]} />
      <Wheel wheelRef={wheels[1]} />
      <Wheel wheelRef={wheels[2]} />
      <Wheel wheelRef={wheels[3]} />
    </group>
  );
}
