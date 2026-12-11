/* EVER · collection pages (#/see/big) and saved trips (#/saved).
   A tile in "What do you want to see?" opens its collection: photo header, an honest intro,
   best months, the experience needed, the dives, and related Journal stories.
   Saving works like shopping: the heart on a card saves it, "Saved" in the nav opens them. */
(() => {
  const V = window.EVER_VIEWS, M = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
  const E = window.EVER, $ = s => document.querySelector(s), { DV, byKey, card, esc, sorted, seeOk } = E, saved = E.saved();
  const MF = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  V.see = key => {
    const c = window.EVER_SEE.find(x => x[0] === key) || window.EVER_SEE[0], [k, title, sub, img] = c, pg = window.EVER_SEE_PAGE[k];
    const L = sorted(DV.filter(d => seeOk(d, k))), n = L.length, word = k === 'live' ? 'trip' : 'dive';
    const best = M.map((_, i) => L.filter(d => d.season[i] === 'b').length), top = Math.max(...best, 1);
    $('#v-see').innerHTML = `
    <section class="colh"><div class="ph" style="background-image:url(img/${img})"></div><div class="wrap">
     <a class="back" href="#/">All dives</a>
     <h1>${esc(title)}</h1><p>${esc(sub)} · ${n} ${word}${n === 1 ? '' : 's'}</p></div></section>
    <section class="colb"><div class="wrap">
     <div class="cinfo"><p class="cintro">${esc(pg.intro)}</p>
      <div class="cfacts">
       <div><span class="mono tg">Best months</span><div class="mrow">${best.map((b, i) => `<i style="--a:${(0.12 + 0.88 * b / top).toFixed(2)}" title="${MF[i]}: ${b} at their best"><b>${M[i]}</b></i>`).join('')}</div><small>Darker months have more of these ${word}s at their best.</small></div>
       <div><span class="mono tg">Experience you need</span><p>${esc(pg.exp)}</p></div>
      </div></div>
     <div class="grid cgrid">${L.map(card).join('')}</div>
     ${pg.stories.length ? `<div class="sh cst"><div><span class="mono tg">Journal</span><h2 class="h3">Before you go</h2></div></div>
     <div class="stories">${pg.stories.map(([im, meta, t]) => `<div class="story"><div class="im" style="background-image:url(img/${im})"></div><small>${esc(meta)}</small><b>${esc(t)}</b></div>`).join('')}</div>` : ''}
    </div></section>`;
    document.title = `${title} · EVER`;
  };

  V.saved = () => {
    const L = [...saved].filter(byKey).map(byKey);
    $('#v-saved').innerHTML = `<section class="svp"><div class="wrap">
     <div class="sh"><div><span class="mono tg">Your saved trips</span><h2>Saved</h2><p>${L.length ? `${L.length} trip${L.length === 1 ? '' : 's'} saved. Places go quickly, so book when you’re ready.` : ''}</p></div></div>
     ${L.length ? `<div class="grid">${L.map(card).join('')}</div>` : `<div class="svempty"><p>Nothing saved yet. Tap the heart on any trip to keep it here for later.</p><a class="btn w" data-to="list">Browse The List</a></div>`}
    </div></section>`;
    document.title = 'Saved · EVER';
  };

  const count = window.EVER_SAVED = () => {
    const n = [...saved].filter(byKey).length, b = $('#savedN');
    b.textContent = n; b.hidden = !n;
    if (document.body.dataset.v === 'saved') V.saved();
  };
  count();
})();
