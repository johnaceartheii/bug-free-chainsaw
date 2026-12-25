import * as THREE from 'three';
import { StarSystem } from '../src/space/system.js';
import { createStarfield } from '../src/space/stars.js';

let failures = 0;
function check(name, condition) {
  console.log(`${condition ? 'PASS' : 'FAIL'}: ${name}`);
  if (!condition) failures++;
}

const scene = new THREE.Scene();
const system = new StarSystem(scene, new THREE.Texture(), { seed: 1, planetCount: 4, effects: false });

check('system has 4 planets', system.planets.length === 4);
check('each planet has a voxel world', system.planets.every(p => p.world && p.world.blocks.length > 0));
check('each planet has a mesh', system.planets.every(p => p.mesh && p.mesh.geometry.attributes.position.count > 0));
check('sun is at origin', system.sunPos.length() === 0);

// Orbits: positions are set and change over time
const before = system.planets.map(p => p.worldPos.clone());
system.update(1);
const moved = system.planets.every((p, i) => p.worldPos.distanceTo(before[i]) > 0.001);
check('planets move along their orbits', moved);

// Mesh offset places planet center at worldPos
const p0 = system.planets[0];
const meshCenter = p0.mesh.position.clone().add(p0.center);
check('planet mesh center matches worldPos', meshCenter.distanceTo(p0.worldPos) < 0.001);

// Landing detection
const near = p0.worldPos.clone().add(new THREE.Vector3(0, p0.radius + 5, 0));
check('nearestPlanet finds planet in range', system.nearestPlanet(near) === p0);
check('nearestPlanet returns null when far away', system.nearestPlanet(new THREE.Vector3(5000, 5000, 5000)) === null);

// Slip lane: orbits change
const slipBefore = system.planets.map(p => p.worldPos.clone());
system.slip(42);
const slipMoved = system.planets.some((p, i) => p.worldPos.distanceTo(slipBefore[i]) > 0.001);
check('slip lane rearranges the system', slipMoved);

// Starfield
const stars = createStarfield(100);
check('starfield has points', stars.geometry.attributes.position.count === 100);
check('starfield has colors', !!stars.geometry.attributes.color);

if (failures > 0) {
  console.error(`${failures} system test(s) failed`);
  process.exit(1);
}
console.log('ALL SYSTEM TESTS PASSED');
