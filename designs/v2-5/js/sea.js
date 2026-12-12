// EVER website v2.5: the water around the world map.
// One small WebGL layer over the map in the opening screen: light from the surface,
// moving caustics on the sea floor, light shafts, drifting particles at three depths,
// and a column of bubbles rising from every dive as someone books it.
// It only lightens what is under it (screen blend), so the map, pins and text stay as they are.
(function () {
  const cv = document.getElementById('sea'), intro = document.getElementById('intro');
  if (!cv || !intro) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const low = (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 || innerWidth < 700;
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) { document.body.classList.add('no-sea'); return }

  // ---------- shaders ----------
  const VS_Q = `attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const FS_Q = `precision mediump float;varying vec2 v;uniform float t,a,dp;uniform vec2 m;
  // caustic pattern: a few bent sine layers, sharpened
  float cz(vec2 q){q*=6.;float c=0.;vec2 r=q;
    for(int i=0;i<3;i++){float fi=float(i);r=q+vec2(cos(t*.35+r.y*.8+fi),sin(t*.3+r.x*.7-fi))*1.1;c+=1./length(vec2(sin(r.x+t*.2)/.9,cos(r.y-t*.15)/.9));}
    c=1.17-pow(c/3.,1.35);return pow(abs(c),7.);}
  void main(){
    vec2 u=v; u.x+=m.x*.012; float y=1.-u.y;            // y: 0 at the top of the screen
    vec2 s=vec2(u.x*a,u.y);
    // light from the surface, stronger near the top, fading as you scroll down
    float sky=exp(-y*2.6)*.55*(1.-dp*.7);
    // the surface seen from below: a bright moving ripple in the top band
    float rip=sin(s.x*14.+t*.9+sin(s.x*5.-t*.6)*1.6)*.5+.5; rip*=(1.-smoothstep(0.,.16,y))*.35;
    // light shafts fanning down from above, swaying with the pointer
    float ang=(u.x-.5+m.x*.04)*(1.6+y*.4)/(y+.35);
    float sh=pow(max(0.,sin(ang*11.+t*.12)),18.)*.5+pow(max(0.,sin(ang*7.3-t*.09+1.3)),26.)*.45;
    sh*=smoothstep(0.,.25,y)*(1.-smoothstep(.2,1.05,y))*(1.-dp*.85);
    // caustics on the sea floor, across the band where the map lies, squeezed with distance
    vec2 cq=vec2(s.x,(1.-u.y)*1.6+t*.02)/(.7+y*.6);
    float c=cz(cq*.55)*smoothstep(.12,.32,y)*(1.-smoothstep(.6,.92,y))*.5*(1.-dp*.6);
    vec3 col=vec3(.30,.56,1.)*sky+vec3(.75,.88,1.)*rip+vec3(.55,.75,1.)*sh*.55+vec3(.62,.82,1.)*c;
    float al=clamp(max(col.r,max(col.g,col.b)),0.,1.);
    gl_FragColor=vec4(col,al);}`;
  const VS_P = `attribute vec4 d;uniform float t,a,dp;uniform vec2 m,res;varying float k,z;
  void main(){
    z=d.z; float sp=.006+z*.012;                     // nearer particles are bigger and move more
    vec2 q=vec2(fract(d.x+sin(t*.05+d.w*6.)*.02+m.x*.02*z), fract(d.y+t*sp));
    q.y-=dp*.25*z;
    gl_Position=vec4(q.x*2.-1.,fract(q.y)*2.-1.,0.,1.);
    gl_PointSize=(1.2+z*z*4.2)*res.y/900.;
    k=.18+z*.45;}`;
  const FS_P = `precision mediump float;varying float k,z;void main(){vec2 c=gl_PointCoord-.5;float r=length(c);
    float a=(1.-smoothstep(.15,.5,r))*k;gl_FragColor=vec4(vec3(.78,.88,1.)*a,a);}`;
  const VS_B = `attribute vec4 d;uniform vec2 res;varying float k;
  void main(){gl_Position=vec4(d.x/res.x*2.-1.,1.-d.y/res.y*2.,0.,1.);gl_PointSize=d.z;k=d.w;}`;
  const FS_B = `precision mediump float;varying float k;void main(){vec2 c=gl_PointCoord-.5;float r=length(c);
    float ring=(1.-smoothstep(.42,.5,r))*smoothstep(.28,.4,r)+(1.-smoothstep(0.,.22,length(c-vec2(-.13,-.13))))*.7;
    float a=ring*k;gl_FragColor=vec4(vec3(.85,.93,1.)*a,a);}`;

  function prog(vs, fs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([ty, src]) => {
      const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const U = {}; ['t', 'a', 'dp', 'm', 'res'].forEach(n => U[n] = gl.getUniformLocation(p, n));
    return { p, U, at: gl.getAttribLocation(p, gl.getAttribLocation(p, 'p') >= 0 ? 'p' : 'd') };
  }
  let Q, P, B;
  try { Q = prog(VS_Q, FS_Q); P = prog(VS_P, FS_P); B = prog(VS_B, FS_B) }
  catch (e) { console.warn('EVER sea layer off:', e.message); document.body.classList.add('no-sea'); return }

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const NP = low ? 160 : 340, pd = new Float32Array(NP * 4);
  for (let i = 0; i < NP; i++) { const z = Math.pow(Math.random(), 1.6); pd.set([Math.random(), Math.random(), z, Math.random()], i * 4) }
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pd, gl.STATIC_DRAW);

  // bubbles: x, y in CSS pixels, size, alpha; rebuilt each frame
  const MB = 240, bd = new Float32Array(MB * 4), bb = gl.createBuffer(); let bubbles = [];
  function rise(x, y, n) {
    for (let i = 0; i < n; i++) bubbles.push({ x: x + (Math.random() - .5) * 6, y, vy: 26 + Math.random() * 40, s: 3 + Math.random() * 7, w: Math.random() * 6.28, born: performance.now() / 1000 + i * (.06 + Math.random() * .12), life: 2.6 + Math.random() * 1.6 });
    if (bubbles.length > MB) bubbles = bubbles.slice(-MB);
  }
  // a dive lights up as someone books it: bubbles rise from it
  addEventListener('ever-booking', () => setTimeout(() => {
    const b = document.querySelector('#wmap .wp.pinged'); if (!b) return;
    const r = b.getBoundingClientRect(), c = cv.getBoundingClientRect();
    if (r.width && r.top > c.top && r.bottom < c.bottom) rise(r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top, 14);
  }, 60));
  // hovering a dive sends up a few bubbles too
  document.getElementById('wmap')?.addEventListener('pointerover', e => {
    const b = e.target.closest('.wp'); if (!b || b === lastHover) return; lastHover = b;
    const r = b.getBoundingClientRect(), c = cv.getBoundingClientRect(); rise(r.left + r.width / 2 - c.left, r.top + r.height / 2 - c.top, 6);
  });
  let lastHover = null;

  // ---------- size, pointer, scroll ----------
  let W = 0, H = 0, dpr = 1;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, low ? 1 : 1.5); W = cv.clientWidth; H = cv.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); gl.viewport(0, 0, cv.width, cv.height);
  }
  addEventListener('resize', size); size();
  const ms = { x: 0, y: 0, nx: 0, ny: 0 };
  addEventListener('pointermove', e => { ms.x = e.clientX / innerWidth - .5; ms.y = e.clientY / innerHeight - .5 }, { passive: true });
  const wm = () => document.querySelector('#wmap .wm');
  const depth = () => { const r = intro.getBoundingClientRect(), span = Math.max(1, r.height - innerHeight); return Math.min(1, Math.max(0, -r.top / span)) };
  const visible = () => { const r = intro.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && document.body.classList.contains('home') && !document.hidden };

  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const t0 = performance.now();
  function draw() {
    const now = performance.now() / 1000, t = reduce ? 8 : (performance.now() - t0) / 1000, dp = depth();
    ms.nx += (ms.x - ms.nx) * .05; ms.ny += (ms.y - ms.ny) * .05;
    // the map lies like a sea floor and tilts gently with the pointer
    const w = wm(); if (w && !reduce) { w.style.setProperty('--rx', (11 + ms.ny * -4).toFixed(2) + 'deg'); w.style.setProperty('--ry', (ms.nx * 5).toFixed(2) + 'deg') }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    // water light
    gl.useProgram(Q.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(Q.at); gl.vertexAttribPointer(Q.at, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(Q.U.t, t); gl.uniform1f(Q.U.a, W / Math.max(1, H)); gl.uniform1f(Q.U.dp, dp); gl.uniform2f(Q.U.m, ms.nx, ms.ny);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(Q.at);
    // particles
    gl.useProgram(P.p); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.enableVertexAttribArray(P.at); gl.vertexAttribPointer(P.at, 4, gl.FLOAT, false, 0, 0);
    gl.uniform1f(P.U.t, t); gl.uniform1f(P.U.dp, dp); gl.uniform2f(P.U.m, ms.nx, ms.ny); gl.uniform2f(P.U.res, cv.width, cv.height);
    gl.drawArrays(gl.POINTS, 0, NP); gl.disableVertexAttribArray(P.at);
    // bubbles
    bubbles = bubbles.filter(b => now - b.born < b.life);
    let n = 0;
    for (const b of bubbles) {
      const age = now - b.born; if (age < 0) continue;
      const y = b.y - age * b.vy - age * age * 6, x = b.x + Math.sin(b.w + age * 3.2) * (3 + age * 2);
      const a = Math.min(1, age * 4) * (1 - age / b.life) * .9;
      bd.set([x * dpr, y * dpr, b.s * dpr * (1 + age * .15), a], n * 4); if (++n >= MB) break;
    }
    if (n) {
      gl.useProgram(B.p); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, bd.subarray(0, n * 4), gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(B.at); gl.vertexAttribPointer(B.at, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(B.U.res, cv.width, cv.height); gl.drawArrays(gl.POINTS, 0, n); gl.disableVertexAttribArray(B.at);
    }
  }
  function frame() { if (visible()) draw(); if (!reduce) requestAnimationFrame(frame) }
  document.body.classList.add('sea-on');
  frame(); if (reduce) addEventListener('scroll', () => visible() && draw(), { passive: true });
})();
