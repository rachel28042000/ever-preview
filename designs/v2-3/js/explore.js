// EVER website v2: the depth gauge down the home page, and the globe you can spin and tap.
(function () {
  const E = window.EVER, $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const ease = x => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  const home = () => E.route().v === 'home';

  // ---------- depth gauge: you descend through the mask, explore, then come back up ----------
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

  // ---------- the globe: hover for a name, tap for the dive ----------
  const order = [...E.DV].sort((a, b) => a.lon - b.lon);
  const tip = $('#gtip'), gc = $('#gcard');
  addEventListener('ever-hover', e => {
    const k = e.detail.key; if (!k || !document.body.classList.contains('g-int')) { tip.classList.remove('on'); return }
    const d = E.byKey(k); tip.innerHTML = `<b>${E.esc(d.k)}</b><span>${E.esc(d.pl)} · from ${E.money(d.pr)}</span>`;
    tip.style.transform = `translate(${e.detail.x + 16}px,${e.detail.y + 14}px)`; tip.classList.add('on');
  });
  function show(k) {
    tip.classList.remove('on');
    if (!k) { gc.classList.remove('on'); document.body.classList.remove('g-focus'); setTimeout(() => { if (!gc.classList.contains('on')) gc.hidden = true }, 450); return }
    const d = E.byKey(k), x = E.firstOpen(d), i = order.indexOf(d);
    gc.innerHTML = `<button class="gx" aria-label="Close">&#10005;</button>
     <div class="gi" style="background-image:url(../../img/${d.img})"><span class="mono">${E.esc(d.type)} · ${d.lat >= 0 ? d.lat.toFixed(1) + '°N' : (-d.lat).toFixed(1) + '°S'} ${d.lon >= 0 ? d.lon.toFixed(1) + '°E' : (-d.lon).toFixed(1) + '°W'}</span></div>
     <div class="gb"><div class="gpl">${E.esc(d.pl)}</div><h3>${E.esc(d.k)}</h3>${window.EVER_RATE ? `<div class="grt">${EVER_RATE(d, true)}</div>` : ''}<p>${E.esc(d.tl)}</p>
      <div class="grow"><span><b>${x[0]}</b>${x[1] <= 3 ? `<em>${x[1]} of ${x[2]} places left</em>` : `${x[1]} of ${x[2]} places left`}</span><span><b>${d.nights} nights</b>${d.dives} dives</span><span><b>${d.water}</b>${d.vis} visibility</span></div>
      ${d.va ? `<div class="gva">${E.esc(d.va)}</div>` : ''}
      <div class="gpr"><div><small>Signature from, per person</small><b>${E.money(d.pr)}</b><span>or ${E.money(E.DEP)} deposit today</span></div><a class="btn b" href="#/dive/${d.key}">View this dive</a></div>
      <div class="gnav"><button data-g="-1" aria-label="Previous dive">&#8592; ${E.esc(order[(i + 19) % 20].k)}</button><span>${i + 1} of 20</span><button data-g="1" aria-label="Next dive">${E.esc(order[(i + 1) % 20].k)} &#8594;</button></div></div>`;
    gc.hidden = false; requestAnimationFrame(() => gc.classList.add('on')); document.body.classList.add('g-focus');
  }
  addEventListener('ever-pick', e => show(e.detail.key));
  gc.addEventListener('click', e => {
    if (e.target.closest('.gx')) { window.EVER_GLOBE.clear(); return }
    const b = e.target.closest('[data-g]'); if (b) { const i = order.findIndex(d => d.key === window.EVER_GLOBE.key); window.EVER_GLOBE.focus(order[(i + +b.dataset.g + 20) % 20].key) }
    if (e.target.closest('a[href^="#/dive/"]')) window.EVER_GLOBE.clear();
  });
  addEventListener('keydown', e => {
    if (!window.EVER_GLOBE || !window.EVER_GLOBE.key) return;
    if (e.key === 'Escape') window.EVER_GLOBE.clear();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = order.findIndex(d => d.key === window.EVER_GLOBE.key); window.EVER_GLOBE.focus(order[(i + (e.key === 'ArrowRight' ? 1 : 19)) % 20].key) }
  });
  addEventListener('hashchange', () => { if (window.EVER_GLOBE && window.EVER_GLOBE.key) window.EVER_GLOBE.clear() });
})();
