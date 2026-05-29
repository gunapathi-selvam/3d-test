'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const FORWARD = new THREE.Vector3();
const GOAL = new THREE.Vector3();
const LOOK = new THREE.Vector3();

/**
 * Smooth chase camera. Reads the shared car transform each frame and trails
 * behind the car along its facing direction (local +Z in this vehicle setup).
 */
export default function CameraRig({ carState }) {
  const look = useRef(new THREE.Vector3(0, 1.5, 0));

  useFrame((state, dt) => {
    const { pos, quat } = carState.current;
    FORWARD.set(0, 0, 1).applyQuaternion(quat);

    GOAL.set(pos.x + FORWARD.x * 16, pos.y + 9, pos.z + FORWARD.z * 16);
    state.camera.position.lerp(GOAL, 1 - Math.pow(0.0015, dt));

    LOOK.set(pos.x, pos.y + 1.5, pos.z);
    look.current.lerp(LOOK, 1 - Math.pow(0.0008, dt));
    state.camera.lookAt(look.current);
  });

  return null;
}
