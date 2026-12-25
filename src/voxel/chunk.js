import * as THREE from 'three';
import { B, BLOCKS, tileUV } from '../blocks.js';
import { CHUNK_SIZE } from './world.js';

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

// Opaque blocks hide neighbouring faces; air, water and glass do not.
function isOpaque(id) {
  return id !== B.AIR && id !== B.WATER && id !== B.GLASS;
}

export function buildGeometry(world, bounds, waterPass) {
  const { x0, x1, y0, y1, z0, z1 } = bounds;
  const positions = [];
  const uvs = [];
  const indices = [];
  let vi = 0;

  for (let x = x0; x < x1; x++) {
    for (let z = z0; z < z1; z++) {
      for (let y = y0; y < y1; y++) {
        const id = world.getBlock(x, y, z);
        if (waterPass ? id !== B.WATER : id === B.AIR || id === B.WATER) continue;
        const def = BLOCKS[id];

        for (const face of FACES) {
          if (y + face.dir[1] < 0) continue; // never render the bedrock floor
          const nId = world.getBlock(x + face.dir[0], y + face.dir[1], z + face.dir[2]);
          let visible;
          if (waterPass) visible = !isOpaque(nId) && nId !== B.WATER;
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

export class ChunkManager {
  constructor(world, scene, atlas) {
    this.world = world;
    this.atlas = atlas;
    this.group = new THREE.Group();
    this.chunks = new Map();
    scene.add(this.group);

    this.solidMaterial = new THREE.MeshLambertMaterial({ map: atlas });
    this.waterMaterial = new THREE.MeshLambertMaterial({
      map: atlas, transparent: true, opacity: 0.65, depthWrite: false,
    });

    const count = world.size / CHUNK_SIZE;
    for (let cx = 0; cx < count; cx++) {
      for (let cz = 0; cz < count; cz++) this.buildChunk(cx, cz);
    }
  }

  key(cx, cz) {
    return `${cx},${cz}`;
  }

  buildChunk(cx, cz) {
    const x0 = cx * CHUNK_SIZE;
    const z0 = cz * CHUNK_SIZE;
    const existing = this.chunks.get(this.key(cx, cz));
    if (existing) {
      this.group.remove(existing.solid, existing.water);
      existing.solid.geometry.dispose();
      if (existing.water) existing.water.geometry.dispose();
    }

    const bounds = { x0, x1: x0 + CHUNK_SIZE, y0: 0, y1: this.world.height, z0, z1: z0 + CHUNK_SIZE };
    const solidGeo = buildGeometry(this.world, bounds, false);
    const solid = new THREE.Mesh(solidGeo, this.solidMaterial);
    this.group.add(solid);

    const waterGeo = buildGeometry(this.world, bounds, true);
    let water = null;
    if (waterGeo.attributes.position.count > 0) {
      water = new THREE.Mesh(waterGeo, this.waterMaterial);
      water.userData.isWater = true;
      this.group.add(water);
    } else {
      waterGeo.dispose();
    }

    this.chunks.set(this.key(cx, cz), { solid, water });
  }

  rebuildAround(x, z) {
    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    const lx = x % CHUNK_SIZE;
    const lz = z % CHUNK_SIZE;
    this.buildChunk(cx, cz);
    if (lx === 0) this.buildChunk(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.buildChunk(cx + 1, cz);
    if (lz === 0) this.buildChunk(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.buildChunk(cx, cz + 1);
  }
}
