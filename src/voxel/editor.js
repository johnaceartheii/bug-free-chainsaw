import * as THREE from 'three';
import { B } from '../blocks.js';

// Shared raycast-based break/place logic for any voxel world.
export class BlockEditor {
  constructor(camera, world, getGroup, hud, opts = {}) {
    this.camera = camera;
    this.world = world;
    this.getGroup = getGroup;
    this.hud = hud;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = opts.reach ?? 6;
    this.getBlockId = opts.getBlockId || (() => B.STONE);
    this.intersectsPlayer = opts.intersectsPlayer || (() => false);
    this.onChange = opts.onChange || (() => {});
  }

  raycastBlock() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObject(this.getGroup(), true);
    for (const hit of hits) {
      if (hit.object.userData.isWater) continue;
      const normal = hit.face.normal;
      const p = hit.point.clone().sub(normal.clone().multiplyScalar(0.5));
      return {
        x: Math.floor(p.x), y: Math.floor(p.y), z: Math.floor(p.z),
        nx: normal.x, ny: normal.y, nz: normal.z,
      };
    }
    return null;
  }

  breakBlock() {
    const t = this.raycastBlock();
    if (!t) return;
    if (t.y === this.world.bedrockY) {
      this.hud.message('Bedrock cannot be broken.');
      return;
    }
    this.world.setBlock(t.x, t.y, t.z, B.AIR);
    this.onChange(t.x, t.y, t.z);
  }

  placeBlock() {
    const t = this.raycastBlock();
    if (!t) return;
    const x = t.x + t.nx;
    const y = t.y + t.ny;
    const z = t.z + t.nz;
    const existing = this.world.getBlock(x, y, z);
    if (existing !== B.AIR && existing !== B.WATER) return;
    if (this.intersectsPlayer(x, y, z)) return;
    this.world.setBlock(x, y, z, this.getBlockId());
    this.onChange(x, y, z);
  }
}
