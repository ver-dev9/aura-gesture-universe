import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildShapes, ShapeName } from './shapes';

const PALETTES: Record<ShapeName, [string, string, string]> = {
  CORE: ['#22e6ff', '#5cffd6', '#ffffff'],
  HEART: ['#ff2a4a', '#ffb02e', '#ffe7c2'],
  STARFIELD: ['#5cf2ff', '#a78bfa', '#ffffff'],
  SINGULARITY: ['#ffffff', '#7df9ff', '#ff9f43'],
  BIGBANG: ['#7df9ff', '#ffffff', '#ffb347'],
  REACTOR: ['#9ff6ff', '#2fd2ff', '#ffffff'],
  HELIX: ['#3dffb5', '#22c8ff', '#e0fffb'],
  GALAXY: ['#ffcf7a', '#5ab8ff', '#c4a6ff'],
  SATURN: ['#ffd89b', '#7cd8ff', '#ffffff'],
};

export interface UniverseInput {
  /** hand anchor in normalised screen space (-1..1), or null */
  anchor: { x: number; y: number } | null;
  rotX: number;
  rotY: number;
  scale: number;
  /** fingertip world-ish screen pos for beam/swirl */
  beam: { x: number; y: number } | null;
  spin: number;
}

export class Universe {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.PerspectiveCamera;
  composer: EffectComposer;
  bloom: UnrealBloomPass;
  group = new THREE.Group();
  points: THREE.Points;
  N: number;
  shapes: Record<ShapeName, Float32Array>;
  shape: ShapeName = 'CORE';
  pos: Float32Array;
  vel: Float32Array;
  col: Float32Array;
  rand: Float32Array;
  rings: THREE.Group;
  shock: THREE.Mesh;
  shockT = 1;
  spring = 0.045;
  damping = 0.88;
  private targetColors: THREE.Color[] = [];
  private curColors: THREE.Color[] = [];
  private material: THREE.ShaderMaterial;
  private clock = new THREE.Clock();
  private smoothRot = new THREE.Euler();
  private smoothPos = new THREE.Vector3();
  private smoothScale = 1;
  private heartBeat = 0;
  private spinAngle = 0;
  fps = 60;

  constructor(private canvas: HTMLCanvasElement, N = 18000) {
    this.N = N;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);
    this.camera.position.set(0, 0, 9);
    this.scene.add(this.group);

    this.shapes = buildShapes(N);
    this.pos = new Float32Array(this.shapes.CORE);
    for (let i = 0; i < this.pos.length; i++) this.pos[i] *= 0.02; // boot from a point
    this.vel = new Float32Array(N * 3);
    this.col = new Float32Array(N * 3);
    this.rand = new Float32Array(N);
    for (let i = 0; i < N; i++) this.rand[i] = Math.random();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('aRand', new THREE.BufferAttribute(this.rand, 1));
    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uTime: { value: 0 }, uSize: { value: 2.2 }, uPixel: { value: this.renderer.getPixelRatio() }, uAlpha: { value: 0.5 } },
      vertexShader: /* glsl */ `
        attribute float aRand;
        uniform float uTime; uniform float uSize; uniform float uPixel;
        varying vec3 vColor; varying float vTw;
        void main(){
          vColor = color;
          vec3 p = position;
          p += 0.025 * vec3(sin(uTime*1.3 + aRand*40.0), cos(uTime*1.1 + aRand*30.0), sin(uTime*0.9 + aRand*20.0));
          vec4 mv = modelViewMatrix * vec4(p,1.0);
          gl_Position = projectionMatrix * mv;
          vTw = 0.65 + 0.35*sin(uTime*3.0 + aRand*100.0);
          gl_PointSize = uSize * uPixel * (0.6 + aRand*0.9) * (10.0 / -mv.z);
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor; varying float vTw; uniform float uAlpha;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d);
          a = pow(a, 1.6);
          gl_FragColor = vec4(vColor * (0.7 + a*0.5), a * vTw * uAlpha);
        }`,
    });
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.group.add(this.points);

    // Holographic rings (JARVIS gyroscope)
    this.rings = new THREE.Group();
    const ringMat = (o: number) => new THREE.MeshBasicMaterial({ color: 0x22e6ff, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    const radii = [3.2, 3.45, 3.9];
    radii.forEach((r, i) => {
      const segs = i === 1 ? 6 : 1;
      for (let s = 0; s < segs; s++) {
        const len = segs === 1 ? Math.PI * 2 : (Math.PI * 2) / segs * 0.7;
        const g = new THREE.RingGeometry(r, r + (i === 0 ? 0.015 : 0.04), 128, 1, (s / segs) * Math.PI * 2, len);
        const m = new THREE.Mesh(g, ringMat(i === 2 ? 0.12 : 0.28));
        m.userData.speed = (i % 2 ? -1 : 1) * (0.15 + i * 0.1);
        this.rings.add(m);
      }
    });
    // tick marks
    const tickGeo = new THREE.BufferGeometry();
    const ticks: number[] = [];
    for (let k = 0; k < 120; k++) {
      const a = (k / 120) * Math.PI * 2;
      const r1 = 4.05, r2 = k % 10 === 0 ? 4.35 : 4.15;
      ticks.push(Math.cos(a) * r1, Math.sin(a) * r1, 0, Math.cos(a) * r2, Math.sin(a) * r2, 0);
    }
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(ticks, 3));
    const tickLines = new THREE.LineSegments(tickGeo, new THREE.LineBasicMaterial({ color: 0x22e6ff, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending }));
    tickLines.userData.speed = 0.05;
    this.rings.add(tickLines);
    this.scene.add(this.rings);

    // Shockwave
    this.shock = new THREE.Mesh(
      new THREE.RingGeometry(0.97, 1.0, 128),
      new THREE.MeshBasicMaterial({ color: 0xbffcff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.scene.add(this.shock);

    // Background dust
    const dustN = 2500;
    const dp = new Float32Array(dustN * 3);
    for (let i = 0; i < dustN; i++) {
      dp[i * 3] = (Math.random() - 0.5) * 80;
      dp[i * 3 + 1] = (Math.random() - 0.5) * 50;
      dp[i * 3 + 2] = -10 - Math.random() * 60;
    }
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
    const dust = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x5fb8d8, size: 0.12, transparent: true, opacity: 0.55, depthWrite: false }));
    dust.userData.dust = true;
    this.scene.add(dust);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.8, 0.5, 0.18);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.applyPalette('CORE', true);
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  setDensity(size: number) {
    this.material.uniforms.uSize.value = size;
  }

  private applyPalette(name: ShapeName, instant = false) {
    const [a, b, c] = PALETTES[name].map((h) => new THREE.Color(h));
    for (let i = 0; i < this.N; i++) {
      const r = this.rand[i];
      const t = r < 0.6 ? a.clone().lerp(b, r / 0.6) : b.clone().lerp(c, (r - 0.6) / 0.4);
      this.targetColors[i] = t;
      if (instant || !this.curColors[i]) this.curColors[i] = t.clone();
    }
  }

  setShape(name: ShapeName, opts: { burst?: number; spring?: number } = {}) {
    if (name === this.shape && !opts.burst) return;
    this.shape = name;
    this.spring = opts.spring ?? (name === 'STARFIELD' ? 0.025 : name === 'SINGULARITY' ? 0.09 : 0.05);
    this.applyPalette(name);
    if (opts.burst) this.burst(opts.burst);
  }

  burst(power: number, cx = 0, cy = 0, cz = 0) {
    for (let i = 0; i < this.N; i++) {
      const ix = i * 3;
      let dx = this.pos[ix] - cx, dy = this.pos[ix + 1] - cy, dz = this.pos[ix + 2] - cz;
      const l = Math.hypot(dx, dy, dz) + 0.001;
      dx /= l; dy /= l; dz /= l;
      const p = power * (0.4 + this.rand[i]);
      this.vel[ix] += dx * p + (Math.random() - 0.5) * p * 0.3;
      this.vel[ix + 1] += dy * p + (Math.random() - 0.5) * p * 0.3;
      this.vel[ix + 2] += dz * p + (Math.random() - 0.5) * p * 0.3;
    }
    this.shockT = 0;
    this.shock.position.copy(this.group.position);
  }

  /** Local-space radial push from a world point (repulsor) */
  repulse(worldX: number, worldY: number, power = 0.6, radius = 2.5) {
    const local = this.group.worldToLocal(new THREE.Vector3(worldX, worldY, 0));
    for (let i = 0; i < this.N; i++) {
      const ix = i * 3;
      const dx = this.pos[ix] - local.x, dy = this.pos[ix + 1] - local.y, dz = this.pos[ix + 2] - local.z;
      const l = Math.hypot(dx, dy, dz);
      if (l < radius) {
        const f = (1 - l / radius) * power / (l + 0.05);
        this.vel[ix] += dx * f; this.vel[ix + 1] += dy * f; this.vel[ix + 2] += dz * f + power * 0.3 * (1 - l / radius);
      }
    }
    this.shockT = 0;
    this.shock.position.set(worldX, worldY, 0);
  }

  heartPulse() { this.heartBeat = 1; }

  /** Convert normalised screen coords (-1..1) to world coords on the z=0 plane */
  screenToWorld(x: number, y: number) {
    const v = new THREE.Vector3(x, y, 0.5).unproject(this.camera);
    const dir = v.sub(this.camera.position).normalize();
    const t = -this.camera.position.z / dir.z;
    return this.camera.position.clone().add(dir.multiplyScalar(t));
  }

  update(input: UniverseInput) {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.fps = this.fps * 0.95 + (1 / Math.max(dt, 0.001)) * 0.05;
    const time = this.clock.elapsedTime;
    this.material.uniforms.uTime.value = time;

    // Group transform follows hand
    const target = input.anchor ? this.screenToWorld(input.anchor.x, input.anchor.y).multiplyScalar(0.55) : new THREE.Vector3();
    this.smoothPos.lerp(target, 0.12);
    this.group.position.copy(this.smoothPos);
    this.smoothRot.x += (input.rotX - this.smoothRot.x) * 0.08;
    this.spinAngle += dt * 0.15 * input.spin;
    if (input.spin === 0) this.spinAngle -= Math.sin(this.spinAngle) * 0.06; // ease back to face the viewer
    this.smoothRot.y += (input.rotY + this.spinAngle - this.smoothRot.y) * 0.08;
    this.group.rotation.set(this.smoothRot.x, this.smoothRot.y, 0);
    this.heartBeat *= 0.92;
    const beatScale = this.shape === 'HEART' ? 1 + 0.06 * Math.max(0, Math.sin(time * 7)) * Math.max(0, Math.sin(time * 3.5)) + this.heartBeat * 0.15 : 1;
    this.smoothScale += (input.scale - this.smoothScale) * 0.1;
    this.group.scale.setScalar(this.smoothScale * beatScale);

    this.rings.position.copy(this.group.position);
    this.rings.scale.setScalar(this.smoothScale);
    this.rings.rotation.x = this.smoothRot.x * 0.4;
    this.rings.rotation.y = this.smoothRot.y * 0.2;
    this.rings.children.forEach((r) => (r.rotation.z += (r.userData.speed || 0) * dt));
    const ringVis = this.shape === 'STARFIELD' || this.shape === 'BIGBANG' ? 0.25 : 1;
    this.rings.children.forEach((r) => {
      const m = (r as THREE.Mesh).material as THREE.MeshBasicMaterial;
      if (m.userData.base === undefined) m.userData.base = m.opacity;
      m.opacity += (m.userData.base * ringVis - m.opacity) * 0.05;
    });

    // Physics
    const tgt = this.shapes[this.shape];
    const k = this.spring, damp = this.damping;
    let beamLocal: THREE.Vector3 | null = null;
    if (input.beam) {
      const w = this.screenToWorld(input.beam.x, input.beam.y);
      beamLocal = this.group.worldToLocal(w);
    }
    const swirl = this.shape === 'SINGULARITY' ? 0.008 : this.shape === 'GALAXY' ? 0.004 : 0;
    const steps = Math.max(1, Math.min(3, Math.round(dt * 60)));
    for (let step = 0; step < steps; step++) {
    for (let i = 0; i < this.N; i++) {
      const ix = i * 3;
      const px = this.pos[ix], py = this.pos[ix + 1], pz = this.pos[ix + 2];
      let vx = this.vel[ix] + (tgt[ix] - px) * k;
      let vy = this.vel[ix + 1] + (tgt[ix + 1] - py) * k;
      let vz = this.vel[ix + 2] + (tgt[ix + 2] - pz) * k;
      if (swirl) { vx += -pz * swirl; vz += px * swirl; }
      if (beamLocal) {
        const dx = px - beamLocal.x, dy = py - beamLocal.y, dz = pz - beamLocal.z;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 2.5) {
          const f = 0.06 / (d2 + 0.15);
          // swirl around the beam + slight attraction
          vx += (-dy * f - dx * 0.015);
          vy += (dx * f - dy * 0.015);
          vz += -dz * 0.01;
        }
      }
      vx *= damp; vy *= damp; vz *= damp;
      this.vel[ix] = vx; this.vel[ix + 1] = vy; this.vel[ix + 2] = vz;
      this.pos[ix] = px + vx; this.pos[ix + 1] = py + vy; this.pos[ix + 2] = pz + vz;
      const c = this.curColors[i], t = this.targetColors[i];
      c.r += (t.r - c.r) * 0.04; c.g += (t.g - c.g) * 0.04; c.b += (t.b - c.b) * 0.04;
      const sp = Math.min(1, Math.hypot(vx, vy, vz) * 2);
      this.col[ix] = c.r + sp * 0.35; this.col[ix + 1] = c.g + sp * 0.35; this.col[ix + 2] = c.b + sp * 0.35;
    }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;

    // shockwave
    if (this.shockT < 1) {
      this.shockT += dt * 1.4;
      const s = 0.5 + this.shockT * 9;
      this.shock.scale.setScalar(s);
      (this.shock.material as THREE.MeshBasicMaterial).opacity = (1 - this.shockT) * 0.8;
    } else (this.shock.material as THREE.MeshBasicMaterial).opacity = 0;

    this.scene.children.forEach((o) => { if (o.userData.dust) o.rotation.y = time * 0.01; });
    this.bloom.strength = this.shape === 'SINGULARITY' ? 1.1 : this.shape === 'BIGBANG' ? 1.0 : 0.8;
    const ALPHA: Partial<Record<ShapeName, number>> = { SINGULARITY: 0.16, BIGBANG: 0.4, STARFIELD: 0.85, HEART: 0.45, REACTOR: 0.42, CORE: 0.4 };
    const ua = this.material.uniforms.uAlpha;
    ua.value += ((ALPHA[this.shape] ?? 0.5) - ua.value) * 0.05;
    this.composer.render();
  }

  snapshot() { return this.canvas.toDataURL('image/png'); }

  dispose() {
    this.renderer.dispose();
  }
}
