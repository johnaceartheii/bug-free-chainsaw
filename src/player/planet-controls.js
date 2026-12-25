import * as THREE from 'three';
import { B, BLOCKS, HOTBAR } from '../blocks.js';
import { BlockEditor } from '../voxel/editor.js';
import { buildGeometry } from '../voxel/mesher.js';

const GRAVITY = 18;
const JUMP_VELOCITY = 6.5;
const EYE_HEIGHT = 1.62;
const BODY_RADIUS = 0.35;

// First-person controller for a spherical voxel planet.
// Gravity pulls toward world.center; the camera's horizon rotates with the surface.
export class PlanetController {
  constructor(camera, world, domElement, hud) {
    this.camera = camera;
    this.world = world;
    this.center = world.center;
    this.domElement = domElement;
    this.hud = hud;
    this.enabled = false;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.onGround = false;
    this.keys = {};
    this.selected = 0;
    this.spawned = false;

    this.hotbar = HOTBAR;
    this.group = new THREE.Group();
    this.mesh = null;

    this.editor = new BlockEditor(camera, world, () => this.group, hud, {
      getBlockId: () => this.hotbar[this.selected],
      intersectsPlayer: (x, y, z) => this.blockNearBody(x, y, z),
      onChange: () => this.rebuildMesh(),
    });

    document.addEventListener('keydown', e => {
      this.keys[e.code] = true;
      if (!this.enabled) return;
      if (e.code.startsWith('Digit')) {
        const n = e.code === 'Digit0' ? 10 : parseInt(e.code.slice(5), 10);
        if (n >= 1 && n <= this.hotbar.length) this.select(n - 1);
      }
    });
    document.addEventListener('keyup', e => { this.keys[e.code] = false; });
    document.addEventListener('mousemove', e => this.onMouseMove(e));
    document.addEventListener('wheel', e => {
      if (!this.enabled || document.pointerLockElement !== this.domElement) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      this.select((this.selected + dir + this.hotbar.length) % this.hotbar.length);
    });
    document.addEventListener('mousedown', e => {
      if (!this.enabled || document.pointerLockElement !== this.domElement) return;
      if (e.button === 0) this.editor.breakBlock();
      if (e.button === 2) this.editor.placeBlock();
    });
  }

  hotbarNames() {
    return this.hotbar.map(id => BLOCKS[id].name);
  }

  select(i) {
    this.selected = i;
    this.hud.setHotbar(this.hotbarNames(), this.selected);
  }

  setMesh(mesh) {
    this.mesh = mesh;
    this.group.add(mesh);
  }

  // Retarget the controller at a different planet (world + mesh)
  setWorld(world, mesh) {
    this.world = world;
    this.center = world.center;
    if (this.mesh !== mesh) {
      if (this.mesh) this.group.remove(this.mesh);
      this.group.add(mesh);
      this.mesh = mesh;
    }
    this.editor.world = world;
  }

  saveState() {
    return {
      pos: this.pos.clone(),
      vel: this.vel.clone(),
      up: this.up.clone(),
      quat: this.camera.quaternion.clone(),
      spawned: this.spawned,
    };
  }

  loadState(state) {
    if (!state) {
      this.spawn();
      return;
    }
    this.pos.copy(state.pos);
    this.vel.copy(state.vel);
    this.up.copy(state.up);
    this.camera.quaternion.copy(state.quat);
    this.spawned = state.spawned;
    this.syncCamera();
    this.alignToSurface();
  }

  rebuildMesh() {
    if (!this.mesh) return;
    const bounds = {
      x0: 0, x1: this.world.sx,
      y0: 0, y1: this.world.sy,
      z0: 0, z1: this.world.sz,
    };
    this.mesh.geometry.dispose();
    this.mesh.geometry = buildGeometry(this.world, bounds);
    for (const child of this.mesh.children) {
      if (child.userData.isWater && child.userData.liquidId !== undefined) {
        child.geometry.dispose();
        child.geometry = buildGeometry(this.world, bounds, child.userData.liquidId);
      }
    }
  }

  // Rotate the camera so its up vector matches the local surface normal,
  // keeping the player locked to the curved surface.
  alignToSurface() {
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const rot = new THREE.Quaternion().setFromUnitVectors(camUp, this.up);
    this.camera.quaternion.premultiply(rot);
  }

  spawn() {
    const s = this.world.getSpawn();
    this.pos.set(s.x, s.y, s.z);
    this.vel.set(0, 0, 0);
    this.up.set(0, 1, 0);
    this.camera.quaternion.setFromEuler(new THREE.Euler(0, 0, 0, 'YXZ'));
    this.spawned = true;
    this.syncCamera();
    this.alignToSurface();
  }

  syncCamera() {
    this.camera.position.copy(this.pos).addScaledVector(this.up, EYE_HEIGHT);
  }

  bodyPoints() {
    return [
      this.pos.clone().addScaledVector(this.up, 0.4),
      this.pos.clone().addScaledVector(this.up, 1.4),
    ];
  }

  sphereHitsSolid(p, r) {
    const minX = Math.floor(p.x - r), maxX = Math.floor(p.x + r);
    const minY = Math.floor(p.y - r), maxY = Math.floor(p.y + r);
    const minZ = Math.floor(p.z - r), maxZ = Math.floor(p.z + r);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          if (!this.world.isSolid(x, y, z)) continue;
          const cx = Math.max(x, Math.min(p.x, x + 1));
          const cy = Math.max(y, Math.min(p.y, y + 1));
          const cz = Math.max(z, Math.min(p.z, z + 1));
          const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz;
          if (dx * dx + dy * dy + dz * dz < r * r) return true;
        }
      }
    }
    return false;
  }

  collides() {
    for (const p of this.bodyPoints()) {
      if (this.sphereHitsSolid(p, BODY_RADIUS)) return true;
    }
    return false;
  }

  blockNearBody(x, y, z) {
    for (const p of this.bodyPoints()) {
      const cx = Math.max(x, Math.min(p.x, x + 1));
      const cy = Math.max(y, Math.min(p.y, y + 1));
      const cz = Math.max(z, Math.min(p.z, z + 1));
      const dx = p.x - cx, dy = p.y - cy, dz = p.z - cz;
      if (dx * dx + dy * dy + dz * dz < (BODY_RADIUS + 0.15) ** 2) return true;
    }
    return false;
  }

  onMouseMove(e) {
    if (!this.enabled || document.pointerLockElement !== this.domElement) return;
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const yawQ = new THREE.Quaternion().setFromAxisAngle(this.up, -e.movementX * 0.002);
    const pitchQ = new THREE.Quaternion().setFromAxisAngle(right, -e.movementY * 0.002);
    this.camera.quaternion.premultiply(yawQ);
    this.camera.quaternion.multiply(pitchQ);
  }

  update(dt) {
    if (!this.enabled) return;
    this.up.copy(this.pos).sub(this.center).normalize();
    const wasOnGround = this.onGround;
    this.onGround = false;

    const forward = this.camera.getWorldDirection(new THREE.Vector3());
    forward.addScaledVector(this.up, -forward.dot(this.up));
    if (forward.lengthSq() < 1e-8) forward.set(0, 0, -1);
    forward.normalize();
    const right = forward.clone().cross(this.up).normalize();

    const speed = this.keys.ShiftLeft ? 7 : 3.5;
    const wish = new THREE.Vector3();
    if (this.keys.KeyW) wish.add(forward);
    if (this.keys.KeyS) wish.sub(forward);
    if (this.keys.KeyD) wish.add(right);
    if (this.keys.KeyA) wish.sub(right);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed);

    let radial = this.vel.dot(this.up) - GRAVITY * dt;
    if (this.keys.Space && wasOnGround) radial = JUMP_VELOCITY;
    this.vel.copy(this.up.clone().multiplyScalar(radial).add(wish));

    const delta = this.vel.clone().multiplyScalar(dt);
    const steps = Math.max(1, Math.ceil(delta.length() / 0.15));
    for (let i = 0; i < steps; i++) {
      const step = delta.clone().multiplyScalar(1 / steps);
      const oldPos = this.pos.clone();
      this.pos.add(step);
      if (this.collides()) {
        this.pos.copy(oldPos);
        const upNow = this.pos.clone().sub(this.center).normalize();
        const r = this.vel.dot(upNow);
        if (r < 0) {
          this.vel.addScaledVector(upNow, -r);
          this.onGround = true;
        }
      }
    }

    // Rotate the camera frame with the curved surface
    const newUp = this.pos.clone().sub(this.center).normalize();
    const rot = new THREE.Quaternion().setFromUnitVectors(this.up, newUp);
    this.camera.quaternion.premultiply(rot);
    this.up.copy(newUp);
    this.syncCamera();

    if (this.pos.distanceTo(this.center) < 2) this.spawn();
  }
}
