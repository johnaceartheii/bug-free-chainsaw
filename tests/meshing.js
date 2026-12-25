import * as THREE from 'three';
import { buildGeometry } from '../src/voxel/chunk.js';
import { B } from '../src/blocks.js';

const bounds = w => ({ x0: 0, x1: 16, y0: 0, y1: w.height, z0: 0, z1: 16 });

let failures = 0;
function check(name, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}`);
  if (!condition) failures++;
}

function makeWorld(solidFn, height = 4) {
  return { height, getBlock: solidFn };
}

function faceCount(geo) {
  return geo.attributes.position.count / 4;
}

function triNormal(a, b, c) {
  const v1 = new THREE.Vector3().subVectors(b, a);
  const v2 = new THREE.Vector3().subVectors(c, a);
  return new THREE.Vector3().crossVectors(v1, v2).normalize();
}

// 1. Single block: all 6 faces outward
const single = makeWorld((x, y, z) => (x === 0 && y === 1 && z === 0 ? B.STONE : B.AIR));
const geo1 = buildGeometry(single, bounds(single), false);
check('single block has 6 faces', faceCount(geo1) === 6);

const center = new THREE.Vector3(0.5, 1.5, 0.5);
let outward = true;
for (let f = 0; f < 6; f++) {
  const verts = [];
  for (let i = 0; i < 4; i++) {
    verts.push(new THREE.Vector3().fromBufferAttribute(geo1.attributes.position, f * 4 + i));
  }
  const centroid = verts.reduce((a, v) => a.add(v), new THREE.Vector3()).multiplyScalar(0.25);
  const expected = centroid.clone().sub(center).normalize();
  const n = triNormal(verts[0], verts[1], verts[2]);
  if (n.dot(expected) < 0.9) outward = false;
}
check('all face normals point outward (winding fixed)', outward);

// 2. Two adjacent solid blocks: shared faces culled -> 10 faces
const pair = makeWorld((x, y, z) => (y === 1 && z === 0 && (x === 0 || x === 1) ? B.STONE : B.AIR));
check('solid-solid interface culled (10 faces)', faceCount(buildGeometry(pair, bounds(pair), false)) === 10);

// 3. Stone next to glass: interface faces rendered -> 12 faces
const glassPair = makeWorld((x, y, z) => {
  if (y === 1 && z === 0 && x === 0) return B.STONE;
  if (y === 1 && z === 0 && x === 1) return B.GLASS;
  return B.AIR;
});
check('solid-glass interface renders both faces (12 faces)', faceCount(buildGeometry(glassPair, bounds(glassPair), false)) === 12);

// 4. Glass next to glass: shared face culled -> 10 faces
const glassGlass = makeWorld((x, y, z) => (y === 1 && z === 0 && (x === 0 || x === 1) ? B.GLASS : B.AIR));
check('glass-glass interface culled (10 faces)', faceCount(buildGeometry(glassGlass, bounds(glassGlass), false)) === 10);

// 5. Bedrock floor: block at y=0 has no bottom face -> 5 faces
const bedrock = makeWorld((x, y, z) => (x === 0 && y === 0 && z === 0 ? B.STONE : B.AIR), 1);
check('bedrock bottom face culled (5 faces)', faceCount(buildGeometry(bedrock, bounds(bedrock), false)) === 5);

// 6. Computed vertex normals agree with face directions
const geo6 = buildGeometry(single, bounds(single), false);
const normals = geo6.attributes.normal;
let normalsOk = true;
for (let f = 0; f < 6; f++) {
  const n = new THREE.Vector3().fromBufferAttribute(normals, f * 4);
  const centroid = new THREE.Vector3().fromBufferAttribute(geo6.attributes.position, f * 4)
    .add(new THREE.Vector3().fromBufferAttribute(geo6.attributes.position, f * 4 + 1))
    .add(new THREE.Vector3().fromBufferAttribute(geo6.attributes.position, f * 4 + 2))
    .add(new THREE.Vector3().fromBufferAttribute(geo6.attributes.position, f * 4 + 3))
    .multiplyScalar(0.25);
  const expected = centroid.sub(center).normalize();
  if (n.dot(expected) < 0.9) normalsOk = false;
}
check('computeVertexNormals yields outward normals', normalsOk);

if (failures > 0) {
  console.error(`${failures} meshing test(s) failed`);
  process.exit(1);
}
console.log('ALL MESHING TESTS PASSED');
