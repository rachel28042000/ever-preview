// EVER website: the opening globe. The same white dots as the map, on a navy globe that opens
// facing the Pacific and turns slowly. Drag to spin it. Scrolling zooms in on the Indo-Pacific
// until the dives there are named with their "from" prices, then the page carries on.
// Each dive is an HTML pin over the canvas, so its photo grows out of the dot exactly as on the map.
import * as THREE from 'three';

const E = window.EVER, $ = s => document.querySelector(s);
const intro = $('#intro'), wrap = $('#globe'), canvas = wrap.querySelector('canvas'), pins = $('#gpins');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches;
const small = innerWidth < 700, R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const wrapDeg = a => ((a + 540) % 360) - 180;

// where the camera looks: the Pacific to start, then the Indo-Pacific when you scroll in
const START = { lon: -172, lat: -6 }, FOCUS = { lon: 150, lat: -4 };
const window_end = () => intro.offsetTop + intro.offsetHeight - innerHeight;
window.EVER_HERO_END = window_end;
if (reduce) intro.classList.add('still');

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: small ? 'low-power' : 'high-performance' }) }
catch (e) { intro.classList.add('still', 'noglobe') }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const G = new THREE.Group(); G.rotation.order = 'XYZ'; scene.add(G);
  const v3 = (lat, lon, r = 1) => { const a = lat * R, b = lon * R; return new THREE.Vector3(r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)) };

  // the globe itself: a navy sphere a touch lighter than the page, so it reads as a globe
  G.add(new THREE.Mesh(new THREE.SphereGeometry(.99, small ? 48 : 72, small ? 32 : 48), new THREE.MeshBasicMaterial({ color: 0x0C2472 })));

  // the land: the same dots as the flat map, round, fading towards the edge of the globe
  const L = window.EVER_LAND || [], pos = new Float32Array(L.length / 2 * 3);
  for (let i = 0, j = 0; i < L.length; i += 2, j += 3) { const p = v3(L[i + 1] / 10, L[i] / 10); pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = p.z }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uSize: { value: 1 } },
    vertexShader: `uniform float uSize; varying float vF;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * position);
        vF = clamp(dot(n, normalize(-mv.xyz)) * 2.2, 0.0, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uSize / -mv.z; }`,
    fragmentShader: `varying float vF;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 1.0, 1.0, smoothstep(0.5, 0.36, d) * (0.25 + 0.6 * vF)); }`
  });
  G.add(new THREE.Points(geo, mat));

  // the dives: HTML pins, the same markup as the flat map
  const pin = d => `<button class="wp" data-k="${d.key}" aria-label="${E.esc(d.k)}, ${E.esc(d.pl)}, from ${E.money(d.pr)}"><s class="wph" style="background-image:url(../../img/${d.img})"></s><i></i><span class="wl"><b>${E.esc(d.k)}</b><em>${E.esc(d.pl.split(',').pop().trim())} · from ${E.money(d.pr)}</em></span></button>`;
  const paintPins = () => { pins.innerHTML = E.DV.map(pin).join(''); P.forEach(p => p.el = pins.querySelector(`[data-k="${p.d.key}"]`)) };
  const P = E.DV.map(d => ({ d, v: v3(d.lat, d.lon, 1.004), el: null }));
  paintPins(); addEventListener('ever-currency', paintPins);

  // size
  let W = 1, H = 1, dFar = 4.4, dNear = 2.3;
  function size() {
    W = wrap.clientWidth || 1; H = wrap.clientHeight || 1;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const t = Math.tan(15 * R), fit = Math.min(1, cam.aspect);
    dFar = 1 / (.9 * t * fit);                 // the whole globe fills about 90% of the space
    dNear = 1 + .36 / (t * Math.max(.75, fit)); // close enough to see a region, about 40 degrees across
    mat.uniforms.uSize.value = .024 * H * renderer.getPixelRatio() / (2 * t);
  }
  new ResizeObserver(size).observe(wrap); size();

  // turning: slowly on its own, or by dragging
  let spin = START.lon, tilt = START.lat, pan = 0, vel = 0, drag = null, idleAt = 0, z = 0;
  wrap.addEventListener('pointerdown', e => {
    if (e.target.closest('.wp')) return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false }; vel = 0;
  });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) > 3) { drag.moved = true; wrap.classList.add('drag') }
    const k = 150 / (H * (z > .5 ? 3 : 1));    // degrees per pixel, finer when zoomed in
    if (z > .5) pan = clamp(pan - dx * k, -60, 60); else { spin -= dx * k; vel = -dx * k }
    if (e.pointerType === 'mouse') tilt = clamp(tilt + dy * k, -45, 45);
  });
  const end = () => { if (drag) { drag = null; wrap.classList.remove('drag'); idleAt = performance.now() } };
  addEventListener('pointerup', end); addEventListener('pointercancel', end);

  // scroll: 0 at the top, 1 when the globe has zoomed into the region
  const progress = () => { if (reduce) return 0; const r = intro.getBoundingClientRect(), h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0 };

  const wv = new THREE.Vector3(), cp = new THREE.Vector3(), tmp = new THREE.Vector3();
  let last = performance.now(), labelsOn = false;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden || E.route().v !== 'home' || intro.getBoundingClientRect().bottom < 0) return;
    const p = progress(); z = ease(seg(p, .04, .8));
    if (!drag) {
      if (Math.abs(vel) > .01) { spin += vel; vel *= .92 }
      else if (!reduce && z === 0 && now - idleAt > 1500) spin -= dt * 2.2;   // about one turn every three minutes
    }
    // look direction: from wherever it has turned to, round to the Indo-Pacific as you scroll
    const lon = spin + wrapDeg(FOCUS.lon + pan - spin) * z, lat = tilt + (FOCUS.lat - tilt) * z;
    G.rotation.set(lat * R, -lon * R, 0);
    cam.position.set(0, 0, dFar + (dNear - dFar) * z); cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);

    // pins follow their place on the globe and hide round the back
    G.updateMatrixWorld(); cp.copy(cam.position);
    const shown = [];
    for (const q of P) {
      wv.copy(q.v).applyMatrix4(G.matrixWorld);
      const facing = tmp.copy(wv).normalize().dot(cp.clone().sub(wv).normalize());
      wv.project(cam);
      const x = (wv.x + 1) / 2 * W, y = (1 - wv.y) / 2 * H, inside = x > 24 && x < W - 24 && y > 12 && y < H - 12;
      q.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      const vis = facing > .12 && inside; q.el.classList.toggle('bk', !vis); q.x = x; q.y = y;
      if (vis) shown.push(q);
    }
    // zoomed in: name the dives in view, labels turned away from close neighbours
    const on = z > .9;
    if (on !== labelsOn) { pins.classList.toggle('near', on); labelsOn = on }
    if (on) for (const q of shown) q.el.classList.toggle('lft', q.x > W - 220 || shown.some(o => o !== q && o.x > q.x && o.x - q.x < 190 && Math.abs(o.y - q.y) < 34));
    else for (const q of P) q.el.classList.remove('lft');
  }
  requestAnimationFrame(frame);

  // a dive: hover shows its photo; click grows the photo to full screen and opens the dive
  pins.addEventListener('click', e => {
    const b = e.target.closest('.wp'); if (!b || pins.classList.contains('zooming')) return;
    if (!hover && !b.classList.contains('on')) { pins.querySelectorAll('.wp.on').forEach(x => x.classList.remove('on')); b.classList.add('on', 'held'); return }
    const d = E.byKey(b.dataset.k), r = b.getBoundingClientRect();
    if (reduce) { location.hash = '#/dive/' + d.key; return }
    pins.classList.add('zooming'); b.classList.add('on');
    const zm = $('#zoomer'); zm.style.backgroundImage = `url(../../img/${d.img})`;
    zm.style.setProperty('--x', (r.left + r.width / 2) + 'px'); zm.style.setProperty('--y', (r.top + r.height / 2) + 'px');
    zm.innerHTML = `<div><span class="mono">${E.esc(d.pl)}</span><b>${E.esc(d.k)}</b></div>`;
    zm.className = 'zoomer'; void zm.offsetWidth; zm.classList.add('grow');
    setTimeout(() => {
      window.EVER_SKIPCURTAIN = true; location.hash = '#/dive/' + d.key;
      setTimeout(() => { zm.classList.add('fade'); pins.classList.remove('zooming'); b.classList.remove('on') }, 250);
      setTimeout(() => { zm.className = 'zoomer' }, 1000);
    }, 1150);
  });
}
