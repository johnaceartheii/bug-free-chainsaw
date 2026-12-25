# MANIFOLD VOXEL

A non-Euclidean voxel sandbox **in space**. Minecraft-style block breaking and building, first-person exploration, and a galaxy where geometry cannot be trusted.

*Nothing here is the size it looks.*

## Quickstart

Requires Node.js 18+.

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually http://localhost:5173).

## Controls

| Input | Action |
| --- | --- |
| `WASD` | Move |
| Mouse | Look |
| `Space` | Jump |
| `Shift` | Sprint |
| Left click | Break block |
| Right click | Place block |
| `1`–`8` / mouse wheel | Select block |
| `Esc` | Release cursor |

## Project structure

```
index.html          entry page + HUD markup
src/
  main.js           renderer, scene, lighting, game loop
  blocks.js         block registry + procedural texture atlas
  voxel/
    world.js        block storage, terrain & tree generation
    chunk.js        chunk meshing with face culling
  player/
    controls.js     first-person movement, collision, mining/placing
  ui/
    hud.js          hotbar and messages
```

## Roadmap (sequential PRs)

1. **This PR** — Vite + Three.js framework, voxel world, mining/placing on foot
2. Space — board a ship, fly between voxel planets orbiting a sun
3. Non-Euclidean geometry — loop worlds (walk off the edge, reappear opposite), fold portals, space wormholes
