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
| `WASD` | Move (walk on foot / fly in Skiff / fly in space) |
| Mouse | Look |
| `Shift` | Run / boost |
| `Space` | Jump / ascend |
| `Ctrl` / `C` | Descend |
| `F` | Toggle Skiff (Wren) |
| `T` | Pay out / reel in Tether (on worlds) |
| `Tab` | Open / close Chartbook |
| `E` | Interact / land on a planet (in space) |
| `L` | Slip lane — jump to a new star system (in space) |
| Fly above the clouds | Sky seam → enter space |
| `Esc` | Release cursor / close overlay |

## The core loop

The game **begins in orbit** of the Meridian star system, piloting the survey ship Wren. The HUD compass shows your live heading and a needle pointing north.

1. Fly to a planet in space and press **E** to land (descent seam) — you arrive **on foot**, with Wren parked beside you; press **F** to board again
2. Explore the world on foot, or board the Skiff (**F**)
3. Fly above the cloud ceiling → **sky seam** → back to space
4. Press **L** in space to take a **Slip lane** to a new star system (planets rearrange)

In space you sit in Wren's cockpit — the hull, nose, and wingtip navigation lights are visible around you.

## The four worlds

| World | Geometry | What makes it strange |
| --- | --- | --- |
| **The Loop** | Loop World | The valley repeats — walk off any edge, reappear on the opposite side. Floating islands in the sky. |
| **Tern** | Fold World | The Hollow Throat cave: two mouths, directional fold. Short one way, absurdly long the other. Ringed planet in space. |
| **Thimble** | Thimble World | Looked planet-sized from orbit (big blue sphere). On foot it's tiny — walk around it in minutes. |
| **The Datum** | Ordinary World | Flat and honest. The one place where distances still agree. No wrap, hard edges. |

## Procedural star systems

- Each system is generated from a seed: the four anchor worlds plus 2–4 **procedurally generated planets**, each landable with its own terrain, palette, and geometry type
- Planets follow **real orbital motion** around the sun, with visible orbit paths; moons orbit their planets; an asteroid belt circles the system
- **Slip lanes (L)** regenerate the whole system — new planets, new orbits, new moons

## Graphics

- Planets in space have procedurally textured surfaces (seamless noise, polar caps) and atmosphere rim glow
- Two star layers with blue/white/amber tints and a wide solar halo
- Surface worlds have drifting cloud decks, cratered terrain, and a central lake on The Loop

## Systems & tools

- **Measure or Witness** — each world has a Benchmark Stone. MEASURE makes it ordinary (wildness falls); WITNESS keeps it wild.
- **Wayfolk camps** — listen to the route song.
- **Kestrel's field notes** — 5 plaques scattered across the four worlds. Read them in order as the lore degrades into wonder.
- **The Tether** — luminous cord tracing your path, with length readout.
- **The Chartbook** (Tab) — worlds measured, places sketched, notes recovered, systems visited.
- **Day/night cycle** on every world's surface.

## Geometry types implemented

| Type | Status |
| --- | --- |
| **Loop World** | Fully implemented |
| **Fold World** | Fully implemented (directional cave fold) |
| **Thimble World** | Implemented (small world, big-from-orbit planet) |
| **Drift Archipelago** | Partial (floating islands on The Loop) |
| Ordinary / Datum | Implemented (flat Euclidean world) |
| Basin / Mirror / Hollow | Not yet (post-launch in GDD) |

## Planned for future iterations

- Gravity seams that rotate the player between floating islands
- The Plate Camera (photo mode) and Theodolite (angle-sum measurement)
- Ambient life (grazers clustering at fold mouths)
- Weather systems and more Seam types
- Procedural generation of additional worlds per system
