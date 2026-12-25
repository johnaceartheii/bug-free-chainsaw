import * as THREE from 'three';
import { makeAtlas } from './blocks.js';
import { VoxelWorld } from './voxel/world.js';
import { ChunkManager } from './voxel/chunk.js';
import { PlayerController } from './player/controls.js';
import { PlanetController } from './player/planet-controls.js';
import { StarSystem } from './space/system.js';
import { createStarfield } from './space/stars.js';
import { ShipController } from './ship/ship.js';
import { HUD } from './ui/hud.js';

const container = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060d);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 4000);

const sunLight = new THREE.DirectionalLight(0xfff2dd, 1.8);
sunLight.position.set(60, 120, 40);
scene.add(sunLight);
scene.add(sunLight.target);
const ambientLight = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambientLight);
const hemiLight = new THREE.HemisphereLight(0xbfd8ff, 0x4a4a3a, 0.4);
scene.add(hemiLight);

const atlas = makeAtlas();
const hud = new HUD();

// ---- Space: star system + ship ----
const stars = createStarfield();
scene.add(stars);
const system = new StarSystem(scene, atlas, { seed: 1, planetCount: 4 });
const ship = new ShipController(camera, renderer.domElement, hud);
scene.add(ship.group);

// ---- Flat world (sandbox) ----
const world = new VoxelWorld(1337);
const chunkManager = new ChunkManager(world, scene, atlas);
const player = new PlayerController(camera, world, chunkManager, renderer.domElement, hud);
player.setPosition(world.getSpawn());
player.enabled = false;
player.controls.disconnect();
chunkManager.group.visible = false;

// ---- Planet surface controller (retargeted per planet) ----
const planetPlayer = new PlanetController(camera, system.planets[0].world, renderer.domElement, hud);
planetPlayer.enabled = false;

// ---- Mode management ----
let mode = 'space';
let currentPlanet = null;
let lastPlanet = null;
let systemCount = 1;
const savedPlanetStates = new Map();

const SPACE_BG = new THREE.Color(0x05060d);
const FLAT_BG = new THREE.Color(0x87a8d0);
const FLAT_FOG = new THREE.Fog(0x87a8d0, 60, 190);

function setSurfaceLighting(planet) {
  const dir = system.sunPos.clone().sub(planet.worldPos).normalize();
  sunLight.position.copy(dir.multiplyScalar(100)).add(planet.center);
  sunLight.target.position.copy(planet.center);
  sunLight.target.updateMatrixWorld();
  sunLight.intensity = 1.6;
  ambientLight.intensity = 0.3;
  hemiLight.intensity = 0.25;
}

function enterSpace(nearPlanet = null) {
  if (currentPlanet) {
    savedPlanetStates.set(currentPlanet.key, planetPlayer.saveState());
    planetPlayer.group.remove(currentPlanet.mesh);
    scene.remove(planetPlayer.group);
    system.group.add(currentPlanet.mesh);
    system.updatePlanetTransform(currentPlanet);
    if (currentPlanet.label) currentPlanet.label.visible = true;
    lastPlanet = currentPlanet;
    currentPlanet = null;
  }
  mode = 'space';
  chunkManager.group.visible = false;
  system.setVisible(true);
  scene.background = SPACE_BG;
  scene.fog = null;
  sunLight.position.set(60, 120, 40);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  sunLight.intensity = 1.8;
  ambientLight.intensity = 0.35;
  hemiLight.intensity = 0.4;
  player.enabled = false;
  player.controls.disconnect();
  planetPlayer.enabled = false;
  ship.enabled = true;
  ship.group.visible = true;
  hud.prompt(null);
  if (nearPlanet) {
    const p = nearPlanet.worldPos;
    const offset = new THREE.Vector3(0, nearPlanet.radius + 8, nearPlanet.radius + 26);
    ship.spawnNear(p.clone().add(offset), p);
    hud.message(`Lifted off ${nearPlanet.name}. E — land. L — Slip lane.`);
  } else {
    ship.spawnNear(new THREE.Vector3(0, 40, 160), new THREE.Vector3(0, 0, 0));
    hud.message(`System ${systemCount} — piloting Wren. Fly to a planet. E — land. L — Slip lane.`);
  }
}

function landOn(planet) {
  mode = 'planet';
  currentPlanet = planet;
  lastPlanet = planet;
  ship.enabled = false;
  ship.group.visible = false;
  hud.prompt(null);
  // Move the planet mesh into the surface controller's group at local coordinates
  system.group.remove(planet.mesh);
  planetPlayer.group.add(planet.mesh);
  scene.add(planetPlayer.group);
  planet.mesh.position.set(0, 0, 0);
  planet.mesh.rotation.set(0, 0, 0);
  if (planet.label) planet.label.visible = false;
  system.setVisible(false);
  chunkManager.group.visible = false;
  scene.background = SPACE_BG;
  scene.fog = null;
  setSurfaceLighting(planet);
  player.enabled = false;
  player.controls.disconnect();
  planetPlayer.setWorld(planet.world, planet.mesh);
  planetPlayer.enabled = true;
  planetPlayer.loadState(savedPlanetStates.get(planet.key));
  hud.message(`${planet.name} — curved gravity. F — take off. P — flat world.`);
}

function enterFlat() {
  if (currentPlanet) {
    savedPlanetStates.set(currentPlanet.key, planetPlayer.saveState());
    planetPlayer.group.remove(currentPlanet.mesh);
    scene.remove(planetPlayer.group);
    system.group.add(currentPlanet.mesh);
    system.updatePlanetTransform(currentPlanet);
    lastPlanet = currentPlanet;
    currentPlanet = null;
  }
  mode = 'flat';
  system.setVisible(false);
  planetPlayer.enabled = false;
  ship.enabled = false;
  ship.group.visible = false;
  chunkManager.group.visible = true;
  scene.background = FLAT_BG;
  scene.fog = FLAT_FOG;
  sunLight.position.set(60, 120, 40);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  sunLight.intensity = 1.6;
  ambientLight.intensity = 0.55;
  hemiLight.intensity = 0.5;
  player.enabled = true;
  player.controls.connect();
  player.controls.isLocked = document.pointerLockElement === renderer.domElement;
  player.syncCamera();
  hud.message('Flat world. P — planet. F — space.');
}

document.getElementById('play-btn').addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  document.getElementById('overlay').classList.toggle('hidden', locked);
  if (mode === 'flat') player.controls.isLocked = locked;
});

document.addEventListener('keydown', e => {
  if (e.code === 'KeyE' && mode === 'space') {
    const planet = system.nearestPlanet(ship.pos);
    if (planet) landOn(planet);
  }
  if (e.code === 'KeyF' && (mode === 'planet' || mode === 'flat')) {
    enterSpace(lastPlanet);
  }
  if (e.code === 'KeyP') {
    if (mode === 'planet') enterFlat();
    else if (mode === 'flat') landOn(lastPlanet || system.planets[0]);
  }
  if (e.code === 'KeyL' && mode === 'space') {
    systemCount++;
    system.slip(systemCount * 7919 + 13);
    hud.message(`Slip lane traversed — System ${systemCount}. New orbits unfold.`);
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

enterSpace();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const locked = document.pointerLockElement === renderer.domElement;

  if (locked) {
    if (mode === 'space') ship.update(dt);
    else if (mode === 'planet') planetPlayer.update(dt);
    else player.update(dt);
  }

  if (mode === 'space') {
    system.update(dt);
    const near = locked ? system.nearestPlanet(ship.pos) : null;
    hud.prompt(near ? `Press <kbd>E</kbd> to land on <strong>${near.name}</strong>` : null);
  }

  stars.position.copy(camera.position);
  renderer.render(scene, camera);
}
animate();
