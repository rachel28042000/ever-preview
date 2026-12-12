// EVER website: one small WebGL scene, the EVER pin in pieces that reassemble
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
      p.w.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => { m.transparent = true; m.opacity = S.po; }); } });
    });
    pin.rotation.y = S.flip * Math.PI + (reduce ? 0 : Math.sin(t * 0.6) * 0.25 * (1 - S.flip)) + mouse.sx * 0.4;
    pin.rotation.x = 0.1 + mouse.sy * 0.25;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
document.body.classList.add('gl-ready');
