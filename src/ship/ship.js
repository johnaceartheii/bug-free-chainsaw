import * as THREE from 'three';

const SPACE_RADIUS = 1100;

// Ship flight in space: full 3D movement, local-frame mouse look, cockpit view.
export class ShipController {
  constructor(camera, domElement, hud) {
    this.camera = camera;
    this.domElement = domElement;
    this.hud = hud;
    this.enabled = false;
    this.keys = {};
    this.pos = new THREE.Vector3();
    this.group = new THREE.Group();
    this.group.visible = false;
    this.buildModel();

    document.addEventListener('keydown', e => { this.keys[e.code] = true; });
    document.addEventListener('keyup', e => { this.keys[e.code] = false; });
    document.addEventListener('mousemove', e => this.onMouseMove(e));
  }

  buildModel() {
    const hullMat = new THREE.MeshStandardMaterial({ color: 0xb0a890, roughness: 0.5, metalness: 0.4 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0xd4a853, roughness: 0.5, metalness: 0.3 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x3a3a42, roughness: 0.4, metalness: 0.6 });

    const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 3.5, 4, 12), hullMat);
    hull.rotation.x = Math.PI / 2;
    this.group.add(hull);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 12), accentMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.z = -2.9;
    this.group.add(nose);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.1), hullMat);
    wing.position.set(0, -0.1, 0.7);
    this.group.add(wing);

    for (const sx of [-0.95, 0.95]) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 10), darkMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(sx, -0.05, 1.5);
      this.group.add(nacelle);
      const exhaust = new THREE.Mesh(
        new THREE.CircleGeometry(0.26, 12),
        new THREE.MeshBasicMaterial({ color: 0x6abfff, fog: false })
      );
      exhaust.position.set(sx, -0.05, 2.32);
      this.group.add(exhaust);
    }

    const navL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff4a4a, fog: false }));
    navL.position.set(-1.7, -0.05, 0.7);
    const navR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x4aff6a, fog: false }));
    navR.position.set(1.7, -0.05, 0.7);
    this.group.add(navL, navR);

    const engineLight = new THREE.PointLight(0x6abfff, 1.2, 8);
    engineLight.position.set(0, 0, 2.4);
    this.group.add(engineLight);
  }

  onMouseMove(e) {
    if (!this.enabled || document.pointerLockElement !== this.domElement) return;
    const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -e.movementX * 0.002);
    const pitchQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -e.movementY * 0.002);
    this.camera.quaternion.multiply(yawQ);
    this.camera.quaternion.multiply(pitchQ);
  }

  spawnNear(pos, lookAt) {
    this.pos.copy(pos);
    this.camera.position.copy(pos);
    this.camera.lookAt(lookAt);
  }

  update(dt) {
    if (!this.enabled) return;
    const speed = this.keys.ShiftLeft ? 120 : 40;
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);

    const wish = new THREE.Vector3();
    if (this.keys.KeyW) wish.add(forward);
    if (this.keys.KeyS) wish.sub(forward);
    if (this.keys.KeyD) wish.add(right);
    if (this.keys.KeyA) wish.sub(right);
    if (this.keys.Space) wish.add(up);
    if (this.keys.ControlLeft || this.keys.KeyC) wish.sub(up);
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(speed * dt);

    this.pos.add(wish);
    const r = this.pos.length();
    if (r > SPACE_RADIUS) this.pos.setLength(SPACE_RADIUS);

    this.camera.position.copy(this.pos);

    // Cockpit view: hull and nose visible ahead-below the camera
    this.group.position.copy(this.pos).addScaledVector(forward, 2.5).addScaledVector(up, -1.1);
    this.group.quaternion.copy(this.camera.quaternion);
  }
}
