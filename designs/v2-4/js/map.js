// EVER website v2: the world map of dives, and the depth gauge down the home page.
// The map pings dives as people book them. Hover or tap a dive for its name and price;
// click it and the map zooms into that spot and opens the trip.
(function () {
  const E = window.EVER, $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, hover = matchMedia('(hover: hover)').matches;
  const home = () => E.route().v === 'home';

  // ---------- the map (equirectangular, 10 units a degree, 72°N to 48°S) ----------
  const N = 72, Sx = 48, W = 3600, H = (N + Sx) * 10;
  const X = lon => (lon + 180) * 10, Y = lat => (N - lat) * 10;
  const L = window.EVER_LAND || [];
  let dots = '';
  for (let i = 0; i < L.length; i += 2) { const lon = L[i] / 10, lat = L[i + 1] / 10; if (lat > N || lat < -Sx) continue; dots += `<circle cx="${X(lon).toFixed(0)}" cy="${Y(lat).toFixed(0)}" r="5.2"/>` }

  function paint(el) {
    el.innerHTML = `<div class="wm"><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="land">${dots}</g></svg>
     ${E.DV.map(d => { const x = X(d.lon) / W * 100, y = Y(d.lat) / H * 100;
      return `<button class="wp${x > 78 ? ' lft' : ''}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" data-k="${d.key}" aria-label="${E.esc(d.k)}, ${E.esc(d.pl)}, from ${E.money(d.pr)}"><i></i><span class="wl"><b>${E.esc(d.k)}</b><em>${E.esc(d.pl.split(',').pop().trim())} · from ${E.money(d.pr)}</em></span></button>` }).join('')}</div>`;
    if (el.scrollWidth > el.clientWidth + 4) requestAnimationFrame(() => { el.scrollLeft = X(125) / W * el.scrollWidth - el.clientWidth / 2 });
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
    const z = $('#zoomer'); z.style.backgroundImage = `url(../../img/${d.img})`; z.style.setProperty('--x', cx + 'px'); z.style.setProperty('--y', cy + 'px');
    z.innerHTML = `<div><span class="mono">${E.esc(d.pl)}</span><b>${E.esc(d.k)}</b></div>`;
    z.className = 'zoomer'; void z.offsetWidth; z.classList.add('grow');
    setTimeout(() => {
      window.EVER_SKIPCURTAIN = true; location.hash = '#/dive/' + d.key;
      setTimeout(() => { z.classList.add('fade'); wm.classList.remove('zoom'); el.classList.remove('zooming'); b.classList.remove('on') }, 250);
      setTimeout(() => { z.className = 'zoomer' }, 1000);
    }, 1150);
  }
  const m1 = build($('#wmap')), m2 = build($('#wmap2'));

  // ---------- live pings: a dive lights up and is named as someone books it ----------
  const CITIES = ['Melbourne', 'Sydney', 'Auckland', 'Brisbane', 'Perth', 'London', 'Singapore', 'Berlin', 'New York', 'Los Angeles', 'Wellington', 'Adelaide'];
  let last = null;
  function ping() {
    if (home() && !document.hidden && !m1.classList.contains('zooming')) {
      let d; do { d = E.DV[Math.floor(Math.random() * E.DV.length)] } while (d === last); last = d;
      [m1, m2].forEach(m => { m.querySelectorAll('.wp.on:not(.held)').forEach(x => x.classList.remove('on')); const b = m.querySelector(`[data-k="${d.key}"]`); if (b && !m.querySelector('.wp.held')) { b.classList.add('on', 'pinged'); setTimeout(() => b.classList.remove('on', 'pinged'), 3000) } });
      dispatchEvent(new CustomEvent('ever-booking', { detail: { city: CITIES[Math.floor(Math.random() * CITIES.length)], dive: d.k } }));
    }
    setTimeout(ping, reduce ? 6000 : 3400 + Math.random() * 1400);
  }
  setTimeout(ping, 1800);
  document.addEventListener('click', e => { if (!e.target.closest('.wp')) document.querySelectorAll('.wp.held').forEach(x => x.classList.remove('on', 'held')) });
  addEventListener('ever-currency', () => { paint(m1); paint(m2) });

  // ---------- depth gauge: you descend, explore, then come back up ----------
  function hud() {
    const h = $('#hud'); if (!home()) { h.classList.remove('on'); return }
    const top = id => document.getElementById(id).getBoundingClientRect().top + scrollY;
    const intro = $('#intro'), out = $('#outro'), r1 = intro.offsetHeight - innerHeight, r2 = out.offsetHeight - innerHeight, y = scrollY;
    const A = [
      [top('intro') + r1 * .03, 0, 'Descending'], [top('intro') + r1 * .6, 12, 'Descending'],
      [top('list') - innerHeight * .3, 18, 'On the List'], [top('how') - innerHeight * .3, 22, 'Exploring'],
      [top('ways') - innerHeight * .3, 26, 'Planning'], [top('outro'), 30, 'Ascending'],
      [top('outro') + r2 * .3, 5, 'Safety stop'], [top('outro') + r2 * .5, 5, 'Safety stop'], [top('outro') + r2 * .62, 0, 'Surface']];
    let d = 0, st = 'Descending';
    for (let i = 0; i < A.length - 1; i++) if (y >= A[i][0]) { const t = seg(y, A[i][0], A[i + 1][0]); d = A[i][1] + (A[i + 1][1] - A[i][1]) * ease(t); st = t >= 1 ? A[i + 1][2] : A[i][2] }
    if (y >= A[A.length - 1][0]) { d = 0; st = 'Surface' }
    $('#hudM').textContent = Math.round(d) + ' m'; $('#hudS').textContent = st; $('#hudDot').style.left = (d / 30 * 100) + '%';
    h.classList.toggle('on', y > A[0][0] + 20 && y < top('outro') + r2 * .7);
  }
  addEventListener('scroll', hud, { passive: true }); addEventListener('hashchange', () => setTimeout(hud, 50)); setTimeout(hud, 100);
})();
