// EVER flagship: one continuous WebGL scene behind the whole page.
// The globe of dives (with live booking arcs) and the EVER pin (in pieces that
// reassemble) share one canvas; page sections drive where everything sits.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const canvas = document.getElementById('gl');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { document.body.classList.add('no-gl'); throw e; }

// device tiers: weaker devices get a lighter scene
const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
const low = mem <= 4 || cores <= 4 || innerWidth < 700;
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
camera.position.set(0, 0, 9);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

scene.add(new THREE.AmbientLight(0x8fb2ff, 0.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 4, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0x5f8dff, 2.5);
rim.position.set(-5, -2, -3); scene.add(rim);

const rad = Math.PI / 180;
const ll = (lat, lon, r) => new THREE.Vector3(
  r * Math.cos(lat * rad) * Math.sin(lon * rad),
  r * Math.sin(lat * rad),
  r * Math.cos(lat * rad) * Math.cos(lon * rad));

// ---------------- the globe ----------------
const R = 1.6;
const globe = new THREE.Group(); scene.add(globe);
const spin = new THREE.Group(); globe.add(spin);

// ocean sphere with a soft blue edge glow
const ocean = new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 64, 64), new THREE.ShaderMaterial({
  transparent: true, uniforms: { uO: { value: 1 } },
  vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
  fragmentShader: `uniform float uO; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.-max(dot(vN,vV),0.),2.5); vec3 c = mix(vec3(.04,.12,.38), vec3(.35,.55,1.), f); gl_FragColor = vec4(c, (.92*(1.-f)+f)*uO); }`
}));
spin.add(ocean);
const halo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.18, 64, 64), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uO: { value: 1 } },
  vertexShader: `varying vec3 vN; void main(){ vN = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uO; varying vec3 vN; void main(){ float i = pow(.68 - dot(vN, vec3(0,0,1.)), 3.); gl_FragColor = vec4(.3,.5,1.,1.)*i*uO*.7; }`
}));
globe.add(halo);

// land as dots
const L = window.EVER_LAND || [];
const step = low ? 2 : 1, pos = [];
for (let i = 0; i < L.length / 2; i += step) { const v = ll(L[i * 2 + 1] / 10, L[i * 2] / 10, R); pos.push(v.x, v.y, v.z); }
const dotGeo = new THREE.BufferGeometry(); dotGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
const dotMat = new THREE.PointsMaterial({ color: 0xdfe8ff, size: low ? 0.036 : 0.03, transparent: true, opacity: 0.9, depthWrite: false });
spin.add(new THREE.Points(dotGeo, dotMat));

// dive sites and home cities
const DIVES = window.EVER_DIVES;
const CITIES = [
  { k: 'Melbourne', lat: -37.81, lon: 144.96 }, { k: 'Sydney', lat: -33.87, lon: 151.21 }, { k: 'Auckland', lat: -36.85, lon: 174.76 },
  { k: 'London', lat: 51.5, lon: -0.12 }, { k: 'New York', lat: 40.71, lon: -74.0 }, { k: 'Singapore', lat: 1.35, lon: 103.8 },
  { k: 'Los Angeles', lat: 34.05, lon: -118.24 }, { k: 'Berlin', lat: 52.52, lon: 13.4 }];
const pinGeo = new THREE.SphereGeometry(0.03, 16, 16);
DIVES.forEach(d => {
  const m = new THREE.Mesh(pinGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
  m.position.copy(ll(d.lat, d.lon, R * 1.005)); spin.add(m); d.mesh = m;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.045, 0.06, 32), new THREE.MeshBasicMaterial({ color: 0x8fb2ff, transparent: true, side: THREE.DoubleSide }));
  ring.position.copy(ll(d.lat, d.lon, R * 1.006)); ring.lookAt(0, 0, 0); spin.add(ring); d.ring = ring;
});

// live booking arcs
const arcs = [];
function makeArc(from, to) {
  const a = ll(from.lat, from.lon, R), b = ll(to.lat, to.lon, R);
  const mid = a.clone().add(b).multiplyScalar(0.5); const h = 1 + a.distanceTo(b) * 0.28;
  mid.normalize().multiplyScalar(R * h);
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  const pts = curve.getPoints(80);
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: 0x9fc0ff, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(g, mat); line.geometry.setDrawRange(0, 0); spin.add(line);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
  spin.add(head);
  return { line, head, pts, t: 0, life: 0 };
}
function newBooking() {
  const d = DIVES[Math.floor(Math.random() * DIVES.length)], c = CITIES[Math.floor(Math.random() * CITIES.length)];
  arcs.push(makeArc(c, d));
  if (arcs.length > 7) { const o = arcs.shift(); spin.remove(o.line, o.head); o.line.geometry.dispose(); }
  window.dispatchEvent(new CustomEvent('ever-booking', { detail: { city: c.k, dive: d.k } }));
}

// ---------------- the EVER pin, in pieces ----------------
function pinFaceTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  const g = x.createRadialGradient(400, 360, 60, 512, 512, 520); g.addColorStop(0, '#3a6df0'); g.addColorStop(1, '#0a1f5c');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 6; x.beginPath(); x.arc(512, 512, 440, 0, 7); x.stroke();
  x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  x.lineWidth = 22; x.beginPath(); x.arc(470, 560, 92, 0, 7); x.stroke();
  x.lineWidth = 18; x.beginPath(); x.arc(560, 410, 54, 0, 7); x.stroke();
  x.beginPath(); x.arc(488, 300, 30, 0, 7); x.fill();
  x.font = '200 108px Inter, sans-serif'; x.textAlign = 'center'; x.fillText('SILFRA', 512, 790);
  x.font = '500 40px Inter, sans-serif'; x.fillText('E V E R', 512, 190);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t;
}
function pinBackTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#c9d3e8'; x.fillRect(0, 0, 1024, 1024);
  x.fillStyle = '#4a5a86'; x.textAlign = 'center';
  x.font = '500 46px Inter, sans-serif'; x.fillText('N O .', 512, 380);
  x.font = '200 240px Inter, sans-serif'; x.fillText('0347', 512, 600);
  x.font = '400 40px Inter, sans-serif'; x.fillText('16 SEP 2027 · 18 M', 512, 700);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const pin = new THREE.Group(); scene.add(pin);
const metal = new THREE.MeshStandardMaterial({ color: 0xdfe6f5, metalness: 1, roughness: 0.22 });
const face = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 96), [
  metal, new THREE.MeshStandardMaterial({ map: pinFaceTexture(), metalness: 0.15, roughness: 0.18 }), metal]);
face.rotation.x = Math.PI / 2;
const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.07, 32, 128), metal);
const back = new THREE.Mesh(new THREE.CircleGeometry(0.98, 96), new THREE.MeshStandardMaterial({ map: pinBackTexture(), metalness: 0.6, roughness: 0.35 }));
back.rotation.y = Math.PI;
const clasp = new THREE.Group();
const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 24), metal); post.rotation.x = Math.PI / 2; post.position.z = -0.25;
const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x1b2f6b, metalness: 0.4, roughness: 0.4 }));
cap.rotation.x = Math.PI / 2; cap.position.z = -0.55; clasp.add(post, cap);
const parts = [
  { m: face, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(-0.2, 0.25, 0.4), rot: new THREE.Euler(0.25, -0.5, 0.1) },
  { m: rimMesh, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(1.4, 0.9, 1.4), rot: new THREE.Euler(-0.6, 0.9, 0.2) },
  { m: back, home: new THREE.Vector3(0, 0, -0.045), out: new THREE.Vector3(-1.6, -0.6, -1.2), rot: new THREE.Euler(0.4, 0.8, -0.3) },
  { m: clasp, home: new THREE.Vector3(0, 0.66, -0.05), out: new THREE.Vector3(0.9, -1.4, -2.2), rot: new THREE.Euler(1.1, 0.3, 0.6) }];
parts.forEach(p => { const w = new THREE.Group(); w.add(p.m); pin.add(w); p.w = w; });
pin.scale.setScalar(1.05);

// ---------------- the dive mask, built in 3D ----------------
// The lens follows the EVER mask outline. Silicone frame, metal lens ring,
// glass with a moving reflection, and a ribbed strap that curves back.
const LENS = 'M430 270C430 240 450 230 480 230L1120 230C1150 230 1170 240 1170 270L1170 500C1170 580 1120 630 1040 630L930 630C890 630 870 600 855 570C845 550 830 540 800 540C770 540 755 550 745 570C730 600 710 630 670 630L560 630C480 630 430 580 430 500Z';
const MW = 4, MK = 740 / MW;
const tx = (x, y) => [(x - 800) / MK, -(y - 430) / MK];
function lensShape() {
  const s = new THREE.Shape(), tok = LENS.match(/[MCLZ]|-?\d*\.?\d+/g); let i = 0;
  const num = () => +tok[i++];
  while (i < tok.length) {
    const c = tok[i++];
    if (c === 'M') { const [x, y] = tx(num(), num()); s.moveTo(x, y) }
    else if (c === 'L') { const [x, y] = tx(num(), num()); s.lineTo(x, y) }
    else if (c === 'C') { const a = tx(num(), num()), b = tx(num(), num()), e = tx(num(), num()); s.bezierCurveTo(a[0], a[1], b[0], b[1], e[0], e[1]) }
  }
  return s;
}
const lens = lensShape();
const lensPts = lens.getSpacedPoints(260); lensPts.pop();
let area = 0; lensPts.forEach((p, i) => { const q = lensPts[(i + 1) % lensPts.length]; area += p.x * q.y - q.x * p.y });
const offsetPts = d => lensPts.map((p, i) => {
  const a = lensPts[(i - 1 + lensPts.length) % lensPts.length], b = lensPts[(i + 1) % lensPts.length];
  const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize(), n = new THREE.Vector2(t.y, -t.x).multiplyScalar(area > 0 ? 1 : -1);
  return new THREE.Vector2(p.x + n.x * d, p.y + n.y * d);
});
const ring = (outer, inner) => { const s = new THREE.Shape(outer); s.holes.push(new THREE.Path(inner)); return s };

const mask = new THREE.Group(); scene.add(mask);
const maskBody = new THREE.Group(); mask.add(maskBody);
const silicone = new THREE.MeshStandardMaterial({ color: 0x061650, roughness: 0.4, metalness: 0, envMapIntensity: 0.22, transparent: true });
const frameGeo = new THREE.ExtrudeGeometry(ring(offsetPts(0.24), offsetPts(0.05)), { depth: 0.34, bevelEnabled: true, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 5, curveSegments: 48 });
frameGeo.translate(0, 0, -0.34);
maskBody.add(new THREE.Mesh(frameGeo, silicone));
const chrome = new THREE.MeshStandardMaterial({ color: 0xc9d4ee, metalness: 1, roughness: 0.25, envMapIntensity: 0.8, transparent: true });
const ringGeo = new THREE.ExtrudeGeometry(ring(offsetPts(0.075), lensPts), { depth: 0.42, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.012, bevelSegments: 2 });
ringGeo.translate(0, 0, -0.38);
maskBody.add(new THREE.Mesh(ringGeo, chrome));
// glass: mostly clear, a faint blue tint and a reflection that slides as you move
const glassMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { uS: { value: 0 }, uO: { value: 1 } },
  vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform float uS; uniform float uO; varying vec2 vP;
    void main(){ vec2 p = vP/vec2(${(MW / 2).toFixed(2)}, 1.1);
      float d = p.x*.55 + p.y - .35 + uS;
      float b = exp(-pow(d*5.,2.))*.06 + exp(-pow((d-.42)*16.,2.))*.05;
      float edge = smoothstep(.55,1.05,length(p*vec2(.9,1.)))*.12;
      gl_FragColor = vec4(mix(vec3(.55,.72,1.),vec3(1.),b*3.), (.02+b+edge*.6)*uO); }`
});
const glass = new THREE.Mesh(new THREE.ShapeGeometry(lens, 48), glassMat); glass.position.z = -0.1; maskBody.add(glass);
// strap
function strapTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#081745'; x.fillRect(0, 0, 512, 64);
  x.strokeStyle = 'rgba(143,178,255,.14)'; x.lineWidth = 2;
  for (let i = 0; i < 512; i += 8) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.stroke() }
  x.strokeStyle = 'rgba(255,255,255,.18)'; x.setLineDash([6, 6]); [7, 57].forEach(y => { x.beginPath(); x.moveTo(0, y); x.lineTo(512, y); x.stroke() });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const strapMat = new THREE.MeshStandardMaterial({ map: strapTex(), roughness: 0.85, envMapIntensity: 0.3, metalness: 0, side: THREE.DoubleSide, transparent: true });
[-1, 1].forEach(sd => {
  const g = new THREE.PlaneGeometry(6, 0.42, 80, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 3; p.setX(i, sd * (MW / 2 + 0.26 + u)); p.setZ(i, -0.2 - 0.09 * u * u) }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, strapMat); m.position.y = 0.03; maskBody.add(m);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.58, 0.2), chrome); buckle.position.set(sd * (MW / 2 + 0.27), 0.03, -0.18); maskBody.add(buckle);
});
const maskMats = [silicone, chrome, strapMat];

// ---------------- marine snow and bubbles ----------------
function cloud(n, spread, size, color) {
  const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * spread[0]; a[i * 3 + 1] = (Math.random() - .5) * spread[1]; a[i * 3 + 2] = (Math.random() - .5) * spread[2] }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  const m = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0, depthWrite: false }); const p = new THREE.Points(g, m); scene.add(p); return p;
}
const snow = cloud(low ? 350 : 800, [18, 12, 12], 0.02, 0xcfdcff);
const bubbles = cloud(low ? 60 : 140, [7, 12, 6], 0.05, 0xffffff);

// ---------------- the globe you can spin and tap ----------------
const hits = new THREE.Group(); spin.add(hits);
const hitMat = new THREE.MeshBasicMaterial({ visible: false });
DIVES.forEach(d => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), hitMat); h.position.copy(d.mesh.position); h.userData.key = d.key; hits.add(h) });
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let rotY = 0, rotX = 0.35, velY = 0, focus = null, fz = 0, inter = false, drag = null, hoverKey = null;
function pickAt(cx, cy) {
  ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera);
  const camDir = new THREE.Vector3(), c = new THREE.Vector3(); globe.getWorldPosition(c);
  for (const h of ray.intersectObjects(hits.children)) {
    const w = new THREE.Vector3(); h.object.getWorldPosition(w);
    camDir.copy(camera.position).sub(c).normalize();
    if (w.sub(c).normalize().dot(camDir) > 0.15) return h.object.userData.key;
  }
  return null;
}
function onGlobe(cx, cy) {
  const c = new THREE.Vector3(); globe.getWorldPosition(c); const e = c.clone().add(new THREE.Vector3(R * globe.scale.x, 0, 0));
  c.project(camera); e.project(camera);
  const sx = (c.x + 1) / 2 * innerWidth, sy = (1 - c.y) / 2 * innerHeight, r = Math.abs(e.x - c.x) / 2 * innerWidth * 1.08;
  return Math.hypot(cx - sx, cy - sy) < r;
}
const busy = t => t.closest && t.closest('a,button,input,select,textarea,label,.search,.gcard,.hdr,.util,.card,.toast,.capture,form');
addEventListener('pointerdown', e => {
  if (!inter || busy(e.target) || !onGlobe(e.clientX, e.clientY)) return;
  drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now() }; velY = 0;
  document.documentElement.classList.add('g-grab');
});
addEventListener('pointermove', e => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6 && focus) { focus = null; dispatchEvent(new CustomEvent('ever-pick', { detail: { key: null } })) }
    rotY += dx * 0.006; velY = dx * 0.006; rotX = Math.max(-0.5, Math.min(1.1, rotX + dy * 0.004)); return;
  }
  if (!inter || e.pointerType !== 'mouse') return;
  const k = busy(e.target) ? null : pickAt(e.clientX, e.clientY);
  if (k !== hoverKey) { hoverKey = k; document.documentElement.classList.toggle('g-hov', !!k) }
  dispatchEvent(new CustomEvent('ever-hover', { detail: { key: k, x: e.clientX, y: e.clientY } }));
});
addEventListener('pointerup', e => {
  if (!drag) return; document.documentElement.classList.remove('g-grab');
  const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0), quick = performance.now() - drag.t < 450; drag = null;
  if (moved < 8 && quick) { const k = pickAt(e.clientX, e.clientY); if (k) window.EVER_GLOBE.focus(k) }
});
addEventListener('pointercancel', () => { drag = null; document.documentElement.classList.remove('g-grab') });
const wrapAng = (from, to) => from + ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
window.EVER_GLOBE = {
  focus(k) { const d = DIVES.find(x => x.key === k); if (!d) return; focus = d; dispatchEvent(new CustomEvent('ever-pick', { detail: { key: k } })) },
  clear() { focus = null; dispatchEvent(new CustomEvent('ever-pick', { detail: { key: null } })) },
  get key() { return focus && focus.key }
};

// ---------------- scene states from the page ----------------
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  camera.position.z = w < h ? 13 : 9;
}
addEventListener('resize', resize); resize();

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = e.clientY / innerHeight * 2 - 1; });
let tilt = null;
addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt = { x: Math.max(-1, Math.min(1, e.gamma / 30)), y: Math.max(-1, Math.min(1, (e.beta - 40) / 30)) }; });

const S = { gx: 0, gy: 0, gs: 1, go: 1, px: 0, py: 0, ps: 1, po: 0, assemble: 0, flip: 0, mz: 1, gm: 0, snow: 0, inter: 0 };
const lerp = (a, b, t) => a + (b - a) * t, sm = x => x * x * (3 - 2 * x);
const clock = new THREE.Clock(); let nextBook = 1.2;
const tanH = Math.tan(camera.fov / 2 * rad);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const target = (window.EVER_STATE && window.EVER_STATE()) || S;
  for (const k in S) if (k in target) S[k] = lerp(S[k], target[k], reduce ? 1 : 1 - Math.pow(0.0015, dt));
  if (target.jump) { S.mz = target.mz; S.gm = target.gm }

  // depth parallax: near things move more than far things
  const mx = tilt ? tilt.x : mouse.x, my = tilt ? tilt.y : mouse.y;
  mouse.sx = lerp(mouse.sx, mx, 0.05); mouse.sy = lerp(mouse.sy, my, 0.05);
  const camZ = innerWidth < innerHeight ? 13 : 9;
  camera.position.x = mouse.sx * 0.35; camera.position.y = -mouse.sy * 0.25; camera.lookAt(0, 0, 0);

  // the mask: sized to the screen, tilts with you, and you pass through its glass as you scroll
  const M0 = 2.2, dist = camZ - M0, visH = 2 * dist * tanH, visW = visH * camera.aspect;
  const fit = Math.min(1.1, (camera.aspect < 1 ? 0.95 : 0.78) * visW / (MW + 0.6), 0.47 * visH / 2.75), my0 = visH * 0.11;
  const mz = sm(Math.min(1, Math.max(0, S.mz)));
  mask.visible = mz < 0.985;
  mask.position.set(0, my0 * (1 - mz) + (reduce ? 0 : Math.sin(t * 0.8) * 0.03 * (1 - mz)), lerp(M0, camZ + 0.6, mz));
  mask.scale.setScalar(fit * (1 + mz * 0.6));
  mask.rotation.set(mouse.sy * 0.16 * (1 - mz), mouse.sx * 0.3 * (1 - mz), (reduce ? 0 : Math.sin(t * 0.5) * 0.012));
  const mo = 1 - Math.max(0, (mz - 0.85) / 0.15); maskMats.forEach(m => m.opacity = mo);
  glassMat.uniforms.uO.value = mo; glassMat.uniforms.uS.value = mouse.sx * 0.25 - mouse.sy * 0.15;

  // the globe: inside the lens at the top of the page, then out into the page
  const narrow = innerWidth < 900, ratio = camZ / dist;
  const free = { x: narrow ? S.gx * 0.3 : S.gx, y: narrow ? S.gy + 0.6 : S.gy, s: S.gs * (narrow ? 0.85 : 1) };
  const inM = { x: 0, y: (my0 + 0.18 * fit) * ratio, s: 1.5 * fit * ratio / (2 * R) };
  const gm = Math.min(1, Math.max(0, S.gm));
  fz = lerp(fz, focus ? 1 : 0, reduce ? 1 : 1 - Math.pow(0.02, dt));
  const shift = !narrow && free.x > 1 ? -1.7 * fz * (1 - gm) : 0;
  globe.position.set(lerp(free.x, inM.x, gm) + shift, lerp(free.y, inM.y, gm), 0);
  globe.scale.setScalar(lerp(free.s, inM.s, gm) * (1 + fz * (0.55 - gm * 0.15)));
  globe.visible = S.go > 0.01;
  ocean.material.uniforms.uO.value = S.go; halo.material.uniforms.uO.value = S.go * (1 - fz * 0.5); dotMat.opacity = 0.85 * S.go;

  // spin: by itself, by hand, or turning to face the dive you tapped
  const was = inter; inter = S.inter > 0.5 && S.go > 0.6;
  if (was !== inter) { document.body.classList.toggle('g-int', inter); if (!inter && focus) window.EVER_GLOBE.clear() }
  if (focus) {
    const tY = wrapAng(rotY, -focus.lon * rad), tX = focus.lat * rad;
    const k = reduce ? 1 : 1 - Math.pow(0.03, dt); rotY = lerp(rotY, tY, k); rotX = lerp(rotX, tX, k); velY = 0;
  } else if (!drag) {
    rotY += velY; velY *= 0.94; if (!reduce) rotY += dt * 0.06; rotX = lerp(rotX, 0.35, dt * 0.6);
  }
  const free2 = 1 - fz;
  spin.rotation.y = rotY + mouse.sx * 0.25 * free2; spin.rotation.x = rotX + mouse.sy * 0.12 * free2;
  DIVES.forEach((d, i) => {
    const on = focus === d || hoverKey === d.key, s = on ? 1.6 + 0.3 * Math.sin(t * 4) : 1 + 0.5 * Math.sin(t * 2 + i);
    d.ring.scale.setScalar(s); d.ring.material.opacity = (on ? 1 : (1.4 - s)) * S.go; d.mesh.material.opacity = S.go;
    d.mesh.scale.setScalar(on ? 1.8 : 1); d.ring.material.color.setHex(on ? 0xffffff : 0x8fb2ff);
  });

  // marine snow drifts everywhere below the surface; bubbles rush past as you go through the glass
  const sp = snow.geometry.attributes.position;
  for (let i = 0; i < sp.count; i++) { let y = sp.getY(i) + dt * 0.05; if (y > 6) y = -6; sp.setY(i, y); sp.setX(i, sp.getX(i) + Math.sin(t * 0.3 + i) * dt * 0.02) }
  sp.needsUpdate = true; snow.material.opacity = S.snow * 0.55;
  const bp = bubbles.geometry.attributes.position, bub = Math.sin(Math.PI * Math.min(1, Math.max(0, S.mz))) * (reduce ? 0 : 1);
  for (let i = 0; i < bp.count; i++) { let y = bp.getY(i) + dt * (1.6 + (i % 5) * 0.4); if (y > 6) y = -6; bp.setY(i, y); bp.setX(i, bp.getX(i) + Math.sin(t * 3 + i) * dt * 0.1) }
  bp.needsUpdate = true; bubbles.material.opacity = bub * 0.7; bubbles.position.z = 4;

  // live bookings
  if (S.go > 0.3 && !reduce) { nextBook -= dt; if (nextBook <= 0) { newBooking(); nextBook = 2.6 + Math.random() * 1.6; } }
  arcs.forEach(a => {
    a.t = Math.min(1, a.t + dt * 0.55); a.life += dt;
    const n = Math.floor(a.pts.length * a.t); a.line.geometry.setDrawRange(0, n);
    const p = a.pts[Math.max(0, n - 1)]; a.head.position.copy(p);
    const fade = a.life > 5 ? Math.max(0, 1 - (a.life - 5) / 2) : 1;
    a.line.material.opacity = 0.95 * fade * S.go; a.head.material.opacity = (a.t < 1 ? 1 : fade) * S.go;
  });

  // pin
  pin.visible = S.po > 0.01;
  pin.position.set(narrow ? 0 : S.px, narrow ? S.py + 2.35 : S.py, 0);
  pin.scale.setScalar(S.ps * (narrow ? 0.62 : 1.05));
  const e = S.assemble, ease = e * e * (3 - 2 * e);
  parts.forEach((p, i) => {
    p.w.position.lerpVectors(p.out, p.home, ease);
    p.w.rotation.set(p.rot.x * (1 - ease), p.rot.y * (1 - ease), p.rot.z * (1 - ease));
    p.w.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.transparent = true; m.opacity = S.po; }); } });
  });
  pin.rotation.y = S.flip * Math.PI + (reduce ? 0 : Math.sin(t * 0.6) * 0.25 * (1 - S.flip)) + mouse.sx * 0.4;
  pin.rotation.x = 0.1 + mouse.sy * 0.25;

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.body.classList.add('gl-ready');
