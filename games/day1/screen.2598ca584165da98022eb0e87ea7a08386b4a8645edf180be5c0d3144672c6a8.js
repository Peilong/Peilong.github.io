/* The projector screen of the Day 1 game. Read only: it shows the class together and never who got what.
   The controls page opens it with a token after the #, which is moved out of the address at once. */
(function () {
  'use strict';
  var root = document.getElementById('d1-screen'), G = window.GamesShared, H = window.Hero, api = root.getAttribute('data-api').replace(/\/+$/, '');
  var $ = function (s) { return root.querySelector('[data-' + s + ']'); }, token = location.hash.slice(1), st = null, offset = 0, shownHp = 1, tags = {}, attacked = '';
  try { if (token) { sessionStorage.setItem('d1-screen', token); history.replaceState(null, '', location.pathname); } else token = sessionStorage.getItem('d1-screen') || ''; } catch (e) { /* works until reload */ }
  var arena = null; try { arena = window.Arena($('arena')); } catch (e) { root.classList.add('no-3d'); }
  function h(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }
  function pic(p) { var src = H.portrait(p.look || '00000000', { crown: p.role === 'leader' || p.leads }); return src ? h('img', { src: src, alt: '', class: 'd1-pic' }) : h('span', { class: 'd1-pic d1-letter' }, p.name.charAt(0)); }

  /* join address */
  $('address').textContent = location.host + '/230';
  var drawn = '';
  function invite(room) {                                                                // the QR code opens the page and joins; a laptop types the same class code
    if (!room || room === drawn) return;
    var qr = window.QR.default(0, 'M'); qr.addData(location.origin + root.getAttribute('data-join') + '#join-' + room); qr.make(); drawn = room;
    $('qr').innerHTML = qr.createSvgTag({ cellSize: 8, margin: 0, scalable: true }); $('room').textContent = room;
  }

  function hp(s) {                                                                       // every question takes a bite; a well-answered one takes a bigger bite. It always falls at the end.
    var n = s.count > 1 ? s.count : 10, left = 1;
    (s.totals || []).slice(0, n).forEach(function (t) { if (t) left -= (.5 + .5 * (t.answered ? t.right / t.answered : 0)) / n; });
    if (s.phase === 'reveal' && s.count > 1 && !(s.totals || [])[s.q]) left -= (.5 + .5 * (s.crowd.answered ? s.crowd.right / s.crowd.answered : 0)) / n;
    if (s.count === 1 || ['leaders', 'clans', 'meet', 'vote', 'revote', 'done'].indexOf(s.phase) >= 0 || (s.phase === 'reveal' && s.q === n - 1)) left = 0;
    return Math.max(0, left);
  }
  function show(name) { root.setAttribute('data-phase', name); ['lobby', 'ask', 'leaders', 'camps', 'wait'].forEach(function (p) { $('p-' + p).hidden = p !== name; }); }

  function render() {
    var p = st.phase;
    if (!p) { show('wait'); $('wait').textContent = 'Press “Start the game” on the controls page.'; return; }
    if (arena && !st.clans) arena.players(st.players); else if (arena) arena.players(st.players);
    shownHp = hp(st); $('hp').style.width = shownHp * 100 + '%'; $('hpbar').hidden = p !== 'q' && p !== 'reveal'; $('hpbar').setAttribute('aria-label', 'Glitch Golem: ' + Math.round(shownHp * 100) + ' percent energy left');
    if (p === 'lobby') { show('lobby'); invite(st.join); $('joined').textContent = st.players.length; $('joined-word').textContent = st.players.length === 1 ? 'hero is here' : 'heroes are here'; if (arena) arena.mode('lobby'); }
    if (p === 'q' || p === 'reveal') {
      show('ask'); if (arena) arena.mode('battle');
      var qn = st.question, box = $('choices'); $('qno').textContent = qn.bonus ? 'Bonus question' : 'Question ' + (st.q + 1) + ' of ' + st.count; $('qtext').textContent = qn.text; $('qcode').hidden = !qn.code; $('qcode').textContent = qn.code || ''; box.textContent = '';
      qn.choices.forEach(function (c, i) { box.append(h('li', { class: 'd1-choice' + (p === 'reveal' ? i === st.answer ? ' is-answer' : ' is-off' : ''), 'data-c': i }, h('b', {}, 'ABCD'[i]), h('span', {}, c))); });
      $('explain').hidden = p !== 'reveal'; $('clock').hidden = p === 'reveal';
      if (p === 'reveal') {
        $('explain').textContent = ''; $('explain').append(h('strong', {}, st.crowd.right + ' of ' + st.crowd.answered + ' got it. '), st.explain, st.crowd.unsure ? h('em', {}, ' ' + st.crowd.unsure + (st.crowd.unsure === 1 ? ' honest “not sure yet” charges the shield.' : ' honest “not sure yet” answers charge the shield.')) : '');
        var key = 'q' + st.q; if (attacked !== key) { attacked = key; if (arena) arena.attack(st.crowd.right, st.crowd.unsure, !qn.bonus && st.q === st.count - 1); }
      }
    }
    if (p === 'leaders') {
      show('leaders'); if (arena) arena.mode('after');
      var done = st.leaders.set >= st.leaders.need; $('l-title').textContent = done ? 'Meet your Leaders!' : 'The Golem is down. Who will lead?';
      $('l-text').textContent = done ? 'One for each Clan. Next, everyone picks a Clan.' : 'Some phones have a private invitation. ' + st.leaders.set + ' of ' + st.leaders.need + ' Leaders are ready.';
      var lb = $('l-list'); lb.textContent = ''; st.players.filter(function (x) { return x.leads; }).forEach(function (x) { lb.append(h('li', {}, pic(x), h('span', {}, x.name))); });
    }
    if (st.clans && p !== 'lobby') {
      show('camps'); if (arena) arena.mode('camp');
      var free = st.players.filter(function (x) { return !x.clan; }).length;
      $('c-title').textContent = { clans: 'Pick your Clan', meet: 'Find your Clan’s table', vote: 'Vote for your Co-leader', revote: 'It is a tie! Vote once more', done: 'Your Clans are ready' }[p];
      $('c-text').textContent = { clans: (free ? free + (free === 1 ? ' hero is' : ' heroes are') + ' still choosing. ' : 'Everyone has a Clan. ') + 'You can switch until the Clans are locked. The game keeps Clans balanced, so open seats differ from player to player.',
        meet: 'Clan 1 sits at table 1, and so on. Say hello. Who would be a good Co-leader?', vote: 'Your vote is secret.', revote: 'Only Clans with a tie vote again.', done: 'One last step on your phone: submit your hero code in Canvas. Then open your map and start with Logic gates.' }[p];
      var g = $('c-list'); g.textContent = ''; g.style.setProperty('--cols', st.clans.length <= 3 ? st.clans.length : st.clans.length === 4 ? 2 : st.clans.length <= 6 ? 3 : 4);
      st.clans.forEach(function (c) {
        var seats = h('ul', { class: 'd1-seats' });
        c.members.forEach(function (m) { seats.append(h('li', { class: m.role || null }, pic(m), h('span', {}, m.name), m.role ? h('small', {}, m.role === 'leader' ? 'Leader' : 'Co-leader') : null)); });
        if (p === 'clans') for (var i = c.members.length; i < st.cap; i++) seats.append(h('li', { class: 'is-open' }, h('span', { class: 'd1-pic' }), h('span', {}, 'Open')));
        g.append(h('li', { class: 'd1-camp', style: '--clan:' + H.CLANS[c.color % 12] }, h('h3', {}, c.name, p === 'clans' ? null : h('small', {}, 'Clan ' + c.table)), seats,
          c.votes && c.pending && c.votes[1] ? h('p', { class: 'd1-votes' }, c.votes[0] + ' of ' + c.votes[1] + ' voted') : null));
      });
    }
  }
  function clock() {
    if (!st || st.phase !== 'q') return;
    var left = st.paused !== null ? st.paused : Math.max(0, st.deadline - (Date.now() + offset)); $('left').textContent = st.paused !== null ? 'Paused' : Math.min(30 + 60, Math.ceil(left / 1000)); $('bar').style.width = Math.min(100, left / 300) + '%';
    $('answered').textContent = (st.answered || 0) + ' of ' + st.players.length + ' answered';
  }
  setInterval(clock, 200);
  if (arena) arena.onframe = function () {
    var box = $('tags'), on = st && (st.phase === 'lobby' || st.phase === 'leaders'), seen = {};
    box.hidden = !on; if (!on) return;
    arena.labels().forEach(function (l) { var t = tags[l.id]; if (!t) { t = tags[l.id] = h('span', {}); box.append(t); } if (t.textContent !== l.name) t.textContent = l.name; t.style.transform = 'translate(' + l.x.toFixed(1) + 'px,' + l.y.toFixed(1) + 'px) translate(-50%,-100%)'; t.style.opacity = l.up ? 0 : 1; seen[l.id] = 1; });
    Object.keys(tags).forEach(function (id) { if (!seen[id]) { tags[id].remove(); delete tags[id]; } });
  };
  var misses = 0;
  function loop() {
    G.call(api, '/course/screen', { token: token, v: st && st.v }, 6000).then(function (d) {
      misses = 0; $('offline').hidden = true;
      if (d.now) offset = d.now - Date.now();
      if (d.same) { st.deadline = d.deadline; st.paused = d.paused; st.answered = d.answered; } else { st = d; render(); }
      if (arena && d.moves) arena.moves(d.moves);                                                // taps on the phones while everyone waits
      clock(); setTimeout(loop, st.phase === 'lobby' ? 450 : 1000);
    }, function (e) {
      if (e.data && /controls page/.test(e.data.error || '')) { show('wait'); $('wait').textContent = 'Open this screen with the “Open projector screen” button on the controls page.'; return; }
      if (++misses > 2) $('offline').hidden = false; setTimeout(loop, 1500);
    });
  }
  if (token) loop(); else { show('wait'); $('wait').textContent = 'Open this screen with the “Open projector screen” button on the controls page.'; }
}());
