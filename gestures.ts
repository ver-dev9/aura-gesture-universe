// Gesture classification from MediaPipe's 21 hand landmarks.
export type P = { x: number; y: number; z: number };

export type Gesture =
  | 'NONE'
  | 'OPEN_PALM'
  | 'FIST'
  | 'PINCH'
  | 'POINT'
  | 'PEACE'
  | 'THUMBS_UP'
  | 'REPULSOR'; // "rock on" / I-love-you: index + pinky (+thumb)

export const GESTURE_INFO: Record<Exclude<Gesture, 'NONE'>, { label: string; hint: string; effect: string; icon: string }> = {
  OPEN_PALM: { label: 'OPEN PALM', hint: 'All five fingers spread', effect: 'Shatter into a starfield', icon: '✋' },
  FIST: { label: 'CLOSED FIST', hint: 'Curl every finger', effect: 'Forge the quantum heart', icon: '✊' },
  PINCH: { label: 'PINCH', hint: 'Thumb tip on index tip', effect: 'Collapse to a singularity', icon: '🤏' },
  POINT: { label: 'POINT', hint: 'Index finger only', effect: 'Energy beam & swirl', icon: '☝️' },
  PEACE: { label: 'PEACE', hint: 'Index + middle, hold 0.6s', effect: 'Cycle formation', icon: '✌️' },
  THUMBS_UP: { label: 'THUMBS UP', hint: 'Thumb up, fist closed', effect: 'Arc reactor online', icon: '👍' },
  REPULSOR: { label: 'REPULSOR', hint: 'Index + pinky (rock on)', effect: 'Fire repulsor blast', icon: '🤘' },
};

const d = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

export function fingerStates(lm: P[]) {
  const wrist = lm[0];
  const ext = (tip: number, pip: number, mcp: number) => {
    // A finger is extended when its tip is clearly farther from the wrist than its PIP joint,
    // and the finger is fairly straight.
    const straight = d(lm[mcp], lm[tip]) > 0.8 * (d(lm[mcp], lm[pip]) + d(lm[pip], lm[tip]));
    return d(wrist, lm[tip]) > d(wrist, lm[pip]) * 1.1 && straight;
  };
  const palm = d(lm[0], lm[9]);
  // Thumb: tip far from index MCP and from pinky MCP side
  const thumb = d(lm[4], lm[5]) > palm * 0.55 && d(lm[4], lm[17]) > palm * 0.9;
  return {
    thumb,
    index: ext(8, 6, 5),
    middle: ext(12, 10, 9),
    ring: ext(16, 14, 13),
    pinky: ext(20, 18, 17),
    palm,
  };
}

export function classify(lm: P[]): { gesture: Gesture; pinchStrength: number; openness: number } {
  const f = fingerStates(lm);
  const pinchDist = d(lm[4], lm[8]) / f.palm;
  const pinchStrength = Math.max(0, Math.min(1, 1 - (pinchDist - 0.2) / 0.6));
  const count = [f.index, f.middle, f.ring, f.pinky].filter(Boolean).length;
  const openness = (count + (f.thumb ? 1 : 0)) / 5;

  let gesture: Gesture = 'NONE';
  if (pinchDist < 0.32 && (f.middle || f.ring || f.pinky || count <= 1)) gesture = 'PINCH';
  else if (count === 4 && f.thumb) gesture = 'OPEN_PALM';
  else if (count === 4) gesture = 'OPEN_PALM';
  else if (f.index && f.pinky && !f.middle && !f.ring) gesture = 'REPULSOR';
  else if (f.index && f.middle && !f.ring && !f.pinky) gesture = 'PEACE';
  else if (f.index && !f.middle && !f.ring && !f.pinky) gesture = 'POINT';
  else if (count === 0 && f.thumb && lm[4].y < lm[5].y - f.palm * 0.3) gesture = 'THUMBS_UP';
  else if (count === 0) gesture = 'FIST';
  return { gesture, pinchStrength, openness };
}

/** Debounces raw per-frame gestures so the universe doesn't flicker. */
export class GestureStabilizer {
  private candidate: Gesture = 'NONE';
  private frames = 0;
  stable: Gesture = 'NONE';
  since = performance.now();
  constructor(private needed = 4) {}
  push(g: Gesture): boolean {
    if (g === this.candidate) this.frames++;
    else {
      this.candidate = g;
      this.frames = 1;
    }
    if (this.frames >= this.needed && this.stable !== g) {
      this.stable = g;
      this.since = performance.now();
      return true;
    }
    return false;
  }
}
