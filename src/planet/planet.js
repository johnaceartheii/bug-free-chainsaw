import * as THREE from 'three';
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { B } from '../blocks.js';
import { BlockWorld } from '../voxel/world.js';
import { buildGeometry } from '../voxel/chunk.js';

// A spherical voxel planet. Gravity pulls toward world.center.
export class PlanetWorld extends BlockWorld {
  constructor(radius = 24, seed = 7, { smooth = false } = {}) {
    const dim = radius * 2 + 6;
    super(dim, dim, dim);
    this.radius = radius;
    this.seed = seed;
    this.smooth = smooth;
    this.bedrockY = -1;
    this.center = new THREE.Vector3(dim / 2, dim / 2, dim / 2);
    this.noise = new ImprovedNoise();
    this.generate();
  }

  generate() {
    const n = this.noise;
    const s = this.seed;
    const c = this.center;
    const r = this.radius;

    for (let x = 0; x < this.sx; x++) {
      for (let y = 0; y < this.sy; y++) {
        for (let z = 0; z < this.sz; z++) {
          const dx = x + 0.5 - c.x;
          const dy = y + 0.5 - c.y;
          const dz = z + 0.5 - c.z;
          const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (d > r + 4) continue;

          const inv = d > 0 ? 1 / d : 0;
          const nx = dx * inv, ny = dy * inv, nz = dz * inv;
          const bump = this.smooth ? 0 :
            n.noise(nx * 2 + s, ny * 2, nz * 2) * 2.5 +
            n.noise(nx * 5, ny * 5 + s, nz * 5) * 1.2;
          const surface = r + bump;
          if (d > surface) continue;

          const depth = surface - d;
          let id = B.STONE;
          if (depth < 1.4) {
            const latitude = Math.abs(ny);
            if (latitude > 0.9) id = B.SAND; // polar ice caps
            else if (bump > 1.6) id = B.STONE; // mountain peaks
            else id = B.GRASS;
          } else if (depth < 3.5) {
            id = B.DIRT;
          }
          this.setBlock(x, y, z, id);
        }
      }
    }
  }

  // Spawn on the surface at the north pole, slightly above the ground
  getSpawn() {
    return {
      x: this.center.x,
      y: this.center.y + this.radius + 2,
      z: this.center.z,
    };
  }
}

export function createPlanetMesh(world, atlas) {
  const geo = buildGeometry(world, {
    x0: 0, x1: world.sx,
    y0: 0, y1: world.sy,
    z0: 0, z1: world.sz,
  }, false);
  const material = new THREE.MeshLambertMaterial({ map: atlas });
  const mesh = new THREE.Mesh(geo, material);
  mesh.userData.isPlanet = true;
  return mesh;
}
