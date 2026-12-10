import { useCallback, useEffect, useRef, useState } from 'react';
import { Universe, UniverseInput } from './universe';
import { HandTracker } from './tracker';
import { classify, Gesture, GestureStabilizer, GESTURE_INFO, P } from './gestures';
import { drawHUD, HandDraw } from './hud';
import { CYCLE, SHAPE_LABEL, ShapeName } from './shapes';
import { sfx, setSfx } from './sfx';

type Mode = 'boot' | 'loading' | 'live' | 'mouse' | 'error';

interface Telemetry {
  gesture: Gesture;
  shape: ShapeName;
  hands: number;
  fps: number;
  pinch: number;
  power: number;
  delegate: string;
  log: string[];
}

const BOOT_LINES = [
  'J.A.R.V.I.S. kernel v4.2 .............. OK',
  'Holographic projector array ........... OK',
  'Particle lattice (18,000 nodes) ....... OK',
  'Neural gesture cortex ................. STANDBY',
  'Optical sensor ........................ AWAITING AUTHORISATION',
];

const GESTURE_ORDER: Exclude<Gesture, 'NONE'>[] = ['FIST', 'OPEN_PALM', 'PINCH', 'POINT', 'PEACE', 'THUMBS_UP', 'REPULSOR'];

export default function App() {
  const glRef = useRef<HTMLCanvasElement>(null);
  const hudRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const uni = useRef<Universe>();
  const tracker = useRef<HandTracker>();
  const [mode, setMode] = useState<Mode>('boot');
  const modeRef = useRef<Mode>('boot');
  const [status, setStatus] = useState('');
  const [bootStep, setBootStep] = useState(0);
  const [sound, setSound] = useState(true);
  const [showGuide, setShowGuide] = useState(true);
  const [flash, setFlash] = useState(0);
  const [tele, setTele] = useState<Telemetry>({ gesture: 'NONE', shape: 'CORE', hands: 0, fps: 60, pinch: 0, power: 0, delegate: '—', log: [] });

  // mutable control state for the frame loop
  const S = useRef({
    stab: new GestureStabilizer(4),
    home: 'CORE' as ShapeName,
    cycleIdx: 0,
    pinchStart: 0,
    lastRepulsor: 0,
    bangUntil: 0,
    peaceFired: false,
    mouse: { x: 0, y: 0, active: false },
    keyGesture: 'NONE' as Gesture,
    lastTele: 0,
    log: [] as string[],
    pinch: 0,
    power: 0,
    hands: 0,
    lastHandSeen: 0,
  });

  const pushLog = (msg: string) => {
    const now = new Date();
    const ts = now.toTimeString().slice(0, 8);
    S.current.log = [`${ts}  ${msg}`, ...S.current.log].slice(0, 6);
  };

  // Boot animation
  useEffect(() => {
    if (mode !== 'boot') return;
    const id = setInterval(() => setBootStep((s) => Math.min(s + 1, BOOT_LINES.length)), 260);
    return () => clearInterval(id);
  }, [mode]);

  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { setSfx(sound); }, [sound]);

  // Create universe once
  useEffect(() => {
    const u = new Universe(glRef.current!, window.innerWidth < 700 ? 11000 : 18000);
    uni.current = u;
    const onResize = () => {
      u.resize();
      const c = hudRef.current!;
      const dpr = window.devicePixelRatio || 1;
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
    };
    onResize();
    window.addEventListener('resize', onResize);

    let raf = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      frame();
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      u.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onGestureChange = (g: Gesture, prev: Gesture, tip: { x: number; y: number } | null) => {
    const u = uni.current!;
    const st = S.current;
    const now = performance.now();
    // leaving a pinch after holding it = BIG BANG
    if (prev === 'PINCH' && g !== 'PINCH' && now - st.pinchStart > 350) {
      u.setShape('BIGBANG', { burst: 0.9, spring: 0.03 });
      st.bangUntil = now + 2600;
      sfx.bang();
      setFlash((f) => f + 1);
      pushLog('SINGULARITY RELEASED → BIG BANG');
      return;
    }
    switch (g) {
      case 'FIST':
        u.setShape('HEART', { spring: 0.07 });
        u.heartPulse();
        sfx.heart();
        pushLog('FIST LOCK → QUANTUM HEART');
        break;
      case 'OPEN_PALM':
        u.setShape('STARFIELD', { burst: prev === 'FIST' ? 0.55 : 0.3 });
        sfx.whoosh();
        pushLog('PALM OPEN → STARFIELD DISPERSAL');
        break;
      case 'PINCH':
        st.pinchStart = now;
        u.setShape('SINGULARITY', { spring: 0.08 });
        sfx.charge();
        pushLog('PINCH → GRAVITATIONAL COLLAPSE');
        break;
      case 'THUMBS_UP':
        u.setShape('REACTOR', { spring: 0.06 });
        sfx.lock();
        pushLog('ARC REACTOR ONLINE');
        break;
      case 'POINT':
        u.setShape(st.home);
        sfx.blip();
        pushLog('BEAM LOCKED ON FINGERTIP');
        break;
      case 'PEACE':
        st.peaceFired = false;
        sfx.blip();
        break;
      case 'REPULSOR':
        u.setShape(st.home);
        sfx.lock();
        pushLog('REPULSORS ARMED');
        break;
      case 'NONE':
        if (now > st.bangUntil) u.setShape(st.home);
        break;
    }
    void tip;
  };

  const frame = () => {
    const u = uni.current;
    if (!u) return;
    const st = S.current;
    const now = performance.now();
    const t = now / 1000;
    const input: UniverseInput = { anchor: null, rotX: 0, rotY: 0, scale: 1, beam: null, spin: 1 };
    const draws: HandDraw[] = [];
    let raw: Gesture = 'NONE';
    let tipScreen: { x: number; y: number } | null = null;

    const m = modeRef.current;
    if (m === 'live' && tracker.current) {
      const res = tracker.current.detect();
      if (res && res.landmarks.length) {
        st.lastHandSeen = now;
        const hands = res.landmarks as P[][];
        st.hands = hands.length;
        const primary = hands[0];
        const c = classify(primary);
        raw = c.gesture;
        st.pinch = c.pinchStrength;
        st.power = c.openness;
        // anchor = palm centre, mirrored, normalised -1..1
        const ax = (1 - primary[9].x) * 2 - 1;
        const ay = -(primary[9].y * 2 - 1);
        input.anchor = { x: ax, y: ay };
        input.rotY = ax * 1.3;
        input.rotX = -ay * 0.7;
        tipScreen = { x: (1 - primary[8].x) * 2 - 1, y: -(primary[8].y * 2 - 1) };
        if (hands.length === 2) {
          const d = Math.hypot(hands[0][9].x - hands[1][9].x, hands[0][9].y - hands[1][9].y);
          input.scale = Math.max(0.45, Math.min(2.4, d * 3));
          const mx = (1 - (hands[0][9].x + hands[1][9].x) / 2) * 2 - 1;
          const my = -(((hands[0][9].y + hands[1][9].y) / 2) * 2 - 1);
          input.anchor = { x: mx, y: my };
        }
        hands.forEach((lm, i) => {
          const ci = i === 0 ? c : classify(lm);
          const handed = res.handednesses?.[i]?.[0]?.categoryName ?? 'Hand';
          // MediaPipe labels assume mirrored input; flip for a selfie view
          const label = ci.gesture === 'NONE' ? 'TRACKING' : GESTURE_INFO[ci.gesture].label;
          const hold = i === 0 && st.stab.stable === 'PEACE' && !st.peaceFired ? Math.min(1, (now - st.stab.since) / 600) : 0;
          draws.push({ lm, gesture: ci.gesture, label, handed: handed === 'Left' ? 'Right' : 'Left', pinch: ci.pinchStrength, hold });
        });
      } else {
        st.hands = 0;
        st.pinch *= 0.9;
      }
    } else if (m === 'mouse' || m === 'boot') {
      if (st.mouse.active && m === 'mouse') {
        input.anchor = { x: st.mouse.x * 0.8, y: st.mouse.y * 0.8 };
        input.rotY = st.mouse.x * 1.3;
        input.rotX = -st.mouse.y * 0.7;
        tipScreen = { x: st.mouse.x, y: st.mouse.y };
      }
      raw = st.keyGesture;
    }

    const prev = st.stab.stable;
    if (st.stab.push(raw)) onGestureChange(st.stab.stable, prev, tipScreen);
    const g = st.stab.stable;

    // continuous gesture effects
    if ((g === 'POINT') && tipScreen) input.beam = tipScreen;
    if (g === 'REPULSOR' && tipScreen && now - st.lastRepulsor > 450) {
      st.lastRepulsor = now;
      const w = u.screenToWorld(tipScreen.x, tipScreen.y);
      u.repulse(w.x, w.y, 0.9, 3);
      sfx.repulsor();
      pushLog('REPULSOR DISCHARGE');
    }
    if (g === 'PEACE' && !st.peaceFired && now - st.stab.since > 600) {
      st.peaceFired = true;
      st.cycleIdx = (st.cycleIdx + 1) % CYCLE.length;
      st.home = CYCLE[st.cycleIdx];
      u.setShape(st.home, { burst: 0.15 });
      sfx.lock();
      pushLog(`FORMATION → ${SHAPE_LABEL[st.home]}`);
    }
    if (g === 'NONE' && u.shape === 'BIGBANG' && now > st.bangUntil) u.setShape(st.home);
    if (u.shape === 'HEART' || u.shape === 'REACTOR') { input.spin = 0; input.rotY *= 0.4; input.rotX *= 0.4; }
    if (g === 'PINCH') input.scale *= 1 - st.pinch * 0.3;

    u.update(input);

    const hud = hudRef.current;
    if (hud) {
      const ctx = hud.getContext('2d')!;
      drawHUD(ctx, draws, t, '#ff5a6e');
    }

    if (now - st.lastTele > 120) {
      st.lastTele = now;
      setTele({
        gesture: g,
        shape: u.shape,
        hands: st.hands,
        fps: Math.round(u.fps),
        pinch: st.pinch,
        power: st.power,
        delegate: tracker.current?.delegate ?? (modeRef.current === 'mouse' ? 'MOUSE' : '—'),
        log: st.log,
      });
    }
  };

  const start = useCallback(async () => {
    sfx.boot();
    setMode('loading');
    try {
      const tr = new HandTracker(videoRef.current!);
      tracker.current = tr;
      await tr.init(setStatus);
      setMode('live');
      pushLog('OPTICAL SENSOR ONLINE');
      pushLog('SHOW YOUR HAND TO BEGIN');
    } catch (e) {
      console.error(e);
      setStatus(e instanceof Error ? e.message : String(e));
      setMode('error');
    }
  }, []);

  const startMouse = () => {
    sfx.boot();
    setMode('mouse');
    pushLog('MANUAL OVERRIDE: MOUSE + KEYS 1-7');
  };

  // Mouse + keyboard fallback / shortcuts
  useEffect(() => {
    const mv = (e: PointerEvent) => {
      S.current.mouse = { x: (e.clientX / window.innerWidth) * 2 - 1, y: -((e.clientY / window.innerHeight) * 2 - 1), active: true };
    };
    const keys: Record<string, Gesture> = { '1': 'FIST', '2': 'OPEN_PALM', '3': 'PINCH', '4': 'POINT', '5': 'PEACE', '6': 'THUMBS_UP', '7': 'REPULSOR', '0': 'NONE' };
    const kd = (e: KeyboardEvent) => {
      if (keys[e.key] !== undefined) S.current.keyGesture = keys[e.key];
      if (e.key.toLowerCase() === 'h') setShowGuide((s) => !s);
      if (e.key.toLowerCase() === 'f') toggleFs();
    };
    const ku = (e: KeyboardEvent) => {
      if (keys[e.key] !== undefined && modeRef.current === 'mouse') S.current.keyGesture = 'NONE';
    };
    window.addEventListener('pointermove', mv);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => {
      window.removeEventListener('pointermove', mv);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
    };
  }, []);

  const toggleFs = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.();
  };

  const snap = () => {
    const url = uni.current!.snapshot();
    const a = document.createElement('a');
    a.href = url;
    a.download = `aura-${Date.now()}.png`;
    a.click();
    sfx.blip();
  };

  const live = mode === 'live' || mode === 'mouse';
  const gInfo = tele.gesture !== 'NONE' ? GESTURE_INFO[tele.gesture] : null;

  return (
    <div className="app">
      <canvas ref={glRef} className="gl" />
      <canvas ref={hudRef} className="hud-canvas" />
      <div className="scanlines" />
      <div className="vignette" />
      <div key={flash} className={flash ? 'flash' : ''} />

      {/* corner brackets */}
      <div className="bracket tl" /><div className="bracket tr" /><div className="bracket bl" /><div className="bracket br" />

      {live && (
        <>
          <header className="topbar">
            <div className="brand">
              <div className="reactor-logo"><span /></div>
              <div>
                <div className="brand-title">A.U.R.A. <em>MK II</em></div>
                <div className="brand-sub">AUTONOMOUS UNIVERSE RENDERING ASSISTANT</div>
              </div>
            </div>
            <div className="chips">
              <span className={`chip ${tele.hands ? 'on' : ''}`}><i />{mode === 'mouse' ? 'MANUAL OVERRIDE' : tele.hands ? `${tele.hands} HAND${tele.hands > 1 ? 'S' : ''} LOCKED` : 'SCANNING'}</span>
              <span className="chip">CORE {tele.delegate}</span>
              <span className="chip">{tele.fps} FPS</span>
            </div>
          </header>

          {showGuide && (
            <aside className="panel left">
              <div className="panel-title">GESTURE PROTOCOLS <span>[H] HIDE</span></div>
              {GESTURE_ORDER.map((k, i) => {
                const info = GESTURE_INFO[k];
                return (
                  <div key={k} className={`proto ${tele.gesture === k ? 'active' : ''}`}>
                    <div className="proto-icon">{info.icon}</div>
                    <div className="proto-text">
                      <div className="proto-name">{info.label}{mode === 'mouse' && <kbd>{i + 1}</kbd>}</div>
                      <div className="proto-hint">{info.hint}</div>
                      <div className="proto-effect">→ {info.effect}</div>
                    </div>
                  </div>
                );
              })}
              <div className="proto special">
                <div className="proto-icon">🙌</div>
                <div className="proto-text">
                  <div className="proto-name">TWO HANDS</div>
                  <div className="proto-hint">Move hands apart / together</div>
                  <div className="proto-effect">→ Zoom the field</div>
                </div>
              </div>
              <div className="proto special">
                <div className="proto-icon">💥</div>
                <div className="proto-text">
                  <div className="proto-name">PINCH → RELEASE</div>
                  <div className="proto-hint">Hold pinch, then open</div>
                  <div className="proto-effect">→ Trigger the Big Bang</div>
                </div>
              </div>
            </aside>
          )}

          <aside className="panel right">
            <div className="panel-title">SYSTEM TELEMETRY</div>
            <div className="metric"><label>FORMATION</label><b>{SHAPE_LABEL[tele.shape]}</b></div>
            <div className="metric"><label>ACTIVE PROTOCOL</label><b className={gInfo ? 'hot' : ''}>{gInfo ? gInfo.label : 'IDLE'}</b></div>
            <div className="metric"><label>PINCH FORCE</label><div className="bar"><i style={{ width: `${tele.pinch * 100}%` }} /></div></div>
            <div className="metric"><label>HAND APERTURE</label><div className="bar"><i style={{ width: `${tele.power * 100}%` }} /></div></div>
            <div className="metric"><label>PARTICLES</label><b>{uni.current?.N.toLocaleString()}</b></div>
            <div className="panel-title small">EVENT LOG</div>
            <div className="log">
              {tele.log.map((l, i) => <div key={l + i} style={{ opacity: 1 - i * 0.14 }}>{l}</div>)}
            </div>
          </aside>

          <div className="center-readout">
            <div className="ring-text">{gInfo ? `${gInfo.icon} ${gInfo.label}` : tele.hands || mode === 'mouse' ? 'AWAITING GESTURE' : 'RAISE YOUR HAND'}</div>
            <div className="shape-name">{SHAPE_LABEL[tele.shape]}</div>
            {gInfo && <div className="effect">{gInfo.effect}</div>}
          </div>

          <div className="toolbar">
            <button onClick={() => setShowGuide((s) => !s)} title="Gesture guide (H)">GUIDE</button>
            <button onClick={() => setSound((s) => !s)} title="Sound">{sound ? 'SFX ON' : 'SFX OFF'}</button>
            <button onClick={snap} title="Screenshot">CAPTURE</button>
            <button onClick={toggleFs} title="Fullscreen (F)">FULLSCREEN</button>
          </div>
        </>
      )}

      <div className={`pip ${mode === 'live' ? 'show' : ''}`}>
        <video ref={videoRef} playsInline muted />
        <span>OPTICAL FEED</span>
      </div>

      {(mode === 'boot' || mode === 'loading' || mode === 'error') && (
        <div className="boot">
          <div className="boot-reactor"><div /><div /><div /></div>
          <h1>A.U.R.A. <em>MK II</em></h1>
          <p className="tag">Command a universe of 18,000 particles with your bare hands.</p>
          <div className="boot-log">
            {BOOT_LINES.slice(0, bootStep).map((l) => <div key={l}>&gt; {l}</div>)}
            {mode === 'loading' && <div className="blink">&gt; {status}…</div>}
            {mode === 'error' && <div className="err">&gt; SENSOR FAILURE: {status}</div>}
          </div>
          {mode !== 'loading' && (
            <div className="boot-actions">
              <button className="primary" onClick={start}>INITIALIZE SYSTEMS</button>
              <button onClick={startMouse}>MOUSE MODE</button>
            </div>
          )}
          <p className="privacy">Camera is used only after you click. Everything runs on your device — no video leaves your browser.</p>
        </div>
      )}
    </div>
  );
}
