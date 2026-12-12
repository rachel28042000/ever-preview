// EVER website v2.6: talk to a real person.
// Rachel and Ian answer live in Melbourne working hours. Outside them, Ask EVER helps
// straight away and the chat waits for them in the morning. Demo only: nothing is sent.
(function () {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Monday to Friday, 9 am to 5:30 pm, Melbourne time
  function melb() {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Melbourne', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const m = (+p.hour % 24) * 60 + +p.minute; return { day: p.weekday, open: !['Sat', 'Sun'].includes(p.weekday) && m >= 540 && m < 1050 };
  }
  let forceOpen = false;
  const isOpen = () => forceOpen || melb().open;

  const root = document.createElement('div'); root.className = 'chat'; root.id = 'chat';
  root.innerHTML = `<button class="chatb" id="chatb" aria-expanded="false" aria-controls="chatp" aria-label="Talk to Rachel or Ian"><span class="fc"><i>R</i><i>I</i></span><span class="ct"><b>Talk to us</b><small id="chats"></small></span></button>
  <div class="chatp" id="chatp" role="dialog" aria-label="Chat with EVER" hidden>
   <div class="chh"><span class="fc"><i>R</i><i>I</i></span><div><b>Rachel and Ian</b><small id="chats2"></small></div><button class="chx" id="chx" aria-label="Close chat">&#215;</button></div>
   <div class="chm" id="chm"></div>
   <form class="chf" id="chf"><input id="chi" placeholder="Ask about a dive, dates or flights" aria-label="Your message" autocomplete="off"><button class="btn b sm">Send</button></form>
   <div class="chn"><span>Demo only: nothing is sent.</span><a id="chdemo"></a></div>
  </div>`;
  document.body.append(root);

  function status() {
    const o = isOpen();
    $('#chats').textContent = o ? 'Online now' : 'Back 9 am Melbourne time';
    $('#chats2').textContent = o ? 'Online now · the divers behind EVER' : 'Offline · Mon to Fri, 9 am to 5:30 pm Melbourne';
    root.classList.toggle('on', o);
    $('#chdemo').textContent = o ? 'Show the after-hours view' : 'Show the online view';
  }
  function say(who, html) { const m = document.createElement('div'); m.className = 'cmsg' + (who === 'me' ? ' me' : ''); m.innerHTML = (who === 'me' ? '' : `<small>${who}</small>`) + html; $('#chm').append(m); $('#chm').scrollTop = 1e6 }
  function greet() {
    $('#chm').innerHTML = '';
    if (isOpen()) say('Rachel · EVER', 'Hi! I’m Rachel. Ian and I are both online. Ask us anything about a dive, your level, dates or flights.');
    else say('EVER', 'Rachel and Ian are offline right now. Leave a message and one of them will reply from 9 am Melbourne time. For a quick answer now, <a data-ask>ask EVER</a>.');
  }
  function open(v = true) { $('#chatp').hidden = !v; $('#chatb').setAttribute('aria-expanded', v); root.classList.toggle('open', v); if (v) { if (!$('#chm').children.length) greet(); setTimeout(() => $('#chi').focus(), 50) } }
  $('#chatb').onclick = () => open($('#chatp').hidden);
  $('#chx').onclick = () => open(false);
  $('#chdemo').onclick = () => { forceOpen = !isOpen(); status(); greet() };
  $('#chf').onsubmit = e => {
    e.preventDefault(); const v = $('#chi').value.trim(); if (!v) return; say('me', esc(v)); $('#chi').value = '';
    setTimeout(() => isOpen() ? say('Ian · EVER', 'Thanks! Give me a minute to check that with the dive team.') : say('EVER', 'Got it. Rachel or Ian will reply here and by email from 9 am Melbourne time.'), 900);
  };
  document.addEventListener('click', e => {
    if (e.target.closest('[data-chat]')) { e.preventDefault(); open(true) }
    if (e.target.closest('#chm [data-ask]')) { e.preventDefault(); open(false); location.hash = '#/'; setTimeout(() => { const b = document.querySelector('.stabs [data-t="ask"]'); b && b.click(); const s = document.getElementById('search'); s && s.scrollIntoView({ behavior: 'smooth', block: 'center' }) }, 80) }
  });
  status(); setInterval(status, 60000);
})();
