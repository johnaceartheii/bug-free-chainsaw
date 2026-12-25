import { B } from '../blocks.js';

// Biomes define a planet's surface blocks, liquids, trees and atmosphere.
export const BIOMES = {
  meadow: {
    name: 'Meadow',
    surface: B.GRASS,
    subsurface: B.DIRT,
    liquid: B.WATER,
    seaLevel: -0.5, // liquid fills lowlands below base radius
    trees: 0.002,
    atmosphere: {
      rim: 0x87a8d0,
      skyTop: 0x2a4a8a,
      skyBottom: 0x9ab8d8,
      fog: 0x9ab8d8,
      fogNear: 60,
      fogFar: 420,
      stars: 0.05,
      ambient: 0.55,
    },
  },
  desert: {
    name: 'Desert',
    surface: B.SAND,
    subsurface: B.SAND,
    liquid: null,
    seaLevel: 0,
    trees: 0,
    atmosphere: {
      rim: 0xd8b080,
      skyTop: 0x8a5a2a,
      skyBottom: 0xe8c890,
      fog: 0xe8c890,
      fogNear: 50,
      fogFar: 380,
      stars: 0.08,
      ambient: 0.6,
    },
  },
  tundra: {
    name: 'Tundra',
    surface: B.SNOW,
    subsurface: B.DIRT,
    liquid: B.ICE, // frozen lakes
    seaLevel: -0.5,
    trees: 0.0005,
    atmosphere: {
      rim: 0xc0d8e8,
      skyTop: 0x4a6a8a,
      skyBottom: 0xc0d8e8,
      fog: 0xc0d8e8,
      fogNear: 40,
      fogFar: 320,
      stars: 0.15,
      ambient: 0.5,
    },
  },
  volcanic: {
    name: 'Volcanic',
    surface: B.OBSIDIAN,
    subsurface: B.STONE,
    liquid: B.LAVA,
    seaLevel: -0.5,
    trees: 0,
    atmosphere: {
      rim: 0xd44a20,
      skyTop: 0x1a0a08,
      skyBottom: 0x5a2010,
      fog: 0x5a2010,
      fogNear: 30,
      fogFar: 260,
      stars: 0.25,
      ambient: 0.35,
    },
  },
  ocean: {
    name: 'Ocean',
    surface: B.SAND,
    subsurface: B.SAND,
    liquid: B.WATER,
    seaLevel: 3, // deep oceans
    trees: 0.0005,
    atmosphere: {
      rim: 0x4a7ab0,
      skyTop: 0x1a3a6a,
      skyBottom: 0x6a9ac8,
      fog: 0x6a9ac8,
      fogNear: 50,
      fogFar: 360,
      stars: 0.08,
      ambient: 0.5,
    },
  },
  rock: {
    name: 'Rock',
    surface: B.STONE,
    subsurface: B.STONE,
    liquid: null,
    seaLevel: 0,
    trees: 0,
    atmosphere: {
      rim: 0x556070,
      skyTop: 0x05060d,
      skyBottom: 0x0a0f1a,
      fog: 0x0a0f1a,
      fogNear: 80,
      fogFar: 600,
      stars: 1, // almost no atmosphere: stars visible
      ambient: 0.3,
    },
  },
};

export const BIOME_KEYS = Object.keys(BIOMES);

// Biome pools by temperature zone: 0 = hot inner planets, 1 = cold outer
export function biomesForZone(zone, rand) {
  const inner = ['volcanic', 'desert', 'rock'];
  const middle = ['meadow', 'desert', 'ocean', 'rock'];
  const outer = ['tundra', 'ocean', 'rock', 'meadow'];
  const pool = zone < 0.34 ? inner : zone < 0.67 ? middle : outer;
  return pool[Math.floor(rand() * pool.length)];
}
