// EVER v2 extras: the deal drop, the dive shop portal, the shop-branded group page, and the finishing touches.
(function () {
const E = window.EVER, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const { DV, byKey, money, esc, firstOpen } = E;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const pad = n => String(Math.max(0, Math.floor(n))).padStart(2, '0');
const views = window.EVER_VIEWS = {};

// ---------------- the drop ----------------
const now0 = Date.now();
const DROP = {
  name: 'The December drop', ends: now0 + (2 * 24 + 4) * 3600e3 + 37 * 60e3,
  items: [
    { key: 'raj', what: 'Members’ cabin block', unit: 'cabins', total: 12, taken: 9, date: 0, extra: 'Free nitrox and a fourth Misool day, only on this block' },
    { key: 'fuv', what: 'Tiger shark week', unit: 'places', total: 8, taken: 5, date: 0, extra: 'One extra shark dive and a photographer on two dives' },
    { key: 'kom', what: 'Dry season departure', unit: 'places', total: 10, taken: 4, date: 0, extra: 'Private boat on the Manta Alley day' }],
  next: [['Indian Ocean', 'Thu 18 Dec, 7pm AEDT', 'Members see it 48 hours early'], ['South Pacific', 'Thu 8 Jan, 7pm AEDT', 'A full boat charter'], ['A new dive on the List', 'Thu 22 Jan, 7pm AEDT', 'Opens to members first']],
  past: [['tru', 'Full boat charter', 16, '31 hours'], ['sh', 'Whale shark week', 8, '2 days'], ['sil', 'Northern lights departure', 8, '3 days']]
};
views.drops = function () {
  const live = DROP.items.map(it => ({ ...it, d: byKey(it.key) }));
  $('#v-drops').innerHTML = `<section class="dh"><div class="wrap">
   <span class="mono tg">The drop · limited allocations</span><h1 class="lr">Few places. Fortnightly.<br><span class="ev">First</span> come, first dive.</h1>
   <p class="lead">Every second Thursday we release a handful of departures we’ve secured with our partners: cabin blocks, charters and dates you won’t find anywhere else. Members see each drop 48 hours early.</p>
   <div class="dclock"><div><b id="dD">02</b>days</div><div><b id="dH">04</b>hours</div><div><b id="dM">37</b>minutes</div><div><b id="dS">00</b>seconds</div><span>until this drop closes</span></div>
  </div></section>
  <section style="padding-top:20px"><div class="wrap"><div class="sh"><div><span class="mono tg">Live now</span><h2 class="h3">${esc(DROP.name)}</h2></div><a class="btn g sm" href="#/trip">Members: sign in</a></div>
   <div class="drops">${live.map((x, i) => { const d = x.d, left = x.total - x.taken, dt = d.dates[x.date]; return `<a class="drop rv" href="#/dive/${d.key}" style="transition-delay:${i * 90}ms">
    <div class="dimg"><div class="ph" style="background-image:url(img/${d.img})"></div><span class="mono">${String(i + 1).padStart(2, '0')} / ${String(live.length).padStart(2, '0')}</span></div>
    <div class="dbody"><span class="mono" style="color:var(--blue)">${esc(x.what)}</span><h3>${esc(d.k)}</h3><div class="dpl">${esc(d.pl)} · ${dt[0]} · ${d.nights} nights</div>
     <p class="dva">${esc(x.extra)}</p>
     <div class="dprog"><i style="width:${x.taken / x.total * 100}%"></i></div><div class="dleft"><b>${left} of ${x.total} ${x.unit} left</b><span>${x.taken} booked since the drop opened</span></div>
     <div class="price"><div><small>Drop price, per person</small><b>${money(d.pr)}</b><div class="dep">Same price as always, with the extras above</div></div><span class="btn b">Book this drop</span></div></div></a>` }).join('')}</div>
  </div></section>
  <section style="padding-top:0"><div class="wrap"><div class="sh"><div><span class="mono tg">Coming next</span><h2 class="h3">Be first in line</h2><p>Members get each drop 48 hours before everyone else. We’ll send one email when it opens, nothing more.</p></div></div>
   <div class="nexts">${DROP.next.map((n, i) => `<div class="nxt rv" style="transition-delay:${i * 90}ms"><div class="blur" style="background-image:url(img/${['red-sea-anthias.jpg', 'divers-group.jpg', 'whale-shark-xl.jpg'][i]})"></div><div class="nin"><span class="mono">${esc(n[1])}</span><b>${esc(n[0])}</b><p>${esc(n[2])}</p><button class="btn w sm" data-notify>Notify me</button></div></div>`).join('')}</div>
  </div></section>
  <section style="padding-top:0"><div class="wrap"><div class="sh"><div><span class="mono tg">Past drops</span><h2 class="h3">They go quickly</h2></div></div>
   <div class="past">${DROP.past.map(p => { const d = byKey(p[0]); return `<div class="pst"><div class="ph" style="background-image:url(img/${d.img})"></div><div><b>${esc(d.k)} · ${esc(p[1])}</b><span>${p[2]} places · sold out in ${p[3]}</span></div></div>` }).join('')}</div>
   <p class="fine2">Sample drops for the demo. At launch every number here comes from real bookings.</p>
  </div></section>`;
  $$('[data-notify]').forEach(b => b.onclick = () => { b.textContent = 'We’ll tell you'; b.disabled = true });
  tickDrop();
};
function tickDrop() { const el = $('#dD'); if (!el) return; const t = Math.max(0, DROP.ends - Date.now()) / 1000; el.textContent = pad(t / 86400); $('#dH').textContent = pad(t % 86400 / 3600); $('#dM').textContent = pad(t % 3600 / 60); $('#dS').textContent = pad(t % 60) }
setInterval(tickDrop, 1000);

// ---------------- the dive shop portal ----------------
const SHOP = { name: 'Deep Blue Divers', city: 'Melbourne', host: 'Ben', margin: 0.1 };
const groups = [{ key: 'raj', date: 0, held: 12, booked: 9, release: '3 Aug 2027' }];
const MANIFEST = [['Ben Carter', 'Host · Divemaster', 'Paid in full'], ['Mia Thompson', 'Advanced', 'Deposit'], ['Sam Thompson', 'Advanced', 'Deposit'], ['Priya Nair', 'Rescue', 'Paid in full'], ['Tom Walsh', 'Advanced', 'Deposit'], ['Hana Sato', 'Open Water, 40 dives', 'Deposit'], ['Leo Martin', 'Advanced', 'Deposit'], ['Chris Ng', 'Advanced, nitrox', 'Paid in full'], ['Aroha Hill', 'Open Water, 32 dives', 'Deposit']];
let shopTab = 'overview', openHold = null;
function releaseDate(label) { const s = E.startDate(label); if (!s) return ''; const r = new Date(s - 90 * 864e5); return `${r.getDate()} ${E.M[r.getMonth()]} ${r.getFullYear()}` }
views.shops = function () {
  const earn = groups.reduce((a, g) => a + g.booked * byKey(g.key).pr * SHOP.margin, 0);
  const held = groups.reduce((a, g) => a + g.held, 0), booked = groups.reduce((a, g) => a + g.booked, 0);
  const g0 = groups[0], d0 = byKey(g0.key);
  $('#v-shops').innerHTML = `<div class="wrap portal">
  <div class="phead"><div class="pwho"><i>DB</i><div><b>${SHOP.name}</b><span>${SHOP.city} · EVER partner shop</span></div></div><div class="pact"><a class="btn o sm" href="#/group/${g0.key}">View your group page</a><a class="btn b sm" data-tab="depart">Hold places</a></div></div>
  <div class="pgrid"><nav class="pnav">${[['overview', 'Overview'], ['depart', 'Departures'], ['groups', 'Your groups'], ['earn', 'Earnings'], ['kit', 'Marketing kit']].map(t => `<a class="${shopTab === t[0] ? 'on' : ''}" data-tab="${t[0]}">${t[1]}</a>`).join('')}<span class="sep"></span><a href="#/">Back to the website</a></nav>
  <div>
   ${shopTab === 'overview' ? `
   <div class="kpis"><div class="kpi"><small>Places held</small><b>${held}</b><span>across ${groups.length} group${groups.length > 1 ? 's' : ''}</span></div><div class="kpi"><small>Divers booked</small><b>${booked}</b><span>${held - booked} places still to fill</span></div><div class="kpi"><small>Your earnings so far</small><b>${money(earn)}</b><span>paid when deposits become non-refundable</span></div><div class="kpi"><small>Courses referred</small><b>4</b><span>you keep 100% of these</span></div></div>
   ${groupCard(g0, true)}
   <div class="pnl" style="margin-top:20px"><h3>How it works for your shop <small>Sample terms</small></h3><ol class="how4"><li><b>Hold places</b>Pick any departure and hold 10 to 20 places. Nothing to pay.</li><li><b>Share your page</b>Your divers book from your own group page and pay their own deposits.</li><li><b>Release or fill</b>Unsold places go back 90 days before departure, with no penalty.</li><li><b>Get paid</b>Your margin on every diver, plus 100% of any training they do with you.</li></ol></div>` : ''}
   ${shopTab === 'depart' ? `<div class="pnl"><h3>Departures you can hold <small>Your margin shown per diver (sample 10%)</small></h3>
    <div class="tbl"><div class="tr th"><span>Dive</span><span>Next departure</span><span>Available</span><span>Price</span><span>Your margin</span><span></span></div>
    ${DV.slice(0, 12).map(d => { const x = firstOpen(d); return `<div class="tr"><span><b>${esc(d.k)}</b><em>${esc(d.pl)}</em></span><span>${x[0]}</span><span>${x[1]} of ${x[2]}</span><span>${money(d.pr)}</span><span>${money(d.pr * SHOP.margin)}</span><span><button class="btn b sm" data-hold="${d.key}">Hold places</button></span></div>${openHold === d.key ? holdForm(d) : ''}` }).join('')}</div></div>` : ''}
   ${shopTab === 'groups' ? groups.map(g => groupCard(g, true)).join('') : ''}
   ${shopTab === 'earn' ? `<div class="pnl"><h3>Earnings <small>Paid monthly by bank transfer</small></h3>
    <div class="tbl"><div class="tr th e"><span>Month</span><span>Group</span><span>Divers</span><span>Amount</span><span>Status</span></div>
    <div class="tr e"><span>Jan 2027</span><span>Raja Ampat · Nov 2027</span><span>4</span><span>${money(4 * d0.pr * SHOP.margin)}</span><span class="ok">Scheduled</span></div>
    <div class="tr e"><span>Dec 2026</span><span>Raja Ampat · Nov 2027</span><span>5</span><span>${money(5 * d0.pr * SHOP.margin)}</span><span class="ok">Paid</span></div>
    <div class="tr e"><span>Nov 2026</span><span>Course referrals</span><span>4</span><span>${money(2400)}</span><span class="ok">Kept by you</span></div></div>
    <p class="note">Statements download as PDF and CSV for your accountant.</p></div>` : ''}
   ${shopTab === 'kit' ? `<div class="pnl"><h3>Marketing kit <small>${esc(d0.k)} · ready to post</small></h3><div class="kit">
    <div class="kt"><div class="k1" style="background-image:url(img/${d0.img})"><span>DIVE</span><b>${esc(d0.k.toUpperCase())}</b><em>with ${SHOP.name}</em><small>${d0.dates[g0.date][0]} · from ${money(d0.pr)}</small></div><b>A4 flyer</b><a>Download PDF</a></div>
    <div class="kt"><div class="k2" style="background-image:url(img/${d0.img})"><b>${esc(d0.k)}</b><span>${g0.held - g0.booked} places left with ${SHOP.name}</span></div><b>Instagram post</b><a>Download image</a></div>
    <div class="kt"><div class="k3"><span>From ${SHOP.name}</span><b>Come to ${esc(d0.k)} with us</b><i style="background-image:url(img/${d0.img})"></i><em>Book your place</em></div><b>Email to your divers</b><a>Copy to your email tool</a></div></div></div>` : ''}
  </div></div></div>`;
  $$('#v-shops [data-tab]').forEach(a => a.onclick = () => { shopTab = a.dataset.tab; openHold = null; views.shops(); scrollTo(0, 0) });
  $$('[data-hold]').forEach(b => b.onclick = () => { openHold = openHold === b.dataset.hold ? null : b.dataset.hold; views.shops() });
  const hf = $('#holdf'); if (hf) { const r = $('#hn'); r.oninput = () => $('#hnv').textContent = r.value; hf.onsubmit = e => { e.preventDefault(); const d = byKey(openHold); groups.unshift({ key: d.key, date: d.dates.indexOf(firstOpen(d)), held: +r.value, booked: 1, release: releaseDate(firstOpen(d)[0]) }); openHold = null; shopTab = 'groups'; views.shops(); E.toast(d, `${r.value} places held on ${d.k}`, 'Your group page is ready to share') } }
  $$('[data-copy]').forEach(b => b.onclick = () => { try { navigator.clipboard.writeText(b.dataset.copy) } catch (e) {} b.textContent = 'Link copied' });
};
function holdForm(d) { const x = firstOpen(d), max = Math.min(20, x[1] + 10); return `<form class="holdf" id="holdf"><div><b>Hold places on ${esc(d.k)}, ${x[0]}</b><span>Unsold places go back on ${releaseDate(x[0])} with no penalty.</span></div><label>Places <input type="range" id="hn" min="10" max="${max}" value="12"><output id="hnv">12</output></label><button class="btn b sm">Hold and create my group page</button></form>` }
function groupCard(g, full) {
  const d = byKey(g.key), x = d.dates[g.date], link = `ever.travel/g/deep-blue-${d.key}`;
  return `<div class="pnl grp"><div class="gtop"><div class="gim" style="background-image:url(img/${d.img})"></div><div><span class="mono" style="color:var(--blue)">Your group</span><h3 style="display:block;font-size:24px;margin-top:4px">${esc(d.k)} with ${SHOP.name}</h3><div class="gmeta">${x[0]} · hosted by ${SHOP.host} · release unsold places by ${g.release}</div>
   <div class="pbar"><i style="width:${g.booked / g.held * 100}%"></i></div><div class="kv"><span>${g.booked} of ${g.held} booked</span><b>${g.held - g.booked} to fill</b></div></div></div>
   <div class="share"><span>${link}</span><button class="btn o sm" data-copy="https://${link}">Copy link</button><a class="btn o sm" href="#/group/${d.key}">Open page</a></div>
   ${full && g === groups[groups.length - 1] ? `<div class="tbl man"><div class="tr th m"><span>Diver</span><span>Certification</span><span>Payment</span></div>${MANIFEST.slice(0, g.booked).map(m => `<div class="tr m"><span>${m[0]}</span><span>${m[1]}</span><span class="${m[2] === 'Paid in full' ? 'ok' : ''}">${m[2]}</span></div>`).join('')}</div>` : ''}</div>`;
}

// ---------------- the shop's own group page ----------------
views.group = function (key) {
  const g = groups.find(x => x.key === key) || groups[0], d = byKey(g.key), x = d.dates[g.date];
  $('#v-group').innerHTML = `<div class="gbar"><div class="wrap"><b>${SHOP.name}</b><span>× EVER</span></div></div>
  <section class="ghero" style="background-image:url(img/${d.img})"><div class="wrap"><span class="mono">A ${SHOP.name} group trip</span><h1 class="lr">Dive ${esc(d.k)}<br>with ${SHOP.name}</h1><p>${x[0]} · ${d.nights} nights · ${d.dives} dives · hosted by ${SHOP.host}</p></div></section>
  <section><div class="wrap ggrid"><div>
   <h2 class="h3">Come with us</h2><p class="gp">${esc(d.story)}</p><p class="gp">${SHOP.host} from ${SHOP.name} leads the group. EVER looks after the booking, payments and everything on the ground, with real divers on hand 7 days a week.</p>
   <div class="two" style="margin-top:30px"><div><h4>Included</h4><ul class="plain">${d.inc.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div><div><h4>Good to know</h4><ul class="plain x">${d.exc.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div></div>
   <h2 class="h3" style="margin-top:40px">Who’s coming</h2><div class="faces">${MANIFEST.slice(0, g.booked).map(m => `<i title="${m[0]}">${m[0].split(' ').map(w => w[0]).join('')}</i>`).join('')}<span>${g.booked} of ${g.held} booked</span></div>
  </div>
  <aside class="bk"><div class="from"><small>Group price, per person</small><b>${money(d.pr)}</b><span>Twin share · ${money(E.DEP)} deposit</span></div>
   <div class="pbar"><i style="width:${g.booked / g.held * 100}%"></i></div><div class="kv"><span>${g.held - g.booked} places left in this group</span><b>${x[0]}</b></div>
   <a class="btn b lg" id="gbook">Book your place</a><p class="fine">Your booking goes through EVER. ${SHOP.name} gets your training and gear sorted before you go.</p></aside></div></section>
  <div class="gfoot"><div class="wrap"><span>${SHOP.name} · ${SHOP.city}</span><span>Bookings powered by <b>EVER</b></span></div></div>`;
  $('#gbook').onclick = () => { E.S.key = d.key; E.S.d = g.date; E.S.l = 0; E.S.n = 1; E.S.add = {}; location.hash = '#/checkout' };
};

// ---------------- finishing touches ----------------
// branded loading screen: a depth gauge on the way down
(function preload() {
  const pre = $('#pre'); if (!pre) return; let d = 0; const t0 = performance.now();
  const step = t => { const p = Math.min(1, (t - t0) / 3200); d = Math.round(18 * (1 - Math.pow(1 - p, 2.2))); $('#preM').textContent = d + ' m'; $('#preBar').style.width = p * 100 + '%'; if (p < 1) requestAnimationFrame(step); else done() };
  const done = () => document.fonts.ready.then(() => { pre.classList.add('out'); setTimeout(() => pre.remove(), 900) });
  if (reduce) { pre.remove(); return } requestAnimationFrame(step);
})();

// headlines rise in word by word
function splitLines(root) {
  $$(`${root} h1.lr, ${root} .sh h2, ${root} .dtop h1`).forEach(h => {
    if (h.dataset.split) return; h.dataset.split = 1; h.classList.add('lr');
    const walk = n => [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) { const frag = document.createDocumentFragment(); c.textContent.split(/(\s+)/).forEach(w => { if (!w) return; if (/^\s+$/.test(w)) frag.append(w); else { const o = document.createElement('span'); o.className = 'w'; const i = document.createElement('span'); i.textContent = w; o.append(i); frag.append(o) } }); c.replaceWith(frag) }
      else if (c.nodeType === 1 && c.tagName !== 'BR' && !c.classList.contains('w')) { if (c.classList.contains('ev')) { const o = document.createElement('span'); o.className = 'w'; c.replaceWith(o); o.append(c) } else walk(c) }
    });
    walk(h); [...h.querySelectorAll('.w')].forEach((w, i) => w.style.setProperty('--i', i));
    lio.observe(h);
  });
}
const lio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('lin'); lio.unobserve(e.target) } }), { threshold: .2 });

// photos reveal as they arrive
const iio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('iin'); iio.unobserve(e.target) } }), { threshold: .15 });
function revealImgs(root) { $$(`${root} .gal > div, ${root} .dimg, ${root} .ghero`).forEach(el => { if (!el.dataset.ri) { el.dataset.ri = 1; el.classList.add('ri'); iio.observe(el) } }) }

// cards tilt toward the cursor and catch the light
if (fine && !reduce) {
  document.addEventListener('pointermove', e => {
    const c = e.target.closest('.card,.drop'); $$('.card.tilt,.drop.tilt').forEach(x => { if (x !== c) { x.classList.remove('tilt'); x.style.transform = '' } });
    if (!c) return; const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
    c.classList.add('tilt'); c.style.transform = `perspective(900px) rotateX(${(.5 - py) * 6}deg) rotateY(${(px - .5) * 7}deg) translateY(-6px)`;
    c.style.setProperty('--mx', px * 100 + '%'); c.style.setProperty('--my', py * 100 + '%');
  }, { passive: true });
  // magnetic buttons
  document.addEventListener('pointermove', e => {
    $$('.btn.b,.btn.w,.pill').forEach(b => {
      const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, dist = Math.hypot(dx, dy), reach = Math.max(r.width, r.height) * .9;
      if (dist < reach && r.width < 420) { b.style.transform = `translate(${dx * .12}px,${dy * .18}px)`; b.dataset.mag = 1 } else if (b.dataset.mag) { b.style.transform = ''; delete b.dataset.mag }
    });
  }, { passive: true });
}

// a compact search follows you down the home page
function mini() { const on = document.body.classList.contains('home') && $('#sbox') && $('#sbox').getBoundingClientRect().bottom < 0 && $('#outro').getBoundingClientRect().top > innerHeight * .5; document.body.classList.toggle('mini-on', !!on) }
addEventListener('scroll', mini, { passive: true });

// page changes: a short curtain, so the site feels like one app
let firstRoute = true;
window.EVER_POLISH = function (v, prev) {
  const root = '#v-' + v;
  if (window.EVER_SKIPCURTAIN) window.EVER_SKIPCURTAIN = false; else if (!firstRoute && prev && prev !== v && !reduce) { const c = $('#curtain'); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go') }
  firstRoute = false;
  requestAnimationFrame(() => { splitLines(root); revealImgs(root); E.revealAll(); mini() });
};
})();

// ---------- v2.9: the opening through a dive mask and the stacking dive cards ----------
(() => {
  const E = window.EVER, $ = s => document.querySelector(s);
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), seg = (x, a, b) => clamp((x - a) / (b - a));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. the mask: 0 at the top, 1 at the end of the opening. The fog clears first, then the mask opens to the whole screen
  const intro = $('#intro'), dm = $('#dmask');
  if (intro && dm) {
    let ticking = false;
    const paint = () => {
      ticking = false;
      const r = intro.getBoundingClientRect(), h = r.height - innerHeight, p = reduce ? 1 : (h > 0 ? clamp(-r.top / h) : 0);
      intro.style.setProperty('--fog', (1 - seg(p, 0, .35)).toFixed(3));
      intro.style.setProperty('--open', seg(p, .2, .85).toFixed(3));
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(paint) } }, { passive: true });
    addEventListener('resize', paint); paint();
  }

  // 2. the dives: each card shows its own conditions for the month picked, starting on its best month
  const stack = $('#dstack');
  const PICKS = ['sil', 'bh', 'ras', 'nin', 'tru', 'lem'];
  const pos = d => `${Math.abs(d.lat).toFixed(2)}°${d.lat < 0 ? 'S' : 'N'} ${Math.abs(d.lon).toFixed(2)}°${d.lon < 0 ? 'W' : 'E'}`;
  const SAY = { b: 'one of the best months to dive here', g: 'a good month to dive here', '-': 'not the season here: the trips run in other months' };
  const say = (d, m) => `${E.MF[m]} is ${SAY[d.season[m]] || SAY['-']}.`;
  const card = (d, i) => {
    const m0 = Math.max(0, d.season.indexOf('b'));
    return `<article class="dcard" style="--i:${i}" data-k="${d.key}">
     <a class="dimg" href="#/dive/${d.key}" style="background-image:url(img/${d.img})" aria-label="${E.esc(d.k)}"></a>
     <div class="dinfo">
      <span class="mono dpl">${E.esc(d.pl)}</span><h3>${E.esc(d.k)}</h3><p class="dtl">${E.esc(d.tl)}</p>
      <label class="dmo">Diving in <select aria-label="Month for ${E.esc(d.k)}">${E.MF.map((n, j) => `<option value="${j}" ${j === m0 ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <dl class="drd"><div><dt>Water</dt><dd>${E.esc(d.water)}</dd></div><div><dt>Vis</dt><dd>${E.esc(d.vis)}</dd></div><div><dt>Depth</dt><dd>${E.esc(d.depth)}</dd></div><div><dt>Pos</dt><dd>${pos(d)}</dd></div></dl>
      <p class="dsay">${say(d, m0)}</p>
      <div class="dpr"><span>From <b>${E.money(d.pr)}</b> per person</span><a class="btn b" href="#/dive/${d.key}">View dive</a></div>
     </div></article>`;
  };
  const paintStack = () => { if (stack) stack.innerHTML = PICKS.map(E.byKey).filter(Boolean).map(card).join('') };
  paintStack(); addEventListener('ever-currency', paintStack);
  stack && stack.addEventListener('change', e => {
    const c = e.target.closest('.dcard'); if (!c) return;
    c.querySelector('.dsay').textContent = say(E.byKey(c.dataset.k), +e.target.value);
  });

})();
