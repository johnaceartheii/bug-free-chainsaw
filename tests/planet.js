import * as THREE from 'three';
import { PlanetWorld, createPlanetMesh } from '../src/planet/planet.js';
import { buildGeometry } from '../src/voxel/chunk.js';
import { B } from '../src/blocks.js';

let failures = 0;
function check(name, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}`);
  if (!condition) failures++;
}

const fullBounds = w => ({ x0: 0, x1: w.sx, y0: 0, y1: w.sy, z0: 0, z1: w.sz });

function triNormal(a, b, c) {
  const v1 = new THREE.Vector3().subVectors(b, a);
  const v2 = new THREE.Vector3().subVectors(c, a);
  return new THREE.Vector3().crossVectors(v1, v2).normalize();
}

// Generation
const planet = new PlanetWorld(24, 7);
const c = planet.center;
check('planet center is solid', planet.isSolid(Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)));
check('planet corner is air', planet.getBlock(0, 0, 0) === B.AIR);
check('planet has bedrockY -1 (no unbreakable layer)', planet.bedrockY === -1);

// Spawn is above solid ground: scan down from spawn for a solid block
const spawn = planet.getSpawn();
let groundFound = false;
for (let y = Math.floor(spawn.y); y > Math.floor(spawn.y) - 8; y--) {
  if (planet.isSolid(Math.floor(spawn.x), y, Math.floor(spawn.z))) { groundFound = true; break; }
}
check('spawn has solid ground below within 8 blocks', groundFound);

// Surface blocks exist at varying heights (noisy terrain)
let surfaceTypes = new Set();
for (let x = 0; x < planet.sx; x++) {
  for (let y = 0; y < planet.sy; y++) {
    for (let z = 0; z < planet.sz; z++) {
      const id = planet.getBlock(x, y, z);
      if (id === B.GRASS || id === B.SAND) surfaceTypes.add(id);
    }
  }
}
check('planet has grass and ice/sand surface blocks', surfaceTypes.has(B.GRASS) && surfaceTypes.has(B.SAND));

// Smooth planet: every exposed face must point away from the center
const smooth = new PlanetWorld(16, 3, { smooth: true });
const geo = buildGeometry(smooth, fullBounds(smooth), false);
const pos = geo.attributes.position;
let minDot = Infinity;
let faceTotal = 0;
for (let f = 0; f < pos.count / 4; f++) {
  const verts = [];
  for (let i = 0; i < 4; i++) verts.push(new THREE.Vector3().fromBufferAttribute(pos, f * 4 + i));
  const centroid = verts.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(0.25);
  const outward = centroid.clone().sub(smooth.center).normalize();
  const n = triNormal(verts[0], verts[1], verts[2]);
  faceTotal++;
  minDot = Math.min(minDot, n.dot(outward));
}
// On a smooth (star-convex) voxel sphere every exposed face must point
// away from the center: dot > 0, though stair-steps can be near tangent.
check(`smooth planet: all ${faceTotal} faces point away from center (min dot ${minDot.toFixed(3)})`, minDot > 0 && faceTotal > 0);

// Mesh creation
const mesh = createPlanetMesh(planet, new THREE.Texture());
check('planet mesh has geometry', mesh.geometry.attributes.position.count > 0);
check('planet mesh is marked', mesh.userData.isPlanet === true);

if (failures > 0) {
  console.error(`${failures} planet test(s) failed`);
  process.exit(1);
}
console.log('ALL PLANET TESTS PASSED');
