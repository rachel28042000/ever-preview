// EVER homepage hero directions (December 2026 mock-up).
// One file drives all three pages; <body data-mode="map|photo|descent"> picks the scene.
// Rebuild after editing: npx esbuild src/hero.js --bundle --format=iife --minify --outfile=js/hero.bundle.js
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const weak = (navigator.hardwareConcurrency || 4) <= 4 || innerWidth < 700;
const DIVES = window.EVER_DIVES || [];
const LAND = window.EVER_LAND || [];
const IMG = window.EVER_IMG || '../../img/';
const TRIP = window.EVER_TRIP ?? '../../index.html#/dive/';
const aud = n => 'A$' + n.toLocaleString('en-AU');
const mode = document.body.dataset.mode;

// ---------- shared GLSL: soft underwater light (caustics) ----------
const CAUSTIC = `
float cz(vec2 p, float t){
  vec2 i = p; float c = 1.0; float inten = .005;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.5 / float(n + 1)));
    i = p + vec2(cos(tt - i.x) + sin(tt + i.y), sin(tt - i.y) + cos(tt + i.x));
    c += 1.0 / length(vec2(p.x / (sin(i.x + tt) / inten), p.y / (cos(i.y + tt) / inten)));
  }
  c /= 4.0; c = 1.17 - pow(c, 1.4);
  return pow(abs(c), 8.0);
}`;

// ---------- renderer ----------
function makeRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: !weak, alpha: false, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, weak ? 1.25 : 2));
  r.setSize(innerWidth, innerHeight, false);
  r.outputColorSpace = THREE.SRGBColorSpace;
  return r;
}

// ---------- the world map as a seabed of light ----------
// Equirectangular, 1 unit = 3 degrees, centred on the Pacific so Australia sits in the middle.
const MX = lon => { let l = lon - 150; if (l < -180) l += 360; if (l > 180) l -= 360; return l / 3 };
const MZ = lat => -lat / 3;

function seabed(scene) {
  const g = new THREE.Group(); scene.add(g);
  // land dots
  const pos = [];
  for (let i = 0; i < LAND.length; i += 2) {
    const lon = LAND[i] / 10, lat = LAND[i + 1] / 10;
    if (lat > 75 || lat < -56) continue;
    pos.push(MX(lon), 0, MZ(lat));
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const dotMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPx: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `uniform float uT; uniform float uPx; varying float vL; varying vec3 vW;
      ${CAUSTIC}
      void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz;
        vL = cz(w.xz * .09, uT * .35);
        vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv;
        gl_PointSize = uPx * (2.2 + vL * 2.4) * (90.0 / -mv.z); }`,
    fragmentShader: `varying float vL; varying vec3 vW;
      void main(){ vec2 c = gl_PointCoord - .5; float d = length(c); if (d > .5) discard;
        float a = smoothstep(.5, .18, d);
        vec3 col = mix(vec3(.42,.6,1.0), vec3(.95,.98,1.0), clamp(vL*1.4,0.,1.));
        gl_FragColor = vec4(col, a * (.42 + vL * .6)); }`
  });
  const dots = new THREE.Points(pg, dotMat); dots.renderOrder = 2; g.add(dots);

  // the sand under it, lit from above
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(260, 140), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 w = modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT; varying vec2 vU; varying vec3 vW; ${CAUSTIC}
      void main(){ float c = cz(vW.xz * .07, uT * .3);
        float edge = smoothstep(.0,.25,vU.x)*smoothstep(1.,.75,vU.x)*smoothstep(.0,.3,vU.y)*smoothstep(1.,.7,vU.y);
        vec3 col = vec3(.05,.16,.48) + vec3(.35,.55,1.)*c*.55;
        gl_FragColor = vec4(col, (.55 + c*.25) * edge); }`
  }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.4; floor.renderOrder = 1; g.add(floor);

  // dives: a ring, a column of light and a point you can hover
  const hit = [], markers = [];
  const beamGeo = new THREE.CylinderGeometry(.05, .22, 1, 12, 1, true); beamGeo.translate(0, .5, 0);
  DIVES.forEach((d, i) => {
    const m = new THREE.Group(); m.position.set(MX(d.lon), 0, MZ(d.lat)); g.add(m);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.5, .62, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .0, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; m.add(ring);
    const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uA: { value: .55 } },
      vertexShader: `varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uA; varying float vY; void main(){ gl_FragColor = vec4(.75,.86,1., (1.-vY)*uA*.7); }`
    }));
    beam.scale.y = 3.2; beam.renderOrder = 3; ring.renderOrder = 3; m.add(beam);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    dot.position.y = .15; m.add(dot);
    const h = new THREE.Mesh(new THREE.SphereGeometry(1.3, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    h.userData.i = i; m.add(h); hit.push(h);
    markers.push({ d, m, ring, beam, ping: -1, phase: Math.random() * 6 });
  });

  function tick(t, dt) {
    dotMat.uniforms.uT.value = t; floor.material.uniforms.uT.value = t;
    markers.forEach(k => {
      const base = .5 + .5 * Math.sin(t * 1.4 + k.phase);
      if (k.ping >= 0) {
        k.ping += dt; const p = k.ping / 2.2;
        k.ring.scale.setScalar(1 + p * 5); k.ring.material.opacity = (1 - p) * .9;
        k.beam.scale.y = 3.2 + Math.sin(Math.min(p, 1) * Math.PI) * 5; k.beam.material.uniforms.uA.value = .55 + (1 - p) * .6;
        if (p >= 1) k.ping = -1;
      } else { k.ring.scale.setScalar(1 + base * .25); k.ring.material.opacity = .25 + base * .2; k.beam.scale.y = 3.2; k.beam.material.uniforms.uA.value = .55 }
    });
  }
  return { group: g, hit, markers, tick };
}

// ---------- water: drifting particles and light from the surface ----------
function water(scene, spread = 160, depth = 60, top = 40) {
  const n = weak ? 500 : 1400, p = new Float32Array(n * 3), s = new Float32Array(n);
  for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * spread; p[i * 3 + 1] = top - Math.random() * depth; p[i * 3 + 2] = (Math.random() - .5) * spread * .6; s[i] = Math.random() }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uPx: { value: Math.min(devicePixelRatio, 2) }, uD: { value: depth }, uTop: { value: top } },
    vertexShader: `uniform float uT, uPx, uD, uTop; attribute float aS; varying float vA;
      void main(){ vec3 q = position; q.y = uTop - mod(uTop - q.y + uT * (.25 + aS * .5), uD); q.x += sin(uT*.2 + aS*30.)*.8;
        vec4 mv = modelViewMatrix * vec4(q,1.); gl_Position = projectionMatrix*mv;
        gl_PointSize = uPx * (1. + aS * 1.6) * (40. / -mv.z); vA = .18 + aS * .25; }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); if(d>.5) discard; gl_FragColor = vec4(.85,.92,1., smoothstep(.5,.0,d)*vA); }`
  });
  scene.add(new THREE.Points(g, mat));
  // shafts of light
  const rays = [];
  const rmat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: .08 } },
    vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uT, uA; varying vec2 vU; void main(){ float x = smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x);
      float fl = .7 + .3*sin(uT*.6 + vU.y*3.);
      gl_FragColor = vec4(.7,.85,1., x * pow(vU.y,1.6) * uA * fl); }`
  });
  for (let i = 0; i < (weak ? 5 : 9); i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(4 + Math.random() * 8, 90), rmat());
    m.position.set((Math.random() - .5) * 120, top - 30, -20 + Math.random() * 30);
    m.rotation.z = -.35 + Math.random() * .2; m.rotation.y = Math.random() * .6;
    m.userData.sp = .2 + Math.random() * .3; m.userData.ph = Math.random() * 6;
    scene.add(m); rays.push(m);
  }
  return t => { mat.uniforms.uT.value = t; rays.forEach(r => { r.material.uniforms.uT.value = t; r.material.uniforms.uA.value = .05 + .04 * Math.sin(t * r.userData.sp + r.userData.ph) }) };
}

// ---------- HTML pieces shared by every direction ----------
const card = $('#card'), toast = $('#toast');
function showCard(d, x, y) {
  if (!card) return;
  card.innerHTML = `<b>${d.k}</b><span>${d.pl}</span><em>From ${aud(d.pr)} · ${d.nights} nights · ${d.dives} dives</em>`;
  card.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`; card.classList.add('on');
}
const hideCard = () => card && card.classList.remove('on');

// the dive opens full screen, growing from where you clicked
const open = $('#dive');
function openDive(d, x = innerWidth / 2, y = innerHeight / 2) {
  if (!open) return;
  open.style.setProperty('--x', x + 'px'); open.style.setProperty('--y', y + 'px');
  open.querySelector('.ph').style.backgroundImage = `url(${IMG}${d.img})`;
  open.querySelector('.info').innerHTML = `
    <p class="pl">${d.pl}</p><h2>${d.k}</h2><p class="tl">${d.tl}</p>
    <dl><div><dt>Water</dt><dd>${d.water}</dd></div><div><dt>Visibility</dt><dd>${d.vis}</dd></div><div><dt>You'll need</dt><dd>${d.level}</dd></div><div><dt>Trip</dt><dd>${d.nights} nights, ${d.dives} dives</dd></div></dl>
    <div class="buy"><div><small>From, per diver</small><b>${aud(d.pr)}</b><small>${d.dates[0][0]} · ${d.dates[0][2] - d.dates[0][1]} of ${d.dates[0][2]} places left</small></div><a class="btn" href="${TRIP ? TRIP + d.key : '#'}">See the trip</a></div>`;
  open.classList.add('on'); document.body.classList.add('locked');
}
open && open.querySelector('.close').addEventListener('click', () => { open.classList.remove('on'); document.body.classList.remove('locked'); window.dispatchEvent(new Event('dive-closed')) });

const NAMES = [['Mia', 'Sydney'], ['Tom', 'Auckland'], ['Priya', 'Melbourne'], ['Jack', 'London'], ['Ana', 'Brisbane'], ['Luca', 'Perth'], ['Sophie', 'Singapore'], ['Ben', 'Wellington']];
function bookedToast(d) {
  if (!toast) return;
  const [n, c] = NAMES[Math.floor(Math.random() * NAMES.length)];
  const left = d.dates[0][2] - d.dates[0][1];
  toast.innerHTML = `<span class="live"></span><p><b>${n} from ${c}</b> just booked ${d.k}<small>${left} places left on ${d.dates[0][0]}</small></p>`;
  toast.classList.remove('on'); void toast.offsetWidth; toast.classList.add('on');
}

// ---------- A. The map under water ----------
function modeMap() {
  const canvas = $('#gl'), r = makeRenderer(canvas), scene = new THREE.Scene();
  // on a phone held upright the camera rises and the fog thins, so the Indo-Pacific fills the screen
  const port = innerWidth < innerHeight;
  scene.background = new THREE.Color(0x041238); scene.fog = new THREE.FogExp2(0x041238, port ? .0065 : .0105);
  const cam = new THREE.PerspectiveCamera(port ? 50 : 42, innerWidth / innerHeight, .1, 500);
  const sb = seabed(scene); const wt = water(scene, 200, 50, 30);
  const home = port ? { p: new THREE.Vector3(2, 78, 70), t: new THREE.Vector3(2, 0, 4) } : { p: new THREE.Vector3(-8, 50, 66), t: new THREE.Vector3(-8, 0, 12) };
  let fly = null; const P = home.p.clone(), T = home.t.clone();
  const mouse = { x: 0, y: 0, nx: 0, ny: 0 };
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(); let hov = -1;

  addEventListener('pointermove', e => {
    mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5;
    if (fly) return;
    v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
    const h = ray.intersectObjects(sb.hit)[0]; hov = h ? h.object.userData.i : -1;
    canvas.style.cursor = h ? 'pointer' : '';
    if (h) showCard(DIVES[hov], e.clientX + 18, e.clientY - 20); else hideCard();
  });
  canvas.addEventListener('click', e => {
    if (fly) return;
    // a tap on a phone gives no hover first, so look again where the click landed
    v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam);
    const h = ray.intersectObjects(sb.hit)[0]; hov = h ? h.object.userData.i : -1;
    if (hov < 0) return;
    const d = DIVES[hov], m = sb.markers[hov].m.position; hideCard();
    fly = { t: 0, fromP: P.clone(), fromT: T.clone(), toP: new THREE.Vector3(m.x + 2, 7, m.z + 9), toT: m.clone(), d, x: e.clientX, y: e.clientY };
    sb.markers[hov].ping = 0;
  });
  addEventListener('dive-closed', () => { fly = { t: 0, fromP: P.clone(), fromT: T.clone(), toP: home.p.clone(), toT: home.t.clone(), back: true } });

  // live bookings: the dive lights up and a note slides in
  const liveBook = () => { if (!fly) { const i = Math.floor(Math.random() * DIVES.length); sb.markers[i].ping = 0; bookedToast(DIVES[i]) } };
  setTimeout(liveBook, 1600); setInterval(liveBook, 4200);

  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    sb.tick(t, dt); wt(t);
    mouse.nx = lerp(mouse.nx, mouse.x, .04); mouse.ny = lerp(mouse.ny, mouse.y, .04);
    if (fly) {
      fly.t += dt / 1.6; const k = ease(clamp(fly.t));
      P.lerpVectors(fly.fromP, fly.toP, k); T.lerpVectors(fly.fromT, fly.toT, k);
      if (fly.t >= .72 && fly.d && !fly.opened) { fly.opened = true; openDive(fly.d, fly.x, fly.y) }
      if (fly.t >= 1) fly = fly.back ? null : fly;
    }
    const drift = reduce ? 0 : 1;
    cam.position.set(P.x + mouse.nx * 6 * drift + Math.sin(t * .15) * .8 * drift, P.y - mouse.ny * 3 * drift, P.z);
    cam.lookAt(T.x + mouse.nx * 2 * drift, T.y, T.z);
    r.render(scene, cam); requestAnimationFrame(frame);
  }
  onResize(r, cam); frame();
}

// ---------- B. Photo first, water you can touch ----------
function modePhoto() {
  const canvas = $('#gl'), r = makeRenderer(canvas), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const pick = ['sil', 'ras', 'bh', 'sh', 'pal'].map(k => DIVES.find(d => d.key === k));
  const loader = new THREE.TextureLoader();
  const tex = pick.map(d => loader.load(IMG + d.img));
  const u = {
    uA: { value: tex[0] }, uB: { value: tex[1] }, uMix: { value: 0 }, uT: { value: 0 },
    uRes: { value: new THREE.Vector2(innerWidth, innerHeight) }, uIa: { value: new THREE.Vector2(1, 1) }, uIb: { value: new THREE.Vector2(1, 1) },
    uM: { value: new THREE.Vector2() }
  };
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: `varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D uA, uB; uniform float uMix, uT; uniform vec2 uRes, uIa, uIb, uM; varying vec2 vU;
      ${CAUSTIC}
      vec2 cover(vec2 uv, vec2 img){ float rs = uRes.x/uRes.y, ri = img.x/img.y;
        vec2 s = rs > ri ? vec2(1., ri/rs) : vec2(rs/ri, 1.); return (uv - .5) * s * .94 + .5; }
      float n(vec2 p){ return sin(p.x)*sin(p.y); }
      void main(){
        vec2 uv = vU + uM * .018;
        // light refraction, as if seen through moving water
        vec2 w = vec2(n(uv*vec2(9.,7.) + uT*.6), n(uv*vec2(7.,11.) - uT*.5)) * .0035;
        // the next photo rises in from below like a water line
        float edge = uMix * 1.35 - .2 + n(vec2(uv.x*14. + uT, uT*.7))*.025;
        float m = smoothstep(edge - .12, edge, uv.y);
        vec2 wa = w + vec2(0., -.05*m*(1.-uMix)), wb = w * (1. + (1.-m)*6.);
        vec3 a = texture2D(uA, cover(uv + wa, uIa)).rgb, b = texture2D(uB, cover(uv + wb, uIb)).rgb;
        vec3 col = mix(a, b, 1. - m);
        float c = cz(uv * vec2(uRes.x/uRes.y, 1.) * 5., uT * .35);
        col += vec3(.55,.75,1.) * c * .16 * smoothstep(.2, 1., uv.y);
        col *= mix(.55, 1., smoothstep(0., .55, uv.y)) * mix(1., .78, smoothstep(.75, 1., uv.y));
        gl_FragColor = vec4(col, 1.);
      }`
  })));
  let cur = 0, t0 = performance.now(), mix = null; const DUR = 7000;
  const size = t => t.image ? new THREE.Vector2(t.image.width, t.image.height) : new THREE.Vector2(16, 9);
  const tabs = document.querySelectorAll('#tabs button');
  function paintText(d) {
    const el = $('#now'); el.classList.remove('in'); void el.offsetWidth;
    el.innerHTML = `<p class="pl">${d.pl}</p><h2>${d.k}</h2><p class="meta">From ${aud(d.pr)} per diver · ${d.nights} nights · ${d.dives} dives</p>
      <div class="row"><button class="btn" data-k="${d.key}">See the dive</button><span>${d.dates[0][2] - d.dates[0][1]} places left on ${d.dates[0][0]}</span></div>`;
    el.classList.add('in');
    el.querySelector('.btn').onclick = e => openDive(d, e.clientX, e.clientY);
    tabs.forEach((b, i) => b.classList.toggle('on', i === cur));
    inset && inset(d);
  }
  function go(i) { if (i === cur || mix) return; u.uB.value = tex[i]; u.uIb.value = size(tex[i]); mix = { t: 0, to: i }; t0 = performance.now() }
  tabs.forEach((b, i) => b.addEventListener('click', () => go(i)));
  const mouse = new THREE.Vector2(), m2 = new THREE.Vector2();
  addEventListener('pointermove', e => mouse.set(e.clientX / innerWidth - .5, .5 - e.clientY / innerHeight));
  const inset = miniMap($('#mini'));
  paintText(pick[0]);
  const clock = new THREE.Clock();
  function frame() {
    const dt = Math.min(clock.getDelta(), .05);
    u.uT.value = clock.elapsedTime; u.uIa.value = size(u.uA.value);
    if (!reduce) { m2.lerp(mouse, .05); u.uM.value.copy(m2) }
    const el = (performance.now() - t0) / DUR;
    tabs[cur] && tabs[cur].style.setProperty('--p', clamp(el) * 100 + '%');
    if (!mix && el >= 1) go((cur + 1) % pick.length);
    if (mix) {
      mix.t += dt / 1.8; u.uMix.value = ease(clamp(mix.t));
      if (mix.t >= .45 && !mix.txt) { mix.txt = 1; cur = mix.to; paintText(pick[cur]) }
      if (mix.t >= 1) { u.uA.value = tex[mix.to]; u.uIa.value = size(tex[mix.to]); u.uMix.value = 0; mix = null; t0 = performance.now() }
    }
    r.render(scene, cam); requestAnimationFrame(frame);
  }
  addEventListener('resize', () => { r.setSize(innerWidth, innerHeight, false); u.uRes.value.set(innerWidth, innerHeight) });
  frame();
}

// a small map, tilted in 3D, that shows where the dive on screen is
function miniMap(cv) {
  if (!cv) return null;
  const x = cv.getContext('2d'), W = cv.width = 720, H = cv.height = 360;
  const px = lon => (MX(lon) + 60) / 120 * W, py = lat => (MZ(lat) + 25) / 45 * H;
  let at = null, t = 0;
  const base = document.createElement('canvas'); base.width = W; base.height = H; const bx = base.getContext('2d');
  bx.fillStyle = 'rgba(200,220,255,.5)';
  for (let i = 0; i < LAND.length; i += 2) { const a = px(LAND[i] / 10), b = py(LAND[i + 1] / 10); if (a > 0 && a < W && b > 0 && b < H) { bx.beginPath(); bx.arc(a, b, 2.4, 0, 7); bx.fill() } }
  bx.fillStyle = 'rgba(255,255,255,.55)'; DIVES.forEach(d => { bx.beginPath(); bx.arc(px(d.lon), py(d.lat), 4, 0, 7); bx.fill() });
  function draw() {
    x.clearRect(0, 0, W, H); x.drawImage(base, 0, 0);
    if (at) {
      t += .016; const a = px(at.lon), b = py(at.lat), k = (t % 1.6) / 1.6;
      x.strokeStyle = `rgba(255,255,255,${1 - k})`; x.lineWidth = 3; x.beginPath(); x.arc(a, b, 8 + k * 34, 0, 7); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(a, b, 8, 0, 7); x.fill();
    }
    requestAnimationFrame(draw);
  }
  draw();
  return d => { at = d; t = 0; const l = $('#miniL'); if (l) l.textContent = `${d.k} · ${d.pl}` };
}

// ---------- C. The descent ----------
function modeDescent() {
  const canvas = $('#gl'), r = makeRenderer(canvas), scene = new THREE.Scene();
  const fogTop = new THREE.Color(0x1c6fd6), fogBot = new THREE.Color(0x020a26), fc = new THREE.Color();
  scene.background = fc; scene.fog = new THREE.FogExp2(fc, .018);
  const cam = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, .1, 400);
  const DEPTH = 150;
  // the surface overhead
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, fog: false, uniforms: { uT: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform float uT; varying vec3 vW; ${CAUSTIC}
      void main(){ float c = cz(vW.xz*.05, uT*.4); float d = length(vW.xz)/200.;
        vec3 col = mix(vec3(.45,.75,1.), vec3(1.), c*.8); gl_FragColor = vec4(col, (.5 + c*.5) * (1.-d)); }`
  }));
  surf.rotation.x = Math.PI / 2; surf.position.y = 12; scene.add(surf);
  const wt = water(scene, 140, DEPTH + 40, 14);
  // the seabed is the world map
  const sb = seabed(scene); sb.group.position.y = -DEPTH; sb.group.scale.setScalar(.85);
  // dives drift past as photographs at different depths
  const order = ['sil', 'ras', 'bh', 'sh', 'pal', 'raj', 'gal', 'nin', 'tru'];
  const loader = new THREE.TextureLoader(), photos = [];
  order.forEach((k, i) => {
    const d = DIVES.find(x => x.key === k); const tx = loader.load(IMG + d.img, t => { const a = t.image.width / t.image.height; m.scale.set(a > 1 ? 1 : a, a > 1 ? 1 / a : 1, 1) });
    tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: tx, transparent: true, fog: true }));
    const side = i % 2 ? 1 : -1;
    m.position.set(side * (9 + (i % 3) * 4), -22 - i * 13, -14 - (i % 3) * 6);
    m.rotation.y = -side * .18; m.userData = { d, i, base: m.position.clone() };
    scene.add(m); photos.push(m);
  });
  const labels = $('#labels');
  labels.innerHTML = photos.map(p => `<button class="lab" data-i="${p.userData.i}"><b>${p.userData.d.k}</b><span>From ${aud(p.userData.d.pr)} · ${p.userData.d.dives} dives</span></button>`).join('');
  const labEls = [...labels.children];
  labEls.forEach(b => b.addEventListener('click', e => openDive(photos[+b.dataset.i].userData.d, e.clientX, e.clientY)));
  const gauge = $('#depth'), steps = document.querySelectorAll('[data-at]');
  const mouse = { x: 0, y: 0, nx: 0, ny: 0 };
  addEventListener('pointermove', e => { mouse.x = e.clientX / innerWidth - .5; mouse.y = e.clientY / innerHeight - .5 });
  // click a photo to open it
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  canvas.addEventListener('click', e => { v2.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(v2, cam); const h = ray.intersectObjects(photos)[0]; if (h) openDive(h.object.userData.d, e.clientX, e.clientY) });
  setInterval(() => { if (sc > .82) { const i = Math.floor(Math.random() * DIVES.length); sb.markers[i].ping = 0; bookedToast(DIVES[i]) } }, 3800);
  let sc = 0, s = 0; const clock = new THREE.Clock(), v = new THREE.Vector3();
  function frame() {
    const dt = Math.min(clock.getDelta(), .05), t = clock.elapsedTime;
    const max = document.documentElement.scrollHeight - innerHeight; sc = clamp(scrollY / Math.max(1, max));
    s = reduce ? sc : lerp(s, sc, .08);
    mouse.nx = lerp(mouse.nx, mouse.x, .05); mouse.ny = lerp(mouse.ny, mouse.y, .05);
    const y = lerp(4, -DEPTH + 40, ease(clamp(s / .92)));
    const settle = clamp((s - .8) / .2);
    cam.position.set(mouse.nx * 5, y - mouse.ny * 2, lerp(30, 34, settle));
    cam.lookAt(mouse.nx * 2, y - 3 - settle * 30, lerp(-20, 0, settle));
    fc.copy(fogTop).lerp(fogBot, clamp(s * 1.25)); scene.fog.color.copy(fc); scene.fog.density = lerp(.014, .009, s);
    surf.material.uniforms.uT.value = t; wt(t); sb.tick(t, dt);
    photos.forEach((p, i) => { p.position.x = p.userData.base.x + Math.sin(t * .3 + i) * .6; p.position.y = p.userData.base.y + Math.sin(t * .4 + i * 2) * .5 });
    // labels follow their photo
    photos.forEach((p, i) => {
      v.copy(p.position); v.y -= 9 * p.scale.y; v.project(cam);
      const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && Math.abs(p.position.y - y) < 22;
      labEls[i].style.opacity = vis ? 1 : 0;
      labEls[i].style.transform = `translate(${(v.x * .5 + .5) * innerWidth}px,${(-v.y * .5 + .5) * innerHeight}px) translate(-50%,0)`;
      labEls[i].style.pointerEvents = vis ? 'auto' : 'none';
    });
    const m = Math.round(clamp(s / .92) * 40);
    gauge.querySelector('b').textContent = m + ' m'; gauge.style.setProperty('--p', clamp(s / .92) * 100 + '%');
    steps.forEach(el => { const [a, b] = el.dataset.at.split(',').map(Number); el.classList.toggle('on', sc >= a && sc < b) });
    r.render(scene, cam); requestAnimationFrame(frame);
  }
  onResize(r, cam); frame();
}

function onResize(r, cam) {
  addEventListener('resize', () => { r.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix() });
}

({ map: modeMap, photo: modePhoto, descent: modeDescent })[mode]();
