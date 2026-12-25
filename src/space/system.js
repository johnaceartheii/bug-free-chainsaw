import * as THREE from 'three';
import { PlanetWorld, createPlanetMesh } from '../planet/planet.js';
import { makeTextSprite, makeGlowSprite } from './sprites.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PLANET_NAMES = ['Aster', 'Bront', 'Cinder', 'Drift', 'Ember', 'Flint', 'Gale', 'Haven'];

export class StarSystem {
  constructor(scene, atlas, { seed = 1, planetCount = 4, effects = true } = {}) {
    this.scene = scene;
    this.atlas = atlas;
    this.effects = effects;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.planets = [];
    this.sunPos = new THREE.Vector3(0, 0, 0);
    this.buildSun();
    this.buildPlanets(planetCount, seed);
  }

  buildSun() {
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(18, 32, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff2cc, fog: false })
    );
    this.group.add(sunMesh);
    if (this.effects) {
      this.group.add(makeGlowSprite('rgba(255, 240, 180, 0.9)', 130));
      this.group.add(makeGlowSprite('rgba(255, 220, 150, 0.35)', 280));
      const label = makeTextSprite('The Meridian Sun', '#ffe9b0');
      label.position.set(0, 32, 0);
      this.group.add(label);
    }
  }

  buildPlanets(count, seed) {
    const rand = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      const radius = 14 + Math.floor(rand() * 12);
      const world = new PlanetWorld(radius, seed * 100 + i * 17);
      const mesh = createPlanetMesh(world, this.atlas);
      mesh.material = mesh.material.clone();
      mesh.material.color.setHSL(rand(), 0.15, 0.85);
      const label = this.effects ? makeTextSprite(PLANET_NAMES[i % PLANET_NAMES.length], '#e8e0d0') : null;
      const planet = {
        key: `planet_${seed}_${i}`,
        name: PLANET_NAMES[i % PLANET_NAMES.length],
        world,
        mesh,
        label,
        radius,
        center: world.center.clone(),
        worldPos: new THREE.Vector3(),
      };
      this.assignOrbit(planet, rand);
      this.group.add(mesh);
      if (label) this.group.add(label);
      this.planets.push(planet);
      this.updatePlanetTransform(planet);
    }
  }

  assignOrbit(planet, rand) {
    planet.orbitRadius = 220 + rand() * 260;
    planet.orbitY = (rand() - 0.5) * 80;
    planet.incline = (rand() - 0.5) * 0.1;
    planet.orbitSpeed = 0.05 * (400 / planet.orbitRadius) * (0.8 + rand() * 0.4);
    planet.angle = rand() * Math.PI * 2;
  }

  orbitPosition(planet, angle) {
    return new THREE.Vector3(
      Math.cos(angle) * planet.orbitRadius,
      planet.orbitY + Math.sin(angle) * planet.orbitRadius * planet.incline,
      Math.sin(angle) * planet.orbitRadius
    );
  }

  updatePlanetTransform(planet) {
    const p = this.orbitPosition(planet, planet.angle);
    planet.worldPos.copy(p);
    // Geometry is in local planet coordinates; offset so its center sits at worldPos
    planet.mesh.position.copy(p).sub(planet.center);
    if (planet.label) {
      planet.label.position.copy(p).add(new THREE.Vector3(0, planet.radius + 12, 0));
    }
  }

  update(dt) {
    for (const planet of this.planets) {
      planet.angle += planet.orbitSpeed * dt;
      this.updatePlanetTransform(planet);
      planet.mesh.rotation.y += dt * 0.05;
    }
  }

  // Nearest planet within landing range of a space position
  nearestPlanet(pos) {
    let best = null;
    let bestDist = Infinity;
    for (const planet of this.planets) {
      const d = pos.distanceTo(planet.worldPos);
      if (d < planet.radius * 2.5 + 40 && d < bestDist) {
        best = planet;
        bestDist = d;
      }
    }
    return best;
  }

  slip(seed) {
    const rand = mulberry32(seed);
    for (const planet of this.planets) {
      this.assignOrbit(planet, rand);
      this.updatePlanetTransform(planet);
    }
  }

  setVisible(v) {
    this.group.visible = v;
  }
}
