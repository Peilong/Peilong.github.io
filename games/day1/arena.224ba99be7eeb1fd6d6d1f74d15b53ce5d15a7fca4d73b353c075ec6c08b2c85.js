/* The blocky battle arena on the projector: a river, two bridges, four towers, the class's heroes and the Glitch Golem.
   Built from boxes with hero.js. window.Arena(canvas) -> { players, mode, attack, moves, labels } */
(function () {
  'use strict';
  var T = window.THREE, H = window.Hero, S = .062;                                     // S = size of one hero unit in the world
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.Arena = function (canvas) {
    var r = new T.WebGLRenderer({ canvas: canvas, antialias: true }); r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;
    var scene = new T.Scene(); scene.background = new T.Color('#9bd7f5'); scene.fog = new T.Fog('#9bd7f5', 34, 62);
    var sun = H.lights(scene, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    var sc = sun.shadow.camera; sc.left = -18; sc.right = 18; sc.top = 14; sc.bottom = -14; sc.far = 80; sun.shadow.bias = -.0012;
    var cam = new T.PerspectiveCamera(30, 16 / 9, .5, 90), eye = new T.Vector3(0, 13, 21), look = new T.Vector3(0, .4, -.4), eyeTo = eye.clone(), lookTo = look.clone(), side = 0, sideTo = 0;

    /* ground: one instanced box per color */
    var cubes = {}, dummy = new T.Object3D();
    function cube(c, x, y, z, w, h, d) { (cubes[c] = cubes[c] || []).push([x, y, z, w || 1, h || 1, d || 1]); }
    for (var x = -19; x <= 19; x++) for (var z = -14; z <= 9; z++) {
      var river = z === -2 || z === -1, field = Math.abs(x) <= 11 && z >= -10 && z <= 7, bridge = river && (Math.abs(x) === 5 || Math.abs(x) === 6 || Math.abs(x) === 4);
      if (river) { cube('#3b7f9e', x, -1.4, z); if (bridge) cube((x + z) % 2 ? '#a8703f' : '#966035', x, -.42, z, 1, .5, 1); continue; }
      if (field) cube((x + z) % 2 ? '#8ecb53' : '#7fbe48', x, -.5, z);
      else { var up = Math.abs(x) > 14 || z < -12 ? 1 + ((x * 7 + z * 13) & 1) : 0; cube((x * 3 + z) % 5 ? '#5f9f3f' : '#558f39', x, -.5 + up, z, 1, 1 + up, 1); if (up) cube('#8a6440', x, -.7 + up / 2, z, .99, 1 + up, .99); }
    }
    for (x = -11; x <= 11; x++) { if (Math.abs(x) % 2) { cube('#c9b99a', x, .25, 8, 1, .5, .6); } cube('#d8c9aa', x, .1, 8, 1, .2, .7); }
    [[-13, -8], [13, -9], [-14, 2], [14, 4], [-13, 6], [15, -2], [-16, -4], [12.6, -11], [-9, -12], [4, -12.4], [17, 7]].forEach(function (p, i) {
      var k = 1.6 + (i % 3) * .5; cube('#7a5333', p[0], k / 2, p[1], .6, k, .6); cube(i % 4 === 1 ? '#e79bb8' : '#3f8a3c', p[0], k + .7, p[1], 2.2, 1.4, 2.2); cube(i % 4 === 1 ? '#f0b3c9' : '#4c9c46', p[0], k + 1.8, p[1], 1.3, .9, 1.3);
    });
    Object.keys(cubes).forEach(function (c) {
      var list = cubes[c], m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), H.mat(c), list.length);
      list.forEach(function (b, i) { dummy.position.set(b[0], b[1], b[2]); dummy.scale.set(b[3], b[4], b[5]); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
      m.castShadow = m.receiveShadow = true; scene.add(m);
    });
    var water = new T.Mesh(new T.BoxGeometry(39, .3, 2), new T.MeshLambertMaterial({ color: '#4fb6e3', transparent: true, opacity: .86 })); water.position.set(0, -.55, -1.5); scene.add(water);
    var foam = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(function (i) { var m = new T.Mesh(new T.BoxGeometry(1.1, .06, .16), new T.MeshBasicMaterial({ color: '#d9f3ff' })); m.position.set(-19 + i * 3.3, -.38, -1.1 - (i % 3) * .4); scene.add(m); return m; });
    function tower(x, z, color, king) {
      var g = H.group(scene, x, 0, z), k = king ? 1.25 : 1; g.scale.set(k, k, k);
      H.box(g, '#b9b2a6', 2.2, .5, 2.2); H.box(g, '#cfc8bb', 1.8, 1.7, 1.8, 0, .5); H.box(g, '#a59d90', .7, 1, .1, 0, .5, .9);
      H.box(g, '#b9b2a6', 2.2, .35, 2.2, 0, 2.2); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { H.box(g, '#cfc8bb', .55, .5, .55, .82 * a, 2.55, .82 * b); }); });
      H.box(g, color, 1.2, .5, 1.2, 0, 2.55); H.box(g, color, .8, .4, .8, 0, 3.05); H.box(g, color, 1.1, 1.2, .08, 0, .8, .96); H.box(g, '#f3b92f', .34, .34, .1, 0, 1.3, 1);
      g.traverse(function (o) { o.receiveShadow = true; });
    }
    tower(-9.6, 1.2, '#2a6fc0'); tower(9.6, 1.2, '#2a6fc0'); tower(-9.4, -4.6, '#8c3b8f'); tower(9.4, -4.6, '#8c3b8f');
    var clouds = [[-14, 11, -20, 5], [3, 13, -24, 7], [15, 10, -18, 4]].map(function (c) { var g = H.group(scene, c[0], c[1], c[2]); H.box(g, '#ffffff', c[3], 1, 2); H.box(g, '#ffffff', c[3] * .55, 1, 1.8, .4, .9); return g; });

    /* the Glitch Golem */
    var golem = H.group(scene, 0, 0, -6.2), gb = H.group(golem, 0, 0, 0), stone = '#4a4658', stone2 = '#5b566c', glow = '#ff4fd8', cyan = '#58f0ff', limbs = {};
    [-1, 1].forEach(function (s) { H.box(gb, stone, 1.2, 1.5, 1.3, .95 * s, 0, 0); H.box(gb, stone2, 1.5, .5, 1.7, .95 * s, 0, .15); });
    H.box(gb, stone, 3.4, 2.1, 2, 0, 1.4, 0); H.box(gb, stone2, 3.8, .8, 2.2, 0, 2.9, 0); H.box(gb, glow, .9, .9, .2, 0, 2, 1, true); H.box(gb, cyan, .4, .4, .3, 0, 2.25, 1.02, true);
    [[-1.2, 1.7], [1.1, 1.8], [-.9, 2.7]].forEach(function (p) { H.box(gb, glow, .5, .14, .1, p[0], p[1], 1.03, true); });
    limbs.head = H.group(gb, 0, 3.7, .2); H.box(limbs.head, stone, 2, 1.5, 1.7); H.box(limbs.head, stone2, 2.3, .4, 1.9, 0, 1.3); [-1, 1].forEach(function (s) { H.box(limbs.head, s < 0 ? cyan : glow, .5, .4, .1, .5 * s, .65, .85, true); H.box(limbs.head, stone2, .4, .8, .4, .9 * s, 1.6); }); H.box(limbs.head, '#26232f', 1.2, .25, .1, 0, .22, .85);
    limbs.arms = [-1, 1].map(function (s) { var a = H.group(gb, 2.4 * s, 3.5, 0); H.box(a, stone2, 1.3, 1, 1.4, 0, -.5); H.box(a, stone, 1, 1.8, 1.1, .1 * s, -2.2); H.box(a, stone2, 1.4, 1, 1.5, .1 * s, -3); H.box(a, glow, .16, .6, .1, .1 * s, -1.6, .6, true); return a; });
    var bits = [0, 1, 2, 3, 4, 5, 6].map(function (i) { var m = H.box(golem, i % 2 ? glow : cyan, .3, .3, .3, 0, 0, 0, true); m.castShadow = false; return m; });
    golem.traverse(function (o) { o.receiveShadow = true; });
    var hurt = 0, dead = false, shield = [], fx = [];

    /* heroes */
    var heroes = {}, taps = null, party = [], mode = 'lobby', partyUntil = 0;
    function place(list) {
      var n = list.length, tight = mode === 'battle', per = tight ? Math.max(4, Math.min(7, Math.ceil(Math.sqrt(n)))) : Math.max(6, Math.min(12, Math.ceil(n / (mode === 'lobby' ? 4 : 3))));
      list.forEach(function (p, i) {
        var h = heroes[p.id], row = Math.floor(i / per), inRow = Math.min(per, n - row * per), gap = tight ? 1.5 : Math.min(1.9, 17 / per);
        h.to = new T.Vector3((i % per - (inRow - 1) / 2) * gap + (row % 2 ? .25 : -.25) * gap, 0, tight ? 1 + row * 1.35 : mode === 'lobby' ? .6 + row * 2.05 : 1.2 + row * 2.15);
      });
    }
    function players(list) {
      var keep = {}; party = list;
      list.forEach(function (p) {
        var key = p.look + (p.leads ? 'c' : ''), h = heroes[p.id]; keep[p.id] = 1;
        if (h && h.key !== key) { scene.remove(h.g); h = null; }
        if (!h) {
          var old = heroes[p.id], g = H.build(p.look, { crown: p.leads }); g.scale.setScalar(S);
          g.traverse(function (o) { o.receiveShadow = true; });
          heroes[p.id] = h = { g: g, key: key, mover: old ? old.mover : H.mover(), drop: old ? 0 : 9 + Math.random() * 3, name: p.name }; if (old) g.position.copy(old.g.position); else g.position.set((Math.random() - .5) * 8, 0, 3);
          scene.add(g); if (old && p.leads) partyUntil = clock + 3;
        }
        h.name = p.name; h.leads = p.leads;
      });
      Object.keys(heroes).forEach(function (id) { if (!keep[id]) { scene.remove(heroes[id].g); delete heroes[id]; } });
      place(list);
    }

    // { id: taps so far }: play what is new. The counts at the first call are old news (this screen was just opened).
    function moves(now) {
      var first = !taps, before = taps || {}; taps = {};                                     // a lower count than before means the game was started over
      party.forEach(function (p) {
        var n = now[p.id] || 0, b = before[p.id] || 0, had = first ? n : b > n ? 0 : b, o = heroes[p.id]; taps[p.id] = n;
        for (var i = Math.max(had, n - 3); o && i < n; i++) o.mover.add(i % H.MOVES.length, 3);
      });
    }

    var clock = 0, last = 0;
    function shot(from, color, late) { var m = H.box(scene, color, .26, .26, .26, 0, -9, 0, true); m.castShadow = false; fx.push({ m: m, t: -late, from: from.clone().add(new T.Vector3(0, 1, 0)), to: new T.Vector3((Math.random() - .5) * 2.4, 1.4 + Math.random() * 2.6, -5.1), kind: 'shot' }); }
    function burst(at, colors, n, force) {
      for (var i = 0; i < n; i++) { var k = .14 + Math.random() * .3, m = H.box(scene, colors[i % colors.length], k, k, k, 0, 0, 0, i % 3 === 0); m.position.copy(at); m.castShadow = false;
        fx.push({ m: m, t: 0, kind: 'bit', v: new T.Vector3((Math.random() - .5) * force, 2 + Math.random() * force, (Math.random() - .3) * force) }); }
    }
    // right answers fly at the Golem, "not sure yet" answers charge the shield; the last question finishes it
    function attack(right, unsure, final) {
      var ids = Object.keys(heroes).sort(function () { return Math.random() - .5; });
      ids.slice(0, right).forEach(function (id, i) { heroes[id].swing = clock + 1.2; shot(heroes[id].g.position, ['#ffd45e', '#8fe0ff', '#ff9a3d'][i % 3], i * .06 + .2); });
      for (var i = 0; i < Math.min(unsure, 12); i++) { var s = H.box(scene, '#8fe0ff', .3, .3, .3, 0, 0, 0, true); s.castShadow = false; shield.push(s); }
      if (final) setTimeout(function () { dead = true; var at = golem.position.clone(); at.y = 2.6; burst(at, [stone, stone2, glow, cyan], 130, 9); golem.visible = false; partyUntil = clock + 9; shield.forEach(function (s) { scene.remove(s); }); shield = []; }, still ? 600 : 2600);
      else partyUntil = right ? clock + 2.6 : 0;
    }
    function setMode(m) {
      var moved = m !== mode; mode = m; if (m !== 'lobby') { taps = {}; party.forEach(function (p) { heroes[p.id].mover.clear(); }); } if (moved) place(party);
      if (m === 'lobby' && dead) { dead = false; golem.visible = true; }
      if ((m === 'after' || m === 'camp') && !dead) { dead = true; golem.visible = false; }
      if (m === 'lobby') { eyeTo.set(0, 16.5, 25.5); lookTo.set(0, .9, .4); sideTo = .19; }
      if (m === 'battle') { eyeTo.set(3.4, 12.5, 22); lookTo.set(0, 2.5, -1.4); sideTo = .315; }
      if (m === 'after') { eyeTo.set(0, 11.5, 22.5); lookTo.set(0, 3.1, 1.4); sideTo = 0; }
      if (m === 'camp') { eyeTo.set(0, 17, 24); lookTo.set(0, 0, -2); sideTo = 0; }
    }
    function size() { var w = canvas.clientWidth, h = canvas.clientHeight; if (canvas.width !== Math.floor(w * r.getPixelRatio()) || canvas.height !== Math.floor(h * r.getPixelRatio())) { r.setSize(w, h, false); cam.aspect = w / h; } }
    function frame(ms) {
      requestAnimationFrame(frame);
      var dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; clock += dt; size();
      var ease = still ? 1 : 1 - Math.pow(.02, dt);
      eye.lerp(eyeTo, ease); look.lerp(lookTo, ease); side += (sideTo - side) * ease;
      cam.position.copy(eye); cam.lookAt(look);
      var w = canvas.clientWidth, h = canvas.clientHeight; cam.setViewOffset(w, h, -side * w, 0, w, h);
      foam.forEach(function (f, i) { f.position.x += dt * (.5 + (i % 3) * .2); if (f.position.x > 19) f.position.x = -19; }); clouds.forEach(function (c, i) { c.position.x += dt * .15 * (i + 1); if (c.position.x > 24) c.position.x = -24; });
      var cheering = clock < partyUntil;
      Object.keys(heroes).forEach(function (id) {
        var o = heroes[id], g = o.g, d = o.to.clone().sub(g.position); d.y = 0; var far = d.length(), walk = far > .08;
        if (o.drop > 0) { o.drop = still ? 0 : Math.max(0, o.drop - dt * 11); }
        if (walk) g.position.addScaledVector(d.normalize(), Math.min(far, dt * 5));
        g.position.y = o.drop;
        var turn = walk ? Math.atan2(d.x, d.z) : mode === 'battle' && !cheering ? Math.PI + g.position.x * .03 : 0, diff = Math.atan2(Math.sin(turn - g.rotation.y), Math.cos(turn - g.rotation.y));
        g.rotation.y += diff * Math.min(1, dt * 9);
        H.animate(g, still ? 0 : clock, o.drop > 0 ? 'cheer' : walk ? 'walk' : o.swing > clock ? 'swing' : cheering || (o.leads && mode === 'after') ? 'cheer' : '');
        if (!o.drop) o.mover.run(g, dt);
      });
      hurt = Math.max(0, hurt - dt * 2.4);
      gb.position.set(Math.sin(clock * 50) * hurt * .16, Math.abs(Math.sin(clock * 1.5)) * .08, -hurt * .5); gb.rotation.y = Math.sin(clock * .7) * .1; limbs.head.rotation.y = Math.sin(clock * .9) * .25; limbs.head.rotation.x = -hurt * .3;
      limbs.arms.forEach(function (a, i) { a.rotation.x = Math.sin(clock * 1.5 + i * 3) * .16 - hurt * .8; a.rotation.z = (i ? 1 : -1) * (.08 + hurt * .3); });
      bits.forEach(function (b, i) { var t = clock * (.5 + i * .07) + i; b.position.set(Math.cos(t) * (2.7 + i * .12), 1.2 + i * .55 + Math.sin(t * 2) * .3, Math.sin(t) * 1.8); b.visible = Math.sin(clock * 9 + i * 2) > -.6; });
      shield.forEach(function (s, i) { var t = clock * 1.1 + i * 6.283 / shield.length; s.position.set(Math.cos(t) * 8.6, .5 + Math.sin(clock * 2 + i) * .2, 3.8 + Math.sin(t) * 3.4); s.rotation.y = t; });
      fx = fx.filter(function (f) {
        f.t += dt;
        if (f.kind === 'shot') {
          if (f.t < 0) return true;
          var k = f.t / .7; f.m.position.lerpVectors(f.from, f.to, Math.min(1, k)); f.m.position.y += Math.sin(Math.min(1, k) * Math.PI) * 2.6; f.m.rotation.x = f.m.rotation.y = f.t * 9;
          if (k < 1) return true;
          hurt = Math.min(1, hurt + .35); if (golem.visible) burst(f.to, [stone2, glow, '#ffd45e'], 4, 3.4);
        } else { f.v.y -= 15 * dt; f.m.position.addScaledVector(f.v, dt); f.m.rotation.x += dt * 6; if (f.m.position.y < .1) { f.m.position.y = .1; f.v.y *= -.35; f.v.x *= .6; f.v.z *= .6; } if (f.t < 3.4) return true; }
        scene.remove(f.m); return false;
      });
      r.render(scene, cam); if (api.onframe) api.onframe();
    }
    var v = new T.Vector3();
    function labels() {                                                                    // where each hero's name goes, in page pixels
      return Object.keys(heroes).map(function (id) { var o = heroes[id]; v.copy(o.g.position); v.y += o.g.userData.body.position.y * S + 2.05 + (o.g.userData.crown ? .3 : 0); v.project(cam); return { id: id, name: o.name, x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, up: o.drop > .5 }; });
    }
    setMode('lobby'); eye.copy(eyeTo); look.copy(lookTo); side = sideTo; requestAnimationFrame(frame);
    var api = { players: players, mode: setMode, attack: attack, moves: moves, labels: labels, onframe: null };
    return api;
  };
}());
