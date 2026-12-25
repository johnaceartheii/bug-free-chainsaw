import * as THREE from 'three';
import { StarSystem } from '../src/space/system.js';
import { createStarfield } from '../src/space/stars.js';

let failures = 0;
function check(name, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}`);
  if (!condition) failures++;
}

const scene = new THREE.Scene();
const system = new StarSystem(scene, new THREE.Texture(), { seed: 1, effects: false });

check('system generates 3-6 planets', system.planets.length >= 3 && system.planets.length <= 6);
check('system has a name', typeof system.name === 'string' && system.name.length > 0);
check('star has a spectral class', !!system.star && !!system.star.name && !!system.star.color);
check('each planet has a voxel world', system.planets.every(p => p.world && p.world.blocks.length > 0));
check('each planet has a mesh', system.planets.every(p => p.mesh && p.mesh.geometry.attributes.position.count > 0));
check('each planet has a biome', system.planets.every(p => !!p.biome && !!p.biome.name));
check('each planet has atmosphere settings', system.planets.every(p => !!p.biome.atmosphere));
check('planets are bigger (radius >= 18)', system.planets.every(p => p.radius >= 18));
check('each planet has an atmosphere rim mesh', system.planets.every(p => !!p.atmosphere));
check('sun is at origin', system.sunPos.length() === 0);

// Orbits: positions are set and change over time
const before = system.planets.map(p => p.worldPos.clone());
system.update(1);
const moved = system.planets.every((p, i) => p.worldPos.distanceTo(before[i]) > 0.001);
check('planets move along their orbits', moved);

// No independent surface rotation: mesh orientation stays fixed
check('planet surfaces do not rotate independently', system.planets.every(p => p.mesh.rotation.y === 0));

// Mesh offset places planet center at worldPos
const p0 = system.planets[0];
const meshCenter = p0.mesh.position.clone().add(p0.center);
check('planet mesh center matches worldPos', meshCenter.distanceTo(p0.worldPos) < 0.001);

// Orbital speeds follow Kepler: closer planets move faster angularly
const sorted = [...system.planets].sort((a, b) => a.orbitRadius - b.orbitRadius);
const keplerOk = sorted.every((p, i) => i === 0 || p.orbitSpeed <= sorted[i - 1].orbitSpeed + 1e-9);
check('inner planets orbit faster (Kepler)', keplerOk);

// Landing detection
const near = p0.worldPos.clone().add(new THREE.Vector3(0, p0.radius + 5, 0));
check('nearestPlanet finds planet in range', system.nearestPlanet(near) === p0);
check('nearestPlanet returns null when far away', system.nearestPlanet(new THREE.Vector3(5000, 5000, 5000)) === null);

// Slip lane: full regeneration with a new seed
const keysBefore = system.planets.map(p => p.key);
system.slip(42);
const keysAfter = system.planets.map(p => p.key);
check('slip lane regenerates planets', keysBefore.join() !== keysAfter.join());
check('slip lane keeps 3-6 planets', system.planets.length >= 3 && system.planets.length <= 6);

// Starfield
const stars = createStarfield(100);
check('starfield has points', stars.geometry.attributes.position.count === 100);
check('starfield has colors', !!stars.geometry.attributes.color);

if (failures > 0) {
  console.error(`${failures} system test(s) failed`);
  process.exit(1);
}
console.log('ALL SYSTEM TESTS PASSED');
