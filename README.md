# MANIFOLD — Web Prototype

A playable web prototype of **Manifold**, the first-person exploration game about a galaxy that cannot be mapped. Built with Three.js.

*Nothing here is the size it looks.*

## Run

Open `index.html` in any modern browser. No build step, no dependencies to install — Three.js loads from CDN.

Or serve it locally:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Controls

| Input | Action |
| --- | --- |
| `WASD` | Move (walk on foot / fly in Skiff) |
| Mouse | Look |
| `Shift` | Run / boost |
| `Space` | Jump / ascend |
| `Ctrl` / `C` | Descend (in Skiff) |
| `F` | Toggle Skiff (Wren) |
| `T` | Pay out / reel in Tether |
| `Tab` | Open / close Chartbook |
| `E` | Interact |
| `Esc` | Release cursor / close overlay |

## What's implemented

### Core Exploration
- **First-person walking** on procedural terrain with painterly vertex-colored landscapes
- **The Loop World mechanic** — walk off any edge of the valley and you reappear on the opposite side. 3×3 terrain grid hides the seam invisibly.
- **Day/night cycle** — 8-minute day with amber sunsets, star fields, dynamic fog and sky shader

### The Skiff (Wren)
- Press **F** to board / leave the survey skiff
- Full 3D flight: WASD for horizontal, Space/Ctrl for vertical
- Boost with Shift. Land on terrain or floating islands
- Cockpit view with engine glow

### Fold World — The Hollow Throat
- Two cave mouths at opposite corners of the valley (purple and green markers)
- Enter mouth A → exit at mouth B (the short fold, ~4 minutes)
- Enter mouth B → exit far away from A (the directional fold, the long way)
- Seam flash effect when crossing

### Measure or Witness
- **Benchmark Stone** at valley center (gold runes) — MEASURE (world becomes ordinary, wildness falls) or WITNESS (stays wild)
- **Wayfolk camp** to the northwest — listen to the route song
- Wildness meter in HUD responds to choices

### Kestrel's Field Notes
- 5 stone plaques scattered across the valley, each with a glowing rune
- Interact to read Iwan Kestrel's notes — they grow less precise and more poetic as the journey continues
- Recovered notes are recorded in the Chartbook

### The Tether
- Press **T** to pay out a luminous golden cord
- The cord trails behind you, rendering your path through the world
- Length readout shows meters paid out
- Press **T** again to reel in

### Drift Archipelago
- 4 floating islands bobbing in the sky
- Land on them with the Skiff — each has its own grassy top
- Walk off an edge and the ground drops away

### The Chartbook (Tab)
- Stats: measured worlds, witnessed worlds, wildness, notes recovered
- Places recorded (with sketch marks)
- Kestrel's recovered field notes

## Geometry types implemented

| Type | Status |
| --- | --- |
| **Loop World** | Fully implemented (wrap-around terrain) |
| **Fold World** | Fully implemented (directional cave teleport) |
| **Drift Archipelago** | Partial (floating islands, no gravity rotation yet) |
| Thimble World | Not yet |
| Steppe World | Not yet |
| Basin World | Not yet (post-launch in GDD) |
| Mirror World | Not yet (post-launch in GDD) |
| Hollow World | Not yet (post-launch in GDD) |

## Planned for future iterations

- Thimble World scale-shifting descent seam
- Gravity seams that rotate the player between islands
- The Plate Camera (photo mode)
- The Theodolite (triangle angle measurement)
- Slip lanes and star system travel
- Ambient life (grazers, skimmers)
- Weather systems
