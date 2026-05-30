// Shared world layout. The car spawn, the drivable road corridors and the
// ponds all live here so the scatter systems (grass, bushes, trees, crates)
// can keep themselves OFF the roads and OUT of the water — and so nothing ever
// spawns on top of the car at the start.

export const SPAWN = [0, 4, 14];

// Road corridors as axis-aligned rectangles in world XZ space.
export const ROADS = [
  { x0: -6, x1: 6, z0: -100, z1: 62 }, // main north–south road (runs to the bridge)
  { x0: -52, x1: 52, z0: 6, z1: 18 },  // east–west road (PROJECTS ↔ SKILLS)
];

// Ponds as circles { x, z, r }.
export const PONDS = [
  { x: 62, z: 72, r: 14 },
  { x: -58, z: -32, r: 13 },
];

export function onRoad(x, z, pad = 0) {
  return ROADS.some(
    (r) => x >= r.x0 - pad && x <= r.x1 + pad && z >= r.z0 - pad && z <= r.z1 + pad,
  );
}

export function nearSpawn(x, z, r = 12) {
  return Math.hypot(x - SPAWN[0], z - SPAWN[2]) < r;
}

export function inPond(x, z, pad = 0) {
  return PONDS.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + pad);
}

// True where decorative scatter must not be placed.
export function isBlocked(x, z, pad = 2) {
  return onRoad(x, z, pad) || nearSpawn(x, z) || inPond(x, z, pad);
}
