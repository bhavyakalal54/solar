<div align="center">

# SOLARIS 3D

**Explore Beyond Imagination.**

An interactive, cinematic 3D Solar System built with React 19, Three.js (React Three Fiber), custom GLSL shaders, Tailwind CSS v4, and an Express 5 API.

![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=000)
![Three.js](https://img.shields.io/badge/Three.js-0.182-000000?logo=threedotjs&logoColor=fff)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=fff)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=fff)
![Express](https://img.shields.io/badge/Express-5.1-000000?logo=express&logoColor=fff)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522.13-339933?logo=nodedotjs&logoColor=fff)
![Tests](https://img.shields.io/badge/Tests-55%20passing-22C55E)

[Quick Start](#quick-start) · [Features](#features) · [Controls](#controls) · [Architecture](#architecture) · [API](#api-reference) · [Deployment](#deployment)

</div>

---

## Overview

**SOLARIS 3D** puts an interactive Solar System in your browser — complete with Keplerian orbital positions (1800–2050), custom planetary shaders, tidally locked moons, guided camera tours, synthesized ambient audio, and a clean Node/Express data API with automatic offline fallback.

The simulation engine and camera director are completely decoupled from React and Three.js, keeping orbital math deterministic, testable, and fast.

## Features

- **Real-time orbital simulation** — JPL approximate Keplerian elements spanning `1800-01-01` to `2050-12-31`, with 9 selectable speed presets from **Real time** to **1 year / s**.
- **Custom GLSL shaders** —
  - **Earth:** Day/night city lights, drifting cloud shadows offset toward the Sun, ocean specular glint, limb haze, sunset terminator tint, and eclipse occlusion from up to 4 occluders.
  - **Sun, atmospheres, rings & deep space:** Dedicated vertex/fragment shaders for solar surface, atmospheric scattering, planetary rings, starfield, and nebula.
- **Cinematic camera director** — Smooth eased flights between bodies, sunlit-side framing, automatic Sun-clearance steering, non-edge-on framing for Saturn's rings, follow mode, cinematic drift, and a full 9-body guided tour.
- **Tidally locked moons & asteroid belt** — Major moons orbit their parent planet's equator (with Earth's Moon following the ecliptic) and stay tidally locked.
- **Zero-dependency Web Audio** — Ambient sound synthesized directly in the browser (no audio files required).
- **Responsive, keyboard-friendly HUD** — Planet selector, info drawer, timeline scrubber, missions & about panels, settings drawer, fullscreen, and UI-hide mode.
- **Adaptive performance** — Dynamic DPR scaling, mobile/low-memory presets (fewer stars, asteroids, and sphere segments), lazy high-resolution map loading for visited bodies, and an optional bloom toggle.
- **Offline-ready API** — Express 5 backend with strict CORS, input validation, and security headers; the frontend gracefully falls back to bundled read-only data if the API is unavailable.
- **Tested & linted** — 55 automated unit and API tests via the built-in Node test runner, plus ESLint checks.

---

## Quick Start

### Prerequisites

- **Node.js** `22.13` or newer
- A modern browser with **WebGL 2** enabled

### Run locally

```bash
npm install
npm run dev
```

Open **http://localhost:5173** in your browser. `npm run dev` starts both the Vite frontend (port `5173`) and the Express API (port `3001`) together with reload and `/api` proxying.

> **Windows PowerShell tip:** If `npm.ps1` is blocked by execution policy, use `npm.cmd` instead (e.g., `npm.cmd install`, `npm.cmd run dev`).

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite client (`5173`) and Express API (`3001`) together |
| `npm run dev:client` | Start the frontend only (falls back to bundled data without the API) |
| `npm run dev:server` | Start the Express API only with `--watch` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build with Vite (port `4173`) |
| `npm start` | Serve the API and (once built) the static site on port `3001` |
| `npm test` | Run all 55 unit and API tests (`node --test`) |
| `npm run lint` | Run ESLint across the repository |
| `npm run textures` | Optional: download 2k NASA-based maps from Solar System Scope |

---

## Controls

### Mouse & Touch

| Input | Action |
| --- | --- |
| Drag / one finger | Rotate around target |
| Scroll / pinch | Zoom in or out |
| Right-drag / two fingers | Pan camera |
| Click / tap a body | Select and fly to it |

### Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play or pause simulation |
| `0` – `8` | Jump to the Sun (`0`) or planets (`1`–`8`) |
| `←` / `→` | Previous or next celestial body |
| `Shift` + Arrows | Orbit camera |
| `+` / `−` | Zoom camera in / out |
| `[` / `]` | Decrease or increase simulation speed |
| `O` | Toggle orbit paths |
| `L` | Toggle body labels |
| `M` | Toggle moons |
| `C` | Toggle cinematic drift mode |
| `T` | Start or stop the guided tour |
| `R` | Reset camera |
| `F` | Toggle fullscreen |
| `H` | Hide or show interface |
| `Esc` | Close active panel / return to overview |

---

## Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (Vite + React 19 + R3F)"]
        UI["HUD & Layout<br/>src/components/interface, layout, ui"]
        Scene["3D Scene & Shaders<br/>src/components/scene, src/three"]
        Sim["Simulation & Camera Director<br/>src/simulation, src/utils"]
        Store["Store, Hooks & Services<br/>src/store, hooks, services"]
    end

    API["Express 5 API<br/>server/"]
    Data["JSON Catalog & Config<br/>server/data/"]

    UI --> Store
    Store --> Sim
    Scene --> Sim
    Scene --> Store
    Store -->|"/api (with bundled fallback)"| API
    API --> Data
```

### Project layout

```text
solaris-3d/
├── public/
│   └── assets/            # Textures, moon maps, planet icons, sky map, Inter fonts
├── scripts/
│   ├── dev.mjs            # Runs Vite and Express together in development
│   ├── fetch-textures.mjs # Downloads optional 2k NASA-based maps
│   └── generate_textures.py / texturegen/  # Procedural texture generator (Python)
├── server/
│   ├── app.js             # Express 5 app, security headers, CORS, static serving
│   ├── index.js           # Server entrypoint with graceful shutdown
│   ├── config/            # Environment variable loading & validation
│   ├── controllers/       # Route handlers for planets & simulation config
│   ├── data/              # planets.json & config.json
│   ├── middleware/        # Request validation & structured error handling
│   └── routes/            # /api/planets and /api config/health routes
├── src/
│   ├── components/
│   │   ├── scene/         # Sun, Planet, Moon, Rings, Atmosphere, OrbitPath, Starfield, etc.
│   │   ├── interface/     # Dock, Selector, InfoPanel, Timeline, Missions, Settings, About
│   │   ├── layout/        # Navbar, Hero, LoadingScreen
│   │   └── ui/            # Button, Drawer, GlassPanel, Toggle, Tooltip
│   ├── data/              # Scene visual specs (planets.js) & texture catalogue
│   ├── hooks/             # Catalog, simulation, selection, fullscreen, keyboard, media
│   ├── services/          # API client & Web Audio synthesizer
│   ├── simulation/        # Pure JS Simulation engine, CameraDirector & commands
│   ├── store/             # Minimal reactive store
│   ├── three/             # Custom GLSL shaders, material factories & texture store
│   └── utils/             # Orbital mechanics, camera math, layout, vector math, formatting
├── tests/                 # API, orbits, camera, data/textures & layout test suites
├── index.html
└── vite.config.js
```

> **Note:** Tailwind CSS v4 is configured directly in CSS (`@theme` in `src/index.css`) — no `tailwind.config.js` is needed. `three` is intentionally pinned to `~0.182.0` because React Three Fiber 9 still relies on `THREE.Clock`, avoiding deprecation warnings from newer Three.js releases.

---

## API Reference

All routes are served under `/api` with strict origin allowlisting and `GET`/`HEAD`/`OPTIONS` methods only.

| Endpoint | Description |
| --- | --- |
| `GET /api/health` | Service health status |
| `GET /api/planets` | All 8 planets plus the Sun (`star`). Optional filter: `?type=terrestrial\|gas-giant\|ice-giant` |
| `GET /api/planets/:id` | Single body lookup (`sun`, `mercury` … `neptune`, case-insensitive) |
| `GET /api/config` | App metadata, simulation speed presets, and supported date range |

Error responses share a consistent JSON shape:

```json
{
  "error": {
    "status": 404,
    "code": "NOT_FOUND",
    "message": "..."
  }
}
```

---

## Configuration

Copy `.env.example` to `.env` to override defaults:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | Port for the Express API (and built site under `npm start`) |
| `HOST` | `0.0.0.0` | Network interface to bind |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173` | Comma-separated allowed browser origins |
| `VITE_API_BASE_URL` | *(empty)* | Set only if the API is hosted on a different origin than the frontend |

> Never place secrets in `VITE_*` variables — Vite bundles them into client-side code.

---

## Deployment

### Option 1: Single Node server (recommended)

```bash
npm install
npm run build
npm start
```

Express automatically detects `dist/index.html`, serves static assets with caching headers, handles SPA fallback routing, and exposes `/api` on the same port (`3001` by default). Place behind HTTPS in production.

### Option 2: Static frontend + separate API

1. Run `npm run build` and deploy `dist/` to any static host.
2. If deploying the API separately, set `VITE_API_BASE_URL` before building and add the frontend origin to `CORS_ORIGINS` on the API.
3. If no API is deployed at all, the frontend continues to work using its bundled read-only data.

To host under a sub-path instead of a domain root, set `base` in `vite.config.js` and update the font URLs in `src/index.css`.

---

## Imagery & Optional HD Maps

- **Bundled maps:** Original procedural illustrations generated by `scripts/generate_textures.py` (requires Python with `numpy`, `scipy`, `numba`, and `Pillow` to regenerate). They are artistic visualizations, not spacecraft maps.
- **Optional 2k NASA-based maps:** Run `npm run textures` to download 2k maps from [Solar System Scope](https://www.solarsystemscope.com/textures/) (CC BY 4.0, based on NASA data). Run `npm run textures -- --restore` to revert. If you publish a site with these maps, include attribution to **Solar System Scope (CC BY 4.0)**.

---

## Accuracy, Scale & Credits

- **Scale:** Planet sizes, orbital distances, axial spin rates, and moon orbits are compressed for visual clarity rather than drawn to true scale.
- **Orbits:** Positions use JPL's [approximate Keplerian elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html) (valid 1800–2050) — great for visualization, not telescope pointing or navigation.
- **Planetary facts:** Sourced from the [NASA NSSDCA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/index.html) and [NASA Space Place](https://spaceplace.nasa.gov/how-many-moons/en/) (figures rounded).
- **Fonts:** Inter & Inter Display — SIL Open Font License ([`OFL.txt`](public/assets/fonts/OFL.txt)).
- **Icons:** [Lucide](https://lucide.dev) (ISC).
- **Audio:** Real-time browser synthesis via the Web Audio API.

---

## Troubleshooting

- **`Port 3001 is already in use`:** Set a different `PORT` in `.env`; Vite's dev proxy reads it automatically.
- **Black canvas:** Verify that browser hardware acceleration and **WebGL 2** are enabled.
- **Notice about bundled data:** The Express API isn't running or reachable at the configured origin.
- **Low frame rate:** Disable bloom in the in-app **Settings** panel or switch to a lower quality preset.
