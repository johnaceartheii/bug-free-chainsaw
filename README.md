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

## Voxel planets (curved gravity)

Press **P** to toggle a procedurally generated spherical voxel planet. Gravity pulls toward the planet's center and the camera horizon rotates with the surface — walk all the way around it. Mining and placing work on planets too.

## Project structure

```
index.html          entry page + HUD markup
src/
  main.js           renderer, scene, lighting, game loop, mode switching
  blocks.js         block registry + procedural texture atlas
  voxel/
    world.js        BlockWorld base + flat terrain & tree generation
    chunk.js        chunk meshing with face culling (arbitrary 3D bounds)
    editor.js       shared raycast break/place logic
  planet/
    planet.js       spherical voxel planet generation + meshing
  player/
    controls.js     flat first-person movement, collision, mining/placing
    planet-controls.js  spherical gravity, curved horizon, collision
  ui/
    hud.js          hotbar and messages
tests/
  smoke.js          world generation, meshing, break/place, collision
  meshing.js        face winding, culling rules, normals
  planet.js         planet generation and outward face orientation
```

Run tests: `node tests/smoke.js && node tests/meshing.js && node tests/planet.js`

## Roadmap (sequential PRs)

1. ~~Framework + voxel world on foot~~ (PR #8)
2. ~~Culling fixes~~ (PR #9)
3. **This PR** — voxel planet builder with curved gravity
4. Space — board a ship, fly between voxel planets orbiting a sun
5. Non-Euclidean geometry — loop worlds, fold portals, space wormholes
