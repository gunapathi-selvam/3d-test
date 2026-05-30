'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useBox, useCylinder } from '@react-three/cannon';
import * as THREE from 'three';
import { PONDS, SPAWN, onRoad, inPond, isBlocked } from '@/lib/world';

/* ------------------------------------------------------------------ */
/* Deterministic pseudo-random so server/client markup matches.        */
function rand(seed) {
  const x = Math.sin(seed * 99.13) * 43758.5453;
  return x - Math.floor(x);
}

/* ------------------------------------------------------------------ */
/* Static collidable box (walls, ramps, bridge, building bodies).      */
function StaticBox({ args, position, rotation = [0, 0, 0], color, shadow = true, ...rest }) {
  const [ref] = useBox(() => ({ type: 'Static', args, position, rotation, material: 'ground' }));
  return (
    <mesh ref={ref} receiveShadow={shadow} castShadow={shadow}>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.7} {...rest} />
    </mesh>
  );
}

/* Dynamic crate that glows in the dark.                               */
function Crate({ position, size, color, matRef }) {
  const ref = useRef();
  useBox(() => ({ mass: size * 2, args: [size, size, size], position, material: 'ground' }), ref);
  return (
    <mesh ref={ref} castShadow receiveShadow>
      <boxGeometry args={[size, size, size]} />
      <meshStandardMaterial ref={matRef} color={color} emissive={color} emissiveIntensity={0} roughness={0.5} metalness={0.05} />
    </mesh>
  );
}

const CRATE_COLORS = ['#ff7a45', '#ffd166', '#06d6a0', '#ef476f', '#8338ec', '#4cc9f0'];

/* ------------------------------------------------------------------ */
/* A small shop with a roof, door and a sign that lights up at night.  */
function Shop({ position, color, roof, signRef }) {
  return (
    <group position={position}>
      <StaticBox args={[12, 8, 10]} position={[0, 4, 0]} color={color} />
      <mesh position={[0, 9.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[9, 3.4, 4]} />
        <meshStandardMaterial color={roof} roughness={0.6} flatShading />
      </mesh>
      <mesh position={[0, 1.7, 5.05]}>
        <boxGeometry args={[2.4, 3.4, 0.2]} />
        <meshStandardMaterial color="#3a2a1a" roughness={0.8} />
      </mesh>
      {[-3.6, 3.6].map((wx) => (
        <mesh key={wx} position={[wx, 4.2, 5.05]}>
          <boxGeometry args={[2.4, 2.2, 0.2]} />
          <meshStandardMaterial color="#bfe6f2" metalness={0.2} roughness={0.1} transparent opacity={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 6.4, 5.15]}>
        <boxGeometry args={[8, 1.4, 0.3]} />
        <meshStandardMaterial ref={signRef} color="#fff2c2" emissive="#ffd166" emissiveIntensity={0.2} roughness={0.4} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Themed landmark buildings (collidable bodies).                      */

// ABOUT → a cosy home.
function House({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <StaticBox args={[16, 8, 13]} position={[0, 4, 0]} color="#e0b483" />
      <mesh position={[0, 10, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 0.82]} castShadow>
        <coneGeometry args={[12, 4.5, 4]} />
        <meshStandardMaterial color="#9b3b2f" roughness={0.7} flatShading />
      </mesh>
      <mesh position={[4.5, 11, 2]} castShadow>
        <boxGeometry args={[1.4, 3.4, 1.4]} />
        <meshStandardMaterial color="#7a4f3a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2, 6.55]}>
        <boxGeometry args={[2.6, 4, 0.2]} />
        <meshStandardMaterial color="#5b3a23" roughness={0.8} />
      </mesh>
      {[-5, 5].map((x) => (
        <mesh key={x} position={[x, 4.6, 6.55]}>
          <boxGeometry args={[3, 2.6, 0.2]} />
          <meshStandardMaterial color="#bfe6f2" metalness={0.2} roughness={0.1} transparent opacity={0.75} />
        </mesh>
      ))}
      <mesh position={[0, 7, 6.7]}>
        <boxGeometry args={[5, 1, 0.2]} />
        <meshStandardMaterial color="#fff2c2" emissive="#ffd166" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
}

// SKILLS → a college / school.
function College({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <StaticBox args={[28, 14, 16]} position={[0, 7, 0]} color="#d9d2c5" />
      <mesh position={[0, 14.4, 0]} castShadow>
        <boxGeometry args={[29, 1, 17]} />
        <meshStandardMaterial color="#7a6f5a" roughness={0.8} />
      </mesh>
      {/* portico pediment */}
      <mesh position={[0, 15.8, 8]} rotation={[0, Math.PI / 4, 0]} scale={[1, 0.45, 0.4]} castShadow>
        <coneGeometry args={[9, 4, 4]} />
        <meshStandardMaterial color="#bdb4a3" flatShading />
      </mesh>
      {[-9, -4.5, 0, 4.5, 9].map((x) => (
        <mesh key={x} position={[x, 5.5, 8.4]} castShadow>
          <cylinderGeometry args={[0.7, 0.7, 11, 12]} />
          <meshStandardMaterial color="#efeae0" roughness={0.6} />
        </mesh>
      ))}
      <StaticBox args={[26, 1, 4]} position={[0, 0.5, 10.5]} color="#c9c2b5" />
      <mesh position={[0, 12, 8.6]}>
        <boxGeometry args={[13, 1.8, 0.3]} />
        <meshStandardMaterial color="#1d3557" emissive="#4cc9f0" emissiveIntensity={0.55} />
      </mesh>
      {[-11, -7, 7, 11].map((x) => (
        <mesh key={x} position={[x, 8, 8.05]}>
          <boxGeometry args={[2.4, 4, 0.2]} />
          <meshStandardMaterial color="#bfe6f2" transparent opacity={0.7} metalness={0.2} roughness={0.1} />
        </mesh>
      ))}
      {/* flag */}
      <mesh position={[13, 12, -7]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 18, 6]} />
        <meshStandardMaterial color="#9aa3ad" metalness={0.4} />
      </mesh>
      <mesh position={[14.4, 19, -7]}>
        <boxGeometry args={[2.6, 1.5, 0.1]} />
        <meshStandardMaterial color="#ef476f" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// PROJECTS → a glass office tower.
function Office({ position, rotation = [0, 0, 0] }) {
  return (
    <group position={position} rotation={rotation}>
      <StaticBox args={[14, 28, 14]} position={[0, 14, 0]} color="#46627a" />
      {[0, 1, 2, 3, 4, 5].map((r) =>
        [-3.5, 3.5].map((side) => (
          <mesh key={`${r}_${side}`} position={[side, 4 + r * 4.2, 7.04]}>
            <boxGeometry args={[6.2, 2.6, 0.1]} />
            <meshStandardMaterial color="#0c1a26" emissive="#9fdcff" emissiveIntensity={0.3} metalness={0.4} roughness={0.2} />
          </mesh>
        )),
      )}
      <mesh position={[0, 28.4, 0]} castShadow>
        <boxGeometry args={[15, 0.8, 15]} />
        <meshStandardMaterial color="#33485a" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.8, 7.1]}>
        <boxGeometry args={[5, 5.4, 0.3]} />
        <meshStandardMaterial color="#bfe6f2" transparent opacity={0.7} metalness={0.3} roughness={0.15} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* A leafy bush — visual only, no shadows.                            */
const BUSH_BLOBS = [
  [0, 0.6, 0, 1.0, '#3f8f3a'],
  [0.7, 0.4, 0.2, 0.7, '#4aa346'],
  [-0.6, 0.45, -0.2, 0.75, '#357a31'],
  [0.1, 1.0, -0.4, 0.6, '#52b04d'],
];
function Bush({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      {BUSH_BLOBS.map((b, i) => (
        <mesh key={i} position={[b[0], b[1], b[2]]}>
          <icosahedronGeometry args={[b[3], 0]} />
          <meshStandardMaterial color={b[4]} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
}

/* A low-poly tree with a collidable trunk (car can't drive through).  */
function Tree({ position, scale = 1 }) {
  useCylinder(() => ({
    type: 'Static',
    args: [0.8, 0.8, 6, 8],
    position: [position[0], 3, position[2]],
    material: 'ground',
  }));
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 2.5, 0]} castShadow>
        <cylinderGeometry args={[0.5, 0.7, 5, 8]} />
        <meshStandardMaterial color="#6b4a2c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 6, 0]} castShadow>
        <coneGeometry args={[3, 4.5, 8]} />
        <meshStandardMaterial color="#2f7d32" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 8.6, 0]} castShadow>
        <coneGeometry args={[2.1, 3.2, 8]} />
        <meshStandardMaterial color="#3a9140" roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

/* A lamp post — its bulb glows emissively at night (cheap, no light).  */
function LampPost({ position, bulbRef }) {
  return (
    <group position={position}>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.18, 0.24, 6, 8]} />
        <meshStandardMaterial color="#2b3138" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 6.1, 0]}>
        <boxGeometry args={[1.2, 0.4, 1.2]} />
        <meshStandardMaterial color="#2b3138" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 5.75, 0]}>
        <sphereGeometry args={[0.42, 12, 12]} />
        <meshStandardMaterial ref={bulbRef} color="#fff7e0" emissive="#ffe9a8" emissiveIntensity={0.2} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Water surfaces (visual only). The material is registered so it can be
   eased to a bright emissive glow at night.                           */
function Water({ position, args, circle = false, matRef }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      {circle ? <circleGeometry args={args} /> : <planeGeometry args={args} />}
      <meshStandardMaterial
        ref={matRef}
        color="#2f7fc4"
        emissive="#1fa6e0"
        emissiveIntensity={0.1}
        metalness={0.6}
        roughness={0.2}
        transparent
        opacity={0.88}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/* A low-poly grey boulder. Visual only — marks the car's spawn point.  */
function Rock({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh castShadow receiveShadow>
        <icosahedronGeometry args={[1.2, 0]} />
        <meshStandardMaterial color="#8a8f96" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[0.95, -0.35, 0.4]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.65, 0]} />
        <meshStandardMaterial color="#7c828a" roughness={0.95} flatShading />
      </mesh>
      <mesh position={[-0.8, -0.4, -0.3]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.5, 0]} />
        <meshStandardMaterial color="#969ba2" roughness={0.95} flatShading />
      </mesh>
    </group>
  );
}

/* A manicured lawn patch — lighter turf, sits flush on the ground.     */
function Lawn({ position, radius }) {
  return (
    <mesh position={[position[0], 0.004, position[1]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 28]} />
      <meshStandardMaterial
        color="#7cc15a"
        roughness={0.95}
        metalness={0}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  );
}

/* A tiny flower: a thin stem with a coloured head. Visual only.        */
function Flower({ position, color }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.6, 5]} />
        <meshStandardMaterial color="#3f7a32" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.62, 0]}>
        <icosahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color={color} roughness={0.8} flatShading />
      </mesh>
    </group>
  );
}

/* A low, flat plank bridge that's smooth to drive across (one collider). */
function Bridge() {
  const deckTop = 0.3;
  return (
    <group position={[0, 0, -85]}>
      {/* single flat deck — the only collider, so the car rolls on smoothly */}
      <StaticBox args={[12, 0.5, 28]} position={[0, deckTop - 0.25, 0]} color="#9c6b3f" />
      {/* curbs */}
      {[-5.6, 5.6].map((x) => (
        <mesh key={x} position={[x, deckTop + 0.1, 0]} castShadow>
          <boxGeometry args={[0.5, 0.4, 28]} />
          <meshStandardMaterial color="#7a4f2c" roughness={0.8} />
        </mesh>
      ))}
      {/* railings (visual): top rail + posts */}
      {[-5.6, 5.6].map((x) => (
        <group key={`r${x}`}>
          <mesh position={[x, deckTop + 1.1, 0]} castShadow>
            <boxGeometry args={[0.18, 0.3, 28]} />
            <meshStandardMaterial color="#8a5d36" roughness={0.8} />
          </mesh>
          {[-12, -6, 0, 6, 12].map((z) => (
            <mesh key={z} position={[x, deckTop + 0.7, z]} castShadow>
              <boxGeometry args={[0.18, 1.0, 0.18]} />
              <meshStandardMaterial color="#8a5d36" roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
      {/* support pillars descending into the water */}
      {[-9, 9].map((z) =>
        [-4.5, 4.5].map((x) => (
          <mesh key={`${x}_${z}`} position={[x, -1.6, z]}>
            <cylinderGeometry args={[0.5, 0.5, 4, 8]} />
            <meshStandardMaterial color="#6b4a2c" roughness={0.85} />
          </mesh>
        )),
      )}
    </group>
  );
}

/* ================================================================== */
export default function Scenery({ isNight = false }) {
  const L = 150, h = 5, t = 3, wall = '#3aa0bb';

  // Emissive materials registered by children, eased toward night targets in
  // one shared useFrame (no per-object frame loops, no real point lights).
  const bulbs = useRef([]);
  const glowMats = useRef([]);
  const signs = useRef([]);
  const waters = useRef([]);

  const regBulb = (i) => (o) => { if (o) bulbs.current[i] = o; };
  const regGlow = (i) => (o) => { if (o) glowMats.current[i] = o; };
  const regSign = (i) => (o) => { if (o) signs.current[i] = o; };
  const regWater = (i) => (o) => { if (o) waters.current[i] = o; };

  useFrame((_, dt) => {
    const k = Math.min(1, dt * 3);
    const bulbI = isNight ? 2.4 : 0.2;
    const glowI = isNight ? 0.95 : 0.0;
    const signI = isNight ? 1.8 : 0.2;
    const waterI = isNight ? 0.9 : 0.1; // ponds glow after dark
    bulbs.current.forEach((m) => m && (m.emissiveIntensity += (bulbI - m.emissiveIntensity) * k));
    glowMats.current.forEach((m) => m && (m.emissiveIntensity += (glowI - m.emissiveIntensity) * k));
    signs.current.forEach((m) => m && (m.emissiveIntensity += (signI - m.emissiveIntensity) * k));
    waters.current.forEach((m) => m && (m.emissiveIntensity += (waterI - m.emissiveIntensity) * k));
  });

  // crates — dynamic, kept off the roads / spawn / water (fewer than before
  // so the physics world stays cheap)
  const crates = [];
  for (let i = 0; i < 12; i++) {
    const size = 1 + rand(i + 1) * 1.6;
    const x = (rand(i + 2) - 0.5) * 220;
    const z = (rand(i + 3) - 0.5) * 220;
    if (isBlocked(x, z, size)) continue;
    crates.push({ position: [x, size / 2 + 0.3, z], size, color: CRATE_COLORS[i % CRATE_COLORS.length] });
  }

  // scattered field bushes (visual), clear of roads/spawn/water
  const bushes = [];
  for (let i = 0; i < 16; i++) {
    const x = (rand(i + 11) - 0.5) * 270;
    const z = (rand(i + 23) - 0.5) * 270;
    if (isBlocked(x, z, 2)) continue;
    bushes.push({ position: [x, 0, z], scale: 0.9 + rand(i + 31) * 1.4 });
  }

  // trees (collidable trunks), kept clear of roads, spawn and water
  const trees = [];
  for (let i = 0; i < 16; i++) {
    const x = (rand(i + 51) - 0.5) * 270;
    const z = (rand(i + 67) - 0.5) * 270;
    if (isBlocked(x, z, 3)) continue;
    trees.push({ position: [x, 0, z], scale: 0.9 + rand(i + 83) * 0.7 });
  }

  // manicured lawns + a few flowers for natural variety
  const lawns = [
    { position: [-26, -50], radius: 14 }, // beside the house
    { position: [60, 55], radius: 14 },   // near the college
    { position: [-42, 60], radius: 16 },  // open meadow where the animals graze
    { position: [28, 78], radius: 12 },
  ];
  const FLOWER_COLORS = ['#ff5d8f', '#ffd166', '#ffffff', '#9b5de5', '#ff924c'];
  const flowers = [];
  lawns.forEach((lw, li) => {
    for (let j = 0; j < 5; j++) {
      const a = rand(li * 31 + j * 7) * Math.PI * 2;
      const rr = rand(li * 17 + j * 5) * lw.radius * 0.8;
      const x = lw.position[0] + Math.cos(a) * rr;
      const z = lw.position[1] + Math.sin(a) * rr;
      if (onRoad(x, z) || inPond(x, z)) continue;
      flowers.push({ position: [x, 0, z], color: FLOWER_COLORS[(li + j) % FLOWER_COLORS.length] });
    }
  });

  // lamp posts (extra ones lining the main road)
  const lamps = [
    [-40, -40], [40, -40], [-40, 40], [40, 40],
    [-70, 0], [70, 0],
    [-9, 0], [9, 40], [-9, -36], [9, -36],
    [-9, -68], [9, -68], [-9, -102], [9, -102], // by the bridge
  ].map((p) => ({ position: [p[0], 0, p[1]] }));

  const shops = [
    { position: [-60, 0, 122], color: '#e76f51', roof: '#774936' },
    { position: [-25, 0, 126], color: '#457b9d', roof: '#1d3557' },
    { position: [25, 0, 126], color: '#2a9d8f', roof: '#1b4d45' },
    { position: [60, 0, 122], color: '#e9c46a', roof: '#8a6d2f' },
    { position: [125, 0, -10], color: '#f4a261', roof: '#9c5f2c' },
  ];

  return (
    <group>
      {/* boundary walls */}
      <StaticBox args={[L * 2, h, t]} position={[0, h / 2, -L]} color={wall} />
      <StaticBox args={[L * 2, h, t]} position={[0, h / 2, L]} color={wall} />
      <StaticBox args={[t, h, L * 2]} position={[-L, h / 2, 0]} color={wall} />
      <StaticBox args={[t, h, L * 2]} position={[L, h / 2, 0]} color={wall} />

      {/* fun jump ramps (off to the sides, clear of the roads) */}
      <StaticBox args={[14, 1.4, 11]} position={[-30, 2.4, -22]} rotation={[0.28, 0, 0]} color="#f4a261" />
      <StaticBox args={[14, 1.4, 11]} position={[34, 2.4, 26]} rotation={[-0.28, Math.PI, 0]} color="#f4a261" />

      {/* marker rock at the car's spawn point (visual only) */}
      <Rock position={[SPAWN[0], 1, SPAWN[2]]} scale={1.1} />

      {/* lawns */}
      {lawns.map((lw, i) => (
        <Lawn key={`lawn${i}`} {...lw} />
      ))}

      {/* river under the bridge + ponds inside the map (all glow at night) */}
      <Water position={[0, 0.06, -85]} args={[340, 22]} matRef={regWater(0)} />
      {PONDS.map((p, i) => (
        <Water key={`pond${i}`} position={[p.x, 0.06, p.z]} args={[p.r, 40]} circle matRef={regWater(i + 1)} />
      ))}
      <Bridge />

      {/* themed landmark buildings */}
      <House position={[0, 0, -58]} />
      <Office position={[-78, 0, -12]} rotation={[0, 0.5, 0]} />
      <College position={[70, 0, 36]} rotation={[0, -0.4, 0]} />

      {/* shops */}
      {shops.map((s, i) => (
        <Shop key={i} {...s} signRef={regSign(i)} />
      ))}

      {/* trees */}
      {trees.map((tr, i) => (
        <Tree key={i} {...tr} />
      ))}

      {/* bushes */}
      {bushes.map((b, i) => (
        <Bush key={i} {...b} />
      ))}

      {/* flowers on the lawns */}
      {flowers.map((f, i) => (
        <Flower key={`f${i}`} {...f} />
      ))}

      {/* lamp posts */}
      {lamps.map((l, i) => (
        <LampPost key={i} {...l} bulbRef={regBulb(i)} />
      ))}

      {/* glowing crates */}
      {crates.map((c, i) => (
        <Crate key={i} {...c} matRef={regGlow(i)} />
      ))}
    </group>
  );
}
