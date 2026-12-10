import type { P, Gesture } from './gestures';

const CONN: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20], [0, 17],
];
const TIPS = [4, 8, 12, 16, 20];

export interface HandDraw {
  lm: P[];
  gesture: Gesture;
  label: string;
  handed: string;
  pinch: number;
  hold: number; // 0..1 hold progress (peace)
}

const CYAN = '#2ff3ff';
const toXY = (p: P, w: number, h: number) => [(1 - p.x) * w, p.y * h] as const; // mirrored

export function drawHUD(ctx: CanvasRenderingContext2D, hands: HandDraw[], t: number, accent: string) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  const dpr = window.devicePixelRatio || 1;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  hands.forEach((hd) => {
    const pts = hd.lm.map((p) => toXY(p, w, h));
    const palmSize = Math.hypot(pts[0][0] - pts[9][0], pts[0][1] - pts[9][1]);
    const col = hd.gesture === 'FIST' || hd.gesture === 'THUMBS_UP' ? accent : CYAN;

    // glow skeleton
    ctx.save();
    ctx.shadowColor = col;
    ctx.shadowBlur = 18 * dpr;
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.2 * dpr;
    ctx.globalAlpha = 0.95;
    ctx.beginPath();
    CONN.forEach(([a, b]) => {
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    });
    ctx.stroke();
    // joints
    ctx.fillStyle = '#e8feff';
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], (TIPS.includes(i) ? 3.2 : 2) * dpr, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // fingertip reticles
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 1 * dpr;
    ctx.globalAlpha = 0.7;
    TIPS.forEach((i, k) => {
      const [x, y] = pts[i];
      const r = 7 * dpr;
      const a0 = t * 2 + k;
      ctx.beginPath();
      ctx.arc(x, y, r, a0, a0 + Math.PI * 0.6);
      ctx.moveTo(x + Math.cos(a0 + Math.PI) * r, y + Math.sin(a0 + Math.PI) * r);
      ctx.arc(x, y, r, a0 + Math.PI, a0 + Math.PI * 1.6);
      ctx.stroke();
    });
    ctx.restore();

    // palm targeting ring
    const cx = (pts[0][0] + pts[5][0] + pts[17][0] + pts[9][0]) / 4;
    const cy = (pts[0][1] + pts[5][1] + pts[17][1] + pts[9][1]) / 4;
    const R = palmSize * 0.75;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = col;
    ctx.shadowColor = col;
    ctx.shadowBlur = 10 * dpr;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 1.5 * dpr;
    for (let s = 0; s < 3; s++) {
      const a = t * 1.5 + (s * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, R, a, a + 1.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.4;
    ctx.setLineDash([3 * dpr, 6 * dpr]);
    ctx.beginPath();
    ctx.arc(0, 0, R * 1.25, -t, -t + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // crosshair ticks
    ctx.globalAlpha = 0.7;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + t * 0.3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85);
      ctx.lineTo(Math.cos(a) * R * 1.05, Math.sin(a) * R * 1.05);
      ctx.stroke();
    }
    // hold progress (peace)
    if (hd.hold > 0) {
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4 * dpr;
      ctx.strokeStyle = '#ffd36b';
      ctx.shadowColor = '#ffd36b';
      ctx.beginPath();
      ctx.arc(0, 0, R * 1.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hd.hold);
      ctx.stroke();
    }
    ctx.restore();

    // label callout
    ctx.save();
    const lx = cx + R * 1.6, ly = cy - R * 1.3;
    ctx.strokeStyle = col;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1 * dpr;
    ctx.beginPath();
    ctx.moveTo(cx + R * 0.9, cy - R * 0.7);
    ctx.lineTo(lx - 10 * dpr, ly);
    ctx.lineTo(lx + 150 * dpr, ly);
    ctx.stroke();
    ctx.fillStyle = col;
    ctx.font = `600 ${12 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText(`${hd.handed.toUpperCase()} // ${hd.label}`, lx, ly - 6 * dpr);
    ctx.globalAlpha = 0.6;
    ctx.font = `${10 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText(`PINCH ${(hd.pinch * 100).toFixed(0).padStart(3, '0')}%  X${hd.lm[9].x.toFixed(2)} Y${hd.lm[9].y.toFixed(2)}`, lx, ly + 14 * dpr);
    ctx.restore();

    // energy beam from index tip
    if (hd.gesture === 'POINT' || hd.gesture === 'REPULSOR') {
      const [x, y] = pts[8];
      const [bx, by] = pts[6];
      const dx = x - bx, dy = y - by;
      const L = Math.hypot(dx, dy) || 1;
      ctx.save();
      ctx.strokeStyle = hd.gesture === 'REPULSOR' ? '#ffe4a8' : CYAN;
      ctx.shadowColor = ctx.strokeStyle as string;
      ctx.shadowBlur = 25 * dpr;
      ctx.lineWidth = (2 + Math.sin(t * 30)) * dpr;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (dx / L) * 90 * dpr, y + (dy / L) * 90 * dpr);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, (6 + Math.sin(t * 20) * 2) * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
  });

  // two-hand link
  if (hands.length === 2) {
    const a = toXY(hands[0].lm[9], w, h), b = toXY(hands[1].lm[9], w, h);
    ctx.save();
    ctx.strokeStyle = CYAN;
    ctx.globalAlpha = 0.5;
    ctx.setLineDash([8 * dpr, 6 * dpr]);
    ctx.lineDashOffset = -t * 40;
    ctx.lineWidth = 1.2 * dpr;
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
    ctx.setLineDash([]);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dist = Math.hypot(hands[0].lm[9].x - hands[1].lm[9].x, hands[0].lm[9].y - hands[1].lm[9].y);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = CYAN;
    ctx.font = `600 ${11 * dpr}px "JetBrains Mono", monospace`;
    ctx.fillText(`FIELD SPAN ${(dist * 100).toFixed(1)}`, mx + 8 * dpr, my - 8 * dpr);
    ctx.restore();
  }
}
