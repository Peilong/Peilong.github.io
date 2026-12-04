// CS 230 Project Tracker: shows the current project around today, filters by clan and links each clan's calendar. Dates come from the page itself.
(function () {
  'use strict';
  var root = document.getElementById('project-tracker');
  if (!root) return;
  var data = JSON.parse(root.querySelector('[data-json]').textContent);
  var clock = root.dataset.clock, place = root.dataset.place;
  var $ = function (s, el) { return (el || root).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || root).querySelectorAll(s)); };

  // Campus date, wherever the reader is. Add ?on=2027-02-10 to the address to preview another day.
  var asked = /[?&]on=(\d{4}-\d{2}-\d{2})(&|$)/.exec(location.search);
  var campusDate = function () {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  };
  var opened = campusDate();
  var today = asked ? asked[1] : opened;
  // A tab left open past midnight moves to the new day.
  if (!asked) setInterval(function () { if (campusDate() !== opened) location.reload(); }, 60000);

  var ms = function (d) { return Date.parse(d + 'T00:00:00Z'); };
  var days = function (d) { return Math.round((ms(d) - ms(today)) / 864e5); };
  var show = function (d, opts) { return new Date(ms(d)).toLocaleDateString('en-US', Object.assign({ timeZone: 'UTC' }, opts)); };
  var long = function (d) { return show(d, { weekday: 'short', month: 'short', day: 'numeric' }); };
  var short = function (d) { return show(d, { month: 'short', day: 'numeric' }); };
  var evening = { huddle: 1, visit: 1, retake: 1 };
  var away = function (e) {
    var n = days(e.date);
    if (n === 0) return evening[e.kind] ? 'Tonight' : 'Today';
    if (n === 1) return 'Tomorrow';
    return n < 21 ? 'In ' + n + ' days' : 'In ' + Math.round(n / 7) + ' weeks';
  };

  var clanBox = $('#pt-clan'), leaderBox = $('#pt-leader'), projectBox = $('#pt-project'), todayButton = $('[data-today]');
  var remember = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private browsing */ } };
  var recall = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  clanBox.value = recall('cs230-clan');
  if (clanBox.selectedIndex < 0) clanBox.value = '';
  leaderBox.checked = recall('cs230-leader') === '1';

  var words = {
    out: function (e) { return ['Project ' + e.n + ' comes out', '']; },
    huddle: function (e) { return ['Project ' + e.n + ' Leader Huddle', 'Leaders only, 20 minutes']; },
    due: function (e) { return ['Project ' + e.n + ' is due', '']; },
    visit: function (e, clan) { return ['Project ' + e.n + ' clan visit', (clan ? 'Your whole clan comes' : 'Clans ' + e.clans.join(' and ')) + ', about 45 minutes']; },
    retake: function (e) { return ['Project ' + e.n + ' retake night', 'Only if your leader booked you']; },
    'class': function (e) { return ['Project ' + e.n + ' Bug Hunt in class', 'The retake is at the end of the same class']; }
  };
  var add = function (parent, tag, cls, text) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  };

  function drawNext(clan, leader) {
    var list = $('[data-next]');
    list.textContent = '';
    var coming = data.events.filter(function (e) {
      if (e.date < today) return false;
      if (clan && e.clans.length && e.clans.indexOf(clan) < 0) return false;
      return !(clan && e.kind === 'huddle' && !leader);
    }).slice(0, 3);
    if (!coming.length) { add(list, 'li', 'pt-empty', 'All five projects are finished.'); return; }
    coming.forEach(function (e) {
      var li = document.createElement('li'), w = words[e.kind](e, clan), n = days(e.date);
      add(li, 'time', '', long(e.date)).dateTime = e.date;
      add(li, 'b', '', w[0]);
      add(li, 'span', 'pt-when' + (n < 2 ? ' pt-soon' : ''), away(e));
      var note = evening[e.kind] ? [clock + (place ? ', ' + place : '') + '.', w[1] + '.'].join(' ') : (w[1] ? w[1] + '.' : '');
      if (note) add(li, 'span', 'pt-note', note);
      list.appendChild(li);
    });
  }

  // The timeline. A project stays the current one until the clan's visit night is over, then the next one takes its place.
  var projects = $$('[data-project]').map(function (el) {
    return { el: el, id: el.dataset.project, out: el.dataset.out, due: el.dataset.due, scroller: $('.pt-scroller', el), items: $$('.pt-events li', el) };
  });
  var picked = '', shown = null, current = null;
  var mine = function (li, clan) { return !clan || !li.dataset.clans || li.dataset.clans.split(',').indexOf(String(clan)) >= 0; };

  function status(p, clan) {
    var n = days(p.due);
    if (today < p.out) return 'Starts ' + long(p.out);
    if (n > 1) return 'Due ' + long(p.due) + ', in ' + n + ' days';
    if (n === 1) return 'Due tomorrow';
    if (n === 0) return 'Due today';
    var next = p.items.filter(function (li) { return !li.hidden && li.dataset.date >= today; })[0];
    if (!next) return 'Finished';
    var d = next.dataset.date;
    return (next.dataset.kind === 'retake' ? 'Retake night' : clan ? 'Your clan visit' : 'Clan visits') + (d === today ? ' tonight' : ' ' + long(d));
  }

  function drawTimeline(clan) {
    current = null;
    projects.forEach(function (p) {
      var last = '', visited = p.due;
      p.items.forEach(function (li) {
        var d = li.dataset.date, kind = li.dataset.kind;
        li.hidden = !mine(li, clan);
        if (li.hidden) return;
        last = d > last ? d : last;
        if (kind === 'visit') {
          visited = d;
          $('[data-who]', li).textContent = clan ? 'Clan' : 'Clans ' + li.dataset.clans.split(',').join(', ');
        }
        li.classList.toggle('is-done', d < today);
        li.classList.toggle('is-today', d === today);
      });
      p.last = last;
      if (!current && visited >= today) current = p;
      var part = days(p.out) / (days(p.out) - days(p.due) - 1);   // filled up to this morning
      $('.pt-fill', p.el).style.width = Math.max(0, Math.min(1, part)) * 100 + '%';
    });
    current = current || projects[projects.length - 1];
    shown = projects.filter(function (p) { return p.id === picked; })[0] || current;
    projects.forEach(function (p, i) {
      p.el.hidden = p !== shown;
      var o = projectBox.options[i];
      o.textContent = o.textContent.replace(/ \(.*$/, '') + (today < p.out ? ' (starts ' + short(p.out) + ')' : p.last < today ? ' (finished)' : ' (open now)');
    });
    projectBox.value = shown.id;
    $('[data-status]').textContent = status(shown, clan);
    todayButton.hidden = !$('.pt-day.is-today', current.el);
    center(false);
  }

  // Puts today in the middle. A project that is over, or hasn't started, opens on its first day instead.
  function center(smooth) {
    var s = shown.scroller, day = $('.pt-day.is-today', shown.el), x;
    if (day && (shown === current || (shown.out <= today && today <= shown.last))) x = day.offsetLeft + day.offsetWidth / 2 - s.clientWidth / 2;
    else { day = $('[data-day="' + shown.out + '"]', shown.el); x = day.offsetLeft - day.offsetWidth; }
    go(x, smooth);
  }
  function go(x, smooth) {
    var s = shown.scroller;
    if (smooth && s.scrollTo && !matchMedia('(prefers-reduced-motion: reduce)').matches) s.scrollTo({ left: x, behavior: 'smooth' });
    else s.scrollLeft = x;
    ends();
  }
  function ends() {
    var s = shown.scroller, max = s.scrollWidth - s.clientWidth;
    $('[data-move="-1"]').disabled = s.scrollLeft < 2;
    $('[data-move="1"]').disabled = s.scrollLeft > max - 2;
  }

  function drawCalendar(clan, leader) {
    $('[data-cal-empty]').hidden = !!clan;
    $('[data-cal]').hidden = !clan;
    if (!clan) return;
    var url = data.files['c' + clan + (leader ? 'l' : '')], webcal = url.replace(/^https?/, 'webcal');
    var name = encodeURIComponent('CS 230 Projects');
    $('[data-cal-link="outlook"]').href = 'https://outlook.office.com/calendar/0/addfromweb?url=' + encodeURIComponent(url) + '&name=' + name;
    $('[data-cal-link="google"]').href = 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(webcal);
    $('[data-cal-link="apple"]').href = webcal;
  }

  function draw() {
    var clan = +clanBox.value || 0, leader = leaderBox.checked;
    remember('cs230-clan', clanBox.value);
    remember('cs230-leader', leader ? '1' : '');
    drawNext(clan, leader);
    drawTimeline(clan);
    drawCalendar(clan, leader);
  }

  $$('[data-day="' + today + '"]').forEach(function (el) {
    el.classList.add('is-today');
    $('span', el).textContent = 'Today';
  });
  projects.forEach(function (p) { p.scroller.addEventListener('scroll', function () { if (p === shown) ends(); }, { passive: true }); });
  projectBox.addEventListener('change', function () { picked = projectBox.value; draw(); });
  todayButton.addEventListener('click', function () {
    var same = shown === current;
    picked = '';
    if (same) center(true); else draw();
  });
  $$('[data-move]').forEach(function (b) {
    b.addEventListener('click', function () { go(shown.scroller.scrollLeft + b.dataset.move * shown.scroller.clientWidth * 0.7, true); });
  });
  var width = 0;
  window.addEventListener('resize', function () {   // turning a phone keeps today in the middle
    if (shown.scroller.clientWidth !== width) { width = shown.scroller.clientWidth; center(false); }
  });

  // Coaches' table: what is past, and which evening is next
  var nights = $$('[data-night]'), next = nights.filter(function (r) { return r.dataset.night >= today; })[0];
  nights.forEach(function (r) {
    r.classList.toggle('is-past', r.dataset.night < today);
    r.classList.toggle('is-next', !!next && r.dataset.night === next.dataset.night);
  });

  if (next) {
    var cells = $$('td', next), line = $('[data-coach-next]');
    add(line, 'strong', '', (days(next.dataset.night) === 0 ? 'Tonight' : 'Next evening, ' + cells[0].textContent) + ': ');
    line.appendChild(document.createTextNode(cells[1].textContent + ' (' + cells[2].textContent.toLowerCase() + ').'));
  }

  $$('[data-needs-js]').forEach(function (el) { el.hidden = false; });
  $$('[data-no-js]').forEach(function (el) { el.hidden = true; });
  clanBox.addEventListener('change', draw);
  leaderBox.addEventListener('change', draw);
  draw();
  width = shown.scroller.clientWidth;
})();
