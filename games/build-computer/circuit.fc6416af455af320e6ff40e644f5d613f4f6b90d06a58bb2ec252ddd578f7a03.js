/* Draws a circuit so it can be read by eye: signals run left to right (top to bottom on phones), and a wire that skips
   past a column of gates gets its own lane there, so no wire ever runs behind a gate. window.CircuitDrawing.draw(). */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', VARS = 'abc';
  var COL = 150, GATE_LANE = 88, GATE_LANE_DOWN = 116,   // top to bottom, the gate's number sits beside it
       WIRE_LANE = 44, START = 46;
  var SHAPES = {
    AND: 'M-34 -27H6A27 27 0 0 1 6 27H-34Z',
    OR: 'M-34 -27Q-20 0 -34 27Q8 27 33 0Q8 -27 -34 -27Z',
    XOR: 'M-29 -27Q-15 0 -29 27Q12 27 33 0Q12 -27 -29 -27Z',
    NOT: 'M-34 -24L22 0L-34 24Z',
    '?': 'M-22 -27H21A12 12 0 0 1 33 -15V15A12 12 0 0 1 21 27H-22A12 12 0 0 1 -34 15V-15A12 12 0 0 1 -22 -27Z'
  };
  SHAPES.NAND = SHAPES.AND; SHAPES.NOR = SHAPES.OR;
  var BUBBLE = { NAND: 39, NOR: 39, NOT: 28 };

  function el(tag, attrs, parent, text) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }

  // Columns of lanes. Each item is { s: source, gate: bool }; a source needed further right passes through as a wire lane.
  function lanes(c, across) {
    var n = c.inputs, depth = [], last = n + c.gates.length - 1, until = [], i;
    for (i = 0; i < n; i++) depth.push(0);
    c.gates.forEach(function (g) { depth.push(1 + Math.max.apply(null, g.in.map(function (s) { return depth[s]; }))); });
    depth.forEach(function (d, s) { until[s] = d; });
    c.gates.forEach(function (g, k) { g.in.forEach(function (s) { until[s] = Math.max(until[s], depth[n + k] - 1); }); });
    var cols = [];
    for (var d = 0; d <= depth[last]; d++) {
      cols.push([]);
      for (var s = 0; s <= last; s++) if (depth[s] <= d && until[s] >= d) cols[d].push({ s: s, gate: depth[s] === d });
    }
    var pos = {};                                              // pos[column][source] = center across the flow
    function size(it, d) { return it.gate && d > 0 ? (across ? GATE_LANE : GATE_LANE_DOWN) : it.gate ? 64 : WIRE_LANE; }
    function place(d) {
      var at = 0; pos[d] = {};
      cols[d].forEach(function (it) { var h = size(it, d); pos[d][it.s] = at + h / 2; at += h; });
      cols[d].forEach(function (it) { pos[d][it.s] -= at / 2; });
      return at;
    }
    function want(it, d) {
      if (!it.gate) return pos[d - 1][it.s];
      var ins = c.gates[it.s - n].in;
      return ins.reduce(function (a, s) { return a + pos[d - 1][s]; }, 0) / ins.length;
    }
    var most = place(0);
    for (d = 1; d < cols.length; d++) {
      cols[d].forEach(function (it) { it.want = want(it, d); });
      cols[d].sort(function (a, b) { return a.want - b.want; });
      most = Math.max(most, place(d));
    }
    return { depth: depth, cols: cols, pos: pos, most: most, last: last };
  }

  function draw(svg, c, across) {
    var L = lanes(c, across), n = c.inputs, flow = START + (L.cols.length - 1) * COL + 118, cross = L.most + 30, mid = cross / 2;
    function P(u, v) { return across ? [u, v + mid] : [v + mid, u]; }
    svg.textContent = '';
    svg.setAttribute('viewBox', '0 0 ' + (across ? flow + ' ' + cross : cross + ' ' + flow));
    svg.style.maxWidth = (across ? flow : cross) * 1.05 + 'px';
    var wires = el('g', { class: 'bc-wires' }, svg), parts = el('g', {}, svg);
    function U(d) { return START + d * COL; }
    function outU(s) { return s < n ? START + 17 : U(L.depth[s]) + (BUBBLE[c.gates[s - n].type] ? BUBBLE[c.gates[s - n].type] + 5 : 33); }
    function curve(u1, v1, u2, v2) {
      var m = (u1 + u2) / 2, a = P(u1, v1), b = P(m, v1), d = P(m, v2), e = P(u2, v2);
      return 'M' + a + 'C' + b + ' ' + d + ' ' + e;
    }
    c.gates.forEach(function (g, i) {
      var d = L.depth[n + i], v = L.pos[d][n + i];
      // the input that comes from higher up enters on the upper pin, so the two wires do not cross
      var order = g.in.slice().sort(function (a, b) { return L.pos[d - 1][a] - L.pos[d - 1][b]; });
      order.forEach(function (s, k) {
        var dv = order.length === 1 ? 0 : k ? 13 : -13, u = outU(s), at = L.pos[L.depth[s]][s], path = '';
        for (var q = L.depth[s] + 1; q < d; q++) {
          path += curve(u, at, U(q) - 40, L.pos[q][s]) + 'L' + P(U(q) + 40, L.pos[q][s]);
          u = U(q) + 40; at = L.pos[q][s];
        }
        path += curve(u, at, U(d) - 40, v + dv) + 'L' + P(U(d) - 26, v + dv);
        el('path', { d: path }, wires);
      });
    });
    var endU = U(L.depth[L.last]), endV = L.pos[L.depth[L.last]][L.last];
    el('path', { d: 'M' + P(outU(L.last), endV) + 'L' + P(endU + 66, endV) }, wires);
    var o = P(endU + 92, endV);
    el('text', { x: o[0], y: o[1], class: 'bc-out' }, parts, 'out');
    for (var s = 0; s < n; s++) {
      var p = P(START, L.pos[0][s]);
      el('circle', { cx: p[0], cy: p[1], r: 17, class: 'bc-in' }, parts);
      el('text', { x: p[0], y: p[1], class: 'bc-in-text' }, parts, VARS[s]);
    }
    c.gates.forEach(function (g, i) {
      var p = P(U(L.depth[n + i]), L.pos[L.depth[n + i]][n + i]);
      var grp = el('g', { class: 'bc-gate' + (g.open ? ' is-open' : ''), transform: 'translate(' + p + ')' }, parts);
      var shape = el('g', across ? {} : { transform: 'matrix(0 1 1 0 0 0)' }, grp);
      el('path', { d: SHAPES[g.type] }, shape);
      if (g.type === 'XOR') el('path', { d: 'M-38 -27Q-24 0 -38 27', class: 'bc-arc' }, shape);
      if (BUBBLE[g.type]) el('circle', { cx: BUBBLE[g.type], cy: 0, r: 5.5 }, shape);
      var shift = g.type === 'NOT' ? (across ? -12 : -19) : g.type === '?' ? 0 : -3;
      el('text', { x: across ? shift : 0, y: across ? 0 : shift, class: 'bc-gate-text' }, grp, g.type);
      el('text', across ? { x: -2, y: -35, class: 'bc-gate-no' } : { x: 33, y: 4, class: 'bc-gate-no is-side' }, grp, 'Gate ' + (i + 1));
    });
  }

  // The same circuit as sentences, for screen readers and for anyone who prefers to read it.
  function words(c) {
    var name = function (s) { return s < c.inputs ? VARS[s] : 'gate ' + (s - c.inputs + 1); };
    return c.gates.map(function (g, i) {
      return 'Gate ' + (i + 1) + ' is ' + (g.type === '?' ? 'a missing gate on ' : g.type + ' of ') + g.in.map(name).join(' and ') +
             (i === c.gates.length - 1 ? '. Its output is out.' : '.');
    });
  }
  window.CircuitDrawing = { draw: draw, words: words };
}());
