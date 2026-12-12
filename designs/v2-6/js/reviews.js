// EVER website v2: reviews on every dive (sample reviews for the demo).
// At launch only divers who travelled with EVER can review, and every review is published.
(function () {
  const E = window.EVER, esc = E.esc;
  const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h };
  const rnd = seed => () => (seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296;

  // what divers log seeing, share of trips
  const SEEN = {
    sil: [['The continental crack', 100], ['Lava sand and green algae', 90], ['Arctic char', 20]],
    ras: [['Barracuda schools', 85], ['Turtles', 70], ['Reef sharks', 60]],
    bh: [['Stalactites at 40 m', 100], ['Caribbean reef sharks', 55], ['Nurse sharks', 30]],
    sh: [['Whale sharks', 90], ['Wrecks in the bay', 80], ['Devil rays', 60]],
    ran: [['Grey reef sharks', 100], ['Bottlenose dolphins', 75], ['Great hammerheads', 30]],
    zan: [['Green turtles', 90], ['Spinner dolphins', 60], ['Frogfish', 40]],
    pal: [['Grey reef sharks', 95], ['Napoleon wrasse', 80], ['Barracuda', 70]],
    kom: [['Reef sharks', 80], ['Mantas', 75], ['Pygmy seahorses', 40]],
    raj: [['Wobbegongs', 80], ['Mantas', 70], ['Pygmy seahorses', 60]],
    sip: [['Green turtles', 100], ['The barracuda tornado', 90], ['Bumphead parrotfish', 75]],
    tru: [['Fujikawa Maru', 100], ['Shinkoku Maru', 90], ['Reef sharks', 40]],
    fak: [['The wall of sharks', 100], ['Napoleon wrasse', 70], ['Grouper spawning (June)', 40]],
    gal: [['Galapagos sharks', 90], ['Scalloped hammerheads', 95], ['Whale sharks (Jun to Nov)', 50]],
    coc: [['Whitetip reef sharks', 100], ['Hammerhead schools', 95], ['Mantas', 40]],
    soc: [['Giant mantas', 95], ['Bottlenose dolphins', 60], ['Silky sharks', 50]],
    fuv: [['Tiger sharks', 90], ['Thresher sharks', 40], ['Hammerheads', 30]],
    nin: [['Whale sharks', 90], ['Mantas', 45], ['Humpbacks (Jul to Oct)', 50]],
    yon: [['The wreck itself', 100], ['Giant groupers', 80], ['Sea snakes', 75]],
    lem: [['Frogfish', 95], ['Mimic octopus', 60], ['Hairy frogfish', 40]],
    cen: [['Stalactites', 100], ['Light beams', 90], ['The halocline', 85]]
  };
  const PEOPLE = [
    ['Sophie M.', 'Melbourne', 'Advanced', 140, 'With a buddy'], ['James T.', 'Auckland', 'Rescue', 260, 'Solo'], ['Priya N.', 'Sydney', 'Advanced', 85, 'As a couple'],
    ['Mark W.', 'Perth', 'Divemaster', 900, 'With friends'], ['Hannah L.', 'London', 'Open Water', 32, 'As a couple'], ['Tom R.', 'Brisbane', 'Advanced', 120, 'With a dive shop group'],
    ['Lena K.', 'Berlin', 'Rescue', 210, 'Solo'], ['Dan O.', 'Adelaide', 'Advanced', 60, 'With a buddy'], ['Grace H.', 'Singapore', 'Advanced', 150, 'As a couple'],
    ['Chris B.', 'Wellington', 'Instructor', 1400, 'With friends']];
  const T = [
    [5, 'Worth every cent', 'Everything was booked and paid before we left, so we just turned up and dived. {g} briefed every dive properly and knew exactly where to find the {s1}. Already looking at the next one.'],
    [5, 'The dive I had waited ten years for', 'I had wanted to dive {k} for a decade. It was better than any photo, and we had {s1} on day one. Keeping the group small made a real difference in the water.'],
    [4, 'Honest about the conditions', 'One morning was blown out and {g} swapped the site without any fuss. The rest of the week was excellent. I liked that EVER told us exactly what to expect before we went.'],
    [5, 'Easy from start to finish', 'Paid the deposit, paid the rest in a few goes, and every document was waiting in My trip. I messaged the team twice before flying and had an answer within the hour both times.'],
    [5, 'Came on my own, left with a buddy', 'I was paired with a great buddy for the week and we are already planning another trip. {g} looked after the newer divers really well without slowing the rest of us down.'],
    [4, 'Bring a wide angle lens', '{s2} on most dives. The rooms were simple but clean, the food was good and the boat crew were brilliant. The wifi was patchy, which honestly suited us.'],
    [3, 'Great diving, long way to get there', 'The diving at {k} was excellent but the flight connections were long and we arrived tired. Next time I would add a night on the way in. The team helped us change our return flight at short notice.'],
    [5, 'We have our dive numbers framed', 'We wanted something special for our anniversary and this was it. Getting our dive numbers on the day we dived was a lovely touch. {g} even remembered our names from the booking.']];
  const MONTHS = ['Nov 2026', 'Oct 2026', 'Oct 2026', 'Sep 2026', 'Aug 2026', 'Jul 2026', 'Jun 2026', 'May 2026'];
  const lc = s => s.charAt(0).toLowerCase() + s.slice(1);

  function info(d) {
    const h = hash(d.key), score = Math.round((4.5 + (h % 5) / 10) * 10) / 10, count = 18 + (d.booked * 7 + h % 40) % 130;
    const r = rnd(h), cats = [['Diving', 0.1], ['Guides', 0.1], ['Where you stay', -0.2], ['Organisation', 0.05], ['Value', -0.1]]
      .map(([n, b]) => [n, Math.min(5, Math.round((score + b + (r() - .5) * .2) * 10) / 10)]);
    const label = score >= 4.8 ? 'Exceptional' : score >= 4.6 ? 'Excellent' : 'Very good';
    const seen = SEEN[d.key] || [];
    const list = T.map((t, i) => {
      const p = PEOPLE[(h + i * 3) % PEOPLE.length], txt = t[2].replace(/\{k\}/g, d.k).replace(/\{g\}/g, d.guide).replace('{s1}', lc((seen[0] || ['the big stuff'])[0])).replace('{s2}', (seen[1] || seen[0] || ['Big animals'])[0]);
      return { i, stars: t[0], title: t[1], txt, who: p, when: MONTHS[(i + h) % MONTHS.length], help: 2 + (h >> i) % 19, photos: i % 3 === 1 };
    }).sort((a, b) => (hash(d.key + a.i) % 100) - (hash(d.key + b.i) % 100));
    return { score, count, cats, label, seen, list };
  }
  const star = '<svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L10 14.8l-5.4 2.9 1.2-5.9L1.4 7.7l6-.7z" fill="currentColor"/></svg>';
  window.EVER_RATE = (d, long) => { const r = info(d); return long ? `<span class="rate">${star}<b>${r.score.toFixed(1)}</b> ${r.label} · ${r.count} reviews</span>` : `<span class="rate">${star}<b>${r.score.toFixed(1)}</b> (${r.count})</span> · ` };

  const pool = ['silfra-hero.jpg', 'pin-divers.jpg', 'red-sea-anthias.jpg', 'divers-group.jpg', 'welcome-freediver.jpg', 'whale-shark-xl.jpg', 'blue-hole-xl.jpg'];
  function one(d, v, open) {
    const p = v.who, reply = v.stars <= 3 ? ['Ian at EVER', `Thanks ${p[0].split(' ')[0]}, that is fair. We have added a suggested overnight stop to the trip notes for ${d.k} so the next divers arrive fresh.`] : v.i === 2 ? [`${d.guide}, lead guide`, 'Thank you for being so easy about the change. Safety first, and the next day made up for it!'] : null;
    const ph = v.photos ? pool.filter(x => x !== d.img).slice(v.i % 3, v.i % 3 + 3) : [];
    return `<article class="rv1"><header><i>${p[0][0]}</i><div><b>${esc(p[0])}</b><span>${p[1]} · ${p[2]} · ${p[3]} dives</span></div><div class="rs"><span class="st">${star.repeat(v.stars)}${'<svg width="13" height="13" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L10 14.8l-5.4 2.9 1.2-5.9L1.4 7.7l6-.7z" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>'.repeat(5 - v.stars)}</span><small>Dived ${v.when} · ${p[4]}</small></div></header>
     <h4>${esc(v.title)}</h4><p>${esc(v.txt)}</p>
     <div class="rlog"><span>Logged</span>${esc(d.vis)} visibility · ${esc(d.water)}${(SEEN[d.key] || []).length ? ' · Saw ' + esc(lc(SEEN[d.key][v.i % SEEN[d.key].length][0])) : ''}</div>
     ${ph.length ? `<div class="rph">${ph.map(x => `<i style="background-image:url(../../img/${x})"></i>`).join('')}</div>` : ''}
     ${reply ? `<div class="rrep"><b>Reply from ${esc(reply[0])}</b><p>${esc(reply[1])}</p></div>` : ''}
     <footer><span class="ver">Verified EVER diver</span><button class="hlp" data-h="${v.help}">Helpful (${v.help})</button></footer></article>`;
  }
  let cur = null, sort = 'rel', who = 'all', more = false;
  function listHtml(d) {
    let l = cur.list.slice();
    if (who !== 'all') l = l.filter(v => v.who[4].toLowerCase().includes(who));
    if (sort === 'hi') l.sort((a, b) => b.stars - a.stars); if (sort === 'lo') l.sort((a, b) => a.stars - b.stars);
    if (sort === 'new') l.sort((a, b) => MONTHS.indexOf(a.when) - MONTHS.indexOf(b.when));
    const shown = more ? l : l.slice(0, 4);
    return (shown.length ? shown.map(v => one(d, v)).join('') : '<p class="rnone">No reviews from this kind of trip yet.</p>') +
      (!more && l.length > 4 ? `<button class="btn g sm rmore">Show more reviews</button>` : '');
  }
  window.EVER_REVIEWS = d => {
    cur = info(d); sort = 'rel'; who = 'all'; more = false;
    const r = cur;
    return `<div class="blk rev" id="reviews"><h2>What divers say about ${esc(d.k)}</h2>
     <div class="rsum"><div class="rbig"><b>${r.score.toFixed(1)}</b><span>${r.label}</span><small>${r.count} reviews from verified EVER divers</small></div>
      <div class="rcats">${r.cats.map(c => `<div><span>${c[0]}</span><i><em style="width:${(c[1] / 5 * 100).toFixed(0)}%"></em></i><b>${c[1].toFixed(1)}</b></div>`).join('')}</div>
      <div class="rseen"><h4>What divers logged</h4>${r.seen.map(s => `<div><span>${esc(s[0])}</span><b>${s[1]}% of trips</b></div>`).join('')}<small>From the dive logs divers add after their trip.</small></div></div>
     <div class="rbar"><div class="rtabs" role="tablist">${[['all', 'All'], ['couple', 'Couples'], ['solo', 'Solo'], ['friends', 'Friends'], ['group', 'Dive shop groups']].map(t => `<button data-who="${t[0]}" class="${t[0] === 'all' ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <label>Sort <select class="rsort"><option value="rel">Most relevant</option><option value="new">Most recent</option><option value="hi">Highest rated</option><option value="lo">Lowest rated</option></select></label></div>
     <div class="rlist">${listHtml(d)}</div>
     <p class="rfine">Sample reviews written for this demo. At launch only divers who travelled with EVER can review, every review is published, good or bad, and operators can reply.</p></div>`;
  };
  window.EVER_REVIEWS_WIRE = d => {
    const box = document.getElementById('reviews'); if (!box) return;
    const redraw = () => box.querySelector('.rlist').innerHTML = listHtml(d);
    box.addEventListener('click', e => {
      const t = e.target.closest('[data-who]'); if (t) { who = t.dataset.who; box.querySelectorAll('[data-who]').forEach(b => b.classList.toggle('on', b === t)); redraw() }
      if (e.target.closest('.rmore')) { more = true; redraw() }
      const h = e.target.closest('.hlp'); if (h && !h.classList.contains('on')) { h.classList.add('on'); h.textContent = `Helpful (${+h.dataset.h + 1})` }
    });
    box.querySelector('.rsort').onchange = e => { sort = e.target.value; redraw() };
    document.querySelectorAll('[data-jump="reviews"]').forEach(a => a.onclick = () => window.EVER.scrollToEl(box));
  };
})();
