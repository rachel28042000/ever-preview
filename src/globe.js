// EVER website: the opening globe. A photographic Earth made from NASA's Blue Marble imagery
// (public domain, January 2004 composite), lit from the front left, that opens facing the Pacific and turns slowly. Drag to spin it. Scrolling zooms in on the Indo-Pacific
// until the dives there are named with their "from" prices, then the page carries on.
// Each dive is an HTML pin over the canvas, so its photo grows out of the dot exactly as on the map.
// The scroll is a dive: the camera glides rather than jumps, and scrolling back up rewinds it the same way.
// The water deepens from teal to near-black blue, with very fine specks drifting past the camera,
// and small dive-computer readouts (depth, water, visibility, position) in the corner.
import * as THREE from 'three';

const E = window.EVER, $ = s => document.querySelector(s);
const intro = $('#intro'), sec = $('#where'), wrap = $('#globe'), canvas = wrap.querySelector('canvas'), pins = $('#gpins');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches;
const small = innerWidth < 700, R = Math.PI / 180;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const wrapDeg = a => ((a + 540) % 360) - 180;

// where the camera looks: the Pacific to start, then the Indo-Pacific when you scroll in
// it opens on the Pacific, then turns to the Indo-Pacific, where most of the best dives we offer are
const START = { lon: -172, lat: -6 };
// the tour: as you scroll, the globe flies east from dive to dive and stops on each one
const STOPS = ['sil', 'ras', 'fuv', 'sip', 'raj', 'tru', 'ran', 'gal'].map(E.byKey).filter(Boolean);
const smooth = x => x * x * (3 - 2 * x);
const window_end = () => intro.offsetTop + intro.offsetHeight - innerHeight;
window.EVER_HERO_END = window_end;
if (reduce) { intro.classList.add('still'); sec.classList.add('still') }

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: small ? 'low-power' : 'high-performance' }) }
catch (e) { sec.classList.add('still', 'noglobe') }

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 50);
  const G = new THREE.Group(); G.rotation.order = 'XYZ'; scene.add(G);
  const v3 = (lat, lon, r = 1) => { const a = lat * R, b = lon * R; return new THREE.Vector3(r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)) };

  // the globe itself: NASA's Blue Marble wrapped on a sphere, turned so the map's Greenwich meets longitude 0 here
  const big = !small && renderer.capabilities.maxTextureSize >= 4096;
  const tex = new THREE.TextureLoader().load(big ? 'img/earth-4k.jpg' : 'img/earth-2k.jpg', () => wrap.classList.add('lit'));
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // the oceans in this NASA image are near black, so they are tinted a deep sea blue; the land keeps its real colour
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, small ? 64 : 128, small ? 48 : 96), new THREE.ShaderMaterial({
    uniforms: { map: { value: tex } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec3 vN;
      void main(){ vec3 c = texture2D(map, vUv).rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float sea = 1.0 - smoothstep(0.006, 0.011, l);
        c = mix(c * 1.35, vec3(0.006, 0.026, 0.085) + c * 0.8, sea);
        float sun = max(dot(normalize(vN), normalize(vec3(-0.55, 0.35, 0.76))), 0.0);
        gl_FragColor = vec4(c * (0.42 + 0.9 * sun), 1.0);
        #include <colorspace_fragment>
      }`
  }));
  earth.rotation.y = -Math.PI / 2; G.add(earth);
  // background stays the v2.6 navy; no colour change on scroll
  const paintWater = () => {};

  // fine specks in the water, drifting slowly; the camera passes through them as it goes down
  const N = small ? 380 : 900, sp = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const zz = -1.5 + Math.random() * 6.4, spread = .35 + Math.max(0, 5 - zz) * .42;
    sp[i * 3] = (Math.random() - .5) * 2 * spread; sp[i * 3 + 1] = (Math.random() - .5) * 2 * spread; sp[i * 3 + 2] = zz; seed[i] = Math.random();
  }
  const sgeo = new THREE.BufferGeometry();
  sgeo.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sgeo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const smat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uPx: { value: 1 }, uA: { value: .5 } },
    vertexShader: `uniform float uT, uPx; attribute float seed; varying float vA;
      void main(){ vec3 p = position;
        p.y = mod(p.y + uT * (0.006 + seed * 0.01) + 6.0, 12.0) - 6.0;
        p.x += sin(uT * 0.15 + seed * 40.0) * 0.02;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = -mv.z;
        vA = smoothstep(0.15, 0.6, d) * (1.0 - smoothstep(4.0, 7.5, d)) * (0.35 + 0.65 * seed);
        gl_Position = projectionMatrix * mv; gl_PointSize = clamp(uPx * (0.5 + seed) / d, 1.0, 3.2); }`,
    fragmentShader: `uniform float uA; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard;
        gl_FragColor = vec4(0.82, 0.9, 1.0, smoothstep(0.5, 0.1, d) * vA * uA); }`
  });
  const specks = new THREE.Points(sgeo, smat); specks.frustumCulled = false; scene.add(specks);


  // the dives: HTML pins, the same markup as the flat map
  const pin = d => `<button class="wp" data-k="${d.key}" aria-label="${E.esc(d.k)}, ${E.esc(d.pl)}, from ${E.money(d.pr)}"><s class="wph" style="background-image:url(img/${d.img})"></s><i></i><span class="wl"><b>${E.esc(d.k)}</b><em>${E.esc(d.pl.split(',').pop().trim())} · from ${E.money(d.pr)}</em></span></button>`;
  const paintPins = () => { pins.innerHTML = E.DV.map(pin).join(''); P.forEach(p => { p.el = pins.querySelector(`[data-k="${p.d.key}"]`); p.tx = ''; p.vis = undefined }) };
  const P = E.DV.map(d => ({ d, v: v3(d.lat, d.lon, 1.004), el: null }));
  paintPins(); addEventListener('ever-currency', paintPins);

  // size
  let W = 1, H = 1, dFar = 4.4, dNear = 2.3;
  function size() {
    W = wrap.clientWidth || 1; H = wrap.clientHeight || 1;
    renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    const t = Math.tan(15 * R), fit = Math.min(1, cam.aspect);
    dFar = 1 / (.9 * t * fit);                 // the whole globe fills about 90% of the space
    dNear = 1 + .62 / (t * Math.max(.75, fit)); // close enough to see a region, with the globe's edge still in view
    smat.uniforms.uPx.value = .006 * H * renderer.getPixelRatio() / (2 * t);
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
  const progress = (r = sec.getBoundingClientRect()) => { if (reduce) return 0; const h = r.height - innerHeight; return h > 0 ? clamp(-r.top / h) : 0 };

  // the dive the tour is on: its pin shows its photo, and the caption gives its name, conditions and price
  const cap = $('#wcap'); let stopNow = null;
  function showStop(d) {
    if (d === stopNow) return; stopNow = d;
    pins.querySelectorAll('.wp.tour').forEach(x => x.classList.remove('tour', 'on'));
    if (!d) { cap.classList.remove('in'); return }
    const el = pins.querySelector(`[data-k="${d.key}"]`); if (el) el.classList.add('tour', 'on');
    cap.innerHTML = `<span class="mono">${E.esc(d.pl)}</span><h3>${E.esc(d.k)}</h3><p>${E.esc(d.tl)}</p>
      <dl class="drd"><div><dt>Water</dt><dd>${E.esc(d.water)}</dd></div><div><dt>Vis</dt><dd>${E.esc(d.vis)}</dd></div><div><dt>Depth</dt><dd>${E.esc(d.depth)}</dd></div></dl>
      <div class="dpr"><span>From <b>${E.money(d.pr)}</b></span><a class="btn w sm" href="#/dive/${d.key}">View dive</a></div>`;
    cap.classList.add('in');
  }
  addEventListener('ever-currency', () => { const d = stopNow; stopNow = null; showStop(d) });
  const wv = new THREE.Vector3(), cp = new THREE.Vector3(), tmp = new THREE.Vector3();
  let last = performance.now(), ps = progress();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden || E.route().v !== 'home') return;
    const sr = sec.getBoundingClientRect(); if (sr.bottom < 0 || sr.top > innerHeight) return;
    // the camera glides after the scroll: it keeps moving for a moment when you stop, and rewinds the same way
    const p = progress(sr); ps += (p - ps) * (1 - Math.exp(-dt * 3.2)); if (Math.abs(p - ps) < 1e-4) ps = p;
    // 0 to 6%: zoom in on the first dive. Then each dive in turn: hold on it, fly to the next, a little higher for long hops
    const zin = ease(seg(ps, 0, .06)), f = seg(ps, .06, .97) * (STOPS.length - 1);
    const i = Math.min(STOPS.length - 2, Math.floor(f)), k = smooth(seg(f - i, .35, .65)), A = STOPS[i], B = STOPS[i + 1];
    const dLon = wrapDeg(B.lon - A.lon), tLon = A.lon + dLon * k, tLat = A.lat + (B.lat - A.lat) * k;
    const hop = Math.sin(Math.PI * k) * clamp(Math.hypot(dLon, B.lat - A.lat) / 70);
    z = zin * (1 - .75 * hop);
    showStop(zin > .9 ? (k < .5 ? A : B) : null);
    const deep = seg(ps, 0, .95); paintWater(deep);
    smat.uniforms.uT.value = now / 1000; smat.uniforms.uA.value = .55 + deep * .35;

    if (!drag) {
      if (Math.abs(vel) > .01) { spin += vel; vel *= .92 }
      else if (!reduce && z === 0 && now - idleAt > 1500) spin -= dt * 2.2;   // about one turn every three minutes
    }
    // look direction: from wherever it has turned to, round to the Indo-Pacific as you scroll
    const lon = spin + wrapDeg(tLon + pan - spin) * zin, lat = tilt + (tLat - tilt) * zin;
    G.rotation.set(lat * R, -lon * R, 0);
    cam.position.set(0, 0, dFar + (dNear - dFar) * z); cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);

    // pins follow their place on the globe and hide round the back
    G.updateMatrixWorld(); cp.copy(cam.position);
    for (const q of P) {
      wv.copy(q.v).applyMatrix4(G.matrixWorld);
      const facing = tmp.copy(wv).normalize().dot(cp.clone().sub(wv).normalize());
      wv.project(cam);
      const x = (wv.x + 1) / 2 * W, y = (1 - wv.y) / 2 * H, inside = x > 24 && x < W - 24 && y > 12 && y < H - 12;
      const vis = facing > .12 && inside;
      if (vis || q.vis) { const tx = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; if (tx !== q.tx) { q.el.style.transform = tx; q.tx = tx } }
      if (vis !== q.vis) { q.el.classList.toggle('bk', !vis); q.vis = vis }
      q.x = x; q.y = y;
    }
  }
  requestAnimationFrame(frame);

  // a dive: hover shows its photo; click grows the photo to full screen and opens the dive
  pins.addEventListener('click', e => {
    const b = e.target.closest('.wp'); if (!b || pins.classList.contains('zooming')) return;
    if (!hover && !b.classList.contains('on')) { pins.querySelectorAll('.wp.on').forEach(x => x.classList.remove('on')); b.classList.add('on', 'held'); return }
    const d = E.byKey(b.dataset.k), r = b.getBoundingClientRect();
    if (reduce) { location.hash = '#/dive/' + d.key; return }
    pins.classList.add('zooming'); b.classList.add('on');
    const zm = $('#zoomer'); zm.style.backgroundImage = `url(img/${d.img})`;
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
