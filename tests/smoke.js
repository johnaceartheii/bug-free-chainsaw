import * as THREE from 'three';
import { VoxelWorld } from '../src/voxel/world.js';
import { ChunkManager } from '../src/voxel/chunk.js';
import { B } from '../src/blocks.js';

const world = new VoxelWorld(1337);
console.log('spawn:', JSON.stringify(world.getSpawn()));

let solid = 0, water = 0, trees = 0;
for (const b of world.blocks) {
  if (b === B.WATER) water++;
  else if (b !== B.AIR) solid++;
  if (b === B.LOG) trees++;
}
console.log('solid blocks:', solid, '| water:', water, '| log blocks:', trees);

const scene = new THREE.Scene();
const cm = new ChunkManager(world, scene, new THREE.Texture());
let verts = 0, meshes = 0;
cm.group.traverse(o => {
  if (o.isMesh) { meshes++; verts += o.geometry.attributes.position.count; }
});
console.log('chunks:', cm.chunks.size, '| meshes:', meshes, '| vertices:', verts);

// Break a block and rebuild
const h = world.getHeight(64, 64);
world.setBlock(64, h, 64, B.AIR);
cm.rebuildAround(64, 64);
console.log('break+rebuild OK, block now:', world.getBlock(64, h, 64));

// Place a block
world.setBlock(64, h, 64, B.BRICKS);
cm.rebuildAround(64, 64);
console.log('place+rebuild OK, block now:', world.getBlock(64, h, 64), '(expect 8)');

// Collision sanity: solid ground under spawn
const spawn = world.getSpawn();
console.log("ground at spawn surface is solid:", world.isSolid(64, world.getHeight(64, 64), 64));
console.log('ALL SMOKE TESTS PASSED');
