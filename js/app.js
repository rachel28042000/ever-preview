// EVER website v2.6: the whole customer journey as a demo.
// Home (one opening screen with the live map and search, the List, plan by month), a page for every dive, checkout, booked, My trip.
(function () {
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DV = window.EVER_DIVES, byKey = k => DV.find(d => d.key === k);
const M = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MF = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ever_' + k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem('ever_' + k, JSON.stringify(v)) } catch (e) {} } };

// ---------- money ----------
const CUR = { AUD: ['A$', 1], NZD: ['NZ$', 1.09], USD: ['US$', 0.65], GBP: ['£', 0.51], EUR: ['€', 0.6] };
let cur = store.get('cur', 'AUD'); if (!CUR[cur]) cur = 'AUD';
const money = aud => { const [s, r] = CUR[cur]; const v = r === 1 ? Math.round(aud) : Math.round(aud * r / 10) * 10; return s + v.toLocaleString('en-AU') };
const TIERS = [['Signature', 1], ['Premium', 1.32], ['Private', 2]];
const tierPrice = (d, i) => Math.round(d.pr * TIERS[i][1] / 10) * 10;
const DEP = 1000;

// ---------- dates ----------
function startDate(label) {
  const m = label.match(/^(\d+)(?: (\w+))?(?: (\d{4}))? to (\d+) (\w+) (\d{4})/); if (!m) return null;
  const sm = M.indexOf(m[2] || m[5]), em = M.indexOf(m[5]); let y = +(m[3] || m[6]); if (!m[3] && sm > em) y--;
  return new Date(y, sm, +m[1]);
}
const daysTo = label => { const s = startDate(label); return s ? Math.max(0, Math.ceil((s - new Date()) / 864e5)) : 0 };
const firstOpen = d => d.dates.find(x => x[1] > 0) || d.dates[0];
const minLeft = d => Math.min(...d.dates.map(x => x[1]));
const lowLeft = d => { const x = firstOpen(d); return x[1] <= 3 };

// ---------- state ----------
const S = { key: 'bh', d: 0, l: 0, n: 2, add: {}, pay: 'dep', fl: store.get('fl', false), own: false, ownFrom: '', from: 0, cab: 0 };

// ---------- flights (sample estimates until live fares are connected) ----------
const FROM = [['Melbourne', -37.8, 145], ['Sydney', -33.9, 151.2], ['Brisbane', -27.5, 153], ['Perth', -31.95, 115.9], ['Adelaide', -34.9, 138.6], ['Auckland', -36.85, 174.8], ['London', 51.5, -0.12], ['Dublin', 53.35, -6.26], ['Paris', 48.86, 2.35], ['Amsterdam', 52.37, 4.9], ['Frankfurt', 50.11, 8.68], ['Zurich', 47.37, 8.54],
 ['Dubai', 25.2, 55.27], ['Singapore', 1.35, 103.82], ['Hong Kong', 22.32, 114.17], ['Tokyo', 35.68, 139.69], ['New York', 40.71, -74.0], ['Los Angeles', 34.05, -118.24],
 ['San Francisco', 37.77, -122.42], ['Chicago', 41.88, -87.63], ['Miami', 25.76, -80.19], ['Toronto', 43.65, -79.38], ['Vancouver', 49.28, -123.12], ['Johannesburg', -26.2, 28.05]];
// Flying from: the visitor's own city, guessed from the time zone their device is set to (no location prompt), and changeable
const TZ_FROM = { 'Australia/Melbourne': 0, 'Australia/Hobart': 0, 'Australia/Sydney': 1, 'Australia/Canberra': 1, 'Australia/Brisbane': 2, 'Australia/Perth': 3, 'Australia/Adelaide': 4, 'Australia/Darwin': 4,
 'Pacific/Auckland': 5, 'Europe/London': 6, 'Europe/Dublin': 7, 'Europe/Paris': 8, 'Europe/Amsterdam': 9, 'Europe/Brussels': 9, 'Europe/Berlin': 10, 'Europe/Zurich': 11, 'Asia/Dubai': 12,
 'Asia/Singapore': 13, 'Asia/Kuala_Lumpur': 13, 'Asia/Hong_Kong': 14, 'Asia/Tokyo': 15, 'America/New_York': 16, 'America/Los_Angeles': 17, 'America/Chicago': 19, 'America/Toronto': 21,
 'America/Vancouver': 22, 'Africa/Johannesburg': 23 };
const guessFrom = () => { try { return TZ_FROM[Intl.DateTimeFormat().resolvedOptions().timeZone] ?? 0 } catch (e) { return 0 } };
S.from = store.get('from', null) ?? guessFrom(); if (!FROM[S.from]) S.from = 0;
const CAB = [['Economy', 1], ['Premium economy', 1.8], ['Business', 3.6]];
function km(a, b, c, e) { const r = Math.PI / 180, dl = (c - a) * r, dn = (e - b) * r; const h = Math.sin(dl / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)) }
const flightEst = (d, f = S.from, c = S.cab) => Math.round((350 + km(FROM[f][1], FROM[f][2], d.lat, d.lon) * .13) * CAB[c][1] / 10) * 10;
const memberPrice = aud => Math.round(aud * .95 / 10) * 10;

// ---------- choose your own dates (Premium and Private, confirmed within 24 hours) ----------
const fmtD = t => `${t.getDate()} ${M[t.getMonth()]} ${t.getFullYear()}`;
function ownRow(d) {
  const s = S.ownFrom ? new Date(S.ownFrom + 'T00:00') : null; if (!s || isNaN(s)) return null;
  const e = new Date(s); e.setDate(e.getDate() + d.nights); const due = new Date(s); due.setDate(due.getDate() - 60);
  const lab = s.getFullYear() === e.getFullYear() ? (s.getMonth() === e.getMonth() ? `${s.getDate()} to ${e.getDate()} ${M[e.getMonth()]} ${e.getFullYear()}` : `${s.getDate()} ${M[s.getMonth()]} to ${e.getDate()} ${M[e.getMonth()]} ${e.getFullYear()}`) : `${fmtD(s)} to ${fmtD(e)}`;
  return [lab, 8, 8, fmtD(due < new Date() ? new Date() : due)];
}
const usingOwn = d => S.own && S.l > 0 && !!ownRow(d);
const curDate = d => usingOwn(d) ? ownRow(d) : (d.dates[S.d] || d.dates[0]);
let saved = new Set(store.get('saved', []));
let showAll = false, cat = 'all', sortBy = 'rec';

// ---------- smooth scroll ----------
let lenis = null;
if (!reduce && window.Lenis) { lenis = new Lenis({ lerp: .09 }); const r = t => { lenis.raf(t); requestAnimationFrame(r) }; requestAnimationFrame(r) }
function scrollToEl(el, off = -80) { if (!el) return; lenis ? lenis.scrollTo(el, { duration: 1.5, offset: off }) : scrollTo({ top: el.getBoundingClientRect().top + scrollY + off, behavior: 'smooth' }) }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-to]'); if (!t) return; e.preventDefault();
  const id = t.dataset.to; const go = () => { scrollToEl(document.getElementById(id), id === 'search' ? -120 : -80); if (id === 'search') setTimeout(() => $('#dq').focus(), 900) };
  if (route().v !== 'home') { location.hash = '#/'; setTimeout(go, 120) } else go();
});

// ---------- router ----------
function route() { const h = location.hash.replace(/^#\/?/, ''); const [v, a] = h.split('/'); return { v: v || 'home', a } }
function render() {
  const r = route(); let v = r.v;
  const X = window.EVER_VIEWS || {};
  if (v === 'dive') { if (r.a && byKey(r.a)) { if (S.key !== r.a) { S.key = r.a; S.d = DV.find(d => d.key === r.a).dates.findIndex(x => x[1] > 0); if (S.d < 0) S.d = 0; S.add = {} } } else v = 'home' }
  if (!['home', 'dive', 'checkout', 'booked', 'trip', ...Object.keys(X)].includes(v)) v = 'home';
  const prevV = document.body.dataset.v; document.body.dataset.v = v;
  $$('.view').forEach(x => x.classList.toggle('on', x.id === 'v-' + v));
  document.body.classList.toggle('home', v === 'home');
  $$('.jl a').forEach(a => a.classList.toggle('on', a.dataset.v === v));
  document.body.classList.toggle('lightv', ['checkout', 'trip', 'shops'].includes(v));
  $('#mbar').hidden = !(v === 'dive' && innerWidth < 1100);
  $('#capture').hidden = true;
  if (v === 'dive') renderDive(); if (v === 'checkout') renderCheckout(); if (v === 'booked') renderBooked(); if (v === 'trip') renderTrip(); if (X[v]) X[v](r.a);
  if (window.EVER_POLISH) window.EVER_POLISH(v, prevV);
  if (v !== 'home') { lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0) }
  document.title = v === 'dive' ? `${byKey(S.key).k} · EVER` : v === 'drops' ? 'The drop · EVER' : v === 'shops' ? 'Dive shop portal · EVER' : 'EVER · The world’s best dives, ready to book';
  revealAll(); onScroll();
}
addEventListener('hashchange', render);

// ---------- currency ----------
$('#cur').value = cur;
$('#cur').onchange = e => { cur = e.target.value; store.set('cur', cur); dispatchEvent(new Event('ever-currency')); renderGrid(); const v = route().v; if (v === 'dive') renderDive(); if (v === 'checkout') renderCheckout(); if (v === 'trip') renderTrip() };

// ---------- cards ----------
const heartSvg = '<svg width="16" height="16" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.5 3 4.5 6.8 4.5c2.2 0 3.6 1.2 5.2 3 1.6-1.8 3-3 5.2-3 3.8 0 5.9 4 4.4 7.3C19.5 16.4 12 21 12 21z" fill="none" stroke="#0A1F5C" stroke-width="1.8"/></svg>';
function card(d, i = 0) {
  const x = firstOpen(d), hot = x[1] <= 3;
  return `<a class="card" href="#/dive/${d.key}" draggable="false" style="animation-delay:${Math.min(i, 8) * 40}ms"><div class="cimg"><div class="ph" style="background-image:url(img/${d.img})"></div>
  <div class="left ${hot ? 'hot' : ''}">${hot ? 'Almost full · ' : ''}${x[1]} of ${x[2]} <i>places left</i></div>
  <button class="heart ${saved.has(d.key) ? 'on' : ''}" data-save="${d.key}" aria-label="Save ${esc(d.k)}">${heartSvg}</button></div>
  <div class="cb"><div class="loc">${esc(d.pl)}</div><h3>${esc(d.k)}</h3>
  <div class="when"><span>${x[0]}</span><span>${d.nights} nights · ${d.dives} dives</span></div>
  <div class="price"><div><small>${S.fl ? 'From, with flights from ' + FROM[S.from][0] : 'Signature from, per person'}</small><b>${money(d.pr + (S.fl ? flightEst(d) : 0))}</b><div class="dep">${money(DEP)} deposit</div></div><span class="btn b">View</span></div></div></a>`;
}
document.addEventListener('click', e => {
  const h = e.target.closest('[data-save]'); if (!h) return; e.preventDefault(); e.stopPropagation();
  const k = h.dataset.save; saved.has(k) ? saved.delete(k) : saved.add(k); store.set('saved', [...saved]);
  $$(`[data-save="${k}"]`).forEach(b => b.classList.toggle('on', saved.has(k)));
  if (saved.has(k)) toast(byKey(k), 'Saved', 'Find it any time under Saved, top right');
  if (window.EVER_SAVED) EVER_SAVED();
}, true);

// filters and sorting
const inCat = (d, c) => c === 'all' ? true : c === 'soon' ? lowLeft(d) : c === 'liveaboard' ? d.type === 'Liveaboard' : d.tags.includes(c === 'warm' ? 'warm' : c);
let filt = { q: '', m: '', lvl: '', lb: false };
const seeOk = (d, k) => { const t = window.EVER_SEE.find(x => x[0] === k)[4]; return typeof t === 'function' ? t(d) : t.includes(d.key) };
function matches(d) {
  if (!inCat(d, cat)) return false;
  if (filt.lb && d.type !== 'Liveaboard') return false;
  if (filt.m !== '' && d.season[+filt.m] === '-') return false;
  if (filt.lvl === 'ow' && !/Open Water/.test(d.level)) return false;
  if (filt.q) { const q = filt.q.toLowerCase(); const hay = (d.k + ' ' + d.pl + ' ' + d.tags.join(' ') + ' ' + d.tl + ' ' + d.type).toLowerCase(); if (!q.split(/\s+/).every(w => hay.includes(w.replace(/s$/, '')))) return false }
  return true;
}
function sorted(list) {
  const L = [...list];
  if (sortBy === 'soon') L.sort((a, b) => firstOpen(a)[1] - firstOpen(b)[1]);
  else if (sortBy === 'date') L.sort((a, b) => startDate(firstOpen(a)[0]) - startDate(firstOpen(b)[0]));
  else if (sortBy === 'lo') L.sort((a, b) => a.pr - b.pr); else if (sortBy === 'hi') L.sort((a, b) => b.pr - a.pr);
  else L.sort((a, b) => (b.booked + (lowLeft(b) ? 8 : 0)) - (a.booked + (lowLeft(a) ? 8 : 0)));
  return L;
}
function renderCats() {
  $('#cats').innerHTML = window.EVER_CATS.map(([k, l]) => `<button role="tab" class="${k === cat ? 'on' : ''}" data-cat="${k}">${l}${k === 'all' ? '' : `<span>${DV.filter(d => inCat(d, k)).length}</span>`}</button>`).join('');
  $$('#cats button').forEach(b => b.onclick = () => { cat = b.dataset.cat; renderCats(); renderGrid() });
}
function renderGrid() {
  const list = sorted(DV.filter(matches)), shown = list;
  $('#grid').innerHTML = shown.length ? shown.map(card).join('') : `<div class="empty">No dives match that yet. <a data-reset style="color:#fff;text-decoration:underline">Clear the search</a> or ask EVER for ideas.</div>`;
  $('#grid').scrollLeft = 0; if (window.EVER_ROW) EVER_ROW();
  const any = filt.q || filt.m !== '' || filt.lvl || filt.lb;
  $('#listSub').textContent = any ? `${list.length} dive${list.length === 1 ? '' : 's'} match your search.` : S.fl ? `Prices include return economy flights from ${FROM[S.from][0]}, a sample estimate.` : '';
  const r = $('[data-reset]'); if (r) r.onclick = () => { filt = { q: '', m: '', lvl: '', lb: false }; $('#dq').value = ''; $('#dm').value = ''; $('#dl').value = ''; cat = 'all'; renderCats(); renderGrid() };
}
// "What do you want to see?" tiles: each opens its own collection page (js/collections.js)
$('#tiles').innerHTML = window.EVER_SEE.map(([k, l, sub, img]) => `<a class="tile" href="#/see/${k}"><div class="im" style="background-image:url(img/${img})"></div><b>${l}</b><span>${sub} · ${DV.filter(d => seeOk(d, k)).length} ${k === 'live' ? 'trips' : 'dives'}</span></a>`).join('');
// The List row: arrows, plus click and drag with a mouse (trackpads and touch scroll it natively)
(() => {
  const g = $('#grid'), arws = $$('#list .arw');
  const upd = window.EVER_ROW = () => { arws[0].disabled = g.scrollLeft < 4; arws[1].disabled = g.scrollLeft > g.scrollWidth - g.clientWidth - 4 };
  arws.forEach(b => b.onclick = () => g.scrollBy({ left: +b.dataset.row * g.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' }));
  g.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
  let x0 = 0, s0 = 0, down = false, moved = false;
  g.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; down = true; moved = false; x0 = e.clientX; s0 = g.scrollLeft });
  addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - x0; if (!moved && Math.abs(dx) > 6) { moved = true; g.classList.add('drag') } if (moved) g.scrollLeft = s0 - dx });
  addEventListener('pointerup', () => { if (!down) return; down = false; if (moved) { g.classList.remove('drag'); const w = g.firstElementChild ? g.firstElementChild.offsetWidth + 24 : 1; g.scrollTo({ left: Math.round(g.scrollLeft / w) * w, behavior: 'smooth' }) } });
  g.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }, true);
  upd();
})();
function setFl(on) { S.fl = on; store.set('fl', on); $$('#fltog button').forEach(b => b.classList.toggle('on', +b.dataset.fl === +on)); renderGrid() }
$$('#fltog button').forEach(b => b.onclick = () => setFl(b.dataset.fl === '1'));
$$('#fltog button').forEach(b => b.classList.toggle('on', +b.dataset.fl === +S.fl));

// plan by month: the dives at their best in each month
function showMonth(i) {
  $$('#months button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i) }); $('#mname').textContent = MF[i];
  const L = [...DV.filter(d => d.season[i] === 'b'), ...DV.filter(d => d.season[i] === 'g')].slice(0, 6);
  $('#mlist').innerHTML = L.map(d => `<li><div class="th" style="background-image:url(img/${d.img})"></div><div><b>${esc(d.k)}</b><span class="sm">${esc(d.pl)}</span></div><div class="why"><em class="${d.season[i]}">${d.season[i] === 'b' ? 'Best month' : 'Good month'}</em>${esc(d.tl)}</div><div class="fp">From<b>${money(d.pr)}</b></div><a class="btn o" href="#/dive/${d.key}">View dates</a></li>`).join('');
}
$('#months').innerHTML = M.map((m, i) => `<button role="tab" data-i="${i}">${m}</button>`).join('');
$$('#months button').forEach(b => b.onclick = () => showMonth(+b.dataset.i)); showMonth((new Date().getMonth() + 1) % 12);
$('#sort').onchange = e => { sortBy = e.target.value; renderGrid() };
$('#dm').innerHTML += MF.map((m, i) => `<option value="${i}">${m}</option>`).join('');
function doSearch() { filt.q = $('#dq').value.trim(); filt.m = $('#dm').value; filt.lvl = $('#dl').value; S.n = +$('#dn').value; renderGrid(); scrollToEl($('#list')) }
$('#sgo').onclick = doSearch; $('#dq').addEventListener('keydown', e => { if (e.key === 'Enter') doSearch() });
$$('.stabs button').forEach(b => b.onclick = () => {
  $$('.stabs button').forEach(x => x.classList.toggle('on', x === b)); const a = b.dataset.t === 'ask';
  $('#sbox').classList.toggle('asking', a); $('#asug').hidden = !a; if (!a) $('#askres').hidden = true; else $('#askin').focus();
  filt.lb = b.dataset.t === 'lb'; if (!a) renderGrid();
});

// ---------- members countdown ----------
let left = 41 * 3600 + 16 * 60 + 1;
setInterval(() => { left--; $('#ch').textContent = String(Math.floor(left / 3600)).padStart(2, '0'); $('#cm').textContent = String(Math.floor(left % 3600 / 60)).padStart(2, '0'); $('#cs').textContent = String(left % 60).padStart(2, '0') }, 1000);

// ---------- live bookings (the map pings each one) ----------
const NAMES = ['Mia', 'Sam', 'Priya', 'Tom', 'Lena', 'Jack', 'Aroha', 'Chris', 'Hana', 'Leo', 'Olivia', 'Noah'];
let toastT = null, lastToast = 0;
function toast(d, title, sub) {
  $('#tim').style.backgroundImage = `url(img/${d.img})`; $('#tt').textContent = title; $('#ts').textContent = sub;
  $('#toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').classList.remove('on'), 4200);
}
addEventListener('ever-booking', e => {
  const { city, dive } = e.detail, d = DV.find(x => x.k === dive); if (!d) return; const n = NAMES[Math.floor(Math.random() * NAMES.length)];
  const lt = $('#liveTxt'); lt.style.opacity = 0; setTimeout(() => { lt.textContent = `${n} in ${city} just booked ${dive}`; lt.style.opacity = 1 }, 300);
  const now = Date.now(); if (route().v !== 'home' || now - lastToast < 12000 || scrollY < innerHeight * 1.2) return; lastToast = now;
  toast(d, `${n} in ${city} booked ${dive}`, `Just now · ${firstOpen(d)[1]} places left`);
});

// ---------- first access (shown once, part way down the page) ----------
const diveOpts = DV.map(d => `<option value="${d.key}">${esc(d.k)}, ${esc(d.pl)}</option>`).join('') + '<option value="">Not sure yet</option>';
$('#capdive').innerHTML = diveOpts; $('#jdive').innerHTML = diveOpts;
let capShown = store.get('capDone', false);
$('#capx').onclick = () => { $('#capture').hidden = true; capShown = true; store.set('capDone', true) };
$('#capf').onsubmit = e => { e.preventDefault(); $('#capture').innerHTML = '<span class="mono">You’re on the list</span><b>We’ll be in touch with dates and prices.</b><p>Demo only: nothing was sent.</p>'; capShown = true; store.set('capDone', true); setTimeout(() => $('#capture').hidden = true, 3000) };
$('#jf').onsubmit = e => { e.preventDefault(); e.target.querySelector('button').textContent = 'You’re in' };

// ---------- home scroll: intro mask, the dive log, outro ----------
function prog(el) { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)) }
function homeScroll() {
  const hp = prog($('#how'));
  const li = seg(hp, 0, .15); $('#log').style.opacity = li; $('#log').style.transform = `translateY(${(1 - li) * 60}px)`;
  $('#lnr').style.setProperty('--x', (seg(hp, .15, .75) * 100) + '%');
  $$('#lsteps div').forEach((d, i) => d.classList.toggle('in', hp > .22 + i * .14));
  const tear = ease(seg(hp, .82, 1)); $('#stub').style.transform = `translate(${tear * 50}px,${tear * 70}px) rotate(${tear * 8}deg)`;
  const op = prog($('#outro')); $('#wmap2').style.opacity = .25 + seg(op, .05, .5) * .45;
  const nx = seg(op, .6, .85); $('#next').style.opacity = nx; $('#next').style.transform = `translateY(${(1 - nx) * 30}px)`;
  const ob = $('#outro').getBoundingClientRect(); if (!capShown && route().v === 'home' && scrollY > document.documentElement.scrollHeight * .58 && ob.top > innerHeight) { capShown = true; $('#capture').hidden = false }
}
function onScroll() { $('#hdr').classList.toggle('solid', scrollY > (route().v === 'home' && window.EVER_HERO_END && !$('#intro').classList.contains('still') ? EVER_HERO_END() - 10 : 40)); if (route().v === 'home') homeScroll() }
addEventListener('scroll', onScroll, { passive: true });

// what the 3D scene does at each point of the home page
window.EVER_STATE = function () {
  const st = { px: 2, py: 0, ps: 1, po: 0, assemble: 0, flip: 0 };
  if (route().v !== 'home') return st;
  const how = $('#how').getBoundingClientRect();
  if (how.top < innerHeight * .6 && how.bottom > innerHeight * .4) { const hp = prog($('#how')); Object.assign(st, { po: 1, px: 2.55, assemble: seg(hp, .08, .7), flip: seg(hp, .78, .95), ps: .85 }) }
  return st;
};

// ---------- a dive ----------
function itinerary(d) {
  const lb = d.type === 'Liveaboard', N = d.nights, out = [];
  const diveDays = Math.min(N - 1, Math.ceil(d.dives / (lb ? 3 : 2)));
  out.push(['Day 1', lb ? 'Fly in and board' : 'Arrive', lb ? 'Meet the crew, settle into your cabin and a check dive if time allows.' : 'Private transfer to your stay. Evening free.']);
  let n = d.dives;
  for (let i = 0; i < diveDays; i++) { const today = Math.min(n, Math.ceil(n / (diveDays - i))); n -= today; out.push([`Day ${i + 2}`, `${today} dive${today > 1 ? 's' : ''}`, i === 0 ? 'Briefing with your guide, then into the water.' : (lb ? 'The boat moves to the next site overnight.' : 'Back for a late lunch. Afternoon free.')]) }
  for (let i = diveDays + 2; i <= N; i++) out.push([`Day ${i}`, 'Free day', lb ? 'A land visit or a lazy day on deck.' : 'Explore, rest, or add a dive locally.']);
  out.push([`Day ${N + 1}`, lb ? 'Disembark and fly home' : 'Fly home', 'At least 24 hours between your last dive and your flight. We plan that for you.']);
  const g = [];
  out.forEach(r => { const last = g[g.length - 1]; if (last && last[1] === r[1] && last[2] === r[2]) { last[3] = r[0].replace('Day ', '') } else g.push([r[0], r[1], r[2], null]) });
  return g.map(r => [r[3] ? `${r[0].replace('Day', 'Days')} to ${r[3]}` : r[0], r[3] && /dive/.test(r[1]) ? r[1] + ' a day' : r[1], r[2]]);
}
function renderDive() {
  const d = byKey(S.key);
  const x = curDate(d), others = DV.filter(o => o.key !== d.key && o.tags.some(t => d.tags.includes(t))).slice(0, 4);
  const pool = ['silfra-hero.jpg', 'pin-divers.jpg', 'red-sea-anthias.jpg', 'divers-group.jpg', 'welcome-freediver.jpg'].filter(p => p !== d.img);
  const looking = 2 + (d.booked % 5);
  $('#v-dive').innerHTML = `<div class="wrap dv">
  <div class="crumb"><a href="#/">Home</a> / <a data-to="list">The List</a> / ${esc(d.pl)} / ${esc(d.k)}</div>
  <div class="gal"><div style="background-image:url(img/${d.img})"></div><div style="background-image:url(img/${pool[0]})"></div><div style="background-image:url(img/${pool[1]})"><span class="all">See all photos</span></div></div>
  <div class="dtop"><div><span class="mono tg">On the List · ${d.type} · Dive ${DV.indexOf(d) + 1} of 20</span><h1>${esc(d.k)}</h1><div class="loc">${esc(d.pl)} · ${esc(d.tl)}</div>
   ${window.EVER_RATE ? `<a class="rtop" data-jump="reviews">${EVER_RATE(d, true)}</a>` : ''}
   <div class="urg">${x[1] <= 3 ? `<span><b>Almost full:</b>&nbsp;${x[1]} of ${x[2]} places left on ${x[0]}</span>` : `<span>${x[1]} of ${x[2]} places left on ${x[0]}</span>`}<span><i></i>${looking} people looking at this dive now</span><span>Booked ${d.booked} times this month</span></div>
   ${d.va ? `<div class="vab">${esc(d.va)}</div>` : ''}</div>
   <div class="acts" style="margin:0"><button class="btn g sm" data-save="${d.key}" id="saveBtn">${saved.has(d.key) ? 'Saved' : 'Save to your list'}</button></div></div>
  <div class="facts"><div><b>${d.water}</b>Water</div><div><b>${d.vis}</b>Visibility</div><div><b>${d.depth}</b>Max depth</div><div><b>${esc(d.level.split(',')[0])}</b>Level</div><div><b>${d.nights} nights</b>${d.dives} dives</div><div><b>${x[2]} divers</b>Group, at most</div></div>
  <div class="dgrid"><div>
   <div class="blk"><h2>The dive</h2><p>${esc(d.story)}</p></div>
   <div class="blk"><h2>Are you ready for ${esc(d.k)}?</h2><p>${esc(d.levelNote)}</p>
    <div class="ready"><i>&#10003;</i><div><b>${esc(d.level)}</b>We check your certification and logged dives with you at booking.</div><a href="#/trip">Ask us</a></div>
    ${/Advanced|Drysuit/.test(d.level) ? `<div class="ready"><i>+</i><div><b>Not there yet?</b>Do the course with your home dive shop before you go. They keep 100% of what you pay them.</div><a>Find a shop</a></div>` : ''}</div>
   <div class="blk"><h2>What’s included</h2><div class="two"><div><h4>Included</h4><ul class="plain">${d.inc.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div><div><h4>Good to know</h4><ul class="plain x">${d.exc.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div></div></div>
   <div class="blk"><h2>Your ${d.nights + 1} days</h2><ol class="days">${itinerary(d).map(r => `<li><b>${r[0]}</b><div><strong>${r[1]}</strong>${r[2]}</div></li>`).join('')}</ol></div>
   <div class="blk"><h2>Where you stay</h2><div class="stays">${TIERS.map((t, i) => `<div class="stay"><small>${t[0]} · from ${money(tierPrice(d, i))}</small><b>${esc(d.stay[i])}</b>${['Everything you need, done properly.', 'More room, more comfort, more time.', 'Your dates, your pace, your own guide.'][i]}</div>`).join('')}</div></div>
   <div class="blk"><h2>Your guide</h2><div class="guide"><div class="av">${d.guide[0]}</div><div><b>${d.guide}</b><span>Lead guide at ${esc(d.k)}</span><p>Meet ${d.guide} in My trip before you fly and ask anything about the dive.</p></div></div></div>
   <div class="blk"><div class="pinrow"><div><h2>Dive it, and get a number nobody else will ever have</h2><p>${d.pin - 1} EVER divers have dived ${esc(d.k)}. Yours could be the next number.</p></div><div class="pinc"><small>${esc(d.k)} · next number</small><b>No. ${String(d.pin).padStart(4, '0')}</b><span>Given on the day you dive, never when you book</span></div></div></div>
   <div class="blk"><h2>When to go</h2><div class="season">${M.map((m, i) => `<div class="${d.season[i] === 'b' ? 'b' : d.season[i] === 'g' ? 'g' : ''}"><i></i>${m[0]}</div>`).join('')}</div><div class="key"><span><i style="background:var(--glow)"></i>Best</span><span><i style="background:rgba(143,178,255,.55)"></i>Good</span><span><i style="background:rgba(255,255,255,.12)"></i>Not ideal</span></div></div>
   ${window.EVER_REVIEWS ? EVER_REVIEWS(d) : ''}
   <div class="blk faq"><h2>Good to know</h2>
    <details open><summary>How does the deposit work?</summary><p>${money(DEP)} per person holds your place. Pay the rest in any amounts you like until the balance date, 90 days before you travel. More than 90 days out, cancel and get everything back except the deposit.</p></details>
    <details><summary>Can I come on my own?</summary><p>Yes. Solo divers share a twin room with a diver of the same gender, or pay a single supplement for a room of their own.</p></details>
    <details><summary>Can a non-diver come?</summary><p>Yes, ask us for a non-diver price. Most places have snorkelling and plenty to do on land.</p></details>
    <details><summary>What if the conditions are bad?</summary><p>Your guide decides on the day. If a dive can’t go ahead, we swap the site or refund that dive. We never promise conditions; we promise people who know the site.</p></details></div>
  </div>
  <aside class="bk" id="bk"></aside></div>
  ${others.length ? `<section style="padding:80px 0 40px"><div class="sh"><div><span class="mono tg">Divers who saved ${esc(d.k)} also saved</span><h2 class="h3">You might also love</h2></div></div><div class="grid">${others.map(card).join('')}</div></section>` : ''}
  </div>`;
  renderBk(); window.EVER_REVIEWS_WIRE && EVER_REVIEWS_WIRE(d);
  $('#mbp').textContent = money(tierPrice(d, S.l)); $('#mbb').onclick = () => scrollToEl($('#bk'), -100);
  $('#saveBtn').addEventListener('click', () => setTimeout(() => $('#saveBtn').textContent = saved.has(d.key) ? 'Saved' : 'Save to your list'));
}
function totals() {
  const d = byKey(S.key), pp = tierPrice(d, S.add.lvl && S.l === 0 ? 1 : S.l); let extras = 0, lines = [];
  ADD(d).forEach(a => { if (S.add[a.k]) { const v = a.p * (a.per === 'per room' ? Math.ceil(S.n / 2) : S.n); extras += a.k === 'lvl' ? 0 : v; lines.push([a.t, v]) } });
  if (S.fl) { const v = flightEst(d) * S.n; extras += v; lines.push([`Flights from ${FROM[S.from][0]}, ${CAB[S.cab][0].toLowerCase()} (estimate)`, v]) }
  const base = pp * S.n, total = base + extras, dep = DEP * S.n; return { pp, base, extras, total, dep, lines };
}
function renderBk() {
  const d = byKey(S.key), x = curDate(d), t = totals(), own = usingOwn(d), canOwn = S.l > 0;
  $('#bk').innerHTML = `<div class="from"><small>From, per person</small><b>${money(tierPrice(d, S.l))}</b><span>Members ${money(memberPrice(tierPrice(d, S.l)))} · twin share · prices in ${cur}</span></div>
  <h5>WAY TO GO</h5>${TIERS.map((y, i) => `<div class="opt ${i === S.l ? 'on' : ''}" data-l="${i}"><i class="rd"></i><div><b>${y[0]}</b><span>${esc(d.stay[i])}</span></div><div class="pp">${money(tierPrice(d, i))}</div></div>`).join('')}
  <h5>CHOOSE YOUR DATES</h5>${d.dates.map((y, i) => `<div class="opt ${i === S.d && !S.own ? 'on' : ''}" data-d="${i}"><i class="rd"></i><div><b>${y[0]}</b><span>${d.nights} nights · ${d.dives} dives</span></div><div>${y[1] === 0 ? '<span class="full">Full, join waitlist</span>' : y[1] <= 3 ? `<span class="low">${y[1]} left</span>` : `<span class="full">${y[1]} left</span>`}</div></div>`).join('')}
  ${canOwn ? `<div class="opt own ${S.own ? 'on' : ''}" data-own><i class="rd"></i><div><b>Your own dates</b><span>${TIERS[S.l][0]} can go any time in the season. Confirmed by Rachel or Ian within 24 hours.</span>${S.own ? `<label class="odate"><small>Start date</small><input type="date" id="ownFrom" value="${S.ownFrom}" min="${new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)}"></label>` : ''}</div><div><span class="full">On request</span></div></div>` : `<p class="fine" style="margin:6px 0 0">Want your own dates? Choose Premium or Private.</p>`}
  <h5>FLIGHTS</h5><div class="opt ${S.fl ? '' : 'on'}" data-fl="0"><i class="rd"></i><div><b>Without flights</b><span>Book your own and we plan transfers around them</span></div><div></div></div>
  <div class="opt ${S.fl ? 'on' : ''}" data-fl="1"><i class="rd"></i><div><b>With flights</b><span>Return economy from ${FROM[S.from][0]}, chosen at the end of checkout</span></div><div class="pp">+${money(flightEst(d))}<small>estimate pp</small></div></div>
  <h5>DIVERS</h5><div class="ctr"><span>Divers</span><div><button data-n="-1" aria-label="One less">&#8722;</button><b>${S.n}</b><button data-n="1" aria-label="One more">+</button></div></div>
  <div class="tot"><div><span>${money(t.pp)} × ${S.n} diver${S.n > 1 ? 's' : ''}</span><span>${money(t.base)}</span></div>${S.fl ? `<div><span>Flights (estimate)</span><span>${money(flightEst(d) * S.n)}</span></div>` : ''}<div class="big"><span>Trip total</span><span>${money(t.total)}</span></div><div class="today"><span>${own ? 'Held today' : 'Due today'}</span><span>${money(t.dep)}</span></div><div><span>Then any amounts until ${x[3]}</span><span>${money(t.total - t.dep)}</span></div></div>
  <a class="btn b lg ${S.own && !own ? 'off' : ''}" href="#/checkout">${S.own ? (own ? 'Request these dates' : 'Pick a start date first') : 'Reserve with a deposit'}</a>
  <p class="fine">${S.own ? 'Your card is held, not charged, until your dates are confirmed. If we can’t confirm them, the hold drops off.' : 'You won’t be charged until you confirm on the next page.'}</p>
  <div class="help"><i>R&amp;I</i><div>Questions first? <a data-chat style="color:var(--blue);font-weight:600;cursor:pointer">Talk to Rachel or Ian</a>, the divers behind EVER.</div></div>`;
  $$('#bk [data-d]').forEach(o => o.onclick = () => { S.d = +o.dataset.d; S.own = false; renderBk() });
  const ow = $('#bk [data-own]'); if (ow) ow.onclick = e => { if (e.target.closest('.odate')) return; S.own = true; renderBk() };
  const of = $('#ownFrom'); if (of) of.onchange = () => { S.ownFrom = of.value; renderBk() };
  $$('#bk [data-fl]').forEach(o => o.onclick = () => { S.fl = o.dataset.fl === '1'; store.set('fl', S.fl); renderBk() });
  const rq = $('#bk .btn.off'); if (rq) rq.onclick = e => { e.preventDefault(); const i = $('#ownFrom'); i && (i.focus(), i.showPicker && i.showPicker()) };
  $$('#bk [data-l]').forEach(o => o.onclick = () => { S.l = +o.dataset.l; if (S.l > 0) S.add.lvl = false; else S.own = false; renderBk(); $('#mbp').textContent = money(tierPrice(d, S.l)) });
  $$('#bk [data-n]').forEach(b => b.onclick = () => { S.n = clamp(S.n + +b.dataset.n, 1, Math.max(1, x[1] || 8)); renderBk() });
}

// ---------- checkout ----------
const ADD = d => [
  ...(S.l === 0 ? [{ k: 'lvl', t: 'Upgrade to Premium', s: d.stay[1], p: tierPrice(d, 1) - tierPrice(d, 0), per: 'per diver', img: 'silfra-hero.jpg' }] : []),
  { k: 'photo', t: 'Underwater photos and video', s: 'Your guide films your dives. Edited in My trip within 48 hours', p: 390, per: 'per diver', img: 'pin-divers.jpg' },
  { k: 'night', t: 'An extra night before the dives', s: 'Arrive a day early and dive rested', p: 240, per: 'per room', img: d.img },
  { k: 'ref', t: 'Refresher with your home dive shop', s: 'A pool session before you go. Your shop keeps 100% of it', p: 150, per: 'per diver', img: 'divers-group.jpg' }];
function renderCheckout() {
  const d = byKey(S.key), x = curDate(d), t = totals(), lvl = S.add.lvl && S.l === 0 ? 'Premium (upgraded)' : TIERS[S.l][0], own = usingOwn(d);
  const today = S.pay === 'dep' ? t.dep : t.total;
  $('#v-checkout').innerHTML = `<div class="wrap co">
  <div class="crumb"><a href="#/dive/${d.key}">&#8592; Back to ${esc(d.k)}</a></div><h1>Almost there</h1>
  <div class="cogrid"><div>
   <div class="cstep"><div class="hd"><span>01</span><h3>Who’s diving</h3></div>
    <div class="fg2"><label class="fld"><small>LEAD DIVER</small><input value="Mia Thompson"></label><label class="fld"><small>EMAIL</small><input value="mia@example.com"></label>
     ${S.n > 1 ? `<label class="fld"><small>BUDDY</small><input value="Sam Thompson"></label>` : ''}<label class="fld"><small>MOBILE</small><input value="0400 000 000"></label></div>
    <div class="subh">Your diving</div>
    <div class="fg2"><label class="fld"><small>HIGHEST CERTIFICATION</small><select><option>Advanced Open Water</option><option>Open Water</option><option>Rescue Diver</option><option>Divemaster or higher</option></select></label><label class="fld"><small>LOGGED DIVES</small><input value="46"></label>
     <label class="fld full"><small>NEEDED FOR THIS DIVE: ${esc(d.level.toUpperCase())}</small><select><option>Yes, we meet it</option><option>Not yet, we’ll train with our home shop first</option><option>Not sure, please check with us</option></select></label></div>
    <div class="subh">Your home dive shop</div><label class="fld"><small>OPTIONAL · THEY LOOK AFTER YOUR TRAINING AND GEAR</small><select><option>Deep Blue Divers, Melbourne</option><option>No shop</option></select></label></div>
   <div class="cstep"><div class="hd"><span>02</span><h3>Make it yours</h3></div><p class="note" style="margin:-8px 0 6px">All optional. Add them now, or any time in My trip before you go.</p>
    ${ADD(d).map(a => `<div class="addon ${S.add[a.k] ? 'on' : ''}" data-a="${a.k}"><span class="ck">${S.add[a.k] ? '&#10003;' : ''}</span><div class="im" style="background-image:url(img/${a.img})"></div><div><b>${a.t}</b><span>${esc(a.s)}</span></div><div class="pp">+${money(a.p)}<small>${a.per}</small></div></div>`).join('')}</div>
   ${S.fl ? `<div class="cstep"><div class="hd"><span>03</span><h3>Your flights</h3></div><p class="note" style="margin:-8px 0 10px">Return flights timed to your dives. These fares are a sample estimate for now.</p>
    <div class="fg2"><label class="fld"><small>FLYING FROM</small><select id="flFrom">${FROM.map((f, i) => `<option value="${i}" ${i === S.from ? 'selected' : ''}>${f[0]}</option>`).join('')}</select></label><label class="fld"><small>CABIN</small><select id="flCab">${CAB.map((c, i) => `<option value="${i}" ${i === S.cab ? 'selected' : ''}>${c[0]}</option>`).join('')}</select></label></div>
    <div class="flt"><div><b>${FROM[S.from][0]} to ${esc(d.pl.split(',').pop().trim())}</b><span>Arrive the day before your first dive · return the day after your last</span></div><div class="pp">${money(flightEst(d))}<small>per person, return</small></div></div>
    <a class="ownfl" id="flNo">Actually, I’ll book my own flights</a></div>` : ''}
   <div class="cstep"><div class="hd"><span>${S.fl ? '04' : '03'}</span><h3>${own ? 'Hold your dates' : 'Pay'}</h3></div>
    <div class="paygrid"><div class="opt ${S.pay === 'dep' ? 'on' : ''}" data-p="dep"><i class="rd"></i><div><b>Pay a deposit</b><span>${money(t.dep)} today, the rest in any amounts by ${x[3]}</span></div><span></span></div>
     <div class="opt ${S.pay === 'full' ? 'on' : ''}" data-p="full"><i class="rd"></i><div><b>Pay in full</b><span>${money(t.total)} today, nothing more to pay</span></div><span></span></div></div>
    <div class="subh">Card details</div><div class="card-box">Card number (demo, nothing is charged)</div><div class="paygrid" style="margin-top:12px"><div class="card-box">MM / YY</div><div class="card-box">CVC</div></div>
    <div class="secure"><span>Charged in ${cur} · Secure payment</span><span>Apple Pay · Google Pay</span></div>
    <p class="note">${own ? 'Nothing is charged yet. Rachel or Ian confirm your dates with the dive team within 24 hours, then your deposit is taken. If we can’t confirm them, the hold drops off.' : 'Your deposit holds your places. Cancel more than 90 days before you travel and we refund everything except the deposit.'}</p>
    <a class="btn b lg" style="margin-top:18px" href="#/booked">${own ? `Request dates and hold ${money(today)}` : `Pay ${money(today)} and book`}</a></div>
  </div>
  <aside class="sum"><div class="im" style="background-image:url(img/${d.img})"></div><div class="in"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>${esc(d.k)}</h3><a class="ed" href="#/dive/${d.key}">Edit</a></div><div class="loc">${esc(d.pl)}</div>
   <div class="rows"><div><span>Dates</span><b>${x[0]}</b></div><div><span>Way to go</span><b>${lvl}</b></div><div><span>Divers</span><b>${S.n}</b></div><div><span>Nights and dives</span><b>${d.nights} nights · ${d.dives} dives</b></div></div>
   <div class="tot"><div><span>${money(t.pp)} × ${S.n}</span><span>${money(t.base)}</span></div>${t.lines.filter(l => l[0] !== 'Upgrade to Premium').map(l => `<div><span>${l[0]}</span><span>${money(l[1])}</span></div>`).join('')}<div class="big"><span>Trip total</span><span>${money(t.total)}</span></div><div class="today"><span>Due today</span><span>${money(today)}</span></div>${S.pay === 'dep' ? `<div><span>Balance by ${x[3]}</span><span>${money(t.total - t.dep)}</span></div>` : ''}</div></div></aside>
  </div></div>`;
  $$('.addon').forEach(a => a.onclick = () => { S.add[a.dataset.a] = !S.add[a.dataset.a]; renderCheckout() });
  $$('#v-checkout [data-p]').forEach(o => o.onclick = () => { S.pay = o.dataset.p; renderCheckout() });
  const ff = $('#flFrom'); if (ff) { ff.onchange = () => { setFrom(+ff.value); renderCheckout() }; $('#flCab').onchange = e => { S.cab = +e.target.value; renderCheckout() }; $('#flNo').onclick = () => { S.fl = false; store.set('fl', false); renderCheckout() } }
}

// ---------- booked ----------
function renderBooked() {
  const d = byKey(S.key), x = curDate(d), t = totals(), own = usingOwn(d), paid = own ? 0 : S.pay === 'dep' ? t.dep : t.total;
  $('#signin').textContent = 'My trip';
  $('#v-booked').innerHTML = `<div class="done"><div class="bg" style="background-image:url(img/${d.img})"></div><div class="wrap">
   <span class="mono tg">${own ? 'Dates requested' : 'Booking confirmed'}</span><h1>${own ? `Your ${esc(d.k)} dates are with us.` : `You’re going to ${esc(d.k)}.`}</h1>
   <p>${own ? 'Mia, your card is held but not charged. Rachel or Ian will confirm your dates with the dive team within 24 hours.' : 'Mia, your places are held. We’ve emailed your confirmation, and Rachel or Ian will message you in My trip within a day to say hello.'}${S.fl ? ' Your flight options come with your confirmation.' : ''}</p>
   <div class="ref"><div>Booking<b>EVR-24816</b></div><div>Dates<b>${x[0]}</b></div><div>${own ? 'Held today' : 'Paid today'}<b>${money(own ? t.dep : paid)}</b></div><div>Days to go<b>${daysTo(x[0])}</b></div></div></div></div>
  <section><div class="wrap"><div class="getit"><div><span class="mono tg">Next step</span><h2 class="h3" style="margin-top:12px">Your trip is ready in My trip</h2><p style="color:rgba(255,255,255,.78);margin-top:12px;max-width:560px;line-height:1.6">Sign in on any device to see your countdown, pay your balance, download documents and message us. Your guide ${d.guide} joins closer to the day.</p></div><a class="btn w" href="#/trip">Go to My trip</a></div></div></section>
  <section style="padding-top:0"><div class="wrap"><div class="sh"><div><span class="mono tg">What happens next</span><h2 class="h3">From today to the dive</h2></div></div>
   <ol class="tl2"><li class="on"><small>Today</small><b>${S.pay === 'dep' ? 'Deposit paid' : 'Paid in full'}</b>Your places are held. Confirmation sent.</li><li><small>This week</small><b>Get ready</b>${S.fl ? 'Confirm your flights' : 'Add your flights'} and check your certification in My trip.</li><li><small>${S.pay === 'dep' ? x[3] : 'Done'}</small><b>${S.pay === 'dep' ? 'Balance due' : 'Nothing more to pay'}</b>${S.pay === 'dep' ? 'Pay any time before then, in any amounts.' : 'You’re all paid up.'}</li><li><small>Two weeks before</small><b>Dive briefing</b>Documents, kit list and a hello from ${d.guide}.</li><li><small>${x[0].split(' to ')[0]}${/\d{4}/.test(x[0].split(' to ')[0]) ? '' : ' ' + (x[0].match(/\w+ \d{4}$/) || [''])[0]}</small><b>You dive ${esc(d.k)}</b>And your numbered pin is yours.</li></ol></div></section>
  <section style="padding-top:0"><div class="wrap"><div class="band"><span class="mono tg">Bring a buddy</span><h2>Know someone who’d love this?</h2><p>Send them your link. They get A$250 off their first EVER trip, and when they dive, you get A$250 EVER credit.</p><div class="acts"><a class="btn w">Share your link</a></div></div></div></section>`;
}

// ---------- my trip ----------
const CHK = [['Certification and logged dives', 'Checked by Ian', true, ''], ['Passport details', 'For every diver', true, ''], ['Flights', 'Add them so we can plan your transfers', false, 'Add flights'], ['Dive and travel insurance', 'Required for every EVER trip', false, 'Upload'], ['Medical form', 'Takes two minutes', false, 'Start'], ['Gear sizes', 'So your kit is ready on day one', false, 'Add sizes']];
let paidExtra = 0;
function renderTrip() {
  const d = byKey(S.key), x = curDate(d), t = totals(); let paid = (S.pay === 'dep' ? t.dep : t.total) + paidExtra; paid = Math.min(paid, t.total);
  const lvl = S.add.lvl && S.l === 0 ? 'Premium' : TIERS[S.l][0];
  $('#signin').textContent = 'My trip';
  $('#v-trip').innerHTML = `<div class="wrap mt"><div class="mthead"><div><span class="mono tg">My trip</span><h1>Welcome back, Mia</h1></div><div class="who">Signed in as mia@example.com<br><a href="#/" style="color:var(--blue);font-weight:600">Sign out</a></div></div>
  <div class="mtgrid"><nav class="mnav"><a class="on" data-s="ov">Overview</a><a data-s="pay">Payments</a><a data-s="ready">Before you go</a><a data-s="itin">Itinerary</a><a data-s="docs">Documents</a><a data-s="messages">Messages</a><a data-s="pins">Your pins</a><a href="#/">Saved dives (${saved.size})</a></nav><div>
   <div class="tripcard" id="ov" style="background-image:url(img/${d.img})"><div class="row"><div><span class="mono" style="opacity:.8">Your next dive</span><h2 style="margin-top:8px">${esc(d.k)}</h2><div class="meta">${x[0]} · ${lvl} · ${S.n} diver${S.n > 1 ? 's' : ''} · Booking EVR-24816</div></div><div class="cd"><b>${daysTo(x[0])}</b><span>days to go</span></div></div></div>
   <div class="mrow"><div class="pnl" id="pay"><h3>Payments <small>${money(paid)} of ${money(t.total)} paid</small></h3><div class="pbar"><i style="width:${paid / t.total * 100}%"></i></div>
     <div class="kv"><span>Paid</span><b style="color:var(--ok)">${money(paid)}</b></div><div class="kv"><span>${paid >= t.total ? 'Nothing more to pay' : 'Balance due ' + x[3]}</span><b>${money(t.total - paid)}</b></div>
     ${paid < t.total ? `<div class="acts" style="margin-top:14px"><button class="btn b sm" id="payAll">Pay the balance</button><button class="btn o sm" id="payPart">Pay ${money(500)} now</button></div>` : ''}</div>
    <div class="pnl" id="ready"><h3>Before you go <small>${CHK.filter(c => c[2]).length} of ${CHK.length} done</small></h3><ul class="chk">${CHK.map((c, i) => `<li class="${c[2] ? 'on' : ''}" data-i="${i}"><i>${c[2] ? '&#10003;' : ''}</i><div><b>${c[0]}</b><small>${c[1]}</small></div>${c[2] ? '' : `<a>${c[3]}</a>`}</li>`).join('')}</ul></div></div>
   <div class="mrow"><div class="pnl" id="itin"><h3>Itinerary <small>${d.nights} nights · ${d.dives} dives</small></h3><ul class="idays">${itinerary(d).map(r => `<li><b>${r[0]}</b>${r[1]}</li>`).join('')}</ul></div>
    <div class="pnl" id="docs"><h3>Documents <small>2 ready</small></h3><ul class="docs"><li><div>Booking confirmation<br><span>PDF · sent today</span></div><a>Download</a></li><li><div>Invoice and receipts<br><span>PDF · updates after each payment</span></div><a>Download</a></li><li><div>Transfer vouchers<br><span>Ready two weeks before</span></div><span>Soon</span></li><li><div>Dive briefing and kit list<br><span>Ready two weeks before</span></div><span>Soon</span></li></ul></div></div>
   <div class="pnl" id="messages" style="margin-top:20px"><h3>Messages <small>Rachel and Ian reply in Melbourne working hours</small></h3><div class="msgs" id="msgs"><div class="msg"><small>Rachel · EVER</small>Hi Mia! So excited for you, ${esc(d.k)} is special. Shout if you need a hand with flights or training 😊</div><div class="msg me"><small>Mia</small>Thank you! Is there anything we need to bring?</div><div class="msg"><small>Ian · EVER</small>Your kit list lands two weeks before. For now, just check your certification card is in date and your mask fits.</div></div>
    <form class="send" id="sendf"><input id="sendi" placeholder="Write a message" aria-label="Message"><button class="btn b sm">Send</button></form></div>
   <div class="pnl" id="pins" style="margin-top:20px"><h3>Your dive numbers <small>Your collection grows with every dive</small></h3><div class="pins"><div class="pin nx"><b>${String(d.pin).padStart(4, '0')}</b><strong>${esc(d.k)}</strong>Given on the day you dive, if you’re next</div>${[...saved].filter(k => k !== d.key).slice(0, 2).map(k => `<div class="pin"><b>?</b><strong>${esc(byKey(k).k)}</strong>On your saved list</div>`).join('')}<a class="pin" href="#/"><b>+</b><strong>Your next dive</strong>Explore the List</a></div></div>
  </div></div></div>`;
  $$('#v-trip .chk li').forEach(l => l.onclick = () => { CHK[l.dataset.i][2] = !CHK[l.dataset.i][2]; renderTrip() });
  const pa = $('#payAll'); if (pa) pa.onclick = () => { paidExtra = t.total; renderTrip() };
  const pp = $('#payPart'); if (pp) pp.onclick = () => { paidExtra += 500; renderTrip() };
  $$('.mnav a[data-s]').forEach(a => a.onclick = () => { $$('.mnav a').forEach(y => y.classList.toggle('on', y === a)); scrollToEl(document.getElementById(a.dataset.s), -100) });
  $('#sendf').onsubmit = e => { e.preventDefault(); const v = $('#sendi').value.trim(); if (!v) return; const box = $('#msgs'), me = document.createElement('div'); me.className = 'msg me'; me.innerHTML = '<small>Mia</small>'; me.append(v); box.append(me); $('#sendi').value = ''; box.scrollTop = box.scrollHeight; setTimeout(() => { const r = document.createElement('div'); r.className = 'msg'; r.innerHTML = '<small>EVER</small>Thanks Mia! Rachel or Ian will reply here shortly, usually within the hour.'; box.append(r); box.scrollTop = box.scrollHeight }, 900) };
}

// ---------- Ask EVER ----------
function rules(q) {
  q = q.toLowerCase(); const mo = M.findIndex(m => q.includes(m.toLowerCase())), pick = f => sorted(DV.filter(f)).slice(0, 3);
  if (q.includes('blue hole') && /ready|experience|enough/.test(q)) return ['The Blue Hole is a short, deep dive to about 40 metres, so you’ll want Advanced, a deep specialty and ideally 50 or more logged dives. If you’re not quite there, the Cenotes and Ras Mohammed are brilliant steps up.', ['bh', 'cen', 'ras']];
  if (mo >= 0) { const L = DV.filter(d => d.season[mo] === 'b'); return [`In ${MF[mo]} these are at their best: ${L.slice(0, 5).map(d => d.k).join(', ')}. Tell me what you’d love to see and how many dives you have, and I’ll narrow it down.`, sorted(L).slice(0, 3).map(d => d.key)] }
  if (/australia|close|home|short flight/.test(q)) return ['Closest to home: Ningaloo Reef for whale sharks and the SS Yongala wreck off Townsville. Further but still an easy trip: Komodo, Lembeh and Raja Ampat in Indonesia.', ['nin', 'yon', 'kom']];
  if (/wreck/.test(q)) return ['For wrecks, Truk Lagoon is the one: a whole Second World War fleet on the floor of a lagoon. Closer to home, the SS Yongala is one of the best wreck dives anywhere.', ['tru', 'yon', 'ras']];
  if (/cold|clear|drysuit/.test(q)) return ['Silfra is the one: 2 to 4°C glacial water you can see more than 100 metres through. For clear and warm, the Cenotes in Mexico.', ['sil', 'cen']];
  if (/macro|muck|photo|small/.test(q)) return ['Lembeh Strait is the muck diving capital: frogfish, mimic octopus and flamboyant cuttlefish. Raja Ampat mixes macro with big reefs.', ['lem', 'raj']];
  if (/shark|big|whale|manta|hammer|tiger/.test(q)) { const warm = /warm/.test(q), newish = /\b([1-3]?\d) dives\b/.test(q) && +q.match(/\b([1-3]?\d) dives\b/)[1] < 30; const L = pick(d => d.tags.includes('big') && (!warm || d.tags.includes('warm')) && (!newish || /Open Water/.test(d.level))); return [`For big animals${warm ? ' in warm water' : ''}${newish ? ' at your level' : ''}: ${L.map(d => d.k + ' (' + d.tl.toLowerCase().replace(/\.$/, '') + ')').join('; ')}.`, L.map(d => d.key)] }
  if (/new|beginner|first|easy/.test(q)) return ['For newer divers: Mnemba Atoll in Zanzibar, Lembeh Strait and Ningaloo Reef are gentle and full of life.', ['zan', 'lem', 'nin']];
  if (/liveaboard|boat/.test(q)) return ['On the List there are five liveaboards: Raja Ampat, Truk Lagoon, Darwin and Wolf, Cocos Island and Socorro. Raja Ampat is the easiest start.', ['raj', 'tru', 'gal']];
  return ['Tell me a little more, like the month you can travel, what you’d love to see, and how many dives you’ve logged, and I’ll point you to the right dives on the List.', sorted(DV).slice(0, 3).map(d => d.key)];
}
function showDives(keys) { $('#askd').innerHTML = keys.map(byKey).filter(Boolean).slice(0, 3).map(d => `<a href="#/dive/${d.key}"><div class="im" style="background-image:url(img/${d.img})"></div><div><b>${esc(d.k)}</b><span>${esc(d.pl)} · from ${money(d.pr)}</span></div></a>`).join('') }
let sampleP = null; setTimeout(() => { sampleP = window.claude && window.claude.use ? window.claude.use('sample').catch(() => null) : Promise.resolve(null) }, 0);
let askBusy = false;
async function ask(q) {
  q = q.trim(); if (!q || askBusy) return; askBusy = true; $('#askres').hidden = false; $('#askq').textContent = 'You asked: ' + q;
  const T = $('#askt'); T.className = 't wait'; T.textContent = 'Looking through the List…'; $('#askd').innerHTML = '';
  let smp = null; try { smp = await Promise.race([sampleP, new Promise(r => setTimeout(() => r(null), 3000))]) } catch (e) {}
  if (smp) {
    const list = DV.map(d => `${d.key}: ${d.k}, ${d.pl}. ${d.type}. Signature from A$${d.pr} pp, ${d.nights} nights, ${d.dives} dives. Water ${d.water}, max depth ${d.depth}. Level: ${d.level}. Best months: ${M.filter((m, i) => d.season[i] === 'b').join(' ')}. ${d.tl} Next dates: ${d.dates.map(x => x[0] + ' (' + x[1] + ' left)').join(', ')}.`).join('\n');
    const prompt = `You are Ask EVER, the planning helper on EVER, a website that sells a short list of 20 of the world's best dive trips (the List). Answer the diver's question using ONLY the dives below. Write 2 to 4 short sentences in warm, plain Australian English, like an experienced dive travel expert. Be honest about experience needed and conditions. Never promise safety, never use em dashes, never invent dives, prices or dates. If the question isn't about diving or travel, steer back gently. On the last line write exactly: DIVES: then 1 to 3 dive keys from the list, comma separated.\n\nThe List:\n${list}\n\nDiver's question: ${q}`;
    try { const r = await smp(prompt, { cache: false, onText: ({ text }) => { T.className = 't'; T.textContent = text.split('DIVES:')[0].trim() } }); const full = r.text || '', m = full.match(/DIVES:\s*([a-z, ]+)/i); T.className = 't'; T.textContent = full.split('DIVES:')[0].trim(); showDives(m ? m[1].split(',').map(x => x.trim()) : []); askBusy = false; return } catch (e) {}
  }
  const [t, k] = rules(q); await new Promise(r => setTimeout(r, 450)); T.className = 't'; T.textContent = t; showDives(k); askBusy = false;
}
$$('[data-q]').forEach(a => a.onclick = () => { $('#askin').value = a.textContent; ask(a.textContent) });
$('#askgo').onclick = () => ask($('#askin').value); $('#askin').addEventListener('keydown', e => { if (e.key === 'Enter') ask($('#askin').value) });

// ---------- reveal, footer, start ----------
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .1 });
function revealAll() { $$('.view.on .rv:not(.in)').forEach(e => io.observe(e)) }
function fitMark() { const m = $('#markw'), W = m.parentElement.clientWidth, c = document.createElement('canvas').getContext('2d'); c.font = '200 200px Inter'; c.letterSpacing = '-12px'; const t = c.measureText('EVER'), ink = t.actualBoundingBoxLeft + t.actualBoundingBoxRight, k = W / ink; m.style.fontSize = (200 * k) + 'px'; m.style.marginLeft = (t.actualBoundingBoxLeft * k) + 'px' }
document.fonts.ready.then(fitMark); addEventListener('resize', () => { fitMark(); onScroll() });
// a new home city: remembered, the globe redraws its flights and the prices with flights update
function setFrom(i) { if (!FROM[i]) return; S.from = i; store.set('from', i); dispatchEvent(new Event('ever-from')); renderGrid() }
window.EVER = { S, setFrom, flightEst, memberPrice, FROM, DV, byKey, money, card, esc, firstOpen, tierPrice, itinerary, scrollToEl, toast, route, render, startDate, daysTo, M, MF, DEP, TIERS, saved: () => saved, revealAll };
renderCats(); renderGrid();
setTimeout(render, 0);
})();
