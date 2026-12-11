// EVER website v2: the flat world map of dives near the foot of the page, live booking pings
// (on this map and on the opening globe), and the depth gauge down the home page.
// The map pings dives as people book them: the dive's photo grows out of its dot with the name
// and price, one at a time. Hover or tap a dive to see it; click and the photo opens full screen.
(function () {
  const E = window.EVER, $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches;
  const home = () => E.route().v === 'home', intro = document.getElementById('intro');

  // ---------- the map (equirectangular, 10 units a degree, 72°N to 48°S) ----------
  // Centred on the Pacific at 150°E, so Australia, the islands and the Americas sit together
  // and French Polynesia lands between Australia and Los Angeles. The seam runs down the mid Atlantic.
  const N = 72, Sx = 48, W = 3600, H = (N + Sx) * 10, C = 150;
  const X = lon => (((lon - C + 540) % 360) - 180 + 180) * 10, Y = lat => (N - lat) * 10;
  const L = window.EVER_LAND || [];
  let dots = '';
  for (let i = 0; i < L.length; i += 2) { const lon = L[i] / 10, lat = L[i + 1] / 10; if (lat > N || lat < -Sx) continue; const y = Y(lat); dots += `<circle cx="${X(lon).toFixed(0)}" cy="${y.toFixed(0)}" r="5.2" />` }

  function paint(el) {
    el.innerHTML = `<div class="wm"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="land">${dots}</g></svg>
     ${E.DV.map(d => { const x = X(d.lon) / W * 100, y = Y(d.lat) / H * 100;
      return `<button class="wp${x > 78 ? ' lft' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" data-k="${d.key}" aria-label="${E.esc(d.k)}, ${E.esc(d.pl)}, from ${E.money(d.pr)}"><s class="wph" style="background-image:url(img/${d.img})"></s><i></i><span class="wl"><b>${E.esc(d.k)}</b><em>${E.esc(d.pl.split(',').pop().trim())} · from ${E.money(d.pr)}</em></span></button>` }).join('')}</div>`;
    if (el.scrollWidth > el.clientWidth + 4) requestAnimationFrame(() => { el.scrollLeft = X(170) / W * el.scrollWidth - el.clientWidth / 2 });
  }
  function build(el) {
    paint(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('.wp'); if (!b || el.classList.contains('zooming')) return;
      // on a phone the first tap names the dive, the second opens it
      if (!hover && !b.classList.contains('on')) { el.querySelectorAll('.wp.on').forEach(x => x.classList.remove('on')); b.classList.add('on', 'held'); return }
      open(el, el.querySelector('.wm'), b);
    });
    return el;
  }
  function open(el, wm, b) {
    const d = E.byKey(b.dataset.k), r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (reduce) { location.hash = '#/dive/' + d.key; return }
    el.classList.add('zooming'); b.classList.add('on');
    wm.style.transformOrigin = `${b.style.left} ${b.style.top}`; wm.classList.add('zoom');
    const z = $('#zoomer'); z.style.backgroundImage = `url(img/${d.img})`; z.style.setProperty('--x', cx + 'px'); z.style.setProperty('--y', cy + 'px');
    z.innerHTML = `<div><span class="mono">${E.esc(d.pl)}</span><b>${E.esc(d.k)}</b></div>`;
    z.className = 'zoomer'; void z.offsetWidth; z.classList.add('grow');
    setTimeout(() => {
      window.EVER_SKIPCURTAIN = true; location.hash = '#/dive/' + d.key;
      setTimeout(() => { z.classList.add('fade'); wm.classList.remove('zoom'); el.classList.remove('zooming'); b.classList.remove('on') }, 250);
      setTimeout(() => { z.className = 'zoomer' }, 1000);
    }, 1150);
  }
  const m1 = $('#gpins'), m2 = build($('#wmap2'));   // m1: the opening globe's pins (js/globe.bundle.js)


  // ---------- the maps light up one dive at a time, its photo growing out of its dot ----------
  let last = null;
  function ping() {
    if (home() && !document.hidden && !m1.classList.contains('zooming')) {
      let d; do { d = E.DV[Math.floor(Math.random() * E.DV.length)] } while (d === last); last = d;
      [m1, m2].forEach(m => {
        m.querySelectorAll('.wp.on:not(.held)').forEach(x => x.classList.remove('on')); const b = m.querySelector(`[data-k="${d.key}"]`); if (!b || m.querySelector('.wp.held')) return;
        // open the dive's photo only once the map is in view, one at a time, clear of the header and the screen edges
        const r = b.getBoundingClientRect(), shown = (m !== m1 || !b.classList.contains('bk')) && !m.querySelector('.wp:hover') && r.top > 200 && r.bottom < innerHeight - 90 && r.left > 90 && r.right < innerWidth - 90;
        b.classList.add('pinged'); if (shown) b.classList.add('on'); setTimeout(() => b.classList.remove('on', 'pinged'), 3000);
      });
    }
    setTimeout(ping, reduce ? 6000 : 3400 + Math.random() * 1400);
  }
  setTimeout(ping, 1800);
  document.addEventListener('click', e => { if (!e.target.closest('.wp')) document.querySelectorAll('.wp.held').forEach(x => x.classList.remove('on', 'held')) });
  addEventListener('ever-currency', () => paint(m2));

  // ---------- depth gauge: you descend, explore, then come back up ----------
  let tops = null, hudQueued = false;
  const measure = () => { tops = {}; ['list', 'how', 'ways', 'outro'].forEach(id => tops[id] = document.getElementById(id).getBoundingClientRect().top + scrollY); tops.r2 = $('#outro').offsetHeight - innerHeight };
  addEventListener('resize', () => tops = null); addEventListener('load', () => tops = null); addEventListener('hashchange', () => tops = null);
  function hud() {
    hudQueued = false;
    const h = $('#hud'); if (!home()) { h.classList.remove('on'); return }
    if (!tops) measure();
    const top = id => tops[id], r2 = tops.r2, y = scrollY;
    const A = [
      [innerHeight * .05, 0, 'Descending'], [innerHeight * .7, 12, 'Descending'],
      [top('list') - innerHeight * .3, 18, 'On the List'], [top('how') - innerHeight * .3, 22, 'Exploring'],
      [top('ways') - innerHeight * .3, 26, 'Planning'], [top('outro'), 30, 'Ascending'],
      [top('outro') + r2 * .3, 5, 'Safety stop'], [top('outro') + r2 * .5, 5, 'Safety stop'], [top('outro') + r2 * .62, 0, 'Surface']];
    let d = 0, st = 'Descending';
    for (let i = 0; i < A.length - 1; i++) if (y >= A[i][0]) { const t = seg(y, A[i][0], A[i + 1][0]); d = A[i][1] + (A[i + 1][1] - A[i][1]) * ease(t); st = t >= 1 ? A[i + 1][2] : A[i][2] }
    if (y >= A[A.length - 1][0]) { d = 0; st = 'Surface' }
    $('#hudM').textContent = Math.round(d) + ' m'; $('#hudS').textContent = st; $('#hudDot').style.left = (d / 30 * 100) + '%';
    h.classList.toggle('on', y > A[0][0] + 20 && y < top('outro') + r2 * .7);
  }
  addEventListener('scroll', () => { if (!hudQueued) { hudQueued = true; requestAnimationFrame(hud) } }, { passive: true }); addEventListener('hashchange', () => setTimeout(hud, 50)); setTimeout(hud, 100);
})();
