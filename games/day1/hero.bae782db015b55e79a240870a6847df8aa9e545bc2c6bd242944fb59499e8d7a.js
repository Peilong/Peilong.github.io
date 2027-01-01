/* The blocky heroes of the CS 230 course game: the choices a player has, the 3D model, and small portraits.
   All shapes are drawn here from plain boxes; nothing is taken from another game. Needs vendor/three-lite.js (window.THREE).
   A look is 8 digits: career, skin, hair, hair color, outfit color, hat, tool, face (checked by LOOK in day1-core.js). */
(function () {
  'use strict';
  var SKIN = ['#fbdcc4', '#f0c3a0', '#e0a87e', '#c98d62', '#a96f47', '#8a5636', '#683f28', '#472a1c'];
  var HAIR = ['#2a211e', '#5a3825', '#8d5a33', '#d9a441', '#b5432b', '#9aa3ad', '#2f7fc4', '#a2479e'];
  var CLOTH = ['#2a6fc0', '#d8413a', '#2f9c57', '#f0a321', '#7d4fc0', '#17a3a8', '#e36fa0', '#48566a'];
  var CLANS = ['#2a6fc0', '#c93d36', '#2b8a4c', '#ad6700', '#7442b8', '#0d7d83', '#b8437a', '#48566a', '#5d7a1f', '#8a4b2d', '#2f4fa8', '#8c2f5e'];     // white text is readable on all of them
  var PARTS = [
    { id: 'career', name: 'Career', options: ['Knight', 'Archer', 'Wizard', 'Healer', 'Engineer', 'Rogue'] },
    { id: 'skin', name: 'Skin', colors: SKIN, options: ['Tone 1', 'Tone 2', 'Tone 3', 'Tone 4', 'Tone 5', 'Tone 6', 'Tone 7', 'Tone 8'] },
    { id: 'hair', name: 'Hair', options: ['Short', 'Bob', 'Long', 'Curls', 'Bun', 'Spikes', 'Pigtails', 'None'] },
    { id: 'haircolor', name: 'Hair color', colors: HAIR, options: ['Black', 'Brown', 'Chestnut', 'Blond', 'Red', 'Silver', 'Blue', 'Violet'] },
    { id: 'outfit', name: 'Outfit color', colors: CLOTH, options: ['Blue', 'Red', 'Green', 'Gold', 'Purple', 'Teal', 'Pink', 'Slate'] },
    { id: 'hat', name: 'Hat', options: ['Helmet', 'Hood', 'Wizard hat', 'Headscarf', 'Goggles', 'Cap', 'Flowers', 'None'] },
    { id: 'tool', name: 'Tool', options: ['Sword', 'Bow', 'Staff', 'Lantern', 'Wrench', 'Dagger', 'Potion', 'Book'] },
    { id: 'face', name: 'Face', options: ['Smile', 'Grin', 'Brave', 'Calm', 'Glasses', 'Freckles', 'Wink', 'Wow'] }
  ];
  var SUITS = { 0: [0, 0], 1: [1, 1], 2: [2, 2], 3: [7, 3], 4: [4, 4], 5: [1, 5] };          // career -> its usual hat and tool
  function randomLook() {
    var c = Math.floor(Math.random() * 6), r = function () { return Math.floor(Math.random() * 8); };
    return '' + c + r() + r() + r() + r() + (Math.random() < .6 ? SUITS[c][0] : r()) + (Math.random() < .6 ? SUITS[c][1] : r()) + r();
  }
  function describe(look) { return PARTS[0].options[look[0]] + ' with ' + PARTS[5].options[look[5]].toLowerCase().replace('none', 'no hat') + ' and ' + PARTS[6].options[look[6]].toLowerCase(); }

  var T = window.THREE, mats = {}, geo = null, speckle = null, faces = {};
  function pixels(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
    var t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  // a soft block pattern that every surface shares, tinted by its color
  function pattern() {
    if (speckle) return speckle;
    var seed = 7;
    speckle = pixels(8, 8, function (g) {
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) { seed = (seed * 16807) % 2147483647; var v = 226 + (seed % 5) * 7; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, y, 1, 1); }
    });
    return speckle;
  }
  function mat(color, glow) {
    var k = color + (glow ? '*' : '');
    return mats[k] || (mats[k] = glow ? new T.MeshBasicMaterial({ color: color }) : new T.MeshLambertMaterial({ color: color, map: pattern() }));
  }
  // box(parent, color, width, height, depth, center x, bottom y, center z)
  function box(g, color, w, h, d, x, y, z, glow) {
    geo = geo || new T.BoxGeometry(1, 1, 1);
    var m = new T.Mesh(geo, mat(color, glow));
    m.scale.set(w, h, d); m.position.set(x || 0, (y || 0) + h / 2, z || 0); m.castShadow = true;
    g.add(m);
    return m;
  }
  function group(parent, x, y, z) { var g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
  function shade(hex, f) { var c = new T.Color(hex); c.multiplyScalar(f); return '#' + c.getHexString(); }

  function face(kind) {
    return faces[kind] || (faces[kind] = new T.MeshBasicMaterial({ transparent: true, map: pixels(24, 20, function (g) {
      var k = '#2b1f1c', p = function (c, x, y, w, h) { g.fillStyle = c; g.fillRect(x, y, w, h); };
      var eye = function (x, out) { p('#fff', x - 1, 6, 6, 6); p(k, x + (out ? 1 : 0), 7, 4, 5); p('#fff', x + (out ? 3 : 1), 8, 1, 1); };
      if (kind === 8) { [3, 15].forEach(function (x) { p(k, x, 9, 2, 2); p(k, x + 2, 7, 2, 2); p(k, x + 4, 9, 2, 2); }); p('#8c2f2d', 7, 13, 10, 6); p('#fff', 8, 13, 8, 2); p('#e0776f', 9, 17, 6, 2); return; }   // laughing
      if (kind === 3) { p('#fff', 3, 8, 6, 1); p(k, 3, 9, 6, 2); p('#fff', 15, 8, 6, 1); p(k, 15, 9, 6, 2); } else { eye(4, true); if (kind === 6) { p('#fff', 15, 8, 6, 1); p(k, 15, 9, 6, 2); } else eye(16); }
      if (kind === 2) { p(k, 3, 4, 6, 2); p(k, 15, 4, 6, 2); }
      if (kind === 0 || kind === 4 || kind === 5 || kind === 6) { p('#a8443c', 9, 15, 6, 2); p('#a8443c', 8, 14, 1, 1); p('#a8443c', 15, 14, 1, 1); }
      if (kind === 1) { p('#8c2f2d', 8, 14, 8, 4); p('#fff', 9, 14, 6, 1); }
      if (kind === 2 || kind === 3) p('#a8443c', 9, 15, 6, 1);
      if (kind === 7) p('#8c2f2d', 10, 14, 4, 4);
      if (kind === 4) { g.strokeStyle = '#22313f'; g.lineWidth = 1; g.strokeRect(2.5, 5.5, 7, 7); g.strokeRect(14.5, 5.5, 7, 7); p('#22313f', 10, 8, 4, 1); }
      if (kind === 5) [[3, 13], [6, 14], [18, 14], [21, 13], [5, 12], [19, 12]].forEach(function (a) { p('rgba(120,60,30,.65)', a[0], a[1], 1, 1); });
    }) }));
  }

  // One hero, about 26 units tall, standing on y = 0 and facing +z. userData holds the parts that move.
  function build(look, extra) {
    var n = look.split('').map(Number), skin = SKIN[n[1]], hair = HAIR[n[3]], cloth = CLOTH[n[4]], dark = shade(cloth, .55), root = new T.Group(), body = group(root, 0, 0, 0);
    var steel = '#c3ccd6', wood = '#8a5a34', gold = '#f3b92f', pants = ['#4b5563', '#6b4c33', dark, '#e9e4d8', '#3c5a86', '#2d2f3a'][n[0]];
    // legs
    var legs = [-1, 1].map(function (s) { var l = group(body, 2.3 * s, 6, 0); box(l, pants, 4.2, 6, 4.6, 0, -6, 0); box(l, n[0] === 0 ? steel : '#3b2b22', 4.6, 2, 5.6, 0, -6, .5); return l; });
    // body by career
    box(body, n[0] === 3 ? '#f4efe3' : cloth, 9, 8, 6, 0, 6, 0);
    if (n[0] === 0) { box(body, steel, 9.6, 5, 6.8, 0, 9, 0); box(body, cloth, 3, 5.4, 7.2, 0, 8.8, 0); box(body, '#5b3d27', 9.4, 1.2, 6.5, 0, 6.8, 0); }
    if (n[0] === 1) { box(body, '#7a5333', 9.4, 4, 6.4, 0, 6.6, 0); box(body, gold, 1.8, 1.8, 6.8, 0, 8, 0); var qv = group(body, 2, 9, -4.4); qv.rotation.z = -.35; box(qv, wood, 3, 7, 2.6, 0, -2, 0); [-.8, .3, 1].forEach(function (x) { box(qv, '#f5f5f0', .7, 2.4, .7, x, 5, 0); }); }
    if (n[0] === 2) { box(body, cloth, 10.4, 5, 7.4, 0, 2.2, 0); box(body, gold, 10.8, 1, 7.8, 0, 2, 0); box(body, gold, 9.4, 1.2, 6.4, 0, 7, 0); }
    if (n[0] === 3) { box(body, '#f4efe3', 10, 4, 7, 0, 3, 0); box(body, cloth, 10.4, 1.2, 7.4, 0, 2.8, 0); box(body, cloth, 2.4, 8.2, 6.6, -2.4, 6, 0); [[-1, 2], [0, 3], [1, 2]].forEach(function (p) { box(body, '#e0555f', 1.1, p[1] - .4, .6, 2 + p[0] * 1.1, 10 - (p[0] ? 0 : 1), 3.1); }); }
    if (n[0] === 4) { box(body, '#3c5a86', 9.4, 5, 6.4, 0, 6, 0); [-1, 1].forEach(function (s) { box(body, '#3c5a86', 1.6, 3.4, 6.6, 3 * s, 10.8, 0); box(body, gold, 1, 1, .5, 3 * s, 10.4, 3.4); }); box(body, '#2f4a70', 4, 2.4, .6, 0, 7.6, 3.3); }
    if (n[0] === 5) { box(body, '#2d2f3a', 9.4, 5, 6.4, 0, 6, 0); box(body, cloth, 10, 2.2, 7.2, 0, 12.4, 0); var tail = group(body, 3, 13, -3.6); box(tail, cloth, 2.4, 7, .8, 0, -6, 0); tail.rotation.x = .25; }
    // arms
    var sleeve = n[0] === 3 ? '#f4efe3' : n[0] === 0 ? steel : cloth, arms = [-1, 1].map(function (s) {
      var a = group(body, 6.4 * s, 13, 0); box(a, sleeve, 3.6, 5, 4.2, 0, -4.6, 0); box(a, n[0] === 4 ? '#8a5a34' : skin, 3.4, 3.2, 4, 0, -7.6, 0);
      if (n[0] === 0) box(a, steel, 4.6, 2.4, 5.2, .3 * s, -1.2, 0);
      return a;
    });
    // head
    var head = group(body, 0, 14, 0); box(head, skin, 12, 10, 10, 0, 0, 0);
    var f = new T.Mesh(new T.PlaneGeometry(12, 10), face(n[7])); f.position.set(0, 5, 5.06); head.add(f);
    var hat = n[5], cover = hat === 1 || hat === 3 || hat === 0;
    if (n[2] !== 7) {
      if (!cover) { box(head, hair, 12.8, 3, 10.8, 0, 8.2, -.3); box(head, hair, 12.8, 5, 2.4, 0, 4, -4.4); }
      if (hat !== 3 && hat !== 1) [-1, 1].forEach(function (s) { box(head, hair, 1, n[2] === 0 || n[2] === 5 ? 3 : 5.4, 7, 6.1 * s, n[2] === 0 || n[2] === 5 ? 6 : 3.4, -1.4); });
      if (hat !== 3 && hat !== 1) {
        if (n[2] === 1) { box(head, hair, 13.2, 7.6, 3, 0, .8, -4.4); [-1, 1].forEach(function (s) { box(head, hair, 1.4, 7, 6, 6.3 * s, 1, -2); }); }
        if (n[2] === 2) { box(head, hair, 12.6, 13, 2.6, 0, -5, -5); }
        if (n[2] === 6) [-1, 1].forEach(function (s) { box(head, hair, 2.8, 8, 3, 7.6 * s, -3, -1.6); box(head, cloth, 3.2, 1.2, 3.4, 7.6 * s, 4.4, -1.6); });
      }
      if (hat > 3 || hat === 7) {
        if (n[2] === 3) { [[-4.4, 0], [0, 1], [4.4, 0]].forEach(function (p) { box(head, hair, 4.6, 3.4, 5, p[0], 10 + p[1], -2); box(head, hair, 4.6, 2.8, 4.6, p[0], 9.8 + p[1], 2); }); box(head, hair, 14.6, 6, 7, 0, 4.4, -2.6); }
        if (n[2] === 4 && hat !== 5) box(head, hair, 5, 4.4, 5, 0, 11, -2);
        if (n[2] === 5) [-4, 0, 4].forEach(function (x, i) { var s = box(head, hair, 3, 4, 3, x, 10.4 + (i === 1 ? .8 : 0), 0); s.rotation.y = .7; box(head, hair, 3, 3, 3, x, 10, -3.4).rotation.y = .7; });
      }
      if (!cover) box(head, hair, 12.4, 1.6, 1, 0, 8.2, 5);                                   // fringe
    }
    if (hat === 0) { box(head, steel, 13, 4.4, 11.4, 0, 7.2, -.2); box(head, steel, 1.4, 5, 8, 6.4, 3.4, -1.6); box(head, steel, 1.4, 5, 8, -6.4, 3.4, -1.6); box(head, steel, 12.8, 7, 1.4, 0, 2, -5.3); box(head, cloth, 2.2, 3.4, 9, 0, 11.4, -.6); }
    if (hat === 1) { box(head, dark, 13.4, 3.4, 11.8, 0, 8.4, -.4); box(head, dark, 1.6, 10, 10.4, 6.6, -.4, -.9); box(head, dark, 1.6, 10, 10.4, -6.6, -.4, -.9); box(head, dark, 13.4, 11, 1.6, 0, -.6, -5.6); box(head, dark, 5, 2, 5, 0, 11.4, -2.4); }
    if (hat === 2) { box(head, cloth, 17, 1.4, 15, 0, 8.8, 0); box(head, gold, 11.4, 1.4, 9.6, 0, 10, 0); box(head, cloth, 11, 3.4, 9.2, 0, 10.4, 0); box(head, cloth, 8, 3.6, 7, .4, 13.6, -.4); box(head, cloth, 5, 3.4, 4.4, 1.2, 17, -.8); box(head, cloth, 2.6, 2.6, 2.6, 2.4, 20, -1.2); }
    if (hat === 3) { box(head, cloth, 13.2, 3, 11.4, 0, 8, -.2); box(head, cloth, 1.4, 10.6, 11, 6.5, -1.4, -.4); box(head, cloth, 1.4, 10.6, 11, -6.5, -1.4, -.4); box(head, cloth, 13.2, 11.6, 1.4, 0, -1.6, -5.4); box(head, cloth, 12.4, 2.2, 9.4, 0, -2.2, .8); }
    if (hat === 4) { box(head, '#5b3d27', 13.4, 2, 11, 0, 7.4, 0); [-1, 1].forEach(function (s) { box(head, gold, 5, 3.6, 1.6, 3 * s, 6.8, 5.6); box(head, '#8fe0ff', 3.2, 2, .6, 3 * s, 7.6, 6.4, true); }); }
    if (hat === 5) { box(head, cloth, 12.8, 3.6, 10.8, 0, 8.4, -.2); box(head, dark, 10, 1.2, 5, 0, 8.4, 7); }
    if (hat === 6) { box(head, '#3f8f4f', 13.2, 1.4, 11.2, 0, 9.2, 0); ['#f06292', '#fff', '#f3b92f', '#fff', '#f06292'].forEach(function (c, i) { box(head, c, 2.2, 2.2, 1.6, -5 + i * 2.5, 9, 5.6); }); [-1, 1].forEach(function (s) { box(head, '#f3b92f', 1.6, 2.2, 2.2, 6.6 * s, 9, 1); }); }
    // tool in the right hand (the viewer's left)
    var t = group(arms[0], 0, -6.4, 1.4), k = n[6];
    if (k === 0) { box(t, wood, 1.4, 3.4, 1.4, 0, -1.6, 0); box(t, gold, 5, 1.2, 1.8, 0, 1.6, 0); box(t, '#e4ebf2', 2.2, 11, .9, 0, 2.8, 0); box(t, '#e4ebf2', 1.1, 1.4, .9, 0, 13.8, 0); t.rotation.x = 1.1; }
    if (k === 1) { box(t, wood, 1.3, 6, 1.5, 0, -3, 1.4); box(t, wood, 1.3, 4, 1.4, 0, 2.6, .5); box(t, wood, 1.3, 4, 1.4, 0, -6.6, .5); box(t, '#f0eadb', .4, 12, .4, 0, -6, -.6); }
    if (k === 2) { box(t, wood, 1.4, 18, 1.4, 0, -7, 0); box(t, gold, 3, 1.2, 3, 0, 10.6, 0); box(t, '#8fe0ff', 3, 3, 3, 0, 12, 0, true).rotation.y = .78; }
    if (k === 3) { box(t, '#48566a', .6, 3, .6, 0, -3, 1); box(t, '#48566a', 3.8, 1, 3.8, 0, -4, 1); box(t, '#ffd45e', 2.8, 3.2, 2.8, 0, -7.2, 1, true); box(t, '#48566a', 3.8, 1, 3.8, 0, -8.2, 1); }
    if (k === 4) { box(t, steel, 1.6, 9, 1.4, 0, -1.4, 0); box(t, steel, 4.8, 1.8, 1.5, 0, 7.6, 0); [-1, 1].forEach(function (s) { box(t, steel, 1.5, 2.6, 1.5, 1.6 * s, 9.2, 0); }); t.rotation.x = 1; }
    if (k === 5) { box(t, '#2d2f3a', 1.3, 3, 1.3, 0, -1.4, 0); box(t, steel, 3.4, .9, 1.4, 0, 1.5, 0); box(t, '#e4ebf2', 1.7, 6, .8, 0, 2.4, 0); t.rotation.x = 1.2; }
    if (k === 6) { box(t, '#cfe9f5', 3.6, 3.4, 3.6, 0, -1.6, 1.4); box(t, '#e0559a', 3.9, 2, 3.9, 0, -1.8, 1.4); box(t, '#cfe9f5', 1.7, 1.8, 1.7, 0, 1.8, 1.4); box(t, wood, 1.4, 1, 1.4, 0, 3.6, 1.4); }
    if (k === 7) { box(t, '#a33b32', 1.4, 7, 5.2, -.4, -3, 2.4); box(t, '#f5efdf', 1, 6.2, 4.6, .3, -2.6, 2.5); box(t, '#a33b32', .5, 7, 5.2, 1, -3, 2.4); box(t, gold, .3, 2, 2, -1.2, -.6, 2.4); }
    if (extra && extra.crown) { var cy = hat === 2 ? 22.4 : hat === 0 ? 11.8 : hat === 7 && n[2] === 7 ? 9.8 : hat === 1 ? 11.6 : 11.4; box(head, gold, 9, 2, 8, 0, cy, 0); [-3.8, 0, 3.8].forEach(function (x) { box(head, gold, 1.6, 2.4, 1.6, x, cy + 2, 3.2); box(head, gold, 1.6, 2.4, 1.6, x, cy + 2, -3.2); }); box(head, '#e0443c', 1.6, 1.4, .5, 0, cy + .4, 4.1, true); }
    root.userData = { body: body, legs: legs, arms: arms, head: head, tool: t, face: f, plain: f.material, beat: Math.random() * 6 };
    return root;
  }
  // idle breathing; mood: 'walk', 'cheer' or 'swing'
  function animate(h, time, mood) {
    var u = h.userData, t = time * 2.4 + u.beat, s = Math.sin(t);
    u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); u.body.scale.set(1, 1, 1); u.head.rotation.set(0, 0, 0); u.face.material = u.plain; u.arms[0].rotation.set(0, 0, 0); u.arms[1].rotation.set(0, 0, 0); u.legs[0].rotation.x = u.legs[1].rotation.x = 0;
    u.head.rotation.z = Math.sin(t * .5) * .03; u.head.position.y = 14 + s * .18;
    u.arms[0].rotation.x = s * .06 - .1; u.arms[1].rotation.x = -s * .06;
    if (mood === 'walk') { var w = Math.sin(time * 11 + u.beat) * .7; u.legs[0].rotation.x = w; u.legs[1].rotation.x = -w; u.arms[0].rotation.x = -w * .7; u.arms[1].rotation.x = w * .7; }
    if (mood === 'cheer') { var c = Math.abs(Math.sin(time * 6 + u.beat)); u.body.position.y = c * 5; u.arms[0].rotation.x = -2.7; u.arms[1].rotation.x = -2.7; }
    if (mood === 'swing') { u.arms[0].rotation.x = -1.6 + Math.sin(time * 14 + u.beat) * 1.1; }
  }
  /* what a tap in the lobby does, in this order; the phone and the projector play the same moves. A hero's nth tap is move (n - 1) % 5. */
  var MOVES = [{ say: 'Jump!', time: .95 }, { say: 'Strike!', time: .85 }, { say: 'Spin!', time: 1.1 }, { say: 'Ha ha ha!', time: 1.7 }, { say: 'Hello!', time: 1.6 }];
  function smooth(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function pose(h, kind, p) {                                                             // call after animate(); p runs from 0 to 1
    var u = h.userData, b = u.body, tool = u.arms[0], free = u.arms[1], on = smooth(0, .14, p) * (1 - smooth(.86, 1, p)), w;
    if (kind === 0) {                                                                     // jump: crouch, fly, land
      var air = Math.max(0, Math.min(1, (p - .2) / .58)), up = 4 * air * (1 - air), squash = Math.max(smooth(0, .12, p) * (1 - smooth(.16, .24, p)), smooth(.76, .82, p) * (1 - smooth(.86, 1, p)));
      b.position.y = up * 9; b.scale.set(1 + squash * .1, 1 - squash * .2, 1 + squash * .1);
      tool.rotation.x = -up * 2.5 + squash * .6; free.rotation.x = -up * 2.5 + squash * .6; tool.rotation.z = -up * .75; free.rotation.z = up * .75; u.legs[0].rotation.x = -up * .9; u.legs[1].rotation.x = up * .7;
    }
    if (kind === 1) {                                                                     // strike: raise the tool, then bring it down with a step forward
      var raise = smooth(0, .34, p), hit = smooth(.38, .54, p), back = smooth(.74, 1, p);
      tool.rotation.x += (-2.9 * raise + 2.5 * hit) * (1 - back); tool.rotation.z = -.25 * raise * (1 - hit); free.rotation.x = (.5 * raise - 1 * hit) * (1 - back);
      b.rotation.y = (-.5 * raise + 1 * hit) * (1 - back); b.rotation.x = (-.16 * raise + .46 * hit) * (1 - back); b.position.z = (-1.5 * raise + 5.5 * hit) * (1 - back); u.legs[0].rotation.x = -.7 * hit * (1 - back); u.legs[1].rotation.x = .5 * hit * (1 - back);
    }
    if (kind === 2) {                                                                     // spin: twice around, arms out
      w = smooth(.06, .94, p); b.rotation.y = w * 4 * Math.PI; b.position.y = Math.sin(Math.PI * w) * 2.4; tool.rotation.z = -1.35 * on; free.rotation.z = 1.35 * on; u.legs[1].rotation.x = .5 * on;
    }
    if (kind === 3) {                                                                     // laugh: hold the belly, shake the tool, bounce
      w = Math.abs(Math.sin(p * Math.PI * 6)); u.face.material = face(8); b.position.y = w * 1.5 * on; b.rotation.x = -.2 * on; u.head.rotation.x = (-.22 - w * .12) * on; u.head.rotation.z = Math.sin(p * Math.PI * 6) * .14 * on;
      tool.rotation.x = (-.5 - w * .3) * on; tool.rotation.z = -.75 * on; free.rotation.x = -.95 * on; free.rotation.z = -.65 * on;
    }
    if (kind === 4) {                                                                     // wave with the free hand
      w = Math.sin(p * Math.PI * 8); free.rotation.x = 0; free.rotation.z = (2.35 + w * .38) * on; b.rotation.z = -.07 * on; u.head.rotation.z = (.12 + w * .03) * on; b.position.y = Math.abs(w) * .5 * on;
    }
  }
  // Plays moves one after another. A waiting move makes the current one hurry, so quick taps never pile up.
  function mover() {
    var list = [], t = 0;
    return {
      add: function (kind, most) { list.push(kind); while (list.length > most) { list.splice(1, 1); } },
      count: function () { return list.length; },
      clear: function () { list = []; t = 0; },
      run: function (h, dt) {
        if (!list.length) return;
        t += dt * (list.length > 1 ? 1.7 : 1) / MOVES[list[0]].time;
        if (t >= 1) { list.shift(); t = 0; if (!list.length) return; }
        pose(h, list[0], t);
      }
    };
  }
  function lights(scene, strong) {
    scene.add(new T.HemisphereLight('#dff1ff', '#7f8a5c', 2.1));
    var sun = new T.DirectionalLight('#fff3d6', strong || 2.3); sun.position.set(-14, 26, 20); scene.add(sun);
    return sun;
  }

  /* portraits: one hidden drawing surface makes a picture per look, kept for reuse */
  var shop = null, pics = {};
  function portrait(look, extra) {
    var k = look + (extra && extra.crown ? 'c' : '');
    if (pics[k] !== undefined) return pics[k];
    try {
      if (!shop) {
        var r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(192, 192, false);
        var cam = new T.PerspectiveCamera(24, 1, 1, 300); cam.position.set(13, 27, 62); cam.lookAt(0, 17.4, 0);
        shop = { r: r, cam: cam };
      }
      var sc = new T.Scene(); lights(sc); var h = build(look, extra); h.position.y = extra && extra.crown ? -2 : 0; if (look[5] === '2') h.scale.setScalar(extra && extra.crown ? .74 : .84); sc.add(h); shop.r.render(sc, shop.cam);
      pics[k] = shop.r.domElement.toDataURL('image/png');
    } catch (e) { pics[k] = ''; }                                                             // no 3D on this device: the page shows a letter instead
    return pics[k];
  }

  window.Hero = { PARTS: PARTS, SUITS: SUITS, CLANS: CLANS, build: build, animate: animate, MOVES: MOVES, pose: pose, mover: mover, lights: lights, portrait: portrait, random: randomLook, describe: describe,
                  box: box, mat: mat, group: group, pattern: pattern, pixels: pixels };
}());
