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

const S = { gx: 0, gy: 0, gs: 1, go: 1, px: 0, py: 0, ps: 1, po: 0, assemble: 0, flip: 0 };
const lerp = (a, b, t) => a + (b - a) * t;
const clock = new THREE.Clock(); let nextBook = 1.2, autoRot = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const target = (window.EVER_STATE && window.EVER_STATE()) || S;
  for (const k in S) S[k] = lerp(S[k], target[k], reduce ? 1 : 1 - Math.pow(0.0015, dt));

  // depth parallax: near things move more than far things
  const mx = tilt ? tilt.x : mouse.x, my = tilt ? tilt.y : mouse.y;
  mouse.sx = lerp(mouse.sx, mx, 0.05); mouse.sy = lerp(mouse.sy, my, 0.05);
  camera.position.x = mouse.sx * 0.35; camera.position.y = -mouse.sy * 0.25; camera.lookAt(0, 0, 0);

  // globe
  const narrow = innerWidth < 900;
  globe.position.set(narrow ? S.gx * 0.3 : S.gx, narrow ? S.gy + 0.6 : S.gy, 0);
  globe.scale.setScalar(S.gs * (narrow ? 0.85 : 1));
  globe.visible = S.go > 0.01;
  ocean.material.uniforms.uO.value = S.go; halo.material.uniforms.uO.value = S.go; dotMat.opacity = 0.85 * S.go;
  if (!reduce) autoRot += dt * 0.06;
  spin.rotation.y = autoRot + mouse.sx * 0.25; spin.rotation.x = 0.35 + mouse.sy * 0.12;
  DIVES.forEach((d, i) => { const s = 1 + 0.5 * Math.sin(t * 2 + i); d.ring.scale.setScalar(s); d.ring.material.opacity = (1.4 - s) * S.go; d.mesh.material.opacity = S.go; });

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
