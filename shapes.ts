// Target formations. Each returns a Float32Array of N*3 positions.
export type ShapeName = 'CORE' | 'HEART' | 'STARFIELD' | 'SINGULARITY' | 'BIGBANG' | 'REACTOR' | 'HELIX' | 'GALAXY' | 'SATURN';

const TAU = Math.PI * 2;
const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const gauss = () => {
  let u = 0, v = 0;
  while (!u) u = Math.random();
  while (!v) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
};

function sphere(N: number, out: Float32Array) {
  // Neural "brain core": fibonacci shell + dendrite strands toward the centre
  const g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const t = g * i;
    let R = 2.2 + gauss() * 0.06;
    if (i % 5 === 0) R *= Math.pow(Math.random(), 0.6); // filaments inward
    out[i * 3] = Math.cos(t) * r * R;
    out[i * 3 + 1] = y * R;
    out[i * 3 + 2] = Math.sin(t) * r * R;
  }
}

function heart(N: number, out: Float32Array) {
  for (let i = 0; i < N; i++) {
    const t = Math.random() * TAU;
    const s = Math.pow(Math.random(), 0.35); // fill volume, denser at shell
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    const k = 0.14 * s;
    const depth = Math.sqrt(Math.max(0, 1 - s * s)) * 0.9 + 0.1;
    out[i * 3] = x * k + gauss() * 0.03;
    out[i * 3 + 1] = y * k + 0.4 + gauss() * 0.03;
    out[i * 3 + 2] = rnd(1) * 1.1 * depth * (1 - Math.abs(y) / 20);
  }
}

function starfield(N: number, out: Float32Array) {
  for (let i = 0; i < N; i++) {
    const r = 3 + Math.pow(Math.random(), 0.5) * 11;
    const th = Math.random() * TAU, ph = Math.acos(rnd());
    out[i * 3] = r * Math.sin(ph) * Math.cos(th) * 1.4;
    out[i * 3 + 1] = r * Math.cos(ph) * 0.8;
    out[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 2;
  }
}

function singularity(N: number, out: Float32Array) {
  for (let i = 0; i < N; i++) {
    if (i % 4 === 0) {
      // accretion disk
      const r = 0.35 + Math.pow(Math.random(), 2) * 1.2;
      const a = Math.random() * TAU;
      const x = Math.cos(a) * r, y = gauss() * 0.02, z = Math.sin(a) * r;
      const tl = 1.15; // tilt the disk toward the viewer
      out[i * 3] = x;
      out[i * 3 + 1] = y * Math.cos(tl) - z * Math.sin(tl);
      out[i * 3 + 2] = y * Math.sin(tl) + z * Math.cos(tl);
    } else {
      const r = Math.pow(Math.random(), 3) * 0.22;
      const th = Math.random() * TAU, ph = Math.acos(rnd());
      out[i * 3] = r * Math.sin(ph) * Math.cos(th);
      out[i * 3 + 1] = r * Math.cos(ph);
      out[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
  }
}

function bigbang(N: number, out: Float32Array) {
  // Bipolar jets + equatorial shock disk (the "hourglass" from the reference video)
  for (let i = 0; i < N; i++) {
    const m = i % 3;
    if (m < 2) {
      const h = Math.pow(Math.random(), 0.7) * 4.2 * (m === 0 ? 1 : -1);
      const spread = 0.08 + Math.abs(h) * 0.42 * Math.pow(Math.random(), 0.6);
      const a = Math.random() * TAU;
      out[i * 3] = Math.cos(a) * spread;
      out[i * 3 + 1] = h;
      out[i * 3 + 2] = Math.sin(a) * spread;
    } else {
      const r = 0.2 + Math.pow(Math.random(), 0.6) * 4.5;
      const a = Math.random() * TAU;
      out[i * 3] = Math.cos(a) * r;
      out[i * 3 + 1] = gauss() * 0.08;
      out[i * 3 + 2] = Math.sin(a) * r;
    }
  }
}

function reactor(N: number, out: Float32Array) {
  // Iron Man arc reactor: core, 10 coil segments, outer rings, inner triangle
  for (let i = 0; i < N; i++) {
    const m = i % 10;
    let x = 0, y = 0, z = 0;
    if (m < 2) {
      const r = Math.pow(Math.random(), 0.5) * 0.55;
      const a = Math.random() * TAU;
      x = Math.cos(a) * r; y = Math.sin(a) * r; z = gauss() * 0.05;
    } else if (m < 5) {
      const seg = Math.floor(Math.random() * 10);
      const a = (seg / 10) * TAU + (Math.random() - 0.5) * 0.45;
      const r = 1.15 + Math.random() * 0.45;
      x = Math.cos(a) * r; y = Math.sin(a) * r; z = rnd(0.12);
    } else if (m < 8) {
      const rings = [0.85, 1.75, 2.0, 2.3];
      const r = rings[Math.floor(Math.random() * rings.length)] + gauss() * 0.015;
      const a = Math.random() * TAU;
      x = Math.cos(a) * r; y = Math.sin(a) * r; z = gauss() * 0.03;
    } else {
      // triangle (Mk VI style)
      const k = Math.floor(Math.random() * 3);
      const a1 = (k / 3) * TAU + Math.PI / 2, a2 = ((k + 1) / 3) * TAU + Math.PI / 2;
      const t = Math.random();
      const R = 1.0;
      x = (Math.cos(a1) * (1 - t) + Math.cos(a2) * t) * R;
      y = (Math.sin(a1) * (1 - t) + Math.sin(a2) * t) * R;
      z = gauss() * 0.04;
    }
    out[i * 3] = x * 1.2; out[i * 3 + 1] = y * 1.2; out[i * 3 + 2] = z;
  }
}

function helix(N: number, out: Float32Array) {
  for (let i = 0; i < N; i++) {
    const t = Math.random();
    const a = t * TAU * 3.2;
    const y = (t - 0.5) * 6;
    const m = i % 6;
    if (m < 2) {
      const ph = m === 0 ? 0 : Math.PI;
      out[i * 3] = Math.cos(a + ph) * 1.1 + gauss() * 0.05;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = Math.sin(a + ph) * 1.1 + gauss() * 0.05;
    } else if (m < 4) {
      const rung = Math.round(t * 40) / 40;
      const ar = rung * TAU * 3.2, yr = (rung - 0.5) * 6;
      const s = rnd(1);
      out[i * 3] = Math.cos(ar) * 1.1 * s;
      out[i * 3 + 1] = yr;
      out[i * 3 + 2] = Math.sin(ar) * 1.1 * s;
    } else {
      out[i * 3] = rnd(2.2); out[i * 3 + 1] = y + rnd(0.3); out[i * 3 + 2] = rnd(2.2);
      const k = 1.6 + Math.random();
      const ang = Math.random() * TAU;
      out[i * 3] = Math.cos(ang) * k; out[i * 3 + 2] = Math.sin(ang) * k;
      if (Math.random() < 0.7) { out[i * 3] *= 0.3; out[i * 3 + 2] *= 0.3; }
    }
  }
}

function galaxy(N: number, out: Float32Array) {
  const arms = 4;
  for (let i = 0; i < N; i++) {
    if (i % 6 === 0) {
      const r = Math.abs(gauss()) * 0.45;
      const th = Math.random() * TAU, ph = Math.acos(rnd());
      out[i * 3] = r * Math.sin(ph) * Math.cos(th);
      out[i * 3 + 1] = r * Math.cos(ph) * 0.6;
      out[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      continue;
    }
    const r = Math.pow(Math.random(), 0.8) * 4;
    const arm = (i % arms) / arms * TAU;
    const a = arm + r * 1.15 + gauss() * 0.22 / (0.5 + r * 0.3);
    out[i * 3] = Math.cos(a) * r + gauss() * 0.08;
    out[i * 3 + 1] = gauss() * 0.07 * (1 + 1 / (r + 0.5));
    out[i * 3 + 2] = Math.sin(a) * r + gauss() * 0.08;
  }
}

function saturn(N: number, out: Float32Array) {
  for (let i = 0; i < N; i++) {
    if (i % 5 < 2) {
      const th = Math.random() * TAU, ph = Math.acos(rnd());
      const r = 1.3;
      out[i * 3] = r * Math.sin(ph) * Math.cos(th);
      out[i * 3 + 1] = r * Math.cos(ph);
      out[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    } else {
      const bands = [[1.8, 2.3], [2.4, 3.1], [3.25, 3.5]];
      const b = bands[Math.floor(Math.random() * bands.length)];
      const r = b[0] + Math.random() * (b[1] - b[0]);
      const a = Math.random() * TAU;
      const x = Math.cos(a) * r, z = Math.sin(a) * r, y = gauss() * 0.02;
      const tilt = 0.45;
      out[i * 3] = x;
      out[i * 3 + 1] = y * Math.cos(tilt) - z * Math.sin(tilt);
      out[i * 3 + 2] = y * Math.sin(tilt) + z * Math.cos(tilt);
    }
  }
}

const builders: Record<ShapeName, (N: number, o: Float32Array) => void> = {
  CORE: sphere, HEART: heart, STARFIELD: starfield, SINGULARITY: singularity, BIGBANG: bigbang,
  REACTOR: reactor, HELIX: helix, GALAXY: galaxy, SATURN: saturn,
};

export const SHAPE_LABEL: Record<ShapeName, string> = {
  CORE: 'NEURAL CORE', HEART: 'QUANTUM HEART', STARFIELD: 'STARFIELD DISPERSAL', SINGULARITY: 'SINGULARITY',
  BIGBANG: 'BIG BANG', REACTOR: 'ARC REACTOR', HELIX: 'DNA HELIX', GALAXY: 'SPIRAL GALAXY', SATURN: 'RINGED PLANET',
};

export const CYCLE: ShapeName[] = ['CORE', 'GALAXY', 'HELIX', 'SATURN', 'REACTOR'];

export function buildShapes(N: number): Record<ShapeName, Float32Array> {
  const res = {} as Record<ShapeName, Float32Array>;
  (Object.keys(builders) as ShapeName[]).forEach((k) => {
    const a = new Float32Array(N * 3);
    builders[k](N, a);
    res[k] = a;
  });
  return res;
}
