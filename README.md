# AURA — The Gesture-Controlled Universe

< [Live Demo](https://aura-gesture-universe.vercel.app/) >

**AURA** is an interactive 3D particle universe that uses AI-powered hand tracking to let users control and transform cosmic formations in real time. Built with React, Three.js, WebGL shaders, and MediaPipe, it brings touch-free interaction directly to the browser.


---

## Key Features

- **Real-Time 21-Point Hand Tracking**: Tracks one or two hands directly in the browser using `@mediapipe/tasks-vision` (GPU delegate with automatic CPU fallback).
- **Privacy-First Camera Activation**: Webcam permission is requested *only* after clicking **Start Experience**. All video and audio processing stays on-device.
- **6 Volumetric 3D Particle Formations** with smooth morphing transitions:
  1. **Spiral Galaxy** — 4-arm logarithmic whirlpool with galactic core bulge and halo stars
  2. **Ringed Planet** — Atmospheric sphere with multi-band rings and orbiting moons
  3. **Double Helix (DNA)** — Twin intertwined backbones with 28 base-pair rungs
  4. **Quantum Heart** — Volumetric 3D parametric heart with resonant pulse
  5. **Cosmic Lotus (Flower)** — Golden-angle phyllotaxis core with layered 3D petals
  6. **Cosmic Explosion** — Multi-shell supernova burst with radial plasma filaments
- **7 Real-Time Gesture Controls** with temporal smoothing to eliminate jitter:
  - **Open Palm** → Outward cosmic explosion & particle expansion
  - **Closed Fist** → Gravitational compression into a compact glowing sphere
  - **Pinch** → Grab and manipulate local particle clusters in 3D space
  - **One-Finger Point** → Guide particle swirl with a glowing energy trail
  - **Two-Hand Expansion** → Scale & zoom the universe based on inter-hand distance
  - **Hand Rotation / Movement** → Orbit the 3D universe smoothly
  - **Peace / Victory Hold (0.75s)** → Morph sequentially to the next formation
- **Formation Gallery & Studio**: Live 3D preview, custom color themes & 3-stop spectrum pickers, density slider (3k–24k particles), particle size, and sensitivity calibration.
- **Audio Reactivity (Optional)**: Microphone FFT frequency analysis drives cosmic breath and particle shimmer.
- **Mouse Fallback Mode**: Full interactive mouse & keyboard control if no webcam is connected or permission is declined.
- **Screenshot Capture, Fullscreen Mode & Interactive Onboarding Tutorial**.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend Framework | React 18 + TypeScript + Vite |
| 3D Engine & Shaders | Three.js, React Three Fiber (`@react-three/fiber`), `@react-three/drei`, `@react-three/postprocessing` |
| On-Device Vision AI | MediaPipe Tasks Vision (`@mediapipe/tasks-vision`) |
| Styling & Motion | Tailwind CSS, Framer Motion, Lucide React |
| Audio Analysis | Browser Web Audio API (`AnalyserNode`) |

---

## Gesture Control Reference

| Gesture | Hand Pose | 3D Universe Effect |
| --- | --- | --- |
| **Open Palm** | All 4 fingers & thumb extended | Outward radial expansion & scatter |
| **Closed Fist** | All fingers curled into palm | Gravitational collapse into dense core |
| **Pinch** | Thumb tip & index tip touching | Grab & drag nearby particle cluster |
| **Pointing** | Index finger extended alone | Swirling cursor + glowing spark trail |
| **Two-Hand Expansion** | Both hands visible in frame | Distance controls universe zoom scale |
| **Hand Orbit** | Move palm across frame | Smooth 3D rotation with inertia |
| **Victory / Peace** | Index + middle extended (hold ~0.75s) | Switch to next 3D formation |

### Mouse & Keyboard Fallback Controls
- **Move Cursor**: Steer luminous interaction trail
- **Hold Left-Click**: Pinch-grab nearby particles
- **Right-Click Hold**: Gravitational compression
- **Scroll Wheel**: Zoom universe scale
- **Spacebar**: Trigger cosmic explosion pulse
- **Keys `1`–`6`**: Switch formations directly
- **`R`**: Reset universe orientation & calibration

---

## Local Installation & Running

### Prerequisites
- Node.js 18+ (tested with Node 26)
- npm 9+

### Setup
```bash
git clone https://github.com/ver-dev9/aura-gesture-universe.git
cd aura-gesture-universe
npm install
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge.

### Production Build
```bash
npm run build
npm run preview
```

---

## Project Structure

```text
src/
├── core/
│   ├── AudioReactiveEngine.ts    # Web Audio API FFT analyzer
│   ├── GestureRecognition.ts     # 21-landmark gesture classifier & smoothing
│   ├── HandTrackingEngine.ts     # MediaPipe HandLandmarker & webcam lifecycle
│   ├── ParticleFormations.ts     # 6 volumetric 3D mathematical formations
│   └── themes.ts                 # Color palettes, quality presets, metadata
├── components/
│   ├── ControlPanel.tsx          # Minimal HUD, telemetry, formation bar
│   ├── ExperienceCanvas.tsx      # R3F WebGL canvas, OrbitControls, Bloom
│   ├── FormationGallery.tsx      # Interactive 3D studio & palette customizer
│   ├── LandingPage.tsx           # Hero 3D backdrop, sections, CTAs
│   ├── ParticleEngine.tsx        # GPU GLSL particle simulation & trail system
│   ├── SettingsPanel.tsx         # Calibration & performance quality drawer
│   ├── TutorialOverlay.tsx       # Step-by-step interactive onboarding
│   └── WebcamPreview.tsx         # Mirrored feed + 21-point skeleton overlay
├── types/
│   └── aura.ts                   # TypeScript interfaces & state contracts
├── App.tsx                       # Root orchestrator across 3 app states
├── index.css                     # Glassmorphism & theme utilities
└── main.tsx                      # Entry point
```

---

## Deployment (Vercel)

**Vercel production deployment:** [READY — open project](https://vercel.com/ver-dev9/aura-gesture-universe)

**Live deployment:** [Open AURA](https://aura-gesture-universe.vercel.app)  
**Latest production deployment:** [View deployment](https://vercel.com/ver-dev9/aura-gesture-universe/F1rs1kwMsNvNvrajcX5XJrZ3BprG)  
**Deployment status:** `READY` (verified on 6 December 2026)  
**Vercel project:** [aura-gesture-universe](https://vercel.com/ver-dev9/aura-gesture-universe)

The latest production deployment completed successfully on Vercel. Its deployment aliases include `aura-gesture-universe.vercel.app` and `aura-gesture-universe-ver-dev9.vercel.app`. Vercel Authentication protection is enabled for Vercel-hosted deployment URLs, so visitors may need access to the project to open them.

This repository includes `vercel.json` configured for Vite static output (`dist`) with SPA rewrites and `Permissions-Policy: camera=(self), microphone=(self)`.

1. Push this repository to GitHub (`ver-dev9/aura-gesture-universe`).
2. Import the repository in [Vercel](https://vercel.com/new).
3. Framework Preset: **Vite** · Build Command: `npm run build` · Output Directory: `dist`.
4. Deploy — HTTPS is provisioned automatically so webcam access works out of the box.

## Screenshots

- **Landing Screen**: Deep cosmic hero with animated 3D spiral particles, AURA identity, and feature showcase.
- **Experience Screen**: Full-screen 3D particle universe with floating Neural Vision preview, 21-point hand skeleton overlay, FPS/particle telemetry, and minimal gesture bar.
- **Formation Gallery**: Live 3D studio for previewing all 6 formations and customizing color gradients, density, and sensitivity.

---

## License

MIT License — see [LICENSE](LICENSE).
