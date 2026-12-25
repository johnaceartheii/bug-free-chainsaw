import * as THREE from 'three';
import { B, BLOCKS, tileUV } from '../blocks.js';

const FACES = [
  {
    dir: [-1, 0, 0],
    corners: [
      { pos: [0, 1, 0], uv: [0, 1] },
      { pos: [0, 0, 0], uv: [0, 0] },
      { pos: [0, 1, 1], uv: [1, 1] },
      { pos: [0, 0, 1], uv: [1, 0] },
    ],
  },
  {
    dir: [1, 0, 0],
    corners: [
      { pos: [1, 1, 1], uv: [0, 1] },
      { pos: [1, 0, 1], uv: [0, 0] },
      { pos: [1, 1, 0], uv: [1, 1] },
      { pos: [1, 0, 0], uv: [1, 0] },
    ],
  },
  {
    dir: [0, -1, 0],
    corners: [
      { pos: [1, 0, 1], uv: [1, 0] },
      { pos: [0, 0, 1], uv: [0, 0] },
      { pos: [1, 0, 0], uv: [1, 1] },
      { pos: [0, 0, 0], uv: [0, 1] },
    ],
  },
  {
    dir: [0, 1, 0],
    corners: [
      { pos: [0, 1, 1], uv: [1, 1] },
      { pos: [1, 1, 1], uv: [0, 1] },
      { pos: [0, 1, 0], uv: [1, 0] },
      { pos: [1, 1, 0], uv: [0, 0] },
    ],
  },
  {
    dir: [0, 0, -1],
    corners: [
      { pos: [1, 0, 0], uv: [0, 0] },
      { pos: [0, 0, 0], uv: [1, 0] },
      { pos: [1, 1, 0], uv: [0, 1] },
      { pos: [0, 1, 0], uv: [1, 1] },
    ],
  },
  {
    dir: [0, 0, 1],
    corners: [
      { pos: [0, 0, 1], uv: [0, 0] },
      { pos: [1, 0, 1], uv: [1, 0] },
      { pos: [0, 1, 1], uv: [0, 1] },
      { pos: [1, 1, 1], uv: [1, 1] },
    ],
  },
];

function faceTile(blockDef, dir) {
  if (blockDef.all !== undefined) return blockDef.all;
  if (dir[1] === 1) return blockDef.top;
  if (dir[1] === -1) return blockDef.bottom;
  return blockDef.side;
}

// Opaque blocks hide neighbouring faces; air, liquids and glass do not.
export function isOpaque(id) {
  return id !== B.AIR && id !== B.WATER && id !== B.LAVA && id !== B.GLASS;
}

// Builds geometry for a 3D bounds region.
// liquidId === null -> solid pass; otherwise renders only that liquid block type.
export function buildGeometry(world, bounds, liquidId = null) {
  const { x0, x1, y0, y1, z0, z1 } = bounds;
  const positions = [];
  const uvs = [];
  const indices = [];
  let vi = 0;

  for (let x = x0; x < x1; x++) {
    for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) {
        const id = world.getBlock(x, y, z);
        if (liquidId !== null) {
          if (id !== liquidId) continue;
        } else if (id === B.AIR || id === B.WATER || id === B.LAVA) continue;
        const def = BLOCKS[id];

        for (const face of FACES) {
          if (y + face.dir[1] < 0) continue; // never render the bottom of the world
          const nId = world.getBlock(x + face.dir[0], y + face.dir[1], z + face.dir[2]);
          let visible;
          if (liquidId !== null) visible = !isOpaque(nId) && nId !== liquidId;
          else visible = !(isOpaque(id) && isOpaque(nId)) && !(id === B.GLASS && nId === B.GLASS);
          if (!visible) continue;

          const uv = tileUV(faceTile(def, face.dir));
          for (const corner of face.corners) {
            positions.push(x + corner.pos[0], y + corner.pos[1], z + corner.pos[2]);
            uvs.push(uv.u0 + corner.uv[0] * (uv.u1 - uv.u0), uv.v0 + corner.uv[1] * (uv.v1 - uv.v0));
          }
          indices.push(vi, vi + 1, vi + 2, vi + 2, vi + 1, vi + 3);
          vi += 4;
        }
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
