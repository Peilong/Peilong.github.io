/* Build Your Computer page: sign in with a class code, the five-part map, questions from the server (which also checks
   the answers), and the class view. Shared helpers: ../shared.js. Circuit drawings: circuit.js. */
(function () {
  'use strict';
  var root = document.getElementById('buildcomputer'), G = window.GamesShared, C = window.CircuitDrawing;
  if (!root || !G || !C) return;
  var api = (root.getAttribute('data-api') || '').replace(/\/+$/, '');
  var CODE_KEY = 'cs230.code', LEVELS = ['Starter', 'Standard', 'Expert'], VARS = ['a', 'b', 'c'];
  var ICONS = {
    gates: '<path d="M9 9h7a7 7 0 0 1 0 14H9z"/><path d="M3 13h6M3 19h6M23 16h6"/>',
    alu: '<path d="M5 6h8l3 5 3-5h8l-6 20H11z"/>',
    memory: '<rect x="5" y="5" width="22" height="22" rx="3"/><path d="M5 12.3h22M5 19.6h22M12.3 5v22M19.6 5v22"/>',
    assembly: '<path d="M5 8h9M18 8h5M9 14h12M9 20h5M18 20h9M5 26h11"/>',
    computer: '<rect x="4" y="5" width="24" height="17" rx="3"/><path d="M12 27h8M16 22v5M10 11l3 2.5-3 2.5M16 16h5"/>'
  };
  var PARTS = [
    { id: 'gates', name: 'Logic gates' }, { id: 'alu', name: 'ALU' }, { id: 'memory', name: 'Memory' },
    { id: 'assembly', name: 'Assembly' }, { id: 'computer', name: 'Full computer' }
  ];
  function q(s) { return root.querySelector('[data-' + s + ']'); }
  var code = G.load(CODE_KEY, ''), st = null, cur = null, wide = window.matchMedia('(min-width: 700px)');

  // h('p', { class: 'x', onclick: fn }, 'text', child, ...)
  function h(tag, attrs) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) e.setAttribute(k, '');
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) if (arguments[i] != null) e.append(arguments[i]);
    return e;
  }
  function post(path, body) {
    var b = { code: code };
    for (var k in body || {}) b[k] = body[k];
    return G.call(api, '/course/' + path, b, 12000);
  }
  function partName(id) { return PARTS.filter(function (p) { return p.id === id; })[0].name; }

  /* ---------- map ---------- */

  function chipIcon(id) {
    var s = document.createElement('span');
    s.className = 'bc-icon';
    s.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true">' + ICONS[id] + '</svg>';
    return s;
  }
  function renderMap() {
    var board = q('board'), lit = 0;
    board.textContent = '';
    PARTS.forEach(function (p, i) {
      var part = st && st.parts[p.id], cls = 'bc-part', opens = st && st.opens && st.opens[p.id], note = opens ? 'Opens ' + dayOf(opens) : 'Later: Project ' + (i + 1);
      if (part) {
        if (part.lit) lit++;
        cls += part.expert ? ' is-lit is-expert' : part.lit ? ' is-lit' : ' is-open';
        note = part.expert ? 'Lit · Expert ' + day(part.expert) : part.lit ? 'Lit ' + day(part.lit) :
               part.stars[0] + part.stars[1] ? 'Standard ' + part.stars[1] + ' of ' + part.need[1] : 'Ready to start';
      } else if (!st) { note = 'Project ' + (i + 1); }
      var inner = [chipIcon(p.id), h('span', { class: 'bc-part-name' }, p.name), h('span', { class: 'bc-part-note' }, note)];
      var chip = part ? h('button', { type: 'button', class: 'bc-chip', 'aria-pressed': cur && cur.part === p.id ? 'true' : 'false', onclick: function () { openPart(p.id, true); } })
                      : h('div', { class: 'bc-chip' });
      inner.forEach(function (x) { chip.append(x); });
      board.append(h('li', { class: cls }, chip));
    });
    if (st) {
      q('map-title').textContent = st.me.name ? st.me.name + '’s machine' : 'Your machine';
      q('map-sub').textContent = lit + ' of 5 parts lit';
      q('name-form').hidden = !!st.me.name && !q('name-form').hasAttribute('data-open');
    } else {
      q('map-title').textContent = 'The machine';
      q('map-sub').textContent = 'Five parts, one for each project.';
      q('name-form').hidden = true;
    }
  }
  // One sentence: what to do now. Your own part first, then your Clan's.
  function renderNext(d) {
    var box = q('next'), open = PARTS.filter(function (p) { return st && st.parts[p.id]; }), text = '';
    if (st && !st.day1 && open.length) {
      var todo = open.filter(function (p) { return !st.parts[p.id].lit; })[0], last = open[open.length - 1];
      if (todo) {
        var t = st.parts[todo.id], left = t.need[1] - t.stars[1];
        text = 'Light ' + todo.name + '. ' + (t.level === 1 ? 'Two right answers in a row take you to Standard, the level that counts.' : left + (left === 1 ? ' more right answer' : ' more right answers') + ' at Standard and it is lit.');
      } else {
        var mine = d && d.clans.filter(function (c) { return c.mine; })[0], behind = mine && open.filter(function (p) { return (mine.lit[p.id] || 0) < mine.size; })[0];
        if (behind) text = mine.lit[behind.id] + ' of ' + mine.size + ' in ' + mine.name + ' have lit ' + behind.name + '. Help the others and your Clan gets the star.';
        else if (d) text = (open.length < 5 ? 'You have lit everything that is open. ' : 'You have lit the whole computer, from the first gate to the last! ') + (open.length < 5 ? 'The next part opens ' + (st.opens && st.opens[PARTS[PARTS.indexOf(last) + 1].id] ? 'on ' + dayOf(st.opens[PARTS[PARTS.indexOf(last) + 1].id]) : 'with Project ' + (PARTS.indexOf(last) + 2)) + '. ' : '') + (st.parts[last.id].expert ? '' : 'Want more? Try Expert.');
      }
    }
    box.textContent = ''; box.hidden = !text; if (text) box.append(h('b', {}, 'Next: '), text);
  }
  function dayOf(ymd) { var d = ymd.split('-'); return new Date(d[0], d[1] - 1, d[2]).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }
  // Where to go on: the first part that is open and not lit, or the newest one.
  function goOn() { var open = PARTS.filter(function (p) { return st.parts[p.id]; }); return (open.filter(function (p) { return !st.parts[p.id].lit; })[0] || open[open.length - 1]).id; }
  function day(ms) { return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); }

  function renderAll() {
    q('signin').hidden = !!st;
    q('work').hidden = !st || !cur;
    q('class').hidden = q('you').hidden = !st;
    if (!st) q('link').hidden = true;
    renderMap();
    if (!st) { q('rules').open = true; renderNext(); return; }
    if (!folded) { folded = true; q('rules').open = false; }
    q('you-name').textContent = st.me.name || 'none yet';
    q('hero').textContent = st.me.look ? 'Change my hero' : 'Make my hero';
    q('private').checked = st.me.private;
    q('link').hidden = st.me.linked !== false || !!st.day1;
    root.querySelectorAll('[data-mycode]').forEach(function (e) { e.textContent = pretty(code); });
    if (st.me.renamed) q('name-msg').textContent = 'Your nickname was removed. Please pick a different one.';
    renderClanTools();
  }

  var folded = false;

  /* ---------- sign in, nickname, settings ---------- */

  // The projector's QR code opens this page with #join-XXXXX. The phone makes its own private code, so nobody types anything;
  // sending the same code twice is safe, which is why it is kept until the server has answered.
  function keep(k, v) { try { if (v) sessionStorage.setItem(k, v); else sessionStorage.removeItem(k); } catch (e) { /* works until reload */ } }
  function kept(k) { try { return sessionStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function newCode() {
    var L = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', out = '', b = new Uint8Array(1);
    while (out.length < 8) { crypto.getRandomValues(b); if (b[0] < 248) out += L[b[0] % 31]; }
    return out;
  }
  function joinClass(room, again) {
    var mine = (!again && (code || kept('cs230.new'))) || newCode();
    keep('cs230.new', mine);
    return G.call(api, '/course/join', { join: room, code: mine }, 12000).then(function (s) {
      keep('cs230.join'); keep('cs230.new'); code = mine;
      return enter(s);
    }, function (err) {
      if (err.data && err.data.again && !again) return joinClass(room, true);        // this phone's old code is from another class
      if (err.data && err.data.field === 'join') keep('cs230.join');
      throw err;
    });
  }
  function fromHash() {
    var m = /^#join-([a-z0-9]{5})$/i.exec(location.hash);
    if (!m) return false;
    keep('cs230.join', m[1].toUpperCase()); history.replaceState(null, '', location.pathname + location.search);
    return true;
  }
  function pretty(c) { return c.slice(0, 4) + '-' + c.slice(4); }
  function link() { return { code: pretty(code), url: root.getAttribute('data-canvas') || '', title: root.getAttribute('data-canvas-title'), needed: !!st && st.me.linked === false, copy: copy }; }
  function copy(button) {
    var was = button.getAttribute('data-was') || button.textContent, text = pretty(code);
    button.setAttribute('data-was', was);
    function say(t) { button.textContent = t; setTimeout(function () { button.textContent = was; }, 2500); }
    if (!navigator.clipboard) return say('Hold the code to copy it');
    navigator.clipboard.writeText(text).then(function () { say('Copied'); }, function () { say('Hold the code to copy it'); });
  }

  function signIn(next) {
    code = next;
    return post('state').then(enter);
  }
  function enter(s) {
      st = s;
      G.store(CODE_KEY, code);
      renderAll();
      root.classList.toggle('is-live', !!s.day1);
      if (s.day1) return day1();                                   // the class is playing the Day 1 game right now
      loadClass();
      return openPart(goOn(), false);
  }

  /* ---------- heroes and the Day 1 game (assets/games/day1/), loaded only when needed ---------- */

  var parts3d = null;
  function load3d() {
    if (parts3d) return parts3d;
    var list = JSON.parse(q('scripts').textContent), css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = list.css; document.head.append(css);
    parts3d = list.js.reduce(function (before, src) {
      return before.then(function () { return new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { parts3d = null; bad(new Error('The game could not be loaded. Check your connection and reload the page.')); }; document.head.append(s); }); });
    }, new Promise(function (ok) { css.onload = css.onerror = ok; }));
    return parts3d;
  }
  function day1() {
    return load3d().then(function () { window.Day1.play({ post: post, link: link, onDone: function () { return signIn(code).catch(refused); } }); });
  }
  function hero(p) { return h('span', { class: 'bc-hero', 'data-look': p.look || null, 'data-crown': p.role === 'leader' || null, 'aria-hidden': 'true' }, (p.name || '?').charAt(0)); }
  function paintHeroes() {                                           // letters first, portraits as soon as the 3D parts are there
    if (!root.querySelector('.bc-hero[data-look]')) return;
    load3d().then(function () {
      root.querySelectorAll('.bc-hero[data-look]').forEach(function (e) {
        var src = window.Hero.portrait(e.getAttribute('data-look'), { crown: e.hasAttribute('data-crown') });
        if (src) { e.textContent = ''; e.append(h('img', { src: src, alt: '' })); } e.removeAttribute('data-look');
      });
    }, function () { /* the letters stay */ });
  }
  function editHero() { load3d().then(function () { window.Day1.edit({ post: post, me: st.me, onSave: function (s) { st = s; renderAll(); loadClass(); } }); }, function (e) { q('you-msg').textContent = e.message; }); }
  q('hero').addEventListener('click', editHero);
  root.querySelectorAll('[data-copy]').forEach(function (b) { b.addEventListener('click', function () { copy(b); }); });
  function signOut() {
    if (st && st.me.linked === false && !q('signout').hasAttribute('data-sure')) {    // nobody could give this code back yet
      q('signout').setAttribute('data-sure', ''); q('signout').textContent = 'Sign out anyway';
      q('you-msg').textContent = 'Submit your hero code in Canvas first, or write it down: ' + pretty(code) + '. Without it you cannot come back to this hero.';
      return;
    }
    q('signout').removeAttribute('data-sure'); q('signout').textContent = 'Sign out on this device'; q('you-msg').textContent = '';
    code = ''; st = null; cur = null;
    try { localStorage.removeItem(CODE_KEY); } catch (e) { /* nothing stored */ }
    q('code').value = '';
    renderAll();
    q('code').focus();
  }
  q('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var typed = q('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''), msg = q('code-msg');
    if (typed.length !== 8 && typed.length !== 5) { msg.textContent = 'The class code has 5 letters. Your own code has 8 letters and numbers.'; q('code').focus(); return; }
    msg.textContent = '';
    busy(e.target, true);
    (typed.length === 5 ? joinClass(typed) : signIn(typed)).then(function () { busy(e.target, false); }, function (err) { busy(e.target, false); st = null; msg.textContent = err.message; renderAll(); });
  });
  function busy(form, on) { form.querySelectorAll('button').forEach(function (b) { b.disabled = on; }); }

  q('name-form').addEventListener('submit', function (e) {
    e.preventDefault();
    busy(e.target, true);
    post('profile', { name: q('name').value }).then(function (s) {
      st = s; q('name-msg').textContent = ''; q('name-form').removeAttribute('data-open'); renderAll(); loadClass();
    }, function (err) { q('name-msg').textContent = err.message; q('name').focus(); }).then(function () { busy(e.target, false); });
  });
  q('rename').addEventListener('click', function () {
    q('map-title').scrollIntoView({ block: 'center' });
    q('name-form').setAttribute('data-open', ''); q('name-form').hidden = false;
    q('name').value = st.me.name || ''; q('name').focus();
  });
  q('private').addEventListener('change', function () {
    var want = q('private').checked;
    post('profile', { private: want }).then(function (s) {
      st = s; q('you-msg').textContent = want ? 'You are hidden from classmates.' : 'Classmates can see you again.'; loadClass();
    }, function (err) { q('private').checked = !want; q('you-msg').textContent = err.message; });
  });
  q('signout').addEventListener('click', signOut);

  /* ---------- questions ---------- */

  function openPart(id, focus) {
    cur = { part: id };
    renderMap();
    q('work').hidden = false;
    q('work-title').textContent = partName(id);
    if (focus) q('work').scrollIntoView({ behavior: 'smooth', block: 'start' });
    return nextQuestion({}, focus);
  }
  function nextQuestion(opts, focus) {
    q('actions').textContent = '';
    return post('question', { part: cur.part, easier: !!opts.easier }).then(function (d) {
      cur.id = d.id; cur.question = d.question; cur.done = false; cur.answer = null;
      st.parts[cur.part] = d.part;
      if (!opts.keep) feedback();
      renderLevels(); renderQuestion(); renderAskActions(); renderNext(seen);
      if (focus) q('question').querySelector('h3').focus();
    }, function (err) {
      feedback('bad', 'No connection to the game server.', err.message);
      q('actions').textContent = '';
      q('actions').append(h('button', { type: 'button', class: 'g-btn', onclick: function () { nextQuestion(opts, true); } }, 'Try again'));
    });
  }
  function renderLevels() {
    var ul = q('levels'), p = st.parts[cur.part];
    ul.textContent = '';
    LEVELS.forEach(function (name, i) {
      var pips = h('span', { class: 'bc-pips', 'aria-hidden': 'true' });
      for (var k = 0; k < p.need[i]; k++) pips.append(h('i', { class: k < p.stars[i] ? 'on' : '' }));
      ul.append(h('li', { class: p.level === i + 1 ? 'is-now' : '', 'aria-current': p.level === i + 1 ? 'step' : null },
        h('span', { class: 'bc-level-name' }, name), pips, h('span', { class: 'g-sr' }, ' ' + p.stars[i] + ' of ' + p.need[i] + (p.level === i + 1 ? ', you are here' : ''))));
    });
  }
  function rowBits(r, n) { return VARS.slice(0, n).map(function (v, i) { return (r >> (n - 1 - i)) & 1; }); }

  var TITLES = {
    'circuit-table': 'What comes out of this circuit?', 'expr-table': 'When is this expression true?',
    write: 'Write an expression for this table.', simplify: 'Say the same thing with fewer operators.',
    missing: 'Which gate is missing?'
  };
  function renderQuestion() {
    var d = cur.question, box = q('question'), n = d.inputs, side = h('div', { class: 'bc-side' }), main = h('div', { class: 'bc-main' });
    box.textContent = '';
    box.className = 'bc-q bc-q-' + d.kind;
    cur.svg = null;
    if (d.form) { renderForm(d, box); return; }
    var many = d.kind === 'missing' && d.circuit.gates.filter(function (g) { return g.type === '?'; }).length > 1;
    box.append(h('h3', { tabindex: '-1' }, many ? 'Which gates are missing?' : TITLES[d.kind]));
    box.append(h('p', { class: 'bc-sub' }, {
      'circuit-table': 'Fill in the output for every row. Press a box to switch it, or type 0 and 1.',
      'expr-table': 'Fill in the output for every row. Press a box to switch it, or type 0 and 1.',
      write: 'It must match every row. Any correct expression counts, long or short.',
      simplify: 'This one uses ' + d.given + ' operators. Write one with the same table that uses ' + d.limit + ' or fewer. Each AND, OR and NOT counts as one.',
      missing: 'The table shows what the finished circuit does. ' + (many ? 'Choose gates' : 'Choose a gate') + ' that would make it match every row.'
    }[d.kind]));
    if (d.circuit) {
      cur.shown = { inputs: n, gates: d.circuit.gates.map(function (g) { return { type: g.type, in: g.in, open: g.type === '?' }; }) };
      cur.svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      cur.svg.setAttribute('class', 'bc-svg');
      cur.svg.setAttribute('role', 'img');
      cur.svg.setAttribute('aria-label', 'Circuit. ' + C.words(d.circuit).join(' '));
      main.append(h('div', { class: 'bc-draw' }, cur.svg));
      var list = h('ul');
      C.words(d.circuit).forEach(function (w) { list.append(h('li', {}, w)); });
      main.append(h('details', { class: 'bc-words' }, h('summary', {}, 'Read the circuit as text'), list));
      drawCircuit();
    }
    if (d.expr) main.append(h('p', { class: 'bc-expr g-mono' }, d.expr));
    if (d.kind === 'circuit-table' || d.kind === 'expr-table') side.append(inputTable(n));
    else if (d.table) side.append(givenTable(n, d.table));
    if (d.kind === 'missing') {
      cur.answer = [];
      var picks = h('div', { class: 'bc-picks' });
      d.circuit.gates.forEach(function (g, i) {
        if (g.type !== '?') return;
        var slot = cur.answer.length, sel = h('select', { class: 'bc-input', id: 'bc-gate-' + i, onchange: function () {
          cur.answer[slot] = sel.value || null; cur.shown.gates[i].type = sel.value || '?'; drawCircuit();
        } }, h('option', { value: '' }, 'Choose…'));
        cur.answer.push(null);
        d.choices.forEach(function (t) { sel.append(h('option', { value: t }, t)); });
        picks.append(h('label', { for: 'bc-gate-' + i }, 'Gate ' + (i + 1), sel));
      });
      main.append(picks);
    }
    if (d.kind === 'write' || d.kind === 'simplify') main.append(exprInput());
    if (main.childNodes.length) box.append(main);
    if (side.childNodes.length) box.append(side);
  }
  /* A question sent as a form: blocks to look at (show) and things to fill in (fields). The server decides what is asked, so a
     new part needs no code here. The answer is one text per field. */
  function rich(text) {            // *out* in a sentence is shown as code: a pin, a register or an instruction
    var s = h('span');
    text.split(/\*([^*\s](?:[^*]*[^*\s])?)\*/).forEach(function (part, i) { s.append(i % 2 ? h('code', { class: 'bc-pin' }, part) : part); });
    return s;
  }
  function bitCells(bits, heads) {
    var row = h('span', { class: 'bc-bits', role: 'img', 'aria-label': bits.split('').map(function (b, i) { return heads ? heads[i] + ' ' + b : b; }).join(heads ? ', ' : ' ') });
    row.style.setProperty('--n', bits.length);
    bits.split('').forEach(function (b, i) { row.append(h('span', { class: 'bc-cell' + (b === '1' ? ' is-1' : '') }, heads ? h('small', {}, heads[i]) : null, b)); });
    return row;
  }
  var CTL = ['zx', 'nx', 'zy', 'ny', 'f', 'no'], CTL_SAYS = ['zx = 1: x becomes 0000', 'nx = 1: flip every bit of x', 'zy = 1: y becomes 0000', 'ny = 1: flip every bit of y',
    'f = 1: add x and y. f = 0: x AND y, bit by bit', 'no = 1: flip every bit of the output', 'zr is 1 if out is zero; ng is 1 if out is negative (two’s complement)'];
  function block(b, fields) {
    if (b.big) return h('p', { class: 'bc-expr' }, b.big);
    if (b.ctl) return h('div', { class: 'bc-line' }, h('span', { class: 'bc-line-label' }, 'Control bits'), bitCells(b.ctl, CTL));
    if (b.regs) {
      var regs = h('span', { class: 'bc-bits bc-regs', role: 'img', 'aria-label': b.regs.map(function (v, i) { return 'register ' + i + ' holds ' + v; }).join(', ') });
      regs.style.setProperty('--n', b.regs.length);
      b.regs.forEach(function (v, i) { regs.append(h('span', { class: 'bc-cell' }, h('small', {}, String(i)), String(v))); });
      return h('div', { class: 'bc-line' }, h('span', { class: 'bc-line-label' }, b.label), regs);
    }
    if (b.table) return timeTable(b.table, fields);
    if (b.code) {                  // a program: labels stand to the left, and the line numbers show only when the question gives them
      var list = h('ol', { class: 'bc-code g-mono' + (b.code.some(function (l) { return l[1][0] === '('; }) ? ' has-labels' : '') }), numbered = b.code.some(function (l) { return l[0]; });
      b.code.forEach(function (l) {
        list.append(h('li', { class: (l[1][0] === '(' ? 'is-label' : '') + (l[1] === '?' ? ' is-gap' : '') }, numbered ? h('span', { class: 'bc-code-no' }, l[0]) : null, l[1] === '?' ? h('span', {}, '?', h('span', { class: 'g-sr' }, ' (the missing line)')) : l[1]));
      });
      return list;
    }
    var box = h('div', { class: 'bc-rows' });
    if (b.rows) b.rows.forEach(function (r) { box.append(h('div', { class: 'bc-line' + (r[0] ? '' : ' is-bare') }, r[0] ? h('span', { class: 'bc-line-label g-mono' }, r[0]) : null, bitCells(r[1]))); });
    if (b.tests) {
      var t = h('tbody');
      b.tests.forEach(function (r) { var tr = h('tr'); r.forEach(function (v) { tr.append(h('td', {}, v)); }); t.append(tr); });
      box.append(h('table', { class: 'bc-table bc-tests g-mono' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'x'), h('th', { scope: 'col' }, 'y'), h('th', { scope: 'col' }, 'out'))), t));
    }
    return box;
  }
  /* A table with one row per time step. A cell is a text, or { f: i }: the box to fill in for field i. Enter and the arrow keys move
     down the same column, and typing 0 or 1 in a bit goes on to the next box. */
  function timeTable(t, fields) {
    var head = h('tr'), body = h('tbody'), boxes = [];
    t.heads.forEach(function (x) { head.append(h('th', { scope: 'col' }, x)); });
    t.rows.forEach(function (r, y) {
      var tr = h('tr');
      r.forEach(function (c, x) {
        if (typeof c === 'string') { tr.append(h(x || t.heads[0] !== 't' ? 'td' : 'th', x || t.heads[0] !== 't' ? {} : { scope: 'row' }, c)); return; }
        var box = cellInput(fields[c.f], c.f, function (dx, dy) {
          var to = dx ? boxes[boxes.indexOf(me) + dx] : boxes.filter(function (b) { return b.x === x && b.y === y + dy; })[0];
          if (to) to.el.focus();
          return !!to;
        }), me = { x: x, y: y, el: box };
        boxes.push(me);
        tr.append(h('td', { class: 'bc-ask', 'data-field': c.f }, box));
      });
      body.append(tr);
    });
    return h('table', { class: 'bc-table bc-time g-mono' + (t.heads[0] === 't' ? ' has-t' : '') }, h('thead', {}, head), body);
  }
  function cellInput(f, at, go) {
    if (f.type === 'int') {
      var input = h('input', { class: 'bc-input bc-num g-mono', type: 'text', inputmode: 'numeric', maxlength: '6', autocomplete: 'off', enterkeyhint: 'next', 'aria-label': f.label,
        oninput: function () { cur.answer[at] = input.value; },
        onkeydown: function (e) {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); go(0, e.key === 'ArrowDown' ? 1 : -1); }
          if (e.key === 'Enter' && !cur.done) { e.preventDefault(); if (!go(1, 0)) check(); }
        } });
      return input;
    }
    var btn = h('button', { type: 'button', class: 'bc-bit', 'aria-label': f.label + ': empty', onclick: function () { set(cur.answer[at] === '1' ? '0' : '1'); },
      onkeydown: function (e) {
        var move = { ArrowDown: [0, 1], ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0], 0: [1, 0], 1: [1, 0] }[e.key];
        if (!move) return;
        e.preventDefault();
        if (e.key === '0' || e.key === '1') set(e.key);
        go(move[0], move[1]);
      } }, '?');
    function set(v) {
      if (cur.done) return;
      cur.answer[at] = v; btn.textContent = v; btn.classList.toggle('is-1', v === '1'); btn.classList.add('is-set'); btn.setAttribute('aria-label', f.label + ': ' + v);
    }
    return btn;
  }
  // One instruction, or a whole program. The keys are for phones, where these signs are two taps away.
  function codeInput(f, at, id) {
    var many = f.type === 'code', input = h(many ? 'textarea' : 'input', { class: 'bc-input g-mono' + (many ? ' bc-program' : ''), id: id, type: many ? null : 'text', rows: many ? '9' : null, maxlength: many ? '2000' : '60', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false',
      enterkeyhint: many ? 'enter' : 'go', oninput: function () { cur.answer[at] = input.value; }, onkeydown: function (e) { if (!many && e.key === 'Enter' && !cur.done) { e.preventDefault(); check(); } } });
    var keys = h('div', { class: 'bc-keys', role: 'group', 'aria-label': 'Insert' });
    ['@', '=', ';', '+', '-', '&', '|', '!'].concat(many ? ['(', ')', 'new line'] : []).forEach(function (k) {
      keys.append(h('button', { type: 'button', class: 'g-mono', onclick: function () {
        if (cur.done) return;
        var s = input.selectionStart;
        input.setRangeText(k === 'new line' ? '\n' : k, s, input.selectionEnd, 'end'); cur.answer[at] = input.value; input.focus();
      } }, k));
    });
    return h('div', { class: 'bc-line is-code' }, h('label', { class: 'bc-line-label', for: id }, f.label), h('div', {}, input, keys));
  }
  function bitsInput(f, at) {
    var vals = [], btns = [], row = h('span', { class: 'bc-bits', role: 'group', 'aria-label': f.label });
    row.style.setProperty('--n', f.n);
    for (var i = 0; i < f.n; i++) (function (i) {
      var name = f.heads ? f.heads[i] : f.n === 1 ? f.label : f.label + ', bit ' + (i + 1) + ' of ' + f.n;
      function set(v) {
        if (cur.done) return;
        vals[i] = v; b.lastChild.textContent = v; b.classList.toggle('is-1', v === 1); b.classList.add('is-set'); b.setAttribute('aria-label', name + ': ' + v);
        cur.answer[at] = vals.join('');
      }
      vals.push('');
      var b = h('button', { type: 'button', class: 'bc-cell bc-bit', 'aria-label': name + ': empty', onclick: function () { set(vals[i] === 1 ? 0 : 1); },
        onkeydown: function (e) {
          var move = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' || e.key === 'Backspace' ? -1 : 0;
          if (e.key === '0' || e.key === '1') { set(Number(e.key)); move = 1; }
          if (!move) return;
          e.preventDefault(); if (btns[i + move]) btns[i + move].focus();
        } }, f.heads ? h('small', {}, f.heads[i]) : null, h('span', {}, '?'));
      btns.push(b); row.append(b);
    })(i);
    return row;
  }
  function renderForm(d, box) {
    box.append(h('h3', { tabindex: '-1' }, d.title), h('p', { class: 'bc-sub' }, rich(d.sub)));
    var main = h('div', { class: 'bc-form' }), shown = '';
    cur.answer = d.fields.map(function () { return ''; });
    var inTable = {};
    d.show.forEach(function (b) {
      main.append(block(b, d.fields));
      if (b.ctl) shown = 'ctl';
      if (b.table) b.table.rows.forEach(function (r) { r.forEach(function (c) { if (typeof c !== 'string') inTable[c.f] = true; }); });
    });
    d.fields.forEach(function (f, i) {
      if (inTable[i]) return;
      var id = 'bc-field-' + i, line;
      if (f.heads && f.heads[0] === 'zx') shown = 'ctl';
      if (f.type === 'bits') line = h('div', { class: 'bc-line' }, h('span', { class: 'bc-line-label' + (f.label.length < 6 ? ' g-mono' : '') }, f.label), bitsInput(f, i));
      else if (f.type === 'int') {
        var input = h('input', { class: 'bc-input g-mono', id: id, type: 'text', maxlength: '8', autocomplete: 'off', enterkeyhint: 'go',
          oninput: function () { cur.answer[i] = input.value; }, onkeydown: function (e) { if (e.key === 'Enter' && !cur.done) { e.preventDefault(); check(); } } });
        if (f.plain) input.setAttribute('inputmode', 'numeric');
        // phone number pads have no minus key, so the page has one
        line = h('div', { class: 'bc-line' }, h('label', { class: 'bc-line-label', for: id }, f.label), h('span', { class: 'bc-int' }, f.plain ? null : h('button', { type: 'button', class: 'bc-sign', 'aria-label': 'Change the sign of: ' + f.label,
          onclick: function () { if (cur.done) return; input.value = /^\s*[-−]/.test(input.value) ? input.value.replace(/^\s*[-−]/, '') : '−' + input.value; cur.answer[i] = input.value; input.focus(); } }, '+/−'), input));
      } else if (f.type === 'line' || f.type === 'code') line = codeInput(f, i, id);
      else {
        var set = h('div', { class: 'bc-choices', role: 'group', 'aria-label': f.label });
        f.options.forEach(function (o) { set.append(h('button', { type: 'button', 'aria-pressed': 'false', 'data-value': o, onclick: function (e) {
          if (cur.done) return; cur.answer[i] = o; set.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b === e.currentTarget ? 'true' : 'false'); }); } }, o)); });
        line = h('div', { class: 'bc-line is-tall' }, h('span', { class: 'bc-line-label' }, f.label), set);
      }
      line.setAttribute('data-field', i); main.append(line);
    });
    box.append(main);
    if (d.help) {
      var tables = h('div', { class: 'bc-help' });
      d.help.tables.forEach(function (t) { tables.append(timeTable(t, [])); });
      box.append(h('details', { class: 'bc-words' }, h('summary', {}, d.help.title), tables));
    }
    if (shown) { var ul = h('ul'); CTL_SAYS.forEach(function (s) { ul.append(h('li', {}, s)); }); box.append(h('details', { class: 'bc-words' }, h('summary', {}, 'What do the control bits do?'), ul)); }
  }
  ['click', 'input', 'keydown'].forEach(function (n) { q('question').addEventListener(n, function () { if (q('feedback').classList.contains('is-hint')) feedback(); }); });
  function drawCircuit() { if (cur && cur.svg && cur.shown) C.draw(cur.svg, cur.shown, wide.matches); }
  if (wide.addEventListener) wide.addEventListener('change', drawCircuit);

  function tableShell(n) {
    var tr = h('tr');
    VARS.slice(0, n).concat('out').forEach(function (v) { tr.append(h('th', { scope: 'col' }, v)); });
    var body = h('tbody');
    return { table: h('table', { class: 'bc-table g-mono' }, h('thead', {}, tr), body), body: body };
  }
  function givenTable(n, table) {
    var t = tableShell(n);
    table.forEach(function (v, r) {
      var tr = h('tr', { 'data-r': r });
      rowBits(r, n).forEach(function (b) { tr.append(h('td', {}, String(b))); });
      tr.append(h('td', { class: 'bc-outcell' + (v ? ' is-1' : '') }, h('b', {}, String(v))));
      t.body.append(tr);
    });
    return t.table;
  }
  function inputTable(n) {
    var t = tableShell(n), btns = [];
    cur.answer = [];
    for (var r = 0; r < 1 << n; r++) (function (r) {
      cur.answer.push(null);
      var tr = h('tr', { 'data-r': r }), where = [];
      rowBits(r, n).forEach(function (b, i) { tr.append(h('td', {}, String(b))); where.push(VARS[i] + ' ' + b); });
      function set(v) {
        if (cur.done) return;
        cur.answer[r] = v; b.textContent = v; b.classList.toggle('is-1', v === 1); b.classList.add('is-set');
        b.setAttribute('aria-label', 'Output when ' + where.join(', ') + ': ' + v);
      }
      var b = h('button', { type: 'button', class: 'bc-bit', 'aria-label': 'Output when ' + where.join(', ') + ': empty',
        onclick: function () { set(cur.answer[r] === 1 ? 0 : 1); },
        onkeydown: function (e) {
          var move = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
          if (e.key === '0' || e.key === '1') { set(Number(e.key)); move = 1; }
          if (!move) return;
          e.preventDefault();
          if (btns[r + move]) btns[r + move].focus();
        } }, '?');
      btns.push(b);
      tr.append(h('td', { class: 'bc-outcell' }, b));
      t.body.append(tr);
    })(r);
    return t.table;
  }
  function exprInput() {
    var input = h('input', { class: 'bc-input g-mono', id: 'bc-expr', type: 'text', maxlength: '300', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', enterkeyhint: 'go',
      oninput: function () { cur.answer = input.value; },
      onkeydown: function (e) { if (e.key === 'Enter' && !cur.done) { e.preventDefault(); check(); } } });
    cur.answer = '';
    var keys = h('div', { class: 'bc-keys', role: 'group', 'aria-label': 'Insert' });
    ['a', 'b', 'c', 'AND', 'OR', 'NOT', '(', ')'].forEach(function (k) {
      keys.append(h('button', { type: 'button', class: 'g-mono', onclick: function () {
        if (cur.done) return;
        var s = input.selectionStart, before = input.value.slice(0, s), after = input.value.slice(input.selectionEnd);
        var ins = (k !== ')' && before && !/[\s(]$/.test(before) ? ' ' : '') + k + (k.length > 1 && !/^\s/.test(after) ? ' ' : '');
        input.value = before + ins + after; cur.answer = input.value;
        input.focus(); input.setSelectionRange(s + ins.length, s + ins.length);
      } }, k));
    });
    return h('div', { class: 'bc-write' }, h('label', { for: 'bc-expr' }, 'Your expression'), input, keys);
  }

  function renderAskActions() {
    var a = q('actions'), p = st.parts[cur.part];
    a.textContent = '';
    a.append(h('button', { type: 'button', class: 'g-btn', onclick: check }, 'Check'));
    if (p.level > 1) a.append(h('button', { type: 'button', class: 'g-btn g-btn-ghost', onclick: function () { nextQuestion({ easier: true }, true); } }, 'Give me an easier one'));
  }
  function feedback(kind, title, text) {
    var f = q('feedback');
    f.textContent = '';
    f.className = 'bc-feedback' + (kind ? ' is-' + kind : '');
    if (title) f.append(h('b', {}, title));
    if (text) f.append(h('p', {}, rich(text)));
    return f;
  }
  function check() {
    if (cur.busy || cur.done) return;
    var asked = cur;
    cur.busy = true;
    post('answer', { part: cur.part, id: cur.id, answer: cur.answer }).then(function (d) {
      asked.busy = false;
      if (asked !== cur) return;
      if (d.invalid) { feedback('hint', 'Not checked yet.', d.invalid + ' This does not count as a miss.'); return; }
      cur.done = true;
      st.parts[cur.part] = d.part;
      showResult(d);
    }, function (err) {
      asked.busy = false;
      if (asked !== cur) return;
      feedback('hint', 'Not checked.', err.message);
      if (err.data && err.data.stale) nextQuestion({ keep: true });
    });
  }
  function showResult(d) {
    var box = q('question'), name = partName(cur.part), f;
    box.classList.add('is-done');
    box.querySelectorAll('input, select, textarea, .bc-keys button, .bc-form button').forEach(function (e) { e.disabled = true; });
    box.querySelectorAll('tr[data-r]').forEach(function (tr) {
      var r = Number(tr.getAttribute('data-r')), bad = !d.right && d.wrongRows && d.wrongRows.indexOf(r) >= 0;
      tr.classList.toggle('is-bad', !!bad);
      var bit = tr.querySelector('.bc-bit');
      if (bit) {
        bit.disabled = true;
        if (bad) tr.lastChild.append(h('span', { class: 'bc-fix' }, 'should be ' + d.table[r]));
      }
    });
    (d.wrong || []).forEach(function (i) {
      var line = box.querySelector('[data-field="' + i + '"]'), says = cur.question.kind === 'set' || d.any ? 'for example ' : 'should be ';
      line.classList.add('is-bad');
      line.append(line.tagName === 'TD' ? h('span', { class: 'bc-fix' }, h('span', { class: 'g-sr' }, says), h('span', { 'aria-hidden': 'true' }, '→\u00a0'), d.solution[i]) : cur.question.fields && cur.question.fields[i].type === 'code' ? h('div', { class: 'bc-solution' }, h('span', { class: 'bc-fix' }, 'One program that works:'), block({ code: d.solution[i].split('\n').map(function (l) { return ['', l]; }) }))
        : h('span', { class: 'bc-fix' }, says + (/^−?-?\d+$/.test(d.solution[i]) ? d.solution[i].replace('-', '−') : d.solution[i])));
    });
    if (d.event.expert) f = feedback('lit', name + ': Expert finished!', 'Your chip now has a gold ring.');
    else if (d.event.lit) f = feedback('lit', name + ' is lit!', 'You finished Standard, so this part counts in full. Expert is open if you want more.');
    else if (d.right) f = feedback('good', 'Right!', d.explain);
    else f = feedback('bad', 'Not this time. You keep everything you have earned.', d.explain);
    if (d.steps) f.append(h('div', { class: 'bc-steps' }, timeTable(d.steps, [])));
    if (d.event.moved === 'up') f.append(h('p', {}, 'Two in a row, so the next one is ' + LEVELS[d.part.level - 1] + '.'));
    if (d.event.moved === 'down') f.append(h('p', {}, 'Next is an easier question on the same skill, to warm up.'));
    renderMap(); renderLevels(); renderNext(seen);
    var a = q('actions');
    a.textContent = '';
    var next = h('button', { type: 'button', class: 'g-btn', onclick: function () { nextQuestion({}, true); } }, d.event.lit ? 'Try Expert' : 'Next question');
    a.append(next);
    next.focus({ preventScroll: true });
    if (d.event.lit || d.event.expert) loadClass();
  }

  /* ---------- class ---------- */

  function renderClanTools() {
    var box = q('clan-me'), role = st.clan && st.clan.role;
    box.textContent = '';
    if (st.clan) { box.append(h('p', {}, role === 'leader' ? 'You lead ' : role === 'coleader' ? 'You are the Co-leader of ' : 'You are in ', h('b', {}, st.clan.name), ' (Clan ' + (st.clan.color + 1) + ' on the ', h('a', { href: '/courses/cs230/projects/' }, 'Project Tracker'), ').')); return; }
    if (!st.openClans.length) { box.append(h('p', {}, 'Clans are formed in class on Day 1.')); return; }
    var msg = h('p', { class: 'bc-err', role: 'alert' }), row = h('div', { class: 'bc-row bc-open' });
    st.openClans.forEach(function (c) {
      row.append(h('button', { type: 'button', class: 'g-btn g-btn-small', onclick: function () {
        post('clan', { action: 'join', id: c.id }).then(function (s) { st = s; renderAll(); loadClass(); }, function (err) { msg.textContent = err.message; });
      } }, 'Join ' + c.name));
    });
    box.append(h('p', {}, 'You are not in a Clan yet. These have an open seat. Your choice is final, so ask around first.'), row, msg);
  }
  function dots(parts) {
    var s = h('span', { class: 'bc-dots' }), said = [];
    PARTS.forEach(function (p) {
      s.append(h('i', { class: parts[p.id] === 'expert' ? 'on gold' : parts[p.id] ? 'on' : '', title: p.name }));
      if (parts[p.id]) said.push(p.name + (parts[p.id] === 'expert' ? ' at Expert' : ''));
    });
    s.append(h('span', { class: 'g-sr' }, said.length ? 'Lit: ' + said.join(', ') : 'Nothing lit yet'));
    return s;
  }
  function people(list) {
    var ul = h('ul', { class: 'bc-people' });
    list.forEach(function (m) { ul.append(h('li', { class: m.me ? 'is-me' : '' }, hero(m), h('span', { class: 'bc-person' }, m.name, m.role ? h('small', { class: 'bc-role' }, m.role === 'leader' ? 'Leader' : 'Co-leader') : null, m.me ? h('span', { class: 'g-you' }, 'you') : null), dots(m.parts))); });
    return ul;
  }
  var seen = null, STAR = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.2 5.7.7-4.2 3.9 1.1 5.6L10 14.4l-5.1 2.8L6 11.6 1.8 7.7 7.5 7z"/></svg>';
  var STARS = { lit: 'everyone lit it', clear: 'Full Clear', raid: 'Raid at Proficient or better' };
  function starsFor(part) { return part === 'computer' ? ['lit', 'clear'] : ['lit', 'clear', 'raid']; }
  function total(c) { return PARTS.reduce(function (n, p) { return n + (c.stars[p.id] || []).length; }, 0); }
  function starRow(part, got) {
    var s = h('span', { class: 'bc-stars' });
    starsFor(part).forEach(function (k) { var i = h('i', { class: got.indexOf(k) >= 0 ? 'on' : '', title: STARS[k] }); i.innerHTML = STAR; s.append(i); });
    return s;
  }
  function loadClass() {
    return post('class').then(function (d) {
      var box = q('clans'), news = q('news'); seen = d; renderNext(d);
      q('legend').hidden = !d.clans.length; news.hidden = !d.news.length; news.textContent = '';
      d.news.forEach(function (x) { var i = h('i', { class: 'on' }); i.innerHTML = STAR; news.append(h('li', {}, h('span', { class: 'bc-stars' }, i), h('span', {}, h('b', {}, x.clan), ' · ' + partName(x.part) + ': ' + STARS[x.star] + ', ' + day(x.at)))); });
      q('class-sub').textContent = !d.joined ? 'No one has picked a nickname yet.' : PARTS.filter(function (p) { return d.lit[p.id] !== undefined; }).map(function (p) { return p.name + ' lit by ' + d.lit[p.id]; }).join(', ') + ' of ' + d.joined + (d.joined === 1 ? ' person.' : ' people.');
      box.textContent = '';
      d.clans.sort(function (a, b) { return total(b) - total(a) || a.color - b.color; });
      d.clans.forEach(function (c) {
        var mini = h('div', { class: 'bc-mini', role: 'img', 'aria-label': PARTS.map(function (p) { return p.name + ': ' + (c.lit[p.id] || 0) + ' of ' + c.size + ' lit' + (c.stars[p.id] || []).map(function (k) { return ', star: ' + STARS[k]; }).join(''); }).join('. ') });
        PARTS.forEach(function (p) {
          var k = c.lit[p.id] || 0, cell = h('span', { class: k === c.size ? 'is-full' : '' }, chipIcon(p.id), h('small', {}, k + '/' + c.size), starRow(p.id, c.stars[p.id] || []));
          cell.style.setProperty('--fill', Math.round(100 * k / c.size) + '%');
          mini.append(cell);
        });
        box.append(h('div', { class: 'bc-clan' + (c.mine ? ' is-mine' : '') }, h('h3', {}, h('span', {}, c.name, c.mine ? h('span', { class: 'g-you' }, 'yours') : null), total(c) ? h('span', { class: 'bc-total' }, total(c) + (total(c) === 1 ? ' star' : ' stars')) : null), mini, people(c.members)));
      });
      if (d.solo.length) box.append(h('div', { class: 'bc-clan' }, h('h3', {}, 'No Clan yet'), people(d.solo)));
      paintHeroes();
    }, function () { q('class-sub').textContent = 'The class list could not be loaded right now.'; });
  }

  /* ---------- start ---------- */

  renderAll();
  if (!api) { q('signin').hidden = true; return; }
  function refused(err) {
    st = null; cur = null;
    if (err.data && err.data.field === 'code') code = '';
    renderAll();
    q('code').value = code;
    q('code-msg').textContent = err.message;
  }
  function start() {
    var room = kept('cs230.join');
    if (room) {
      q('signin').hidden = true;
      return joinClass(room).catch(function (err) {
        if (err.data) { if (code) return signIn(code).catch(refused); return refused(err); }
        refused(err); q('code').value = room; q('live').hidden = false; q('enter').textContent = 'Join';      // no connection: one tap tries again
      });
    }
    if (code) { q('signin').hidden = true; return signIn(code).catch(refused); }
    G.call(api, '/course/live?course=cs230').then(function (d) {
      if (!d.live || st) return;
      root.classList.add('is-live'); q('signin').scrollIntoView({ block: 'center' }); q('live').hidden = false; q('enter').textContent = 'Join'; q('code').focus({ preventScroll: true }); load3d().catch(function () {});
    }, function () { /* the page works without it */ });
  }
  fromHash();
  window.addEventListener('hashchange', function () { if (fromHash()) location.reload(); });
  start();
}());
