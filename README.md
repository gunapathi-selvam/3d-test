# Drive Folio 🚗

A 3D interactive portfolio you can **drive around** — inspired by
[bruno-simon.com](https://bruno-simon.com). Built with **Next.js** (App Router) +
**React Three Fiber** + **drei** + **@react-three/cannon** (cannon-es physics).

![Drive into a model to read about it](https://img.shields.io/badge/three.js-R3F-orange) ![Next.js](https://img.shields.io/badge/Next.js-14-black)

## Features

- 🚙 **Drivable car** with real wheel/suspension physics (`useRaycastVehicle`)
- 🌾 **Waving grass** — ~18k instanced blades with a wind vertex shader
- 🌙 **Day / Night toggle** — `<Sky>` ↔ `<Stars>` with smoothly lerped lighting, fog & grass tint
- 🧊 **3D model sections** — each portfolio area is a free glTF model on a glowing pedestal; drive close to open its info panel
- 🎥 Smooth chase camera, soft shadows, knockable crates, ramps to jump
- 📱 On-screen touch controls on mobile

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Accelerate |
| `S` / `↓` | Reverse |
| `A` / `←` | Steer left |
| `D` / `→` | Steer right |
| `Space` | Brake |
| `R` | Reset car |

On touch devices, use the on-screen pads. Toggle day/night with the button top-right.

## Run

```powershell
npm install
npm run dev      # http://localhost:3000
```

Production:

```powershell
npm run build
npm start
```

## Project structure

```
app/
  layout.jsx        # metadata, global styles
  page.jsx          # dynamically imports the (client-only) Game
  globals.css       # all UI styling
  icon.svg          # favicon
components/
  Game.jsx          # top-level state (day/night, active panel), <Canvas>, UI
  Scene.jsx         # assembles the world inside <Physics>
  Vehicle.jsx       # the car — useRaycastVehicle + wheels
  Grass.jsx         # instanced waving-grass shader
  Ground.jsx        # ground plane + grid texture
  Scenery.jsx       # walls, ramps, dynamic crates
  Section.jsx       # one portfolio section: glTF model + label + pedestal + trigger
  Environment.jsx   # lights, Sky/Stars, day↔night lerp
  CameraRig.jsx     # smooth chase camera
  UI.jsx            # loading screen, controls hint, panel, toggles, touch pads
lib/
  sections.js       # ← EDIT THIS to change your portfolio content
  controls.js       # keyboard + touch input singleton
public/models/      # free glTF models (see Credits)
```

## Customise

Open [lib/sections.js](lib/sections.js) and edit the `SECTIONS` array — titles,
body text, links, colours, positions, and which model each section uses. Drop new
`.glb` files into `public/models/` and point a section at them. Models are
auto-scaled to a consistent height and rested on their pedestal, so you don't
need to hand-tune scale for most assets.

## Why Next.js + R3F?

The 3D experience is fully client-side (WebGL can't be server-rendered), so the
canvas is loaded via `next/dynamic` with `ssr:false`. Next.js gives you the build
pipeline, asset serving, and room to grow the surrounding site (extra pages, SEO
content, API routes) — while **React Three Fiber + drei** are what actually make
the 3D pleasant: `<Sky>`, `<Stars>`, `useGLTF`, `useAnimations`, instancing, and
clean component structure instead of one giant file.

## Credits

3D models are from the [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets):

- **Fox** — CC0 (About)
- **BrainStem** — CC BY 4.0 (Projects)
- **CesiumMan** — CC BY 4.0, © Cesium (Skills)
- **Duck** — © Sony, sample-source license (Contact)

Inspired by [Bruno Simon](https://bruno-simon.com). Built with
[three.js](https://threejs.org) · [React Three Fiber](https://docs.pmnd.rs/react-three-fiber) ·
[drei](https://github.com/pmndrs/drei) · [cannon-es](https://pmnd.rs/cannon-es/).
```
