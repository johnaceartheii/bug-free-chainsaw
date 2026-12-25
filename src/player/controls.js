import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { B, BLOCKS, HOTBAR } from '../blocks.js';

const PLAYER_HEIGHT = 1.8;
const EYE_HEIGHT = 1.62;
const PLAYER_RADIUS = 0.3;
const GRAVITY = 26;
const JUMP_VELOCITY = 8.5;
const REACH = 6;

export class PlayerController {
  constructor(camera, world, chunkManager, domElement, hud) {
    this.camera = camera;
    this.world = world;
    this.chunks = chunkManager;
    this.hud = hud;
    this.controls = new PointerLockControls(camera, domElement);
    this.pos = new THREE.Vector3();
    this.velocity = new THREE.Vector3();
    this.onGround = false;
    this.keys = {};
    this.selected = 0;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = REACH;

    this.hotbar = HOTBAR;
    this.hud.setHotbar(this.hotbar.map(id => BLOCKS[id].name), this.selected);

    document.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (e.code.startsWith('Digit')) {
        const n = parseInt(e.code.slice(5), 10);
        if (n >= 1 && n <= this.hotbar.length) this.select(n - 1);
      }
    });
    document.addEventListener('keyup', e => { this.keys[e.code] = false; });
    document.addEventListener('wheel', e => {
      if (!this.controls.isLocked) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      this.select((this.selected + dir + this.hotbar.length) % this.hotbar.length);
    });
    document.addEventListener('mousedown', e => {
      if (!this.controls.isLocked) return;
      if (e.button === 0) this.breakBlock();
      if (e.button === 2) this.placeBlock();
    });
    document.addEventListener('contextmenu', e => e.preventDefault());
  }

  select(i) {
    this.selected = i;
    this.hud.setHotbar(this.hotbar.map(id => BLOCKS[id].name), this.selected);
  }

  setPosition(p) {
    this.pos.set(p.x, p.y, p.z);
    this.velocity.set(0, 0, 0);
    this.syncCamera();
  }

  syncCamera() {
    this.camera.position.set(this.pos.x, this.pos.y + EYE_HEIGHT, this.pos.z);
  }

  collides() {
    const minX = Math.floor(this.pos.x - PLAYER_RADIUS);
    const maxX = Math.floor(this.pos.x + PLAYER_RADIUS);
    const minY = Math.floor(this.pos.y);
    const maxY = Math.floor(this.pos.y + PLAYER_HEIGHT);
    const minZ = Math.floor(this.pos.z - PLAYER_RADIUS);
    const maxZ = Math.floor(this.pos.z + PLAYER_RADIUS);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          if (this.world.isSolid(x, y, z)) return true;
        }
      }
    }
    return false;
  }

  moveAxis(axis, amount) {
    if (amount === 0) return;
    this.pos[axis] += amount;
    if (this.collides()) {
      this.pos[axis] -= amount;
      if (axis === 'y') {
        if (amount < 0) this.onGround = true;
        this.velocity.y = 0;
      }
    }
  }

  update(dt) {
    const speed = this.keys.ShiftLeft ? 9 : 4.5;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    forward.y = 0;
    forward.normalize();
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    right.y = 0;
    right.normalize();

    const wish = new THREE.Vector3();
    if (this.keys.KeyW) wish.add(forward);
    if (this.keys.KeyS) wish.sub(forward);
    if (this.keys.KeyD) wish.add(right);
    if (this.keys.KeyA) wish.sub(right);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    this.velocity.y -= GRAVITY * dt;
    if (this.keys.Space && this.onGround) {
      this.velocity.y = JUMP_VELOCITY;
      this.onGround = false;
    }

    const dx = wish.x * dt;
    const dz = wish.z * dt;
    const dy = this.velocity.y * dt;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) / 0.2));
    this.onGround = false;
    for (let i = 0; i < steps; i++) {
      this.moveAxis('x', dx / steps);
      this.moveAxis('z', dz / steps);
      this.moveAxis('y', dy / steps);
    }

    if (this.pos.y < -20) {
      const spawn = this.world.getSpawn();
      this.setPosition(spawn);
      this.hud.message('You fell out of the world. Respawned.');
    }
    this.syncCamera();
  }

  raycastBlock() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObject(this.chunks.group, true);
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
    const target = this.raycastBlock();
    if (!target) return;
    if (target.y === 0) {
      this.hud.message('Bedrock cannot be broken.');
      return;
    }
    this.world.setBlock(target.x, target.y, target.z, B.AIR);
    this.chunks.rebuildAround(target.x, target.z);
  }

  placeBlock() {
    const target = this.raycastBlock();
    if (!target) return;
    const x = target.x + target.nx;
    const y = target.y + target.ny;
    const z = target.z + target.nz;
    const existing = this.world.getBlock(x, y, z);
    if (existing !== B.AIR && existing !== B.WATER) return;

    // Don't place inside the player
    const px = Math.floor(this.pos.x - PLAYER_RADIUS) <= x && x <= Math.floor(this.pos.x + PLAYER_RADIUS);
    const py = Math.floor(this.pos.y) <= y && y <= Math.floor(this.pos.y + PLAYER_HEIGHT);
    const pz = Math.floor(this.pos.z - PLAYER_RADIUS) <= z && z <= Math.floor(this.pos.z + PLAYER_RADIUS);
    if (px && py && pz) return;

    this.world.setBlock(x, y, z, this.hotbar[this.selected]);
    this.chunks.rebuildAround(x, z);
  }
}
