# AURA Mk II — The Gesture-Controlled Holographic Universe

**[Live Demo → aura-gesture-universe.vercel.app](https://aura-gesture-universe.vercel.app)**

AURA Mk II is an Iron Man / JARVIS-style holographic interface: an 18,000-particle 3D universe you command with your bare hands. It uses Google's MediaPipe gesture-recognition AI to read your hand through the webcam and morphs the particles in real time — a neural sphere, a quantum heart, a starfield, a singularity and a Big Bang. Built with React, TypeScript, Three.js, custom WebGL shaders and MediaPipe, it runs entirely in the browser.

---

## What's new in Mk II

- **Rebuilt from scratch** with a holographic HUD: targeting reticle, live hand-skeleton overlay, telemetry bar and system log.
- **Trained gesture AI**: switched from hand-written finger rules to MediaPipe's **GestureRecognizer** model, combined with landmark geometry for pinch and fingertip-gather. Far fewer false triggers.
- **Matches the reference video**: open hand → sphere, fist → heart, open → stars, gather fingertips → singularity, fist on it → Big Bang.
- **Self-hosted AI runtime**: the MediaPipe WASM runtime and gesture model are served from the app itself — no third-party CDN at runtime, so it loads faster and works on restricted networks.
- **Cyan holographic look**: glowing neural filaments, square "data block" particles in the starfield, bloom post-processing.
- **Synthesized sound effects** (Web Audio) for every transformation, with an on/off toggle.

---

## The Sequence (as in the reference video)

| Step | Hand pose | What happens |
|------|-----------|--------------|
| 1 | ✋ **Open hand** | Neural sphere — a glowing shell with hundreds of branching filaments |
| 2 | ✊ **Make a fist** | Quantum Heart — a volumetric 3D heart with a resonant pulse |
| 3 | 🖐️ **Open your hand** | The heart shatters into a starfield |
| 4 | 🤏 **Gather all fingertips together** (or pinch thumb + index) | Everything collapses into a white-hot singularity |
| 5 | ✊ **Fist on the singularity** (or open your hand) | **BIG BANG** — a radial explosion that, if you keep the fist, condenses back into the heart |

Lower your hand for ~1.5 seconds and the universe drifts back to its home formation.

## Extra Protocols

| Gesture | Hand pose | Effect |
|---------|-----------|--------|
| ☝️ Point | Index finger up | Energy beam — particles swirl around your fingertip |
| ✌️ Peace / Victory | Index + middle, hold 0.6 s | Cycle formations: Neural Core → Spiral Galaxy → DNA Helix → Ringed Planet → Arc Reactor |
| 👍 Thumbs up | Thumb up, fist closed | Arc Reactor online |
| 🤟 Repulsor | Index + pinky up (I-love-you sign) | Arms the repulsors — particles are blasted away from your hand |
| 🙌 Two hands | Both hands in frame | Distance between hands zooms the universe |
| 🖐️ Move hand | Move across the frame | Steers and rotates the universe |

## Formations

Neural Core (sphere) · Quantum Heart · Starfield Dispersal · Singularity · Big Bang · Arc Reactor · DNA Helix · Spiral Galaxy · Ringed Planet

---

## Key Features

- **Real-time hand tracking** of up to two hands (21 landmarks each) with MediaPipe Tasks Vision, GPU delegate with automatic CPU fallback.
- **Gesture stabilizer**: temporal smoothing so a gesture must hold for a few frames before it fires — no flicker.
- **Privacy-first**: the camera is requested only after you click **Initialize Systems**. All processing happens on your device; no video leaves the browser.
- **GPU particle engine**: 18,000 particles plus ambient dust, custom GLSL shaders, spring physics morphing and Unreal bloom.
- **JARVIS HUD**: mirrored webcam feed with a cyan skeleton overlay, live telemetry (hands, formation, delegate, FPS), gesture ring and system log.
- **Controls bar**: Guide, SFX on/off, Capture (screenshot to PNG), Fullscreen.
- **Mouse mode** fallback when there's no webcam or permission is declined.

## Mouse & Keyboard

| Input | Action |
|-------|--------|
| Move mouse | Steer and rotate the universe |
| `1` | Fist (Heart / Big Bang) |
| `2` | Open palm (Sphere / Starfield) |
| `3` | Gather / pinch (Singularity) |
| `4`–`7` | Point, Peace, Thumbs up, Repulsor |
| `H` | Show / hide gesture guide |
| `F` | Fullscreen |

In mouse mode, hold a number key to hold that gesture.

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + TypeScript + Vite 5 |
| 3D engine & shaders | Three.js 0.169, custom GLSL point shaders, UnrealBloomPass |
| On-device vision AI | MediaPipe Tasks Vision 0.10.18 — GestureRecognizer (self-hosted WASM + model) |
| HUD | HTML5 Canvas 2D overlay + CSS |
| Audio | Web Audio API (synthesized SFX) |
| Hosting | Vercel |

---

## Local Installation

**Prerequisites:** Node.js 18+, npm 9+, Chrome or Edge, a webcam.

```bash
git clone https://github.com/ver-dev9/aura-gesture-universe.git
cd aura-gesture-universe
npm install
npm run dev
```

Open http://localhost:5173. (`npm run dev` and `npm run build` automatically copy the MediaPipe WASM runtime into `public/mediapipe/wasm`.)

### Production build

```bash
npm run build
npm run preview
```

---

## Project Structure

```
├── public/
│   ├── models/gesture_recognizer.task   # MediaPipe gesture model (self-hosted)
│   ├── mediapipe/wasm/                  # WASM runtime (copied at build, git-ignored)
│   └── favicon.svg
├── scripts/
│   └── copy-mediapipe.mjs               # Copies the WASM runtime into public/
├── src/
│   ├── App.tsx        # Orchestrator: boot screen, HUD, gesture → formation state machine
│   ├── gestures.ts    # Gesture classifier (AI model + landmark geometry) & stabilizer
│   ├── tracker.ts     # Webcam + MediaPipe GestureRecognizer (GPU → CPU fallback)
│   ├── universe.ts    # Three.js scene, particle shaders, physics, bloom
│   ├── shapes.ts      # 9 particle formations
│   ├── hud.ts         # Canvas hand-skeleton & reticle overlay
│   ├── sfx.ts         # Synthesized sound effects
│   ├── styles.css     # Holographic HUD styling
│   └── main.tsx       # Entry point
├── index.html
├── vercel.json        # SPA rewrites + Permissions-Policy: camera=(self)
└── vite.config.ts
```

---

## Deployment (Vercel)

- **Live:** https://aura-gesture-universe.vercel.app
- **Vercel project:** aura-gesture-universe
- **Status:** READY — AURA Mk II deployed to production on 10 December 2026.

To deploy your own copy: push to GitHub, import the repo in Vercel, and use **Framework: Vite · Build Command: `npm run build` · Output Directory: `dist`**. HTTPS is automatic, so webcam access works out of the box.

## Tips for best tracking

- Good, even lighting on your hand; avoid strong backlight.
- Keep your hand 40–80 cm from the camera with the palm facing it.
- Hold each pose for a moment — the stabilizer waits a few frames before firing.

---

## License

MIT License — see LICENSE.
