'use client';

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useBox, useCylinder, useRaycastVehicle } from '@react-three/cannon';
import { controls } from '@/lib/controls';

const CHASSIS = { w: 2, h: 0.7, l: 4 };
const WHEEL_RADIUS = 0.6;
const MAX_FORCE = 700;
const MAX_STEER = 0.55;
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
        <cylinderGeometry args={[radius, radius, 0.4, 24]} />
        <meshStandardMaterial color="#1c2b3a" roughness={0.85} />
        <mesh>
          <cylinderGeometry args={[radius * 0.42, radius * 0.42, 0.42, 16]} />
          <meshStandardMaterial color="#cdd8e3" metalness={0.6} roughness={0.3} />
        </mesh>
      </mesh>
    </group>
  );
}

export default function Vehicle({ carState }) {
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

  useFrame(() => {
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
    }
  });

  return (
    <group ref={vehicleRef}>
      {/* Chassis */}
      <group ref={chassisRef}>
        <mesh castShadow>
          <boxGeometry args={[CHASSIS.w, CHASSIS.h, CHASSIS.l]} />
          <meshStandardMaterial color="#ff7a45" metalness={0.3} roughness={0.4} />
        </mesh>
        <mesh position={[0, CHASSIS.h / 2 + 0.25, -0.2]} castShadow>
          <boxGeometry args={[CHASSIS.w * 0.8, 0.6, CHASSIS.l * 0.45]} />
          <meshStandardMaterial color="#2c3e50" metalness={0.4} roughness={0.3} />
        </mesh>
        {/* headlights */}
        <mesh position={[0.6, 0, -CHASSIS.l / 2 - 0.01]}>
          <boxGeometry args={[0.35, 0.25, 0.05]} />
          <meshStandardMaterial color="#fff6d5" emissive="#fff2c2" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[-0.6, 0, -CHASSIS.l / 2 - 0.01]}>
          <boxGeometry args={[0.35, 0.25, 0.05]} />
          <meshStandardMaterial color="#fff6d5" emissive="#fff2c2" emissiveIntensity={1.2} />
        </mesh>
      </group>

      <Wheel wheelRef={wheels[0]} />
      <Wheel wheelRef={wheels[1]} />
      <Wheel wheelRef={wheels[2]} />
      <Wheel wheelRef={wheels[3]} />
    </group>
  );
}
