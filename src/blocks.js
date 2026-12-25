import * as THREE from 'three';

export const B = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  LOG: 5,
  LEAVES: 6,
  GLASS: 7,
  BRICKS: 8,
  WATER: 9,
  PLANKS: 10,
  SNOW: 11,
  ICE: 12,
  LAVA: 13,
  OBSIDIAN: 14,
};

// Tile indices in the atlas (4x4 grid of 16px tiles)
export const TILES = {
  GRASS_TOP: 0,
  GRASS_SIDE: 1,
  DIRT: 2,
  STONE: 3,
  SAND: 4,
  LOG_SIDE: 5,
  LOG_TOP: 6,
  LEAVES: 7,
  GLASS: 8,
  BRICKS: 9,
  WATER: 10,
  PLANKS: 11,
  SNOW: 12,
  ICE: 13,
  LAVA: 14,
  OBSIDIAN: 15,
};

export const BLOCKS = {
  [B.GRASS]: { name: 'Grass', top: TILES.GRASS_TOP, side: TILES.GRASS_SIDE, bottom: TILES.DIRT, solid: true },
  [B.DIRT]: { name: 'Dirt', all: TILES.DIRT, solid: true },
  [B.STONE]: { name: 'Stone', all: TILES.STONE, solid: true },
  [B.SAND]: { name: 'Sand', all: TILES.SAND, solid: true },
  [B.LOG]: { name: 'Log', top: TILES.LOG_TOP, side: TILES.LOG_SIDE, bottom: TILES.LOG_TOP, solid: true },
  [B.LEAVES]: { name: 'Leaves', all: TILES.LEAVES, solid: true },
  [B.GLASS]: { name: 'Glass', all: TILES.GLASS, solid: true },
  [B.BRICKS]: { name: 'Bricks', all: TILES.BRICKS, solid: true },
  [B.WATER]: { name: 'Water', all: TILES.WATER, solid: false, liquid: true },
  [B.PLANKS]: { name: 'Planks', all: TILES.PLANKS, solid: true },
  [B.SNOW]: { name: 'Snow', all: TILES.SNOW, solid: true },
  [B.ICE]: { name: 'Ice', all: TILES.ICE, solid: true },
  [B.LAVA]: { name: 'Lava', all: TILES.LAVA, solid: false, liquid: true },
  [B.OBSIDIAN]: { name: 'Obsidian', all: TILES.OBSIDIAN, solid: true },
};

export const HOTBAR = [B.DIRT, B.STONE, B.SAND, B.LOG, B.LEAVES, B.GLASS, B.BRICKS, B.PLANKS, B.SNOW, B.LAVA];

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TILE_SIZE = 16;
const ATLAS_COLS = 4;

function shade(hex, amount) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

function fillNoise(ctx, ox, oy, base, variance, rand) {
  const c = new THREE.Color(base);
  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const n = c.clone();
      n.offsetHSL(0, 0, (rand() - 0.5) * variance);
      ctx.fillStyle = `#${n.getHexString()}`;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

function drawTile(ctx, index, drawFn) {
  const ox = (index % ATLAS_COLS) * TILE_SIZE;
  const oy = Math.floor(index / ATLAS_COLS) * TILE_SIZE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(ox, oy, TILE_SIZE, TILE_SIZE);
  ctx.clip();
  drawFn(ctx, ox, oy);
  ctx.restore();
}

export function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_COLS * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(42);

  drawTile(ctx, TILES.GRASS_TOP, (c, ox, oy) => fillNoise(c, ox, oy, 0x5a8a3a, 0.16, rand));
  drawTile(ctx, TILES.DIRT, (c, ox, oy) => fillNoise(c, ox, oy, 0x7a5a38, 0.14, rand));
  drawTile(ctx, TILES.GRASS_SIDE, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0x7a5a38, 0.14, rand);
    for (let x = 0; x < TILE_SIZE; x++) {
      const depth = 3 + Math.floor(rand() * 3);
      for (let y = 0; y < depth; y++) {
        const n = new THREE.Color(0x5a8a3a);
        n.offsetHSL(0, 0, (rand() - 0.5) * 0.16);
        c.fillStyle = `#${n.getHexString()}`;
        c.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  });
  drawTile(ctx, TILES.STONE, (c, ox, oy) => fillNoise(c, ox, oy, 0x8a8a8a, 0.13, rand));
  drawTile(ctx, TILES.SAND, (c, ox, oy) => fillNoise(c, ox, oy, 0xd8c890, 0.09, rand));
  drawTile(ctx, TILES.LOG_SIDE, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0x6a4a28, 0.1, rand);
    c.fillStyle = shade(0x6a4a28, -0.08);
    for (let x = 0; x < TILE_SIZE; x += 4) c.fillRect(ox + x, oy, 1, TILE_SIZE);
  });
  drawTile(ctx, TILES.LOG_TOP, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0x8a6a3a, 0.08, rand);
    c.strokeStyle = shade(0x8a6a3a, -0.12);
    c.lineWidth = 1;
    for (let r = 2; r < 8; r += 2) c.strokeRect(ox + 8 - r, oy + 8 - r, r * 2, r * 2);
  });
  drawTile(ctx, TILES.LEAVES, (c, ox, oy) => fillNoise(c, ox, oy, 0x3a6a2a, 0.22, rand));
  drawTile(ctx, TILES.GLASS, (c, ox, oy) => {
    c.fillStyle = '#cfe8f0';
    c.fillRect(ox, oy, TILE_SIZE, TILE_SIZE);
    c.strokeStyle = '#8ab8c8';
    c.lineWidth = 2;
    c.strokeRect(ox + 1, oy + 1, TILE_SIZE - 2, TILE_SIZE - 2);
    c.beginPath();
    c.moveTo(ox + 3, oy + TILE_SIZE - 3);
    c.lineTo(ox + TILE_SIZE - 3, oy + 3);
    c.stroke();
  });
  drawTile(ctx, TILES.BRICKS, (c, ox, oy) => {
    c.fillStyle = '#c8b8a8';
    c.fillRect(ox, oy, TILE_SIZE, TILE_SIZE);
    c.fillStyle = '#a04a3a';
    for (let row = 0; row < 4; row++) {
      const offset = row % 2 === 0 ? 0 : 4;
      for (let col = -1; col < 2; col++) {
        c.fillRect(ox + col * 8 + offset + 1, oy + row * 4 + 1, 6, 3);
      }
    }
  });
  drawTile(ctx, TILES.WATER, (c, ox, oy) => fillNoise(c, ox, oy, 0x3a6aa0, 0.08, rand));
  drawTile(ctx, TILES.PLANKS, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0xb08a50, 0.08, rand);
    c.fillStyle = shade(0xb08a50, -0.1);
    for (let y = 0; y < TILE_SIZE; y += 4) c.fillRect(ox, oy + y, TILE_SIZE, 1);
  });
  drawTile(ctx, TILES.SNOW, (c, ox, oy) => fillNoise(c, ox, oy, 0xf0f4f8, 0.05, rand));
  drawTile(ctx, TILES.ICE, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0x9ac8e0, 0.07, rand);
    c.strokeStyle = '#cfe8f4';
    c.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(ox + rand() * 16, oy + rand() * 16);
      c.lineTo(ox + rand() * 16, oy + rand() * 16);
      c.stroke();
    }
  });
  drawTile(ctx, TILES.LAVA, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0xd43a10, 0.2, rand);
    for (let i = 0; i < 6; i++) {
      const n = new THREE.Color(0xffb030);
      n.offsetHSL(0, 0, (rand() - 0.5) * 0.15);
      c.fillStyle = `#${n.getHexString()}`;
      c.fillRect(ox + Math.floor(rand() * 14), oy + Math.floor(rand() * 14), 2 + Math.floor(rand() * 3), 2);
    }
  });
  drawTile(ctx, TILES.OBSIDIAN, (c, ox, oy) => {
    fillNoise(c, ox, oy, 0x1a1420, 0.06, rand);
    c.fillStyle = '#3a2a4a';
    for (let i = 0; i < 4; i++) c.fillRect(ox + Math.floor(rand() * 14), oy + Math.floor(rand() * 14), 1, 3);
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

// UV rectangle for a tile in the atlas
export function tileUV(tile) {
  const tx = tile % ATLAS_COLS;
  const ty = Math.floor(tile / ATLAS_COLS);
  const u0 = tx / ATLAS_COLS;
  const u1 = (tx + 1) / ATLAS_COLS;
  const v1 = 1 - ty / ATLAS_COLS;
  const v0 = 1 - (ty + 1) / ATLAS_COLS;
  return { u0, u1, v0, v1 };
}
