/* The phone side of the Day 1 game, shown over the course game page while a class is playing, and the character maker.
   window.Day1.play({ post, link, onDone })    runs the whole game; post(path, body) adds the student's code; link() -> { code, url, title, needed, copy(button) }
   window.Day1.edit({ post, me, onSave, onClose })   changes the character later */
(function () {
  'use strict';
  var H = window.Hero, T = window.THREE, box = null, view = null, quiet = false;         // quiet = redrawing the same step, so keep the focus
  function h(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) e.setAttribute(k, ''); else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }
  function btn(label, fn, cls) { return h('button', { type: 'button', class: 'd1-btn' + (cls ? ' ' + cls : ''), onclick: fn }, label); }
  function pic(p) { var src = H.portrait(p.look || '00000000', { crown: p.role === 'leader' }); return src ? h('img', { src: src, alt: '', class: 'd1-pic' }) : h('span', { class: 'd1-pic d1-letter', 'aria-hidden': 'true' }, (p.name || '?').charAt(0)); }
  function open() { if (!box) { box = h('div', { class: 'd1 d1-phone', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'CS 230 class game' }); document.body.append(box); document.body.classList.add('d1-on'); } }
  function close() { if (box) box.remove(); box = null; document.body.classList.remove('d1-on'); if (view) view.stop(); view = null; }
  function page(title, right) {
    if (view) { view.stop(); view = null; }
    box.textContent = ''; box.scrollTop = 0;
    var inside = h('div', { class: 'd1-in' }), head = h('h1', { tabindex: '-1' }, title);
    inside.append(h('header', { class: 'd1-head d1-panel' }, head, right || null)); box.append(inside); if (!quiet) head.focus({ preventScroll: true });
    return inside;
  }

  /* ---------- the character maker ---------- */

  function stage(canvas, onTap) {                                                       // a small 3D view that can be turned with a finger, or tapped
    var r = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true }), sc = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1, 300), hero = null, on = true, turn = .35, spin = 0, held = null, from = null, joy = 0, t0 = 0, moves = H.mover();
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); H.lights(sc); cam.position.set(0, onTap ? 27 : 21, onTap ? 112 : 78); cam.lookAt(0, onTap ? 21.5 : 14.6, 0);      // a jump needs more room
    var base = H.group(sc, 0, -2, 0); H.box(base, '#8ecb53', 20, 2, 20); H.box(base, '#8a6440', 19.8, 3, 19.8, 0, -3);
    canvas.addEventListener('pointerdown', function (e) { held = e.clientX; from = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', function (e) { if (held !== null) { turn += (e.clientX - held) * .012; held = e.clientX; spin = 0; } });
    canvas.addEventListener('pointerup', function (e) { if (onTap && from && Math.abs(e.clientX - from[0]) + Math.abs(e.clientY - from[1]) < 12) onTap(); held = from = null; });
    canvas.addEventListener('pointercancel', function () { held = from = null; });                // the page is scrolling
    function frame(ms) {
      if (!on) return;
      requestAnimationFrame(frame);
      var w = canvas.clientWidth, hh = canvas.clientHeight, dt = Math.min(.05, (ms - t0) / 1000); t0 = ms; if (!w) return;
      if (canvas.width !== Math.floor(w * r.getPixelRatio())) { r.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
      spin *= .94; turn += spin * dt; joy = Math.max(0, joy - dt);
      if (hero) { hero.rotation.y = base.rotation.y = turn; H.animate(hero, ms / 1000, joy ? 'cheer' : ''); moves.run(hero, dt); }
      r.render(sc, cam);
    }
    requestAnimationFrame(frame);
    return { move: function (kind) { if (moves.count() > 1) return false; moves.add(kind, 2); return true; }, show: function (look, happy) { if (hero) sc.remove(hero); hero = H.build(look); sc.add(hero); if (happy) { joy = .55; spin = 7; } }, stop: function () { on = false; r.dispose(); if (r.forceContextLoss) r.forceContextLoss(); } };
  }
  function maker(o) {                                                                   // o: title, look, name, note, button, send(look, name) -> promise, onClose
    var look = (o.look || H.random()).split(''), own = !!o.look, tab = 0, p = page(o.title, o.onClose ? btn('Close', o.onClose, 'is-plain is-small') : null);
    var canvas = h('canvas', { role: 'img' }), msg = h('p', { class: 'd1-err', role: 'alert' }), tabs = h('div', { class: 'd1-tabs', role: 'tablist', 'aria-label': 'What to change' }), opts = h('div', { class: 'd1-options', role: 'radiogroup' });
    var name = h('input', { class: 'd1-input', id: 'd1-name', type: 'text', maxlength: '16', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done', placeholder: 'Not your real name', value: o.name || '' });
    var st = h('div', { class: 'd1-stage' }, canvas, btn('Surprise me', function () { look = H.random().split(''); own = true; draw(true); }, 'is-plain is-small'));
    p.append(st);
    try { view = stage(canvas); } catch (e) { canvas.remove(); st.prepend(h('p', { class: 'd1-card d1-paper' }, 'This phone cannot show 3D heroes, but your choices still count.')); st.style.height = 'auto'; }
    function draw(happy) {
      if (view) view.show(look.join(''), happy);
      canvas.setAttribute('aria-label', H.describe(look.join('')));
      tabs.textContent = ''; opts.textContent = '';
      H.PARTS.forEach(function (part, i) { tabs.append(h('button', { type: 'button', role: 'tab', 'aria-selected': i === tab ? 'true' : 'false', onclick: function () { tab = i; draw(); tabs.children[i].focus(); } }, part.name)); });
      var part = H.PARTS[tab]; opts.setAttribute('aria-label', part.name);
      part.options.forEach(function (label, i) {
        opts.append(h('button', { type: 'button', role: 'radio', 'aria-checked': look[tab] === String(i) ? 'true' : 'false', class: part.colors ? 'is-swatch' : null, style: part.colors ? '--swatch:' + part.colors[i] : null, 'aria-label': label,
          onclick: function () { look[tab] = String(i); if (tab === 0) { look[5] = String(H.SUITS[i][0]); look[6] = String(H.SUITS[i][1]); } own = true; draw(true); opts.children[i].focus({ preventScroll: true }); } }, part.colors ? '' : label));
      });
    }
    var go = btn(o.button, null), form = h('form', { novalidate: true, class: 'd1-panel d1-card', onsubmit: function (e) {
      e.preventDefault(); go.disabled = true; msg.textContent = '';
      o.send(look.join(''), name.value).catch(function (err) { msg.textContent = err.message; if (!err.data || err.data.field === 'name') name.focus(); }).then(function () { go.disabled = false; });
    } }, h('label', { for: 'd1-name' }, h('b', {}, 'Name your hero')), h('p', { class: 'd1-soft' }, 'Classmates see this name all semester.'), h('div', { style: 'margin:8px 0' }, name), msg, h('div', { style: 'height:10px' }));
    go.type = 'submit'; form.append(go);
    p.append(h('div', { class: 'd1-panel d1-card' }, tabs, opts), form); if (o.note) p.append(h('div', { class: 'd1-paper d1-card' }, h('p', { class: 'd1-soft' }, o.note)));
    draw();
  }

  /* ---------- the game ---------- */

  function play(o) {
    var d = null, offset = 0, timer = 0, ticking = 0, key = '', busy = false, stop = false, fails = 0;
    open(); var wait = page('CS 230'); wait.append(h('p', { class: 'd1-card d1-paper' }, 'Getting the game…'));
    function now() { return Date.now() + offset; }
    function act(action, more) {
      var b = { action: action }; for (var k in more || {}) b[k] = more[k];
      busy = true;
      return o.post('day1/do', b).then(function (x) { busy = false; note = null; if (x.phase !== undefined) take(x, true); return x; }, function (e) { busy = false; if (e.data && e.data.stale) poll(true); throw e; });
    }
    var note = null;                                                                                    // a message must outlive the next redraw, or a refused tap looks like a dead button
    function complain(e) { note = { text: e.message, phase: d && d.phase, until: Date.now() + 5000 }; showNote(); setTimeout(showNote, 5100); }
    function showNote() {
      var m = box && box.querySelector('[data-msg]'); if (!note || !m) return;
      if (d && d.phase === note.phase && Date.now() < note.until) { m.textContent = note.text; return; }
      if (m.textContent === note.text) m.textContent = ''; note = null;
    }
    function poll(force) {
      clearTimeout(timer); if (stop) return;
      if (document.hidden) { timer = setTimeout(poll, 1000); return; }
      o.post('day1', { v: force || !d ? undefined : d.v }).then(function (x) { fails = 0; offline(false); if (!busy) take(x, force); }, function (e) {
        if (e.data && e.data.field === 'code') { stop = true; close(); o.onDone(); return; }
        if (++fails > 1) offline(true);
      }).then(function () {
        var next = 2000, left = d && d.phase === 'q' && d.paused === null ? d.deadline - now() : 1e9;
        if (left > -500 && left < 2000) next = Math.max(250, left + 150 + Math.random() * 350);          // be there when the question closes, not all in the same instant
        timer = setTimeout(poll, next);
      });
    }
    function offline(on) { var b = box && box.querySelector('.d1-offline'); if (on && box && !b) box.append(h('p', { class: 'd1-offline', role: 'status', style: 'position:fixed' }, 'Reconnecting…')); if (!on && b) b.remove(); }
    function take(x, force) {
      if (x.now) offset = x.now - Date.now();
      if (x.same) { d.deadline = x.deadline; d.paused = x.paused; return; }
      if (!force && d && x.v === d.v) return;
      if (held && !force) { later = x; return; }                                                        // a redraw under a finger would swallow the tap
      later = null; d = x; render(); showNote();
    }
    var held = false, later = null, letGo = 0;
    function press() { held = true; clearTimeout(letGo); letGo = setTimeout(release, 3000); }
    function release() { clearTimeout(letGo); letGo = setTimeout(function () { held = false; var x = later; later = null; if (x && !busy && !stop && box) take(x); }, 60); }
    box.addEventListener('pointerdown', press); ['pointerup', 'pointercancel'].forEach(function (n) { box.addEventListener(n, release); });
    function render() {
      if (d.phase === null) { stop = true; close(); o.onDone(); return; }                                // no game: the normal page
      var k = [d.phase, d.phase === 'q' || d.phase === 'reveal' ? d.q : '', d.me.joined].join('|'), fresh = k !== key; key = k; quiet = !fresh;
      if (!d.me.joined && d.phase !== 'done') { taps = told = 0; if (fresh) join(); return; }
      if (d.phase === 'lobby') return fresh ? lobby() : lobbyCount();
      if (d.phase === 'q') return fresh ? question() : marks();
      if (d.phase === 'reveal') return reveal();
      if (d.phase === 'leaders') return leaders();
      if (d.phase === 'clans') return camps();
      if (d.phase === 'meet') return meet();
      if (d.phase === 'vote' || d.phase === 'revote') return vote();
      if (d.phase === 'done') { stop = true; clearTimeout(timer); return finish(); }
    }
    function join() {
      maker({ title: 'Make your hero', look: d.me.look, name: d.me.name, button: 'Join the game',
        note: 'Classmates see only your hero. They never see your answers. Dr. Li can match a hero to a name, and your answers are erased once the Clans are set. Nothing here is graded.',
        send: function (look, name) { return act('join', { look: look, name: name }).then(function () { key = ''; render(); }); } });
    }
    function meCard(text) { return h('div', { class: 'd1-paper d1-card d1-me' }, pic(d.me), h('div', {}, h('h2', {}, d.me.name || 'Your hero'), h('p', {}, text))); }
    /* tapping the hero while waiting. taps = all taps so far; the projector plays the same moves from that number. */
    var taps = 0, told = 0, telling = 0;
    function tell() {                                                                                   // at most one message in 400 ms, and the last number always arrives
      if (telling || stop || told >= taps) return;
      told = taps; o.post('day1/do', { action: 'move', n: taps }).catch(function () { /* only for fun: the next tap sends it again */ });
      telling = setTimeout(function () { telling = 0; tell(); }, 400);
    }
    function heroStage() {
      var say = h('p', { class: 'd1-say', role: 'status' }, 'Tap your hero!'), canvas = h('canvas', { role: 'button', tabindex: '0', 'aria-label': 'Your hero: ' + H.describe(d.me.look || '00000000') + '. Tap to make it move.' });
      function tap() {
        var kind = taps % H.MOVES.length; if (view && !view.move(kind)) return;                          // one move plays and one waits; more would fall behind the big screen
        taps++; say.textContent = H.MOVES[kind].say; tell();
      }
      canvas.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) tap(); } });
      var place = h('div', { class: 'd1-stage is-tap' }, canvas, say);
      try { view = stage(canvas, tap); view.show(d.me.look || '00000000'); } catch (e) { view = null; canvas.remove(); place.classList.add('is-flat'); place.prepend(pic(d.me), btn('Make my hero move', tap)); }
      return place;
    }
    function lobby() {
      var p = page('You are in!'); taps = Math.max(taps, d.me.moves || 0); told = Math.max(told, d.me.moves || 0);
      p.append(heroStage(), h('div', { class: 'd1-paper d1-card d1-name' }, h('h2', {}, d.me.name || 'Your hero'), h('p', {}, 'Look for your hero on the big screen. Everyone there sees it move when you tap.')), h('div', { class: 'd1-panel d1-card' }, h('p', { 'data-count': true }), h('p', {}, 'Ten quick questions are next, 30 seconds each. Speed does not matter, and “Not sure yet” helps the class too.')),
        h('div', { class: 'd1-paper d1-card' }, h('p', {}, 'Top players get a private invitation to lead a Clan. A Leader earns +2 points on the final course grade each time the Clan gets a Full Clear. You can say no, and nobody will know.')),
        btn('Change my hero', join, 'is-plain')); lobbyCount();
    }
    function lobbyCount() { var c = box.querySelector('[data-count]'); if (c) c.textContent = d.joined === 1 ? 'You are the first one here.' : d.joined + ' heroes are here.'; else if (!box.querySelector('#d1-name')) { key = ''; render(); } }
    function qhead() { return d.question.bonus ? 'Bonus question' : 'Question ' + (d.q + 1) + ' of ' + d.count; }
    function question() {
      var num = h('b', { 'data-left': true }), p = page(qhead(), h('span', { class: 'd1-timer' }, num)), ask = h('div', { class: 'd1-paper d1-q' }, h('h2', { id: 'd1-ask' }, d.question.text), d.question.code ? h('pre', {}, d.question.code) : null);
      p.append(h('div', { class: 'd1-bar', 'aria-hidden': 'true' }, h('i', { 'data-bar': true })), ask);
      var list = h('div', { class: 'd1-answers', role: 'group', 'aria-labelledby': 'd1-ask' });
      d.question.choices.concat('Not sure yet').forEach(function (c, i) {
        list.append(h('button', { type: 'button', 'data-pick': i, 'data-c': i, class: i < 4 ? 'd1-choice' : 'd1-unsure', onclick: function () { pick(i); } }, i < 4 ? h('b', { 'aria-hidden': 'true' }, 'ABCD'[i]) : null, h('span', {}, c)));
      });
      p.append(list, h('p', { class: 'd1-soft', role: 'status', 'data-msg': true, style: 'text-align:center;font-weight:600;color:#17324f' })); marks(); tick();
    }
    function pick(i) {
      var was = d.pick, q = d.q; if (d.paused !== null) return; d.pick = i; marks();
      act('answer', { q: q, pick: i }).catch(function (e) { if (!d || d.q !== q || d.phase !== 'q') return; d.pick = was; marks(); complain(e); });
    }
    function marks() {
      box.querySelectorAll('[data-pick]').forEach(function (b) { b.setAttribute('aria-pressed', Number(b.getAttribute('data-pick')) === d.pick ? 'true' : 'false'); b.disabled = d.paused !== null; });
      var m = box.querySelector('[data-msg]'); if (m) m.textContent = d.paused !== null ? 'Paused. Your time is safe.' : d.pick !== null ? 'Answer saved. You can change it until time is up.' : '';
    }
    function tick() {
      clearInterval(ticking); ticking = setInterval(function () {
        var n = box && box.querySelector('[data-left]'); if (!n || !d || (d.phase !== 'q' && d.phase !== 'leaders')) { clearInterval(ticking); return; }
        var left = d.phase === 'leaders' ? d.until - now() : d.paused !== null ? d.paused : d.deadline - now(); n.textContent = Math.max(0, Math.ceil(left / 1000));
        var b = box.querySelector('[data-bar]'); if (b) b.style.width = Math.max(0, Math.min(100, left / 300)) + '%';
      }, 200);
    }
    function reveal() {
      var p = page(qhead()), good = d.right, blank = d.pick === null, un = d.pick === 4;
      p.append(h('div', { class: 'd1-paper d1-result ' + (good ? 'good' : 'calm'), role: 'status' }, h('h3', {}, good ? 'Right! Direct hit.' : un ? 'Thanks for being honest.' : blank ? 'Time ran out. No problem.' : 'Not this time.'),
        h('p', {}, un ? 'You charged the shield. ' + d.explain : d.explain)));
      var list = h('div', { class: 'd1-answers' });
      d.question.choices.forEach(function (c, i) { list.append(h('button', { type: 'button', disabled: true, 'data-c': i, class: 'd1-choice ' + (i === d.answer ? 'is-answer' : 'is-off'), 'aria-pressed': i === d.pick ? 'true' : 'false' }, h('b', { 'aria-hidden': 'true' }, 'ABCD'[i]), h('span', {}, c + (i === d.pick ? ' (your answer)' : '')))); });
      p.append(h('div', { class: 'd1-paper d1-q' }, h('h2', {}, d.question.text), d.question.code ? h('pre', {}, d.question.code) : null), list, h('p', { class: 'd1-panel d1-card' }, d.crowd.right + ' of ' + d.crowd.answered + ' in the class got it.'));
    }
    function leaders() {
      if (d.lead === 1) {
        var p = page('A private invitation', h('span', { class: 'd1-timer' }, h('b', { 'data-left': true })));
        p.append(h('div', { class: 'd1-paper d1-card' }, h('h2', {}, 'Will you lead a Clan?'), h('p', {}, 'You would submit your Clan’s work, pass on messages, book retakes, and meet a Coach with the other Leaders for 20 minutes before each deadline. You do not grade or check off anyone.'), h('p', {}, 'Each time everyone in your Clan scores 80% or higher on the Bug Hunt, you earn +2 points on your final course grade, up to 10.'), h('p', { class: 'd1-soft' }, 'If you pass, the invitation quietly goes to someone else.')),
          btn('Yes, I will lead', function () { act('lead', { accept: true }).catch(complain); }), btn('No, thanks', function () { act('lead', { accept: false }).catch(complain); }, 'is-plain'), h('p', { class: 'd1-err', 'data-msg': true, role: 'alert' })); tick(); return;
      }
      var q = page(d.lead === 2 ? 'You are a Leader!' : 'The Golem is down!');
      q.append(meCard(d.lead === 2 ? 'Your Clan’s camp opens in a moment.' : 'Great work, everyone.'), h('div', { class: 'd1-panel d1-card' }, h('p', {}, d.got > 2 ? 'You got ' + d.got + ' of ' + d.of + '. Only you can see this.' : 'Thanks for playing every round. This course starts from the basics, so you are in the right place.'), h('p', {}, d.lead === 2 ? 'Next, everyone picks a Clan.' : 'The game is inviting Leaders. Picking a Clan comes next.')));
    }
    function campCard(c, extra, withRoles) {
      var seats = h('ul', { class: 'd1-seats' });
      c.members.forEach(function (m) { seats.append(h('li', { class: m.role || null }, pic(m), h('span', {}, m.name), m.me ? h('small', {}, 'You') : m.role && withRoles !== false ? h('small', {}, m.role === 'leader' ? 'Leader' : 'Co-leader') : null)); });
      if (d.phase === 'clans') for (var i = c.members.length; i < d.cap; i++) seats.append(h('li', { class: 'is-open' }, h('span', { class: 'd1-pic' }), h('span', {}, 'Open')));
      return h('li', { class: 'd1-camp', style: '--clan:' + H.CLANS[c.color % 12] }, h('h3', {}, c.name, d.phase === 'clans' ? null : h('small', {}, 'Clan ' + c.table)), seats, extra || null);
    }
    function rename(c) {
      var input = h('input', { class: 'd1-input', type: 'text', maxlength: '16', value: c.name, 'aria-label': 'Clan name', autocomplete: 'off', spellcheck: 'false' });
      return h('form', { class: 'd1-paper d1-card', novalidate: true, onsubmit: function (e) { e.preventDefault(); act('clanname', { name: input.value }).catch(complain); } }, h('p', {}, h('b', {}, 'Name your Clan')), h('div', { class: 'd1-row', style: 'margin-top:8px' }, input, btnSubmit('Save')));
    }
    function btnSubmit(t) { var b = btn(t, null, 'is-small'); b.type = 'submit'; return b; }
    function keepTyping() { return box && document.activeElement && document.activeElement.tagName === 'INPUT' && document.activeElement.type === 'text' && box.contains(document.activeElement); }
    function camps() {
      var mine = d.clans.filter(function (c) { return c.mine; })[0], lead = mine && mine.lead;
      if (lead && keepTyping()) return;                                                                 // do not redraw under a Leader who is typing
      var top = box.scrollTop, p = page(lead ? 'Your Clan' : mine ? 'You are in ' + mine.name : 'Pick your Clan'), list = h('ul', { class: 'd1-list' });
      p.append(h('p', { class: 'd1-panel d1-card' }, lead ? 'Players are choosing now. Invite people over!' : 'You can switch or leave until the Clans are locked. The game keeps Clans balanced, so the open seats differ from player to player.'), h('p', { class: 'd1-err d1-paper d1-card', 'data-msg': true, role: 'alert' }));
      if (lead) p.append(rename(mine));
      d.clans.slice().sort(function (a, b) { return (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || a.id - b.id; }).forEach(function (c) {
        var b = null;
        if (!lead) b = c.mine ? btn('Leave this Clan', function () { act('leave').catch(complain); }, 'is-plain is-small') : c.open ? btn(mine ? 'Switch to ' + c.name : 'Join ' + c.name, function () { act('clan', { id: c.id }).catch(complain); }, 'is-small') : h('p', { class: 'd1-soft' }, 'No open seat for you right now.');
        var card = campCard(c, b); if (!lead && !c.mine && !c.open) card.classList.add('is-shut'); list.append(card);
      });
      p.append(list); box.scrollTop = top;
    }
    function meet() {
      var c = d.clans[0]; if (!c) { page('One moment'); return; }
      if (keepTyping()) return;
      var p = page('Go to table ' + c.table), no = h('input', { type: 'checkbox', checked: d.noCo, onchange: function () { act('noco', { on: no.checked }).catch(complain); } });
      p.append(h('ul', { class: 'd1-list' }, campCard(c)), h('div', { class: 'd1-panel d1-card' }, h('p', {}, 'Sit together and say hello. In a few minutes you vote for a Co-leader, who steps in when the Leader cannot.')));
      if (c.lead) p.append(rename(c)); else p.append(h('div', { class: 'd1-paper d1-card' }, h('label', { class: 'd1-check' }, no, h('span', {}, 'Please leave me off the Co-leader vote. Nobody is told.'))));
      p.append(h('p', { class: 'd1-err d1-paper d1-card', 'data-msg': true, role: 'alert' }));
    }
    function vote() {
      var c = d.clans[0], v = d.vote, p = page(d.phase === 'revote' ? 'Second vote' : v && v.forLeader ? 'Vote for your Leader' : 'Vote for a Co-leader');
      if (!v || !v.open) { p.append(h('p', { class: 'd1-panel d1-card' }, 'Your Clan is set. Other Clans have a tie and are voting once more.')); if (c) p.append(h('ul', { class: 'd1-list' }, campCard(c))); return; }
      if (!v.candidates.length) { p.append(h('p', { class: 'd1-panel d1-card' }, 'There is nobody for you to vote for in this round. The result is coming.')); return; }
      p.append(h('p', { class: 'd1-panel d1-card' }, (d.phase === 'revote' ? 'It was a tie. ' : '') + 'Your vote is secret, and you can change it until the votes are counted.' + (v.forLeader ? ' The runner-up becomes Co-leader.' : '')));
      var list = h('div', { class: 'd1-answers', role: 'group', 'aria-label': 'Candidates' });
      v.candidates.forEach(function (m) { list.append(h('button', { type: 'button', class: 'd1-vote', 'aria-pressed': v.mine === m.id ? 'true' : 'false', onclick: function () { act('vote', { id: m.id }).catch(complain); } }, pic(m), h('span', {}, m.name + (v.mine === m.id ? ' (your vote)' : '')))); });
      p.append(list, h('p', { class: 'd1-err d1-paper d1-card', 'data-msg': true, role: 'alert' }));
    }
    function canvasStep() {
      var l = o.link(); if (!l.needed) return '';
      var copy = btn('Copy my code', function () { l.copy(copy); });
      return h('div', { class: 'd1-paper d1-card' }, h('h2', {}, 'One last step: get your credit'), h('p', {}, 'Paste your hero code into “' + l.title + '” in Canvas and submit. Then Dr. Li knows which hero is yours.'),
        h('p', { class: 'd1-code' }, l.code), copy, l.url ? h('a', { class: 'd1-btn', href: l.url, target: '_blank', rel: 'noopener' }, 'Open Canvas') : null,
        h('p', { class: 'd1-soft' }, 'Keep this code to yourself: it opens your map on any device.'));
    }
    function finish() {
      var c = d.clans && d.clans[0]; if (!c) { close(); o.onDone(); return; }
      var p = page('Your Clan is ready'), me = c.members.filter(function (m) { return m.me; })[0];
      p.append(h('ul', { class: 'd1-list' }, campCard(c, null)), h('div', { class: 'd1-panel d1-card' }, h('p', {}, me && me.role === 'leader' ? 'You lead ' + c.name + '.' : me && me.role === 'coleader' ? 'You are the Co-leader of ' + c.name + '.' : 'Welcome to ' + c.name + '.'), h('p', {}, 'You are Clan ' + c.table + ' on the Project Tracker, where your Clan’s dates are.'), h('p', {}, 'Now build your computer together, one part per project. Part 1 is Logic gates.')),
        canvasStep(), btn('Open my map', function () { close(); o.onDone(); }, o.link().needed ? 'is-plain' : ''));
    }
    document.addEventListener('visibilitychange', function () { if (!document.hidden && !stop) poll(); });
    poll(true);
  }
  function edit(o) {
    open(); maker({ title: 'Your hero', look: o.me.look, name: o.me.name, button: 'Save', onClose: function () { close(); if (o.onClose) o.onClose(); }, send: function (look, name) { return o.post('profile', { look: look, name: name }).then(function (s) { close(); o.onSave(s); }); } });
  }
  window.Day1 = { play: play, edit: edit, close: close };
}());
