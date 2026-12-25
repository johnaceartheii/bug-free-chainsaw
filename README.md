# MANIFOLD VOXEL

A non-Euclidean voxel sandbox **in space**. Minecraft-style block breaking and building, first-person exploration, and a galaxy where geometry cannot be trusted.

*Nothing here is the size it looks.*

## The space sandbox

The game **starts in space**, piloting the survey ship Wren around a procedurally generated star system:

- A star with a spectral class (red dwarf / yellow dwarf / blue giant), glow, and a deep starfield
- **3–6 voxel planets in orbit**, each bigger (18–36 block radius) with its own **biome**: Meadow, Desert, Tundra, Volcanic, Ocean, or Rock
- Biomes bring their own blocks and skies: grass and trees, sand and dunes, snow and frozen lakes, obsidian and lava lakes, deep oceans, bare rock
- Planets have **atmospheres**: rim glow seen from space, biome-colored sky domes and fog on the surface, and star visibility matched to atmospheric density
- Orbits follow **Kepler's third law** (inner planets move faster), with an asteroid belt; surfaces never spin independently
- Fly with **WASD + Space/Ctrl**, **Shift** to boost
- Approach a planet → **E** to land with **curved gravity** — the camera rotates with the surface as you walk around it
- **F** takes off, **L** takes a **Slip lane** to a fully regenerated star system

## Controls

| Input | Action |
| --- | --- |
| `WASD` | Move / fly |
| Mouse | Look |
| `Space` | Jump / ascend |
| `Shift` | Sprint / boost |
| `Ctrl` / `C` | Descend (in ship) |
| Left click | Break block |
| Right click | Place block |
| `1`–`0` / mouse wheel | Select block |
| `E` (in space) | Land on planet |
| `F` (on surface) | Take off |
| `L` (in space) | Slip lane — new star system |
| `Esc` | Release cursor |

## Project structure

```
index.html          entry page + HUD markup
src/
  main.js           renderer, scene, lighting, mode switching (space <-> planet)
  blocks.js         block registry + procedural texture atlas
  voxel/
    block-world.js  shared block storage
    mesher.js       face-culled geometry for arbitrary 3D bounds + liquids
    editor.js       shared raycast break/place logic
  planet/
    planet.js       spherical voxel planet generation + meshing
    biomes.js       biome definitions: blocks, liquids, atmosphere
  space/
    system.js       seeded star system generation: star, planets, orbits, Slip lanes
    stars.js        deep starfield
    sky.js          biome atmosphere sky dome
    sprites.js      canvas text/glow sprites
  ship/
    ship.js         ship flight model + cockpit view
  player/
    planet-controls.js  spherical gravity, curved horizon, collision
  ui/
    hud.js          hotbar, messages, landing prompts
tests/
  meshing.js        face winding, culling rules, normals
  planet.js         biome generation, liquids, outward face orientation
  system.js         star generation, orbits, landing detection, Slip lanes
```

Run tests: `node tests/meshing.js && node tests/planet.js && node tests/system.js`

## Roadmap

1. ~~Framework + voxel world on foot~~ (PR #8)
2. ~~Culling fixes~~ (PR #9)
3. ~~Voxel planet builder with curved gravity~~ (PR #10)
4. ~~Space sandbox~~ (PR #11)
5. **This PR** — bigger biome-rich planets, atmospheres, proper star system generation, flat world removed
6. Non-Euclidean geometry — loop worlds, fold portals, space wormholes
