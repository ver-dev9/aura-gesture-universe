# AURA Mk II — The Gesture-Controlled Holographic Universe

[Live Demo](https://aura-gesture-universe.vercel.app/)

AURA is a J.A.R.V.I.S.-style holographic interface: an 18,000-particle universe you command with your bare hands through your webcam. Hand tracking runs fully on-device with MediaPipe; rendering is Three.js with bloom.

## Gesture protocols

| Gesture | Pose | Effect |
| --- | --- | --- |
| ✊ Closed fist | Curl every finger | Forge the **Quantum Heart** (red/gold, beating) |
| ✋ Open palm | All five fingers spread | Shatter into a **Starfield** (bigger blast right after a fist) |
| 🤏 Pinch | Thumb tip on index tip | Collapse into a **Singularity** with accretion disk |
| 🤏 → ✋ Pinch → release | Hold pinch, then open | Trigger the **Big Bang** (shockwave + bipolar jets) |
| ☝️ Point | Index finger only | Energy beam — particles swirl around your fingertip |
| ✌️ Peace (hold 0.6s) | Index + middle | Cycle formation: Neural Core → Galaxy → DNA Helix → Ringed Planet → Arc Reactor |
| 👍 Thumbs up | Thumb up, fist closed | **Arc Reactor** online |
| 🤘 Repulsor | Index + pinky | Fire repulsor blasts at your fingertip |
| 🙌 Two hands | Move apart / together | Zoom the whole field |
| Move hand | anywhere | The universe follows and orbits with your palm |

No webcam? Use **Mouse Mode**: move the mouse, hold keys `1`–`7` for the gestures. `H` toggles the guide, `F` fullscreen.

## HUD
Glowing 21-point hand skeleton, fingertip reticles, rotating palm targeting rings, live gesture call-outs, system telemetry, event log, optical feed, synthesized sound effects, screenshot capture.

## Stack
React 18 + TypeScript + Vite · Three.js (custom point shader, UnrealBloom) · MediaPipe Tasks Vision (GPU with CPU fallback) · Web Audio.

```bash
npm install
npm run dev
```

Camera is requested only after you click **Initialize Systems**; no video leaves your browser.
