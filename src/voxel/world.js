import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { B } from '../blocks.js';

export const CHUNK_SIZE = 16;
export const WORLD_SIZE = 128;
export const WORLD_HEIGHT = 48;
export const SEA_LEVEL = 14;

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

// Shared block storage for any voxel world shape (flat terrain, planets, ...)
export class BlockWorld {
  constructor(sx, sy, sz) {
    this.sx = sx;
    this.sy = sy;
    this.sz = sz;
    this.blocks = new Uint8Array(sx * sy * sz);
  }

  index(x, y, z) {
    return x + z * this.sx + y * this.sx * this.sz;
  }

  inBounds(x, y, z) {
    return x >= 0 && x < this.sx && y >= 0 && y < this.sy && z >= 0 && z < this.sz;
  }

  getBlock(x, y, z) {
    if (!this.inBounds(x, y, z)) return B.AIR;
    return this.blocks[this.index(x, y, z)];
  }

  setBlock(x, y, z, id) {
    if (!this.inBounds(x, y, z)) return;
    this.blocks[this.index(x, y, z)] = id;
  }

  isSolid(x, y, z) {
    const b = this.getBlock(x, y, z);
    return b !== B.AIR && b !== B.WATER;
  }
}

export class VoxelWorld extends BlockWorld {
  constructor(seed = 1) {
    super(WORLD_SIZE, WORLD_HEIGHT, WORLD_SIZE);
    this.size = WORLD_SIZE;
    this.height = WORLD_HEIGHT;
    this.seed = seed;
    this.bedrockY = 0;
    this.heightMap = new Int16Array(this.size * this.size);
    this.noise = new ImprovedNoise();
    this.generate();
  }

  getHeight(x, z) {
    if (x < 0 || x >= this.size || z < 0 || z >= this.size) return 0;
    return this.heightMap[x + z * this.size];
  }

  generate() {
    const n = this.noise;
    const s = this.seed;
    for (let x = 0; x < this.size; x++) {
      for (let z = 0; z < this.size; z++) {
        const continental = n.noise(x * 0.012, z * 0.012, s) * 16;
        const hills = n.noise(x * 0.04, z * 0.04, s + 100) * 6;
        const detail = n.noise(x * 0.11, z * 0.11, s + 200) * 1.5;
        let h = Math.floor(SEA_LEVEL + 4 + continental + hills + detail);
        h = Math.max(2, Math.min(this.height - 12, h));
        this.heightMap[x + z * this.size] = h;

        for (let y = 0; y <= h; y++) {
          let id = B.STONE;
          if (y === h) id = h <= SEA_LEVEL + 1 ? B.SAND : B.GRASS;
          else if (y > h - 4) id = B.DIRT;
          this.setBlock(x, y, z, id);
        }
        for (let y = h + 1; y <= SEA_LEVEL; y++) this.setBlock(x, y, z, B.WATER);

        if (h > SEA_LEVEL + 2 && hash2(x, z) > 0.982 && hash2(x + 7, z + 13) > 0.5) {
          this.placeTree(x, h + 1, z);
        }
      }
    }
  }

  placeTree(x, y, z) {
    const trunk = 4 + Math.floor(hash2(x + 3, z + 7) * 3);
    for (let i = 0; i < trunk; i++) this.setBlock(x, y + i, z, B.LOG);
    const top = y + trunk;
    for (let dy = -2; dy <= 1; dy++) {
      const r = dy >= 0 ? 1 : 2;
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          if (dx === 0 && dz === 0 && dy < 1) continue;
          if (Math.abs(dx) === r && Math.abs(dz) === r && rand2(x, z, dx, dz, dy) > 0.5) continue;
          if (this.getBlock(x + dx, top + dy, z + dz) === B.AIR) {
            this.setBlock(x + dx, top + dy, z + dz, B.LEAVES);
          }
        }
      }
    }
  }

  getSpawn() {
    const cx = Math.floor(this.size / 2);
    const cz = Math.floor(this.size / 2);
    return { x: cx + 0.5, y: this.getHeight(cx, cz) + 2, z: cz + 0.5 };
  }
}

function rand2(x, z, dx, dz, dy) {
  return hash2(x + dx * 31 + dy * 17, z + dz * 47);
}
