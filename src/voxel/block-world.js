import { B } from '../blocks.js';

// Shared block storage for any voxel world shape (planets, ...)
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
    return b !== B.AIR && b !== B.WATER && b !== B.LAVA;
  }
}
