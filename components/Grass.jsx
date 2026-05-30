'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { isBlocked } from '@/lib/world';

/**
 * Instanced waving grass (Bruno-Simon style).
 * Each instance is a *tuft* of several tapered blades fanned out in different
 * directions, drawn `count` times via InstancedMesh, with a wind animation
 * injected into MeshStandardMaterial's vertex shader so it still receives scene
 * lighting. The tips bend; the base stays planted.
 */
export default function Grass({
  count = 3600,
  radius = 150,
  innerHole = 5,
  isNight = false,
}) {
  const uniforms = useRef({ uTime: { value: 0 }, uNight: { value: isNight ? 1 : 0 } });

  // A single tapered blade: thin plane, base at y=0, pinched toward the tip.
  const makeBlade = () => {
    const g = new THREE.PlaneGeometry(0.2, 1, 1, 3);
    g.translate(0, 0.5, 0);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 - y * 0.85)); // taper to a point
      pos.setZ(i, pos.getZ(i) + y * y * 0.18);   // gentle forward curve
    }
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  };

  // Tuft geometry: several blades fanned around Y and tilted out a little.
  const geometry = useMemo(() => {
    const blades = [];
    const N = 4;
    for (let i = 0; i < N; i++) {
      const b = makeBlade();
      const yaw = (i / N) * Math.PI * 2 + Math.random() * 0.5;
      const tilt = 0.12 + Math.random() * 0.22;
      const h = 0.75 + Math.random() * 0.5;
      const m = new THREE.Matrix4()
        .makeRotationY(yaw)
        .multiply(new THREE.Matrix4().makeRotationX(tilt))
        .multiply(new THREE.Matrix4().makeScale(1, h, 1));
      // splay each blade slightly off-centre
      m.setPosition((Math.random() - 0.5) * 0.12, 0, (Math.random() - 0.5) * 0.12);
      b.applyMatrix4(m);
      blades.push(b);
    }
    return mergeGeometries(blades);
  }, []);

  // Per-instance transforms + a per-instance height/phase tint.
  const { matrices, tints } = useMemo(() => {
    const matrices = [];
    const tints = new Float32Array(count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      // random point in an annulus, retried until it's clear of roads, ponds
      // and the car's spawn so grass never grows on the tarmac or the water.
      let x = 0, z = 0, tries = 0;
      do {
        const a = Math.random() * Math.PI * 2;
        const r = innerHole + Math.sqrt(Math.random()) * (radius - innerHole);
        x = Math.cos(a) * r;
        z = Math.sin(a) * r;
      } while (isBlocked(x, z, 1.5) && ++tries < 8);
      dummy.position.set(x, 0, z);
      dummy.rotation.y = Math.random() * Math.PI;
      // taller, fuller tufts than before
      const h = 1.4 + Math.random() * 1.7;
      dummy.scale.set(1.0 + Math.random() * 0.8, h, 1);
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
    <instancedMesh ref={onMesh} args={[geometry, undefined, count]} frustumCulled={false}>
      <meshStandardMaterial
        side={THREE.DoubleSide}
        roughness={1}
        metalness={0}
        onBeforeCompile={onBeforeCompile}
      />
    </instancedMesh>
  );
}
