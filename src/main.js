import * as THREE from 'three';
import { makeAtlas } from './blocks.js';
import { VoxelWorld } from './voxel/world.js';
import { ChunkManager } from './voxel/chunk.js';
import { PlayerController } from './player/controls.js';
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

const overlay = document.getElementById('overlay');
document.getElementById('play-btn').addEventListener('click', () => {
  overlay.classList.add('hidden');
  player.controls.lock();
});
player.controls.addEventListener('unlock', () => {
  if (!overlay.classList.contains('hidden')) return;
  overlay.classList.remove('hidden');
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
  if (player.controls.isLocked) player.update(dt);
  renderer.render(scene, camera);
}
animate();
