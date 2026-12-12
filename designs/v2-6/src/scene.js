// EVER website: one small WebGL scene, the EVER dive watch in pieces that reassemble
// and flip as you scroll through How it works. The world map is plain SVG (js/map.js).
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

// ---------------- the EVER dive watch, in pieces ----------------
// Same animation as the pin it replaces: the parts drift in and lock together as you
// scroll How it works, then the watch turns over to show the dive engraved on its back.
const TAU = Math.PI * 2;
function tex(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); draw(x);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function logo(x, cx, cy, k) { // the EVER mark: three rising bubbles
  x.lineWidth = 7 * k; x.beginPath(); x.arc(cx - 8 * k, cy + 22 * k, 17 * k, 0, TAU); x.stroke();
  x.lineWidth = 6 * k; x.beginPath(); x.arc(cx + 12 * k, cy - 7 * k, 10 * k, 0, TAU); x.stroke();
  x.beginPath(); x.arc(cx - 3 * k, cy - 27 * k, 5.5 * k, 0, TAU); x.fill();
}
const dialTexture = () => tex(x => {
  const g = x.createRadialGradient(430, 400, 40, 512, 512, 540); g.addColorStop(0, '#2a5ad8'); g.addColorStop(.55, '#0e2a7a'); g.addColorStop(1, '#050f33');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.save(); x.translate(512, 512); x.globalAlpha = .07; x.strokeStyle = '#fff'; x.lineWidth = 1.2; // sunburst
  for (let i = 0; i < 180; i++) { x.rotate(TAU / 180); x.beginPath(); x.moveTo(0, 30); x.lineTo(0, 500); x.stroke() }
  x.restore(); x.save(); x.translate(512, 512);
  x.strokeStyle = 'rgba(255,255,255,.75)'; x.fillStyle = '#EAF1FF'; x.shadowColor = 'rgba(143,178,255,.9)';
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; x.save(); x.rotate(a); x.lineWidth = i % 5 ? 3 : 6; x.beginPath(); x.moveTo(0, -488); x.lineTo(0, i % 5 ? -462 : -448); x.stroke(); x.restore() }
  for (let h = 0; h < 12; h++) { // luminous hour markers
    x.save(); x.rotate(h / 12 * TAU); x.shadowBlur = 18;
    if (h === 0) { x.beginPath(); x.moveTo(-34, -430); x.lineTo(34, -430); x.lineTo(0, -362); x.closePath(); x.fill() }
    else if (h % 3 === 0) x.fillRect(-15, -432, 30, 86);
    else { x.beginPath(); x.arc(0, -404, 24, 0, TAU); x.fill() }
    x.restore();
  }
  x.restore(); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textAlign = 'center';
  logo(x, 512, 268, 1.25);
  x.font = '500 34px Inter, sans-serif'; x.fillText('E V E R', 512, 360);
  x.font = '200 70px Inter, sans-serif'; x.fillText('SILFRA', 512, 690);
  x.font = '400 26px Inter, sans-serif'; x.globalAlpha = .7; x.fillText('ICELAND · 18 M', 512, 736);
});
const bezelTexture = () => tex(x => {
  x.fillStyle = '#0a1a4c'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
  x.fillStyle = '#E8EEFB'; x.strokeStyle = '#E8EEFB'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 46px Inter, sans-serif';
  for (let m = 0; m < 60; m++) {
    x.save(); x.rotate(m / 60 * TAU);
    if (m === 0) { x.shadowColor = 'rgba(143,178,255,1)'; x.shadowBlur = 16; x.beginPath(); x.moveTo(-26, -496); x.lineTo(26, -496); x.lineTo(0, -452); x.closePath(); x.fill() }
    else if (m % 10 === 0) x.fillText(String(m), 0, -466);
    else if (m < 15) { x.lineWidth = 4; x.beginPath(); x.moveTo(0, -498); x.lineTo(0, m % 5 ? -478 : -456); x.stroke() }
    else if (m % 5 === 0) { x.beginPath(); x.arc(0, -470, 7, 0, TAU); x.fill() }
    x.restore();
  }
});
const backTexture = () => tex(x => { // the caseback, engraved with the dive
  const g = x.createRadialGradient(420, 380, 60, 512, 512, 560); g.addColorStop(0, '#eef2fa'); g.addColorStop(1, '#a9b4cc');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 1024);
  x.strokeStyle = 'rgba(60,76,120,.22)'; for (let r = 40; r < 512; r += 9) { x.lineWidth = 1; x.beginPath(); x.arc(512, 512, r, 0, TAU); x.stroke() }
  x.strokeStyle = 'rgba(60,76,120,.55)'; x.lineWidth = 3; x.beginPath(); x.arc(512, 512, 455, 0, TAU); x.stroke();
  x.fillStyle = '#3e4c78'; x.strokeStyle = '#3e4c78'; x.textAlign = 'center';
  x.font = '500 30px Inter, sans-serif'; const ring = 'E V E R   ·   D I V E   L O G   ·   E V E R   ·   D I V E   L O G   ·   ';
  x.save(); x.translate(512, 512); [...ring].forEach((ch, i) => { x.save(); x.rotate(i / ring.length * TAU); x.fillText(ch, 0, -405); x.restore() }); x.restore();
  logo(x, 512, 300, 1.1);
  x.font = '500 56px Inter, sans-serif'; x.fillText('SILFRA', 512, 445);
  x.font = '400 32px Inter, sans-serif'; x.fillText('DIVED 16 SEP 2027', 512, 510);
  x.fillText('18 M  ·  2 °C  ·  VIS 100 M', 512, 560);
  x.font = '200 120px Inter, sans-serif'; x.fillText('0347', 512, 700);
  x.font = '500 24px Inter, sans-serif'; x.fillText('N O .', 512, 588 + 140);
});

const pin = new THREE.Group(); scene.add(pin);
const watch = new THREE.Group(); watch.scale.setScalar(0.8); pin.add(watch);
const steel = new THREE.MeshStandardMaterial({ color: 0xdfe5f2, metalness: 1, roughness: 0.2 });
const brushed = new THREE.MeshStandardMaterial({ color: 0xc7cfdf, metalness: 1, roughness: 0.38 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x0b1840, metalness: 0.05, roughness: 0.75 });
const lume = new THREE.MeshStandardMaterial({ color: 0xeaf1ff, emissive: 0x8fb2ff, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.35 });

// case, with lugs
const caseG = new THREE.Group();
const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.28, 128), [brushed, steel, steel]); body.rotation.x = Math.PI / 2;
caseG.add(body);
[[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.5, 0.2), brushed); l.position.set(sx * 0.4, sy * 0.98, -0.02); caseG.add(l) });
// dial and hands
const dialG = new THREE.Group();
const dial = new THREE.Mesh(new THREE.CircleGeometry(0.8, 128), new THREE.MeshStandardMaterial({ map: dialTexture(), metalness: 0.25, roughness: 0.3 }));
dial.position.z = 0.142; dialG.add(dial);
function hand(w, len, tail, z, mat) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len + tail, 0.012), mat); m.position.y = (len - tail) / 2; g.add(m); g.position.z = z; dialG.add(g); return g }
const hrH = hand(0.07, 0.42, 0.06, 0.152, lume), minH = hand(0.05, 0.64, 0.08, 0.162, lume), secH = hand(0.014, 0.7, 0.16, 0.172, new THREE.MeshStandardMaterial({ color: 0x8fb2ff, emissive: 0x5f8dff, emissiveIntensity: 0.6 }));
hrH.rotation.z = -(10 + 8 / 60) / 12 * TAU; minH.rotation.z = -8 / 60 * TAU; // 10:08, the classic watch pose
const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 24), steel); hub.rotation.x = Math.PI / 2; hub.position.z = 0.178; dialG.add(hub);
// rotating bezel and crystal
const bezelG = new THREE.Group();
const insert = new THREE.Mesh(new THREE.RingGeometry(0.82, 1.0, 128), new THREE.MeshStandardMaterial({ map: bezelTexture(), metalness: 0.4, roughness: 0.25 }));
insert.position.z = 0.19; bezelG.add(insert);
const edge = new THREE.Mesh(new THREE.TorusGeometry(1.01, 0.05, 20, 160), steel); edge.position.z = 0.16; bezelG.add(edge);
const lip = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.018, 12, 128), steel); lip.position.z = 0.19; bezelG.add(lip);
const glass = new THREE.Mesh(new THREE.CircleGeometry(0.82, 96), new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.12 }));
glass.material.userData.o = 0.12; glass.position.z = 0.2; bezelG.add(glass);
// engraved caseback
const back = new THREE.Mesh(new THREE.CircleGeometry(0.92, 96), new THREE.MeshStandardMaterial({ map: backTexture(), metalness: 0.65, roughness: 0.32 }));
back.rotation.y = Math.PI; back.position.z = -0.142;
// crown at three o'clock
const crown = new THREE.Group();
const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 32), steel); cr.rotation.z = Math.PI / 2; cr.position.x = 1.08;
const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 16), brushed); stem.rotation.z = Math.PI / 2; stem.position.x = 0.99;
crown.add(cr, stem);
// rubber strap, top and bottom
function strap(sy) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.0, 0.09), rubber); m.position.set(0, sy * 0.5, 0); g.add(m); g.position.set(0, sy * 1.18, -0.06); g.rotation.x = sy * 0.32; return g }
const strapT = strap(1), strapB = strap(-1);
[caseG, dialG, bezelG, back, crown, strapT, strapB].forEach(o => watch.add(o));
const parts = [
  { m: caseG, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(-0.2, 0.25, 0.4), rot: new THREE.Euler(0.25, -0.5, 0.1) },
  { m: dialG, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(-1.3, 1.1, 1.6), rot: new THREE.Euler(-0.5, -0.7, 0.3) },
  { m: bezelG, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(1.6, 0.9, 1.4), rot: new THREE.Euler(-0.6, 0.9, 0.9) },
  { m: back, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(-1.7, -0.6, -1.2), rot: new THREE.Euler(0.4, 0.8, -0.3) },
  { m: crown, home: new THREE.Vector3(0, 0, 0), out: new THREE.Vector3(1.5, -0.4, -0.6), rot: new THREE.Euler(0.2, 0.6, 0.8) },
  { m: strapT, home: strapT.position.clone(), out: new THREE.Vector3(0.6, 2.6, -1.6), rot: new THREE.Euler(0.9, 0.3, 0.2) },
  { m: strapB, home: strapB.position.clone(), out: new THREE.Vector3(-0.5, -2.6, -1.8), rot: new THREE.Euler(-0.9, -0.2, -0.3) }];
parts.forEach(p => { p.base = p.m.rotation.clone(); const w = new THREE.Group(); watch.remove(p.m); p.m.position.set(0, 0, 0); p.m.rotation.copy(p.base); w.add(p.m); watch.add(w); p.w = w; });
pin.scale.setScalar(1.05);

// ---------------- scene state from the page ----------------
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

const S = { px: 2, py: 0, ps: 1, po: 0, assemble: 0, flip: 0 };
const lerp = (a, b, t) => a + (b - a) * t;
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  const target = (window.EVER_STATE && window.EVER_STATE()) || S;
  for (const k in S) if (k in target) S[k] = lerp(S[k], target[k], reduce ? 1 : 1 - Math.pow(0.0015, dt));
  const mx = tilt ? tilt.x : mouse.x, my = tilt ? tilt.y : mouse.y;
  mouse.sx = lerp(mouse.sx, mx, 0.05); mouse.sy = lerp(mouse.sy, my, 0.05);
  camera.position.x = mouse.sx * 0.35; camera.position.y = -mouse.sy * 0.25; camera.lookAt(0, 0, 0);

  const narrow = innerWidth < 900;
  pin.visible = S.po > 0.01;
  if (pin.visible) {
    pin.position.set(narrow ? 0 : S.px, narrow ? S.py + 2.35 : S.py, 0);
    pin.scale.setScalar(S.ps * (narrow ? 0.62 : 1.05));
    const e = S.assemble, ease = e * e * (3 - 2 * e);
    parts.forEach(p => {
      p.w.position.lerpVectors(p.out, p.home, ease);
      p.w.rotation.set(p.rot.x * (1 - ease), p.rot.y * (1 - ease), p.rot.z * (1 - ease));
      p.w.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.transparent = true; m.opacity = S.po * (m.userData.o ?? 1); }); } });
    });
    secH.rotation.z = reduce ? -0.6 : -(t % 60) / 60 * TAU; // the second hand keeps time
    bezelG.rotation.z = (1 - ease) * -0.9; // the bezel clicks round into place as it lands
    pin.rotation.y = S.flip * Math.PI + (reduce ? 0 : Math.sin(t * 0.6) * 0.25 * (1 - S.flip)) + mouse.sx * 0.4;
    pin.rotation.x = 0.1 + mouse.sy * 0.25;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.body.classList.add('gl-ready');
