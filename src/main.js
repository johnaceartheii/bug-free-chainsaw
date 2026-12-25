import * as THREE from 'three';
import { makeAtlas } from './blocks.js';
import { VoxelWorld } from './voxel/world.js';
import { ChunkManager } from './voxel/chunk.js';
import { PlayerController } from './player/controls.js';
import { PlanetWorld, createPlanetMesh } from './planet/planet.js';
import { PlanetController } from './player/planet-controls.js';
import { HUD } from './ui/hud.js';

const container = document.getElementById('app');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a8d0);
scene.fog = new THREE.Fog(0x87a8d0, 60, 190);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 600);

const sun = new THREE.DirectionalLight(0xfff2dd, 1.6);
sun.position.set(60, 120, 40);
scene.add(sun);
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
scene.add(new THREE.HemisphereLight(0xbfd8ff, 0x4a4a3a, 0.5));

const atlas = makeAtlas();
const world = new VoxelWorld(1337);
const chunkManager = new ChunkManager(world, scene, atlas);
const hud = new HUD();
const player = new PlayerController(camera, world, chunkManager, renderer.domElement, hud);
player.setPosition(world.getSpawn());

// Voxel planet with curved gravity
const planetWorld = new PlanetWorld(24, 7);
const planetMesh = createPlanetMesh(planetWorld, atlas);
planetMesh.visible = false;
scene.add(planetMesh);
const planetPlayer = new PlanetController(camera, planetWorld, renderer.domElement, hud);
planetPlayer.setMesh(planetMesh);

let mode = 'flat';

const overlay = document.getElementById('overlay');
document.getElementById('play-btn').addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  overlay.classList.toggle('hidden', locked);
  if (mode === 'flat') player.controls.isLocked = locked;
});

function setHotbarForMode() {
  if (mode === 'flat') hud.setHotbar(player.hotbarNames(), player.selected);
  else hud.setHotbar(planetPlayer.hotbarNames(), planetPlayer.selected);
}

function togglePlanet() {
  if (mode === 'flat') {
    mode = 'planet';
    player.enabled = false;
    player.controls.disconnect();
    chunkManager.group.visible = false;
    scene.fog = null;
    planetMesh.visible = true;
    planetPlayer.enabled = true;
    if (!planetPlayer.spawned) planetPlayer.spawn();
    else planetPlayer.syncCamera();
    setHotbarForMode();
    hud.message('Voxel planet — gravity pulls toward the center. The ground curves with you. P — flat world.');
  } else {
    mode = 'flat';
    planetPlayer.enabled = false;
    planetMesh.visible = false;
    chunkManager.group.visible = true;
    scene.fog = new THREE.Fog(0x87a8d0, 60, 190);
    player.enabled = true;
    player.controls.connect();
    player.controls.isLocked = document.pointerLockElement === renderer.domElement;
    player.syncCamera();
    setHotbarForMode();
    hud.message('Back to the flat world. P — voxel planet.');
  }
}

document.addEventListener('keydown', e => {
  if (e.code === 'KeyP') togglePlanet();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const locked = document.pointerLockElement === renderer.domElement;
  if (locked) {
    if (mode === 'flat') player.update(dt);
    else planetPlayer.update(dt);
  }
  renderer.render(scene, camera);
}
animate();
