'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Instanced waving grass (Bruno-Simon style).
 * One small blade geometry, drawn `count` times via InstancedMesh, with a
 * wind animation injected into MeshStandardMaterial's vertex shader so it
 * still receives scene lighting. The tips bend; the base stays planted.
 */
export default function Grass({
  count = 18000,
  radius = 95,
  innerHole = 7,
  isNight = false,
}) {
  const uniforms = useRef({ uTime: { value: 0 }, uNight: { value: isNight ? 1 : 0 } });

  // Blade geometry: a thin plane, 4 height segments, base at y=0.
  const geometry = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.12, 1, 1, 4);
    g.translate(0, 0.5, 0);
    return g;
  }, []);

  // Per-instance transforms + a per-instance height/phase tint.
  const { matrices, tints } = useMemo(() => {
    const matrices = [];
    const tints = new Float32Array(count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      // random point in an annulus (skip the very centre where the car starts)
      const a = Math.random() * Math.PI * 2;
      const r = innerHole + Math.sqrt(Math.random()) * (radius - innerHole);
      dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      dummy.rotation.y = Math.random() * Math.PI;
      const h = 0.7 + Math.random() * 1.1;
      dummy.scale.set(0.8 + Math.random() * 0.6, h, 1);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());
      tints[i] = Math.random();
    }
    return { matrices, tints };
  }, [count, radius, innerHole]);

  // Push instance matrices + custom attribute once the mesh exists.
  const onMesh = (mesh) => {
    if (!mesh || mesh.userData.init) return;
    mesh.userData.init = true;
    for (let i = 0; i < matrices.length; i++) mesh.setMatrixAt(i, matrices[i]);
    mesh.instanceMatrix.needsUpdate = true;
    mesh.geometry.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));
  };

  // Inject wind into the standard material.
  const onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.current.uTime;
    shader.uniforms.uNight = uniforms.current.uNight;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         attribute float aTint;
         varying float vH;
         varying float vTint;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vH = position.y;            // 0 at base, ~1 at tip
         vTint = aTint;
         vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
         float phase = wp.x * 0.35 + wp.z * 0.35;
         float bend = vH * vH;       // ease so the base barely moves
         float sway = sin(uTime * 1.6 + phase) * 0.28 + sin(uTime * 3.3 + phase * 1.7) * 0.06;
         transformed.x += sway * bend;
         transformed.z += cos(uTime * 1.25 + phase) * 0.18 * bend;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uNight;
         varying float vH;
         varying float vTint;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 dayBase = vec3(0.20, 0.42, 0.16);
         vec3 dayTip  = vec3(0.42, 0.72, 0.30);
         vec3 nightBase = vec3(0.05, 0.12, 0.10);
         vec3 nightTip  = vec3(0.10, 0.22, 0.18);
         vec3 base = mix(dayBase, nightBase, uNight);
         vec3 tip  = mix(dayTip, nightTip, uNight);
         diffuseColor.rgb *= mix(base, tip, clamp(vH, 0.0, 1.0)) * (0.85 + vTint * 0.3) * 2.0;`,
      );
  };

  useFrame((_, dt) => {
    uniforms.current.uTime.value += dt;
    // ease the night uniform toward target for a smooth transition
    const target = isNight ? 1 : 0;
    uniforms.current.uNight.value += (target - uniforms.current.uNight.value) * Math.min(1, dt * 3);
  });

  return (
    <instancedMesh ref={onMesh} args={[geometry, undefined, count]} frustumCulled={false} receiveShadow>
      <meshStandardMaterial
        side={THREE.DoubleSide}
        roughness={1}
        metalness={0}
        onBeforeCompile={onBeforeCompile}
      />
    </instancedMesh>
  );
}
