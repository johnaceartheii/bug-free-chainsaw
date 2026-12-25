import * as THREE from 'three';
import { PlanetWorld, createPlanetMesh } from '../planet/planet.js';
import { BIOMES, biomesForZone } from '../planet/biomes.js';
import { makeTextSprite, makeGlowSprite } from './sprites.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SYSTEM_NAMES = ['Meridian', 'Kepler', 'Vega', 'Orion', 'Lyra', 'Cygnus', 'Aquila', 'Tau Ceti'];
const PLANET_NAMES = ['Aster', 'Bront', 'Cinder', 'Drift', 'Ember', 'Flint', 'Gale', 'Haven', 'Iris', 'Juno'];
const STAR_CLASSES = [
  { name: 'Red Dwarf', color: 0xff9a5a, size: 12 },
  { name: 'Yellow Dwarf', color: 0xfff2cc, size: 18 },
  { name: 'Blue Giant', color: 0xaaccff, size: 26 },
];

export class StarSystem {
  constructor(scene, atlas, { seed = 1, effects = true } = {}) {
    this.scene = scene;
    this.atlas = atlas;
    this.effects = effects;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.planets = [];
    this.sunPos = new THREE.Vector3(0, 0, 0);
    this.generate(seed);
  }

  disposeObject(obj) {
    obj.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map && o.isSprite) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  clear() {
    for (const planet of this.planets) {
      this.group.remove(planet.mesh);
      if (planet.label) this.group.remove(planet.label);
      this.disposeObject(planet.mesh);
      if (planet.label) this.disposeObject(planet.label);
    }
    this.planets = [];
    if (this.sunGroup) {
      this.group.remove(this.sunGroup);
      this.disposeObject(this.sunGroup);
    }
    if (this.belt) {
      this.group.remove(this.belt);
      this.disposeObject(this.belt);
      this.belt = null;
    }
  }

  generate(seed) {
    this.clear();
    this.seed = seed;
    const rand = mulberry32(seed);

    // Star: spectral class and system name
    this.star = STAR_CLASSES[Math.floor(rand() * STAR_CLASSES.length)];
    this.name = SYSTEM_NAMES[Math.floor(rand() * SYSTEM_NAMES.length)];
    this.buildSun();

    // Planets: 3-6, bigger, biome assigned by temperature zone
    const count = 3 + Math.floor(rand() * 4);
    let orbitR = 150 + rand() * 40;
    for (let i = 0; i < count; i++) {
      const zone = count === 1 ? 0.5 : i / (count - 1);
      const biome = BIOMES[biomesForZone(zone, rand)];
      const radius = 18 + Math.floor(rand() * 19); // 18-36 blocks
      const world = new PlanetWorld(radius, seed * 100 + i * 17, biome);
      const mesh = createPlanetMesh(world, this.atlas);
      mesh.material = mesh.material.clone();
      mesh.material.color.setHSL(rand(), 0.1, 0.92);

      // Atmosphere rim glow, tinted by biome
      const atmosphere = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.12, 32, 16),
        new THREE.ShaderMaterial({
          uniforms: { glowColor: { value: new THREE.Color(biome.atmosphere.rim) } },
          vertexShader: `
            varying vec3 vNormal;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
          `,
          fragmentShader: `
            uniform vec3 glowColor;
            varying vec3 vNormal;
            void main() {
              float intensity = pow(0.65 - dot(vNormal, vec3(0.0, 0.0, 1.0)), 4.0);
              gl_FragColor = vec4(glowColor, 1.0) * intensity;
            }
          `,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        })
      );
      atmosphere.position.copy(world.center);
      atmosphere.raycast = () => {};
      mesh.add(atmosphere);

      const planet = {
        key: `planet_${seed}_${i}`,
        name: PLANET_NAMES[i % PLANET_NAMES.length],
        world,
        mesh,
        radius,
        center: world.center.clone(),
        biome,
        atmosphere,
        label: null,
        worldPos: new THREE.Vector3(),
      };
      if (this.effects) {
        planet.label = makeTextSprite(planet.name, '#e8e0d0');
        this.group.add(planet.label);
      }

      // Orbit: spacing prevents overlap; speed follows Kepler's third law
      planet.orbitRadius = orbitR;
      planet.orbitY = (rand() - 0.5) * 60;
      planet.incline = (rand() - 0.5) * 0.08;
      planet.orbitSpeed = 0.05 * Math.pow(200 / orbitR, 1.5);
      planet.angle = rand() * Math.PI * 2;
      orbitR += radius * 2 + 90 + rand() * 100;

      this.group.add(mesh);
      this.planets.push(planet);
      this.updatePlanetTransform(planet);
    }

    // Asteroid belt between the two innermost orbits
    if (this.planets.length > 1) {
      const beltR = (this.planets[0].orbitRadius + this.planets[1].orbitRadius) / 2;
      this.belt = new THREE.Group();
      const rockMat = new THREE.MeshStandardMaterial({ color: 0x7a7468, roughness: 1, flatShading: true });
      for (let i = 0; i < 50; i++) {
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + rand() * 2.5, 0), rockMat);
        const a = rand() * Math.PI * 2;
        const r = beltR + (rand() - 0.5) * 30;
        rock.position.set(Math.cos(a) * r, (rand() - 0.5) * 20, Math.sin(a) * r);
        rock.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
        this.belt.add(rock);
      }
      this.group.add(this.belt);
    }
  }

  buildSun() {
    this.sunGroup = new THREE.Group();
    const sunMesh = new THREE.Mesh(
      new THREE.SphereGeometry(this.star.size, 32, 16),
      new THREE.MeshBasicMaterial({ color: this.star.color, fog: false })
    );
    this.sunGroup.add(sunMesh);
    if (this.effects) {
      this.sunGroup.add(makeGlowSprite('rgba(255, 240, 180, 0.9)', this.star.size * 7));
      this.sunGroup.add(makeGlowSprite('rgba(255, 220, 150, 0.35)', this.star.size * 15));
      const label = makeTextSprite(`${this.name} — ${this.star.name}`, '#ffe9b0');
      label.position.set(0, this.star.size + 14, 0);
      this.sunGroup.add(label);
    }
    this.group.add(this.sunGroup);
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
    planet.mesh.position.copy(p).sub(planet.center);
    if (planet.label) {
      planet.label.position.copy(p).add(new THREE.Vector3(0, planet.radius + 12, 0));
    }
  }

  update(dt) {
    for (const planet of this.planets) {
      planet.angle += planet.orbitSpeed * dt;
      this.updatePlanetTransform(planet);
      // Planets do NOT spin independently: the surface keeps a fixed orientation
    }
    if (this.belt) this.belt.rotation.y += dt * 0.01;
  }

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
    this.generate(seed); // full regeneration: new star, new planets, new orbits
  }

  setVisible(v) {
    this.group.visible = v;
  }
}
