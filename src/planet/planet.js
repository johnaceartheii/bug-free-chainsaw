import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { B } from '../blocks.js';
import { BlockWorld } from '../voxel/block-world.js';
import { buildGeometry } from '../voxel/mesher.js';

function hash3(x, y, z) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
}

// A spherical voxel planet with a biome-driven surface.
export class PlanetWorld extends BlockWorld {
  constructor(radius = 24, seed = 7, biome, { smooth = false } = {}) {
    const dim = radius * 2 + 6;
    super(dim, dim, dim);
    this.radius = radius;
    this.seed = seed;
    this.smooth = smooth;
    this.bedrockY = -1;
    this.biome = biome;
    this.atmosphere = biome.atmosphere;
    this.center = new THREE.Vector3(dim / 2, dim / 2, dim / 2);
    this.noise = new ImprovedNoise();
    this.generate();
  }

  generate() {
    const n = this.noise;
    const s = this.seed;
    const c = this.center;
    const r = this.radius;
    const biome = this.biome;
    const treeSpots = [];

    for (let x = 0; x < this.sx; x++) {
      for (let y = 0; y < this.sy; y++) {
        for (let z = 0; z < this.sz; z++) {
          const dx = x + 0.5 - c.x;
          const dy = y + 0.5 - c.y;
          const dz = z + 0.5 - c.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d > r + 5) continue;

          // Fast path: deep interior is always stone
          if (d < r - 6) {
            this.setBlock(x, y, z, B.STONE);
            continue;
          }

          const inv = d > 0 ? 1 / d : 0;
          const nx = dx * inv, ny = dy * inv, nz = dz * inv;
          const bump = this.smooth ? 0 :
            n.noise(nx * 2 + s, ny * 2, nz * 2) * 2.5 +
            n.noise(nx * 5, ny * 5 + s, nz * 5) * 1.2;
          const surface = r + bump;

          if (d > surface) {
            // Liquids fill up to the biome's sea level
            if (biome.liquid && d <= r + biome.seaLevel) {
              this.setBlock(x, y, z, biome.liquid);
            }
            continue;
          }

          const depth = surface - d;
          let id = B.STONE;
          if (depth < 1.4) {
            const latitude = Math.abs(ny);
            if (latitude > 0.92 && biome.surface === B.SNOW) id = B.ICE;
            else if (latitude > 0.92 && biome.liquid === B.WATER) id = B.SNOW;
            else if (biome.liquid === B.WATER && surface < r + biome.seaLevel + 0.5) id = B.SAND; // beaches & sea floor
            else if (bump > 2.5 && (biome.surface === B.GRASS || biome.surface === B.OBSIDIAN || biome.surface === B.SAND)) id = B.STONE; // mountains
            else id = biome.surface;

            if (id === B.GRASS && biome.trees > 0 && hash3(x, y, z) > 1 - biome.trees) {
              treeSpots.push({ x: x + 0.5, y: y + 0.5, z: z + 0.5, nx, ny, nz });
            }
          } else if (depth < 3.5) {
            id = biome.subsurface;
          }
          this.setBlock(x, y, z, id);
        }
      }
    }

    this.placeTrees(treeSpots);
  }

  placeTrees(spots) {
    const maxTrees = 60;
    const count = Math.min(spots.length, maxTrees);
    for (let i = 0; i < count; i++) {
      const spot = spots[Math.floor(hash3(i, 7, 13) * spots.length)];
      const trunk = 3 + Math.floor(hash3(spot.x, spot.y, spot.z) * 3);
      for (let t = 1; t <= trunk; t++) {
        const bx = Math.floor(spot.x + spot.nx * t);
        const by = Math.floor(spot.y + spot.ny * t);
        const bz = Math.floor(spot.z + spot.nz * t);
        if (this.getBlock(bx, by, bz) === B.AIR) this.setBlock(bx, by, bz, B.LOG);
      }
      const tx = Math.floor(spot.x + spot.nx * (trunk + 1));
      const ty = Math.floor(spot.y + spot.ny * (trunk + 1));
      const tz = Math.floor(spot.z + spot.nz * (trunk + 1));
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            if (dx === 0 && dy === 0 && dz === 0) continue;
            if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) === 3) continue;
            if (this.getBlock(tx + dx, ty + dy, tz + dz) === B.AIR) {
              this.setBlock(tx + dx, ty + dy, tz + dz, B.LEAVES);
            }
          }
        }
      }
    }
  }

  getSpawn() {
    return {
      x: this.center.x,
      y: this.center.y + this.radius + 5,
      z: this.center.z,
    };
  }
}

export function createPlanetMesh(world, atlas) {
  const bounds = {
    x0: 0, x1: world.sx,
    y0: 0, y1: world.sy,
    z0: 0, z1: world.sz,
  };
  const geo = buildGeometry(world, bounds);
  const material = new THREE.MeshLambertMaterial({ map: atlas });
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.isPlanet = true;

  // Liquid layers (oceans, lava lakes) render as child meshes
  if (world.biome && world.biome.liquid) {
    const liquidGeo = buildGeometry(world, bounds, world.biome.liquid);
    if (liquidGeo.attributes.position.count > 0) {
      const isLava = world.biome.liquid === B.LAVA;
      const liquidMat = isLava
        ? new THREE.MeshLambertMaterial({ map: atlas, emissive: 0x882200, emissiveIntensity: 0.5 })
        : new THREE.MeshLambertMaterial({ map: atlas, transparent: true, opacity: 0.65, depthWrite: false });
      const liquid = new THREE.Mesh(liquidGeo, liquidMat);
      liquid.userData.isWater = true; // not breakable / not raycast targets
      liquid.userData.liquidId = world.biome.liquid;
      mesh.add(liquid);
    } else {
      liquidGeo.dispose();
    }
  }

  return mesh;
}
