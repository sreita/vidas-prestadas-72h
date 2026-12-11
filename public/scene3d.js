// Escenas Three.js: fondo «Sinapsis», silueta de Teseo (8 piezas) y finales.
import * as THREE from "three";

const OWN_A = new THREE.Color("#a48bff");
const OWN_B = new THREE.Color("#75e5e2");
const METAL = new THREE.Color("#cfd6e0");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function fit(renderer, camera, canvas) {
  const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
  if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
}

/* ---------- Fondo: red neuronal que se «corrompe» ---------- */
export function createBackground(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  renderer.setClearColor("#070b16");
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#070b16", 0.045);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  const N = 520;
  const pos = new Float32Array(N * 3);
  const base = [];
  for (let i = 0; i < N; i++) {
    const r = 6 + Math.random() * 12, th = Math.random() * Math.PI * 2, ph = (Math.random() - 0.5) * 1.4;
    const p = new THREE.Vector3(Math.cos(th) * r, Math.sin(ph) * r * 0.6, Math.sin(th) * r - 6);
    base.push(p); pos.set([p.x, p.y, p.z], i * 3);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ size: 0.09, color: OWN_B, transparent: true, opacity: 0.85 });
  const points = new THREE.Points(pg, pm); scene.add(points);

  const seg = [];
  for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
    if (base[i].distanceToSquared(base[j]) < 3.2 && seg.length < 2600 * 6) seg.push(base[i].x, base[i].y, base[i].z, base[j].x, base[j].y, base[j].z);
  }
  const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(seg, 3));
  const lm = new THREE.LineBasicMaterial({ color: OWN_A, transparent: true, opacity: 0.16 });
  const lines = new THREE.LineSegments(lg, lm); scene.add(lines);

  // pulsos que viajan (señales)
  const PN = 40, pp = new Float32Array(PN * 3), pulses = [];
  for (let i = 0; i < PN; i++) pulses.push({ a: Math.floor(Math.random() * N), b: Math.floor(Math.random() * N), t: Math.random() });
  const pulseG = new THREE.BufferGeometry(); pulseG.setAttribute("position", new THREE.BufferAttribute(pp, 3));
  const pulseM = new THREE.PointsMaterial({ size: 0.22, color: "#d9fffb", transparent: true, opacity: 0.9 });
  scene.add(new THREE.Points(pulseG, pulseM));

  let corruption = 0, target = 0, mx = 0, my = 0, urgency = 0;
  window.addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; });
  const clock = new THREE.Clock();
  const red = new THREE.Color("#ff8c9e");
  function frame() {
    const t = clock.getElapsedTime();
    fit(renderer, camera, canvas);
    corruption += (target - corruption) * 0.02;
    const rot = reduce ? 0 : t * (0.02 + urgency * 0.03);
    points.rotation.y = lines.rotation.y = rot;
    pm.color.copy(OWN_B).lerp(METAL, corruption);
    lm.color.copy(OWN_A).lerp(red, corruption * 0.6);
    lm.opacity = 0.16 - corruption * 0.06;
    for (let i = 0; i < PN; i++) {
      const p = pulses[i]; p.t += 0.006 + urgency * 0.01;
      if (p.t > 1) { p.t = 0; p.a = p.b; p.b = Math.floor(Math.random() * N); }
      const a = base[p.a], b = base[p.b];
      const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t, z = a.z + (b.z - a.z) * p.t;
      const c = Math.cos(rot), s = Math.sin(rot);
      pp[i * 3] = x * c + z * s; pp[i * 3 + 1] = y; pp[i * 3 + 2] = -x * s + z * c;
    }
    pulseG.attributes.position.needsUpdate = true;
    camera.position.x += (mx * 2 - camera.position.x) * 0.03;
    camera.position.y += (-my * 1.4 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, -4);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
  return {
    setCorruption(v) { target = Math.max(0, Math.min(1, v)); },
    setUrgency(v) { urgency = v; }
  };
}

/* ---------- Medidor de identidad: corazón de 8 piezas ---------- */
function heartOutline(n = 240) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    pts.push(new THREE.Vector2(x / 17, y / 17 + 0.1));
  }
  return pts;
}
const HEART = heartOutline();
const HEART_C = new THREE.Vector2(0, 0.02);
function rayHit(theta) {
  const d = new THREE.Vector2(Math.cos(theta), Math.sin(theta));
  let best = Infinity;
  for (let i = 0; i < HEART.length; i++) {
    const a = HEART[i], b = HEART[(i + 1) % HEART.length];
    const e = b.clone().sub(a), w = a.clone().sub(HEART_C);
    const den = d.x * e.y - d.y * e.x; if (Math.abs(den) < 1e-9) continue;
    const t = (w.x * e.y - w.y * e.x) / den, u = (w.x * d.y - w.y * d.x) / den;
    if (t > 0 && u >= 0 && u <= 1 && t < best) best = t;
  }
  return HEART_C.clone().add(d.multiplyScalar(best));
}
export function insideHeart(x, y) {
  let c = false;
  for (let i = 0, j = HEART.length - 1; i < HEART.length; j = i++) {
    const a = HEART[i], b = HEART[j];
    if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x) c = !c;
  }
  return c;
}

function makeHead(scene) {
  const group = new THREE.Group();
  const wedges = [];
  const step = Math.PI * 2 / 8, start = Math.PI / 2;
  for (let i = 0; i < 8; i++) {
    const a0 = start - i * step, a1 = a0 - step;
    const shapePts = [HEART_C.clone()];
    for (let k = 0; k <= 24; k++) shapePts.push(rayHit(a0 + (a1 - a0) * (k / 24)));
    const cx = shapePts.reduce((s, p) => s + p.x, 0) / shapePts.length, cy = shapePts.reduce((s, p) => s + p.y, 0) / shapePts.length;
    const shape = new THREE.Shape(shapePts.map(p => new THREE.Vector2(p.x - cx, p.y - cy)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.34, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.035, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -0.17);
    const col = OWN_A.clone().lerp(OWN_B, i / 7);
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.45, roughness: 0.4, metalness: 0.1, envMapIntensity: 0.4, transparent: true, opacity: 0.92, flatShading: true });
    const mesh = new THREE.Mesh(geo, mat);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: "#e8f4ff", transparent: true, opacity: 0.28 }));
    mesh.add(edges);
    const mid = (a0 + a1) / 2;
    const dir = new THREE.Vector3(Math.cos(mid), Math.sin(mid), 0);
    const base = new THREE.Vector3(cx, cy, 0).add(dir.clone().multiplyScalar(0.025));
    mesh.position.copy(base);
    const w = { mesh, mat, edges, dir, base, plate: false, anim: null, offset: 0, spin: 0 };
    wedges.push(w); group.add(mesh);
  }
  group.scale.setScalar(1.35);
  scene.add(group);
  return { group, wedges };
}

function plateMaterial(w) {
  w.mat.color.copy(METAL); w.mat.emissive.set("#2a3040"); w.mat.emissiveIntensity = 0.2;
  w.mat.metalness = 1; w.mat.roughness = 0.18; w.mat.envMapIntensity = 1.3; w.mat.opacity = 1; w.mat.transparent = false;
  w.edges.material.color.set("#ffffff"); w.edges.material.opacity = 0.5;
}

function studioEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene();
  const geo = new THREE.SphereGeometry(10, 48, 24);
  const cols = [], p = geo.attributes.position, c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) / 10, x = p.getX(i) / 10;
    if (y > 0.55) c.set("#f2f6ff"); else if (y > 0.1) c.set("#6c7fb8").lerp(new THREE.Color("#75e5e2"), Math.max(0, x)); else if (y > -0.2) c.set("#a48bff"); else c.set("#0b1020");
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  s.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6, 2), new THREE.MeshBasicMaterial({ color: "#ffffff" }));
  panel.position.set(4, 3, 5); panel.lookAt(0, 0, 0); s.add(panel);
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}

function lights(scene) {
  scene.add(new THREE.AmbientLight("#8090c0", 0.7));
  const k = new THREE.PointLight("#bfe9ff", 40, 20); k.position.set(3, 3, 4); scene.add(k);
  const r = new THREE.PointLight("#a48bff", 30, 20); r.position.set(-4, -1, 2); scene.add(r);
  const b = new THREE.PointLight("#ffffff", 18, 20); b.position.set(0, 4, -3); scene.add(b);
  return { k, r, b };
}

function sparks(scene) {
  const N = 160, pos = new Float32Array(N * 3), vel = [];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ size: 0.05, color: "#fff2c7", transparent: true, opacity: 0 });
  const pts = new THREE.Points(g, m); scene.add(pts);
  for (let i = 0; i < N; i++) vel.push(new THREE.Vector3());
  let life = 0;
  return {
    burst(origin) {
      for (let i = 0; i < N; i++) { pos.set([origin.x, origin.y, origin.z], i * 3); vel[i].set((Math.random() - 0.5) * 0.12, Math.random() * 0.1, (Math.random() - 0.5) * 0.12); }
      life = 1;
    },
    step() {
      if (life <= 0) { m.opacity = 0; return; }
      life -= 0.02; m.opacity = life;
      for (let i = 0; i < N; i++) { pos[i * 3] += vel[i].x; pos[i * 3 + 1] += vel[i].y; pos[i * 3 + 2] += vel[i].z; vel[i].y -= 0.004; }
      g.attributes.position.needsUpdate = true;
    }
  };
}

export function createTeseo(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
  camera.position.set(0, 0.05, 5.6);
  scene.environment = studioEnv(renderer);
  lights(scene);
  const head = makeHead(scene);
  const sp = sparks(scene);
  let heartbeatOn = true;
  const clock = new THREE.Clock();
  function frame() {
    const t = clock.getElapsedTime();
    fit(renderer, camera, canvas);
    head.group.rotation.y = reduce ? 0.3 : Math.sin(t * 0.6) * 0.65;
    const beat = 1 + Math.max(0, Math.sin(t * 5.2)) * 0.025 * (heartbeatOn ? 1 : 0);
    head.group.scale.setScalar(1.35 * beat);
    head.group.position.y = 0.12 + Math.sin(t * 1.2) * 0.04;
    head.wedges.forEach(w => {
      if (w.anim) {
        w.anim.t += 0.018;
        const k = w.anim.t;
        // salir, girar, volver con rebote
        w.offset = k < 0.4 ? (k / 0.4) * 0.9 : k < 1 ? 0.9 * (1 - easeOutBack((k - 0.4) / 0.6)) : 0;
        w.spin = k < 1 ? Math.sin(k * Math.PI) * Math.PI : 0;
        if (!w.anim.swapped && k >= 0.4) { w.anim.swapped = true; plateMaterial(w); w.anim.onSwap && w.anim.onSwap(); }
        if (k >= 1) { w.anim = null; w.offset = 0; w.spin = 0; sp.burst(w.mesh.getWorldPosition(new THREE.Vector3())); }
      }
      w.mesh.position.copy(w.base).addScaledVector(w.dir, w.offset);
      w.mesh.rotation.y = w.spin;
    });
    sp.step();
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
  return {
    plate(i, instant = false, onSwap) {
      const w = head.wedges[i]; if (!w || w.plate) return;
      w.plate = true;
      if (instant || reduce) { plateMaterial(w); return; }
      w.anim = { t: 0, swapped: false, onSwap };
    }
  };
}
function easeOutBack(x) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }

/* ---------- Finales ---------- */
export function createEnding(canvas, type, plates) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);
  camera.position.set(0, 0.1, 5.4);
  scene.environment = studioEnv(renderer);
  const L = lights(scene);
  const head = makeHead(scene);
  plates.forEach((p, i) => { if (p) plateMaterial(head.wedges[i]); });
  const clock = new THREE.Clock();
  const extra = {};
  let stopped = false;

  if (type === "ascend") {
    const shape = new THREE.Shape(HEART.map(p => p.clone().multiplyScalar(0.82)));
    const cg = new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 4, curveSegments: 8 });
    cg.translate(0, 0, -0.15);
    const core = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: "#e4e9f0", metalness: 1, roughness: 0.1, envMapIntensity: 1.8 }));
    core.scale.setScalar(1.35); scene.add(core); extra.core = core;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 16), new THREE.MeshBasicMaterial({ color: "#ff4d6d" }));
    eye.position.set(0, 0.05, 0.4); core.add(eye); extra.eye = eye;
    const eyeL = new THREE.PointLight("#ff4d6d", 0, 4); eyeL.position.set(0, 0.05, 0.8); core.add(eyeL); extra.eyeL = eyeL;
  }
  if (type === "disconnect") {
    const N = 1600, pos = new Float32Array(N * 3), seed = [];
    while (seed.length < N) { const x = (Math.random() - 0.5) * 2, y = (Math.random() - 0.5) * 2; if (insideHeart(x, y)) seed.push([x * 1.35, y * 1.35, (Math.random() - 0.5) * 0.4, Math.random()]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, color: "#9fe8ff", transparent: true, opacity: 0.9 }));
    head.group.add(pts); pts.scale.setScalar(1 / 1.35); extra.dust = { g, pos, seed, N };
  }
  if (type === "collective") {
    const N = 3200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const row = Math.floor(i / 80), c = i % 80;
      pos.set([(c - 40) * 0.16 + (row % 2) * 0.08, -1.9 + Math.random() * 0.05, -1 - row * 0.22], i * 3);
      col.set([0.3, 0.35, 0.45], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.06, vertexColors: true }));
    scene.add(pts); extra.crowd = { g, col, N, lit: 0 };
    head.group.scale.setScalar(0.95); head.group.position.y = 0.45;
  }
  if (type === "negotiate") {
    const pts = [];
    let x = 0.02, y = 0.62;
    while (y > -0.95) { pts.push(new THREE.Vector3(x, y, 0.27)); y -= 0.09 + Math.random() * 0.07; x += (Math.random() - 0.5) * 0.2; }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    g.setDrawRange(0, 0);
    const crack = new THREE.Line(g, new THREE.LineBasicMaterial({ color: "#ffffff" }));
    head.group.add(crack); extra.crack = { g, n: pts.length };
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.2), new THREE.MeshStandardMaterial({ color: "#9fb5d6", metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.14 }));
    mirror.position.z = 0.265; head.group.add(mirror);
  }
  if (type === "resist") {
    const N = 260, pos = new Float32Array(N * 3), seed = [];
    for (let i = 0; i < N; i++) seed.push([(Math.random() - 0.5) * 3, Math.random() * 4 - 2, (Math.random() - 0.5) * 2, 0.004 + Math.random() * 0.01]);
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    scene.add(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, color: "#ffcf8a", transparent: true, opacity: 0.75 })));
    extra.embers = { g, pos, seed, N };
    L.k.color.set("#ffd8a0");
  }

  function frame() {
    if (stopped) return;
    const t = clock.getElapsedTime();
    fit(renderer, camera, canvas);
    head.group.rotation.y = type === "negotiate" ? Math.sin(t * 0.5) * 0.25 : Math.sin(t * 0.5) * 0.6;
    if (type === "ascend") {
      const k = Math.min(1, Math.max(0, (t - 1.6) / 2.2));
      head.wedges.forEach((w, i) => {
        w.mesh.position.copy(w.base).addScaledVector(w.dir, easeOut(k) * (0.9 + (i % 3) * 0.2));
        w.mesh.position.z += easeOut(k) * ((i % 2 ? 1 : -1) * 0.4);
        w.mesh.rotation.y = k * (i % 2 ? 0.5 : -0.5);
        w.mat.transparent = true; w.mat.opacity = 1 - k * 0.9; w.edges.material.opacity = 0.5 * (1 - k);
      });
      extra.core.rotation.y = Math.sin(t * 0.5) * 0.6; extra.core.scale.setScalar(1.35 * (0.6 + 0.4 * easeOut(k)));
      extra.eye.visible = k > 0.5; extra.eyeL.intensity = k * 5 * (0.7 + 0.3 * Math.sin(t * 4));
    }
    if (type === "disconnect") {
      const k = Math.min(1, Math.max(0, (t - 1.2) / 4));
      head.wedges.forEach(w => { w.mat.transparent = true; w.mat.opacity = 0.88 * (1 - k); w.edges.material.opacity = 0.25 * (1 - k); });
      const d = extra.dust;
      for (let i = 0; i < d.N; i++) {
        const s = d.seed[i], kk = Math.max(0, k * 1.6 - s[3] * 0.6);
        d.pos[i * 3] = s[0] * (1 + kk * 1.8) + Math.sin(t + i) * kk * 0.3;
        d.pos[i * 3 + 1] = s[1] + kk * 2.6;
        d.pos[i * 3 + 2] = s[2] - kk * 4;
      }
      d.g.attributes.position.needsUpdate = true;
    }
    if (type === "collective") {
      const c = extra.crowd; const target = Math.min(c.N, Math.floor((t - 0.8) * 700));
      while (c.lit < target) { const i = c.lit++; c.col.set([0.45 + Math.random() * 0.1, 0.9, 0.88], i * 3); }
      c.g.attributes.color.needsUpdate = true;
    }
    if (type === "negotiate") {
      const k = Math.min(1, Math.max(0, (t - 1.4) / 1.2));
      extra.crack.g.setDrawRange(0, Math.floor(k * extra.crack.n));
    }
    if (type === "resist") {
      const e = extra.embers;
      for (let i = 0; i < e.N; i++) { const s = e.seed[i]; s[1] += s[3]; if (s[1] > 2.2) s[1] = -2; e.pos.set([s[0] + Math.sin(t + i) * 0.05, s[1], s[2]], i * 3); }
      e.g.attributes.position.needsUpdate = true;
      L.k.intensity = 40 + Math.sin(t * 2) * 8;
    }
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
  return { dispose() { stopped = true; renderer.dispose(); } };
}
function easeOut(x) { return 1 - Math.pow(1 - x, 3); }
