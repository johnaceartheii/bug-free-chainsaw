import * as THREE from 'three';
import { makeAtlas } from './blocks.js';
import { PlanetController } from './player/planet-controls.js';
import { StarSystem } from './space/system.js';
import { createStarfield } from './space/stars.js';
import { createSkyDome, setSkyDomeBiome } from './space/sky.js';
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

// ---- Space: star system + ship + starfield ----
const stars = createStarfield();
scene.add(stars);
const system = new StarSystem(scene, atlas, { seed: 1 });
const ship = new ShipController(camera, renderer.domElement, hud);
scene.add(ship.group);

// ---- Atmosphere sky dome for planet surfaces ----
const skyDome = createSkyDome();
scene.add(skyDome);

// ---- Planet surface controller (retargeted per planet) ----
const planetPlayer = new PlanetController(camera, system.planets[0].world, renderer.domElement, hud);
planetPlayer.enabled = false;

// ---- Mode management: space <-> planet ----
let mode = 'space';
let currentPlanet = null;
let lastPlanet = null;
let systemCount = 1;
const savedPlanetStates = new Map();

const SPACE_BG = new THREE.Color(0x05060d);

function enterSpace(nearPlanet = null) {
  if (currentPlanet) {
    savedPlanetStates.set(currentPlanet.key, planetPlayer.saveState());
    currentPlanet.atmosphere.visible = true;
    planetPlayer.group.remove(currentPlanet.mesh);
    scene.remove(planetPlayer.group);
    system.group.add(currentPlanet.mesh);
    system.updatePlanetTransform(currentPlanet);
    if (currentPlanet.label) currentPlanet.label.visible = true;
    lastPlanet = currentPlanet;
    currentPlanet = null;
  }
  mode = 'space';
  system.setVisible(true);
  skyDome.visible = false;
  scene.background = SPACE_BG;
  scene.fog = null;
  stars.material.opacity = 1;
  sunLight.position.set(60, 120, 40);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();
  sunLight.intensity = 1.8;
  ambientLight.intensity = 0.35;
  hemiLight.intensity = 0.4;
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
    hud.message(`${system.name} (${system.star.name}) — piloting Wren. E — land. L — Slip lane.`);
  }
}

function landOn(planet) {
  mode = 'planet';
  currentPlanet = planet;
  lastPlanet = planet;
  ship.enabled = false;
  ship.group.visible = false;
  hud.prompt(null);
  // Move the planet mesh into the surface controller at local coordinates
  system.group.remove(planet.mesh);
  planetPlayer.group.add(planet.mesh);
  scene.add(planetPlayer.group);
  planet.mesh.position.set(0, 0, 0);
  planet.mesh.rotation.set(0, 0, 0);
  planet.atmosphere.visible = false; // rim glow only seen from space
  if (planet.label) planet.label.visible = false;
  system.setVisible(false);

  // Atmosphere: biome sky dome, fog and star visibility
  const atmo = planet.biome.atmosphere;
  setSkyDomeBiome(skyDome, atmo);
  skyDome.visible = true;
  scene.background = new THREE.Color(atmo.skyBottom);
  scene.fog = new THREE.Fog(atmo.fog, atmo.fogNear, atmo.fogFar);
  stars.material.opacity = atmo.stars;

  // Sunlight comes from the star's direction
  const dir = system.sunPos.clone().sub(planet.worldPos).normalize();
  sunLight.position.copy(dir.multiplyScalar(100)).add(planet.center);
  sunLight.target.position.copy(planet.center);
  sunLight.target.updateMatrixWorld();
  sunLight.intensity = 1.6;
  ambientLight.intensity = atmo.ambient;
  hemiLight.intensity = atmo.ambient * 0.6;

  planetPlayer.setWorld(planet.world, planet.mesh);
  planetPlayer.enabled = true;
  planetPlayer.loadState(savedPlanetStates.get(planet.key));
  hud.message(`${planet.name} — ${planet.biome.name}. Curved gravity. F — take off.`);
}

document.getElementById('play-btn').addEventListener('click', () => {
  renderer.domElement.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  const locked = document.pointerLockElement === renderer.domElement;
  document.getElementById('overlay').classList.toggle('hidden', locked);
});

document.addEventListener('keydown', e => {
  if (e.code === 'KeyE' && mode === 'space') {
    const planet = system.nearestPlanet(ship.pos);
    if (planet) landOn(planet);
  }
  if (e.code === 'KeyF' && mode === 'planet') {
    enterSpace(currentPlanet);
  }
  if (e.code === 'KeyL' && mode === 'space') {
    systemCount++;
    system.slip(systemCount * 7919 + 13);
    savedPlanetStates.clear();
    hud.message(`Slip lane traversed — ${system.name} (${system.star.name}), System ${systemCount}.`);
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
    else planetPlayer.update(dt);
  }

  if (mode === 'space') {
    system.update(dt);
    const near = locked ? system.nearestPlanet(ship.pos) : null;
    hud.prompt(near ? `Press <kbd>E</kbd> to land on <strong>${near.name}</strong> — ${near.biome.name}` : null);
  }

  stars.position.copy(camera.position);
  if (skyDome.visible) skyDome.position.copy(camera.position);
  renderer.render(scene, camera);
}
animate();
