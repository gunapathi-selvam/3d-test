'use client';

import { useMemo } from 'react';
import { usePlane } from '@react-three/cannon';
import * as THREE from 'three';

export default function Ground() {
  const [ref] = usePlane(() => ({
    rotation: [-Math.PI / 2, 0, 0],
    material: 'ground',
  }));

  const texture = useMemo(() => {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    // base grass colour
    ctx.fillStyle = '#6aa84f';
    ctx.fillRect(0, 0, size, size);
    // soft mottling instead of a grid — reads as natural turf when tiled
    const tones = ['#5f9d45', '#74b35a', '#669f4c', '#7cbb61', '#5a9440'];
    for (let i = 0; i < 260; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 5 + Math.random() * 26;
      ctx.globalAlpha = 0.1 + Math.random() * 0.16;
      ctx.fillStyle = tones[(Math.random() * tones.length) | 0];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(38, 38);
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <mesh ref={ref} receiveShadow>
      <planeGeometry args={[900, 900]} />
      <meshStandardMaterial map={texture} roughness={0.95} metalness={0} />
    </mesh>
  );
}
