# MANIFOLD VOXEL

A non-Euclidean voxel sandbox **in space**. Minecraft-style block breaking and building, first-person exploration, and a galaxy where geometry cannot be trusted.

*Nothing here is the size it looks.*

## The space sandbox

The game **starts in space**, piloting the survey ship Wren around the Meridian star system:

- A sun with glow, a deep starfield, and **voxel planets in orbit** — each a real spherical block world you can mine and build on
- Fly with **WASD + Space/Ctrl**, **Shift** to boost
- Approach a planet → **E** to land with **curved gravity** (walk all the way around it)
- **F** on a surface to take off, **P** to toggle planet/flat world, **L** for a **Slip lane** to a new system layout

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
  space/
    system.js       star system: sun, orbiting voxel planets, Slip lanes
    stars.js        deep starfield
    sprites.js      canvas text/glow sprites
  ship/
    ship.js         ship flight model + cockpit view
  player/
    controls.js     flat first-person movement, collision, mining/placing
    planet-controls.js  spherical gravity, curved horizon, collision
  ui/
    hud.js          hotbar, messages, landing prompts
tests/
  smoke.js          world generation, meshing, break/place, collision
  meshing.js        face winding, culling rules, normals
  planet.js         planet generation and outward face orientation
  system.js         star system orbits, landing detection, Slip lanes
```

Run tests: `node tests/smoke.js && node tests/meshing.js && node tests/planet.js && node tests/system.js`

## Roadmap (sequential PRs)

1. ~~Framework + voxel world on foot~~ (PR #8)
2. ~~Culling fixes~~ (PR #9)
3. ~~Voxel planet builder with curved gravity~~ (PR #10)
4. **This PR** — space sandbox: star system, ship flight, landing on orbiting voxel planets
5. Non-Euclidean geometry — loop worlds, fold portals, space wormholes
