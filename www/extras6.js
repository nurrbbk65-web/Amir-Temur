/* ============================================================
   extras6.js — Tirik dunyo, saroylar va harbiy lager hayoti:
   - Boshqa davlatlarning saroylari, halqi va qo'shinlari
   - Harbiy lagerlarda askarlar olov atrofida ovqatlanadi va uxlaydi
   - Saroy ichida ham kamerani barmoq bilan aylantirish
   Asosiy o'yin kodini buzmasdan, extras5 dan keyin ishlaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X6_LOADED) return;
  window.__X6_LOADED = true;
  if (typeof THREE === 'undefined') return;

  var T6 = 0;
  function clampF(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- DAVLATLAR HAQIDA MA'LUMOT ---------- */
  var REALM_INFO = {
    xorazm: { ruler: 'Sulaymon Sufi', title: 'Xorazmshoh', pop: 38000 },
    moguliston: { ruler: 'Xizr Xoja', title: 'Mo\'g\'ul xoni', pop: 26000 },
    eron: { ruler: 'Mirzo Iskandar', title: 'Shoh', pop: 52000 },
    oltinorda: { ruler: 'To\'xtamish', title: 'Oltin O\'rda xoni', pop: 47000 },
    gruziya: { ruler: 'Giorgi VII', title: 'Gruziya podshosi', pop: 22000 },
    hindiston: { ruler: 'Sulton Mahmud', title: 'Dehli sultoni', pop: 78000 },
    misr: { ruler: 'Sulton Barquq', title: 'Misr sultoni', pop: 64000 },
    usmonli: { ruler: 'Boyazid I', title: 'Usmonli sultoni', pop: 58000 }
  };

  /* ---------- MATERIAL VA GEOMETRIYA KESH ---------- */
  var GM = {}, MT = {};
  function mat6(c) { if (!MT[c]) MT[c] = new THREE.MeshLambertMaterial({ color: c }); return MT[c]; }
  function mat6d(c) {
    var k = 'd' + c;
    if (!MT[k]) MT[k] = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide });
    return MT[k];
  }
  function geo6(k, f) { return GM[k] || (GM[k] = f()); }
  function add6(p, geo, m, x, y, z, rx, ry, rz) {
    var o = new THREE.Mesh(geo, m);
    o.position.set(x || 0, y || 0, z || 0);
    if (rx) o.rotation.x = rx;
    if (ry) o.rotation.y = ry;
    if (rz) o.rotation.z = rz;
    p.add(o);
    return o;
  }
  function boxG(w, h, d) { return geo6('b' + w + '_' + h + '_' + d, function () { return new THREE.BoxGeometry(w, h, d); }); }
  function cylG(rt, rb, h, seg) { seg = seg || 8; return geo6('c' + rt + '_' + rb + '_' + h + '_' + seg, function () { return new THREE.CylinderGeometry(rt, rb, h, seg); }); }
  function sphG(r, ws, hs) { ws = ws || 8; hs = hs || 6; return geo6('s' + r + '_' + ws + '_' + hs, function () { return new THREE.SphereGeometry(r, ws, hs); }); }
  function coneG(r, h, seg) { seg = seg || 6; return geo6('k' + r + '_' + h + '_' + seg, function () { return new THREE.ConeGeometry(r, h, seg); }); }

  function label6(text, color, h) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    s.scale.set(h * 5.33, h, 1);
    s.userData.draw = function (t, col) {
      var g = c.getContext('2d');
      g.clearRect(0, 0, 512, 96);
      g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(20,14,6,.9)'; g.strokeText(t, 256, 48);
      g.fillStyle = col || '#ffe08a'; g.fillText(t, 256, 48);
      if (s.material.map) s.material.map.needsUpdate = true;
    };
    s.userData.draw(text, color);
    return s;
  }

  function toast6(msg, ms) { try { if (typeof showToast === 'function') showToast(msg, ms); } catch (e) {} }

  /* ============================================================
     ODAM MODELLARI
     ============================================================ */
  function makePerson6(opts) {
    opts = opts || {};
    var g = new THREE.Group();
    var tunic = mat6(opts.tunic != null ? opts.tunic : 0x8d6e63);
    var skin = mat6(0xe0b48a), legM = mat6(0x3b2f2f);
    function leg(x) {
      var p = new THREE.Group(); p.position.set(x, 0.82, 0);
      add6(p, boxG(0.17, 0.82, 0.2), legM, 0, -0.41, 0);
      g.add(p); return p;
    }
    var legL = leg(-0.17), legR = leg(0.17);
    add6(g, boxG(0.68, 0.84, 0.38), tunic, 0, 1.24, 0);
    add6(g, boxG(0.72, 0.11, 0.42), mat6(opts.belt != null ? opts.belt : 0xffd54f), 0, 1.03, 0);
    add6(g, boxG(0.17, 0.68, 0.2), tunic, -0.41, 1.28, 0);
    add6(g, boxG(0.17, 0.68, 0.2), tunic, 0.41, 1.28, 0);
    add6(g, sphG(0.24, 8, 6), skin, 0, 1.88, 0);
    if (opts.crown) {
      add6(g, cylG(0.27, 0.27, 0.15, 10), mat6(0xffd54f), 0, 2.15, 0);
      add6(g, cylG(0.12, 0.2, 0.25, 8), mat6(opts.hat != null ? opts.hat : 0xd4a347), 0, 2.35, 0);
    } else if (opts.hat != null) {
      add6(g, cylG(0.05, 0.3, 0.36, 8), mat6(opts.hat), 0, 2.18, 0);
    }
    if (opts.guard) {
      add6(g, cylG(0.045, 0.045, 2.7, 5), mat6(0x5c3818), 0.5, 1.55, 0.05);
      add6(g, coneG(0.09, 0.35, 4), mat6(0xd4a347), 0.5, 3.05, 0.05);
      add6(g, new THREE.CylinderGeometry(0.33, 0.33, 0.07, 10), mat6(opts.shield != null ? opts.shield : 0x1f618d), -0.48, 1.16, 0.16, Math.PI / 2, 0, 0);
    }
    if (opts.tool) {
      add6(g, cylG(0.04, 0.04, 1.5, 5), mat6(0x6d4c41), 0.45, 1.15, 0.05, 0, 0, 0.15);
    }
    g.userData.legs = [legL, legR];
    return g;
  }

  function makeSoldier6(R, mounted) {
    if (!mounted) {
      var p = makePerson6({ tunic: R.col, hat: 0xd4a347, guard: true, shield: R.col, belt: 0xd4a347 });
      p.scale.setScalar(1.05);
      return { g: p, legs: p.userData.legs };
    }
    var g = new THREE.Group();
    var horseMat = mat6(0x4a2f17);
    add6(g, boxG(0.85, 0.8, 1.9), horseMat, 0, 1.15, 0);
    add6(g, boxG(0.42, 0.9, 0.5), horseMat, 0, 1.7, 0.95, -0.3, 0, 0);
    add6(g, boxG(0.4, 0.4, 0.7), horseMat, 0, 2.12, 1.25);
    [[-0.3, 0.65], [0.3, 0.65], [-0.3, -0.65], [0.3, -0.65]].forEach(function (pos) {
      add6(g, boxG(0.2, 0.85, 0.2), mat6(0x2f1d12), pos[0], 0.42, pos[1]);
    });
    add6(g, boxG(0.9, 0.16, 0.8), mat6(R.col), 0, 1.6, -0.05);
    var rider = makePerson6({ tunic: R.col, hat: 0xd4a347, guard: true, shield: R.col });
    rider.scale.setScalar(0.82); rider.position.set(0, 1.35, -0.05); rider.userData.legs = [];
    g.add(rider);
    return { g: g, legs: [] };
  }

  /* ============================================================
     DAVLATLAR DUNYOSI
     ============================================================ */
  var built = false, realmObjects = [], realmAI = {}, palaceRoom = null;
  var modal6 = null, box6 = null, initTries = 0, lastWorldToast = -999;
  var X3 = null, ST = null;

  function hex6(n) { return '#' + ('000000' + (n >>> 0).toString(16)).slice(-6); }
  function localToWorld(R, lx, lz) {
    var a = Math.atan2(-R.x, -R.z), c = Math.cos(a), s = Math.sin(a);
    return { x: R.x + lx * c + lz * s, z: R.z - lx * s + lz * c };
  }
  function randomPlazaPoint(R) {
    for (var t = 0; t < 10; t++) {
      var lx = -26 + Math.random() * 52, lz = 10 + Math.random() * 20;
      if (Math.abs(lx) < 12 && lz < 18) continue;
      return localToWorld(R, lx, lz);
    }
    return localToWorld(R, 16, 24);
  }

  function makeRealmPalace(R) {
    var rot = Math.atan2(-R.x, -R.z);
    var g = new THREE.Group(); g.position.set(R.x, 0, R.z); g.rotation.y = rot;
    var stone = mat6(0xc9b48a), dark = mat6(0x6d5a42), gold = mat6(0xd4a347), colMat = mat6(R.col);

    add6(g, boxG(18, 0.6, 10), stone, 0, 0.3, 8);
    add6(g, boxG(8, 0.3, 2), stone, 0, 0.15, 14);
    add6(g, boxG(10, 0.16, 1.4), gold, 0, 0.44, 13.6);
    [-7, -4.5, 4.5, 7].forEach(function (x) {
      add6(g, cylG(0.55, 0.65, 6.5, 10), stone, x, 3.8, 7.5);
      add6(g, boxG(1.4, 0.35, 1.4), gold, x, 7.2, 7.5);
    });
    add6(g, boxG(15, 5.5, 0.8), mat6(0xb8a37a), 0, 3.4, 4.2);
    add6(g, boxG(5, 3.8, 0.3), mat6(0x2b1d0c), 0, 2.5, 3.7);
    add6(g, boxG(17, 0.8, 9), colMat, 0, 7.8, 7.5);
    add6(g, boxG(18, 0.25, 9.6), gold, 0, 8.25, 7.5);
    add6(g, new THREE.SphereGeometry(3.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), colMat, 0, 8.3, 7.5);
    add6(g, cylG(0.4, 0.5, 2.6, 8), gold, 0, 11.8, 7.5);
    add6(g, sphG(0.45, 8, 6), gold, 0, 13.2, 7.5);
    [-8.5, 8.5].forEach(function (x) {
      add6(g, cylG(0.65, 0.85, 11, 8), stone, x, 5.5, 5.5);
      add6(g, cylG(0, 1.1, 2.2, 8), colMat, x, 12.1, 5.5);
      add6(g, sphG(0.3, 6, 5), gold, x, 13.4, 5.5);
    });
    var banners = [];
    [-10, 10].forEach(function (x) {
      add6(g, cylG(0.12, 0.12, 7, 6), dark, x, 3.5, 11);
      var fm = new THREE.MeshLambertMaterial({ color: R.col });
      var b = add6(g, boxG(0.12, 1.6, 2.4), fm, x, 6.3, 12);
      banners.push(b);
    });
    var lab = label6('🏯 ' + R.city + ' saroyi', '#ffe08a', 2.4);
    lab.position.set(0, 16, 8); g.add(lab);

    // Hukmdor va saroy qo'riqchilari
    var ruler = makePerson6({ tunic: R.col, hat: 0xd4a347, crown: true, belt: 0xd4a347 });
    ruler.position.set(0, 0.6, 10.0); ruler.scale.setScalar(1.12); g.add(ruler);
    [-5.4, 5.4].forEach(function (x) {
      var gd = makePerson6({ tunic: R.col, hat: 0xd4a347, guard: true, shield: R.col });
      gd.position.set(x, 0.6, 12.0); gd.rotation.y = 0; gd.scale.setScalar(1.08); g.add(gd);
    });

    X3.root.add(g);
    return { R: R, palace: g, label: lab, banners: banners, ruler: ruler, conq: false, villagers: [], guards: [] };
  }

  function makeRealmPeople(R, obj) {
    var civCols = [0x8d6e63, 0x6d4c41, 0xa1887f, 0x558b2f, 0xb7950b, 0x7f8c8d, 0x9c6b4e, 0x5d6d7e, 0xc0392b, 0x2471a3];
    var villagers = [];
    for (var i = 0; i < 7; i++) {
      var model = makePerson6({
        tunic: civCols[(i + R.id.length) % civCols.length],
        hat: i % 3 === 0 ? 0xd4a347 : null,
        tool: i % 2 === 0
      });
      model.scale.setScalar(0.95 + (i % 3) * 0.04);
      var wp = randomPlazaPoint(R);
      model.position.set(wp.x, 0, wp.z);
      model.rotation.y = Math.random() * 6.283;
      X3.root.add(model);
      villagers.push({
        mesh: model, legs: model.userData.legs, wpX: wp.x, wpZ: wp.z,
        pause: Math.random() * 2, speed: 1.2 + Math.random() * 0.9,
        ph: Math.random() * 6, moving: false, village: false
      });
    }
    // Shahar darvozasi qo'riqchilari
    [-6, 6].forEach(function (lx) {
      var gd = makePerson6({ tunic: R.col, hat: 0xd4a347, guard: true, shield: R.col });
      var w = localToWorld(R, lx, 34);
      gd.position.set(w.x, 0, w.z);
      gd.rotation.y = Math.atan2(-R.x, -R.z);
      X3.root.add(gd);
      obj.guards.push(gd);
    });
    // Qishloqlar atrofidagi odamlar
    [[150, 60], [-140, -90]].forEach(function (off, vi) {
      for (var k = 0; k < 2; k++) {
        var v = makePerson6({
          tunic: civCols[(vi * 3 + k + 2) % civCols.length],
          hat: k ? 0xf5e6c4 : null,
          tool: true
        });
        var ang = vi * 1.7 + k * 2.4;
        var vx = R.x + off[0] + Math.cos(ang) * 10, vz = R.z + off[1] + Math.sin(ang) * 10;
        v.position.set(vx, 0, vz); v.rotation.y = ang;
        X3.root.add(v);
        villagers.push({
          mesh: v, legs: v.userData.legs, homeX: vx, homeZ: vz, wpX: vx, wpZ: vz,
          pause: Math.random() * 3, speed: 0.9 + Math.random() * 0.5,
          ph: Math.random() * 6, moving: false, village: true
        });
      }
    });
    obj.villagers = villagers;
  }

  function makeRealmArmy(R) {
    var g = new THREE.Group();
    var n = Math.max(5, Math.min(12, Math.round(R.str / 480)));
    var units = [];
    for (var i = 0; i < n; i++) {
      var mounted = i % 4 === 3;
      var s = makeSoldier6(R, mounted);
      var col = i % 4, row = Math.floor(i / 4);
      s.g.position.set((col - 1.5) * 2.4, 0, -row * 3.2);
      g.add(s.g);
      units.push({ g: s.g, legs: s.legs, mounted: mounted, ph: Math.random() * 6 });
    }
    add6(g, cylG(0.12, 0.14, 8, 6), mat6(0x4a3a1a), 0, 4, -0.8);
    var flagMat = new THREE.MeshLambertMaterial({ color: R.col });
    add6(g, boxG(0.12, 2.2, 3.2), flagMat, 0, 6.8, 0.8);
    add6(g, boxG(0.16, 0.25, 3.4), mat6(0xd4a347), 0, 5.75, 0.8);
    var lab = label6(R.name + " qo'shini", '#ffe08a', 1.9);
    lab.position.set(0, 9.8, 0); g.add(lab);

    g.position.set(R.gx, 0, R.gz);
    g.rotation.y = Math.atan2(-R.x, -R.z);
    X3.root.add(g);
    var ai = {
      R: R, col: g, units: units, home: { x: R.gx, z: R.gz },
      phase: 'rest', timer: 12 + Math.random() * 35, dest: null,
      speed: 26, pause: 0, label: lab, flagMat: flagMat, dead: false
    };
    realmAI[R.id] = ai;
    return ai;
  }

  function buildRealmExtras() {
    X3 = window.__X3; ST = X3.state;
    X3.realms.forEach(function (R) {
      var obj = makeRealmPalace(R);
      makeRealmPeople(R, obj);
      if (!ST.conquered[R.id]) makeRealmArmy(R);
      realmObjects.push(obj);
    });
    built = true;
    updateRealmConquest(true);
    attachRealmInteractables();
  }

  function realmPalaceLabel(R) {
    return '🏯 ' + R.city + ' saroyi — ' + R.name + (ST && ST.conquered[R.id] ? ' (Temuriylar hukmronligida)' : '');
  }
  function attachRealmInteractables() {
    if (!built) return;
    if (typeof GameState !== 'undefined' && GameState.sceneMode !== 'steppe') return;
    var existing = {};
    interactables.forEach(function (it) {
      if (!it) return;
      if (it.type === 'realm_palace') existing[it.realmId] = it;
    });
    realmObjects.forEach(function (o) {
      var lab = realmPalaceLabel(o.R);
      if (existing[o.R.id]) existing[o.R.id].label = lab;
      else interactables.push({
        mesh: o.palace, range: 22, type: 'realm_palace', realmId: o.R.id, label: lab,
        action: function () { openRealmPanel(o.R.id); }
      });
    });
  }

  function defeatAI(ai) {
    if (!ai || ai.dead) return;
    ai.dead = true; ai.phase = 'dead';
    if (ai.col && ai.col.parent) ai.col.parent.remove(ai.col);
  }

  function updateRealmConquest(force) {
    if (!X3 || !ST) return;
    realmObjects.forEach(function (o) {
      var conq = !!ST.conquered[o.R.id];
      if (!force && conq === o.conq) return;
      o.conq = conq;
      if (conq) {
        o.banners.forEach(function (b) { b.material = mat6(0x27ae60); });
        o.label.userData.draw('🏯 ' + o.R.city + ' saroyi ✔', '#9dffb0');
        var ai = realmAI[o.R.id]; if (ai) defeatAI(ai);
      }
      if (typeof interactables !== 'undefined') {
        interactables.forEach(function (it) {
          if (it && it.type === 'realm_palace' && it.realmId === o.R.id) it.label = realmPalaceLabel(o.R);
        });
      }
    });
  }

  function updateRealmPeople(dt) {
    if (!X3 || typeof GameState === 'undefined' || GameState.sceneMode !== 'steppe') return;
    var pp = playerGroup.position;
    realmObjects.forEach(function (o) {
      var dx0 = pp.x - o.R.x, dz0 = pp.z - o.R.z;
      if (dx0 * dx0 + dz0 * dz0 > 1100 * 1100) return;
      o.villagers.forEach(function (v) {
        var m = v.mesh;
        if (v.pause > 0) { v.pause -= dt; v.moving = false; }
        else {
          var dx = v.wpX - m.position.x, dz = v.wpZ - m.position.z, d = Math.hypot(dx, dz);
          if (d < 0.35) {
            v.pause = 1 + Math.random() * 3;
            if (v.village) {
              var a = Math.random() * 6.283, rr = Math.random() * 10;
              v.wpX = v.homeX + Math.cos(a) * rr; v.wpZ = v.homeZ + Math.sin(a) * rr;
            } else {
              var wp = randomPlazaPoint(o.R); v.wpX = wp.x; v.wpZ = wp.z;
            }
            v.moving = false;
          } else {
            var step = Math.min(d, v.speed * dt);
            m.position.x += dx / d * step; m.position.z += dz / d * step;
            m.rotation.y = Math.atan2(dx, dz);
            v.moving = true;
          }
        }
        var sw = v.moving ? Math.sin(T6 * 7 + v.ph) * 0.45 : 0;
        if (v.legs && v.legs.length) { v.legs[0].rotation.x = sw; v.legs[1].rotation.x = -sw; }
      });
    });
  }

  function setArmyLabel(ai, text, color) { if (ai && ai.label) ai.label.userData.draw(text, color || '#ffe08a'); }

  function moveGroup(g, tx, tz, speed, dt, stop) {
    var dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
    if (d <= stop) return true;
    var step = Math.min(d - stop, speed * dt);
    g.position.x += dx / d * step; g.position.z += dz / d * step;
    var ty = Math.atan2(dx, dz);
    var da = ((ty - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    g.rotation.y += da * Math.min(1, dt * 5);
    return false;
  }

  function pickArmyDest(ai) {
    var R = ai.R, X = window.__X3;
    var r = Math.random();
    if (r < 0.35) return { x: 0, z: 62, kind: 'capital', name: 'poytaxt' };
    if (r < 0.72) {
      var others = X.realms.filter(function (o) { return o.id !== R.id && !X.state.conquered[o.id]; });
      if (others.length) {
        var T = others[Math.floor(Math.random() * others.length)];
        return { x: T.gx, z: T.gz, kind: 'realm', name: T.name, targetId: T.id };
      }
    }
    var ang = Math.random() * Math.PI * 2, dist = 220 + Math.random() * 220;
    return { x: R.gx + Math.cos(ang) * dist, z: R.gz + Math.sin(ang) * dist, kind: 'patrol', name: 'chegara' };
  }

  function updateRealmArmies(dt) {
    if (!X3 || !ST) return;
    var d = ST.deployed;
    realmObjects.forEach(function (o) {
      var ai = realmAI[o.R.id]; if (!ai || ai.dead) return;
      var R = o.R;
      if (ST.conquered[R.id]) { defeatAI(ai); return; }
      var moving = false;

      // O'yinchi shu davlatga yurish qilayotgan bo'lsa
      if (d && d.realm === R.id) {
        if (d.phase === 'battle') {
          if (ai.phase !== 'defend') {
            ai.phase = 'defend'; setArmyLabel(ai, '🛡️ ' + R.name + ' mudofaada', '#ffb74d');
            if (Math.hypot(ai.col.position.x - R.gx, ai.col.position.z - R.gz) > 120) ai.col.position.set(R.gx + 4, 0, R.gz + 4);
          }
          moveGroup(ai.col, R.gx, R.gz, 70, dt, 3);
          if (d.col) ai.col.rotation.y = Math.atan2(d.col.position.x - ai.col.position.x, d.col.position.z - ai.col.position.z);
          else ai.col.rotation.y = Math.atan2(-R.x, -R.z);
          ai.units.forEach(function (u, i) {
            u.g.position.x = (i % 4 - 1.5) * 2.4 + Math.sin(T6 * 9 + i) * 0.08;
            u.g.position.z = -Math.floor(i / 4) * 3.2 + Math.cos(T6 * 7 + i) * 0.08;
          });
        } else if (d.phase === 'out') {
          if (ai.phase !== 'defend') { ai.phase = 'defend'; setArmyLabel(ai, '🛡️ ' + R.name + ' qo\'shini qaytmoqda', '#ffb74d'); }
          moveGroup(ai.col, R.gx, R.gz, 55, dt, 3);
          ai.units.forEach(function (u, i) {
            if (u.legs && u.legs.length) { var sw = Math.sin(T6 * 9 + i) * 0.5; u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw; }
          });
        } else {
          ai.phase = 'return'; setArmyLabel(ai, R.name + " qo'shini", '#ffe08a');
          if (moveGroup(ai.col, ai.home.x, ai.home.z, 45, dt, 3)) { ai.phase = 'rest'; ai.timer = 20 + Math.random() * 30; }
        }
        return;
      }

      // Oddiy AI: dam olish -> yurish -> to'xtash -> qaytish
      if (ai.phase === 'rest') {
        ai.timer -= dt;
        if (ai.timer <= 0) {
          ai.dest = pickArmyDest(ai);
          ai.phase = 'march';
          setArmyLabel(ai, '⚔️ ' + R.name + ' yurishda', '#ffd54f');
          if (ai.dest.kind === 'capital' && T6 - lastWorldToast > 35) {
            lastWorldToast = T6;
            toast6('⚔️ ' + R.name + " qo'shini poytaxt tomon yurish boshladi!");
          }
        }
      } else if (ai.phase === 'march') {
        if (moveGroup(ai.col, ai.dest.x, ai.dest.z, ai.speed, dt, 4)) {
          ai.phase = 'pause'; ai.pause = 4 + Math.random() * 3;
          if (ai.dest.kind === 'capital') {
            toast6('⚠️ ' + R.name + " qo'shini poytaxt yaqiniga yetib keldi!");
          }
          setArmyLabel(ai, R.name + " qo'shini", '#ffe08a');
        }
        moving = true;
      } else if (ai.phase === 'pause') {
        ai.pause -= dt;
        if (ai.pause <= 0) { ai.phase = 'return'; setArmyLabel(ai, R.name + " qo'shini qaytmoqda", '#e8d8a8'); }
      } else if (ai.phase === 'return') {
        if (moveGroup(ai.col, ai.home.x, ai.home.z, ai.speed, dt, 3)) {
          ai.phase = 'rest'; ai.timer = 32 + Math.random() * 45;
          setArmyLabel(ai, R.name + " qo'shini", '#ffe08a');
          ai.col.rotation.y = Math.atan2(-R.x, -R.z);
        }
        moving = true;
      }

      ai.units.forEach(function (u, i) {
        if (moving) {
          if (u.legs && u.legs.length) {
            var sw = Math.sin(T6 * 8 + i * 1.7) * 0.5;
            u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
          }
          if (u.mounted) u.g.position.y = Math.abs(Math.sin(T6 * 9 + i)) * 0.08;
        } else {
          if (u.legs && u.legs.length) { u.legs[0].rotation.x *= 0.9; u.legs[1].rotation.x *= 0.9; }
          if (u.mounted) u.g.position.y *= 0.9;
        }
      });
    });
  }

  /* ============================================================
     LAGER HAYOTI: ASKARLAR OLOV ATROFIDA OVQATLANADI VA UXLAYDI
     ============================================================ */
  function buildCampLife(c) {
    var life = new THREE.Group(); life.name = 'x6_camp_life'; c.g.add(life);
    var eaters = [], sleepers = [];

    // Olov atrofida o'tirib ovqatlanayotgan askarlar
    var angles = [0.55, 2.55, 4.65];
    angles.forEach(function (a, idx) {
      var px = Math.cos(a) * 3.25, pz = 3 + Math.sin(a) * 3.25;
      add6(life, boxG(1.75, 0.34, 0.5), mat6(0x5c3818), px, 0.3, pz, 0, -a, 0);
      var s = makePerson6({ tunic: 0x2e6b3a, hat: 0x9aa0a6, belt: 0xd4a347 });
      s.scale.setScalar(1.02);
      s.position.set(px, -0.30, pz);
      s.rotation.y = Math.atan2(-px, 3 - pz);
      if (s.userData.legs) s.userData.legs.forEach(function (l) { l.rotation.x = -Math.PI / 2; });
      life.add(s);
      var bx = Math.cos(a) * 2.25, bz = 3 + Math.sin(a) * 2.25;
      var bowl = new THREE.Group();
      add6(bowl, cylG(0.2, 0.14, 0.12, 10), mat6(0xe8e0d0), 0, 0.06, 0);
      add6(bowl, cylG(0.17, 0.17, 0.05, 10), mat6(0xf1c27d), 0, 0.12, 0);
      bowl.position.set(bx, 0.88, bz); life.add(bowl);
      eaters.push({ g: s, baseY: -0.30, ph: idx * 2.1, bowl: bowl, bowlY: 0.88 });
    });

    // Yoyilgan ko'rpachada uxlayotgan askarlar
    var beds = [[-7.3, 5.6, 0.35], [7.3, 5.6, -0.35], [0, 9.6, 0]];
    beds.forEach(function (b, idx) {
      var sg = new THREE.Group(); sg.position.set(b[0], 0, b[1]); sg.rotation.y = b[2]; life.add(sg);
      add6(sg, boxG(1.15, 0.12, 2.5), mat6(idx % 2 ? 0x8c231c : 0x154360), 0, 0.06, 0);
      add6(sg, boxG(0.75, 0.16, 0.45), mat6(0xf5e6c4), 0, 0.19, -0.82);
      var sleeper = makePerson6({ tunic: 0x2e6b3a, hat: 0x9aa0a6, belt: 0xd4a347 });
      sleeper.scale.setScalar(0.96);
      sleeper.rotation.x = -Math.PI / 2;
      sleeper.position.set(0, 0.37, 1.02);
      sg.add(sleeper);
      add6(sg, boxG(1.0, 0.10, 1.45), mat6(0x2d6a4f), 0, 0.44, 0.12);
      sleepers.push({ g: sg, ph: idx * 1.9 });
    });

    var l1 = label6('🍲 Ovqat', '#ffd08a', 0.8); l1.position.set(0, 2.7, 3); life.add(l1);
    var l2 = label6('💤 Uyqu', '#cfe8ff', 0.8); l2.position.set(0, 1.85, 8.0); life.add(l2);
    var pl = new THREE.PointLight(0xff8a3a, 0.85, 18); pl.position.set(0, 2.2, 3); life.add(pl);

    c._x6life = life; c._x6eaters = eaters; c._x6sleepers = sleepers;
  }

  function updateCampLife() {
    if (!X3 || !X3.camps) return;
    var camps = X3.camps;
    for (var i = 0; i < camps.length; i++) {
      var c = camps[i];
      if (!c || !c.g) continue;
      if (!c._x6life) buildCampLife(c);
      if (c._x6eaters) c._x6eaters.forEach(function (e) {
        var k = Math.sin(T6 * 3.2 + e.ph);
        e.g.position.y = e.baseY + k * 0.025;
        e.bowl.position.y = e.bowlY + Math.max(0, Math.sin(T6 * 2.4 + e.ph)) * 0.035;
      });
      if (c._x6sleepers) c._x6sleepers.forEach(function (s) {
        s.g.scale.y = 1 + Math.sin(T6 * 1.5 + s.ph) * 0.016;
      });
    }
  }

  function onPalaceLoaded(opts) {
    if (!opts) return;
    palaceRoom = { lv: opts.lv || 1, hw: opts.hw, hd: opts.hd, H: opts.H };
    // Kamerani saroy uchun boshlang'ich holatga qaytarish
    try { if (typeof camYaw === 'number') camYaw = 0; } catch (e) {}
    try { if (typeof camPitch === 'number') camPitch = 0.42; } catch (e) {}
  }

  /* ============================================================
     MODAL OYNALAR
     ============================================================ */
  function injectUI() {
    var st = document.createElement('style');
    st.textContent =
      '#x6m{position:fixed;inset:0;background:rgba(5,8,14,.78);z-index:9500;display:none;align-items:center;justify-content:center;padding:12px}' +
      '#x6m .box{background:linear-gradient(180deg,#2a1d0c,#1a130a);border:2px solid #c9a227;border-radius:14px;color:#f3e3b5;font:13px/1.45 sans-serif;width:min(94vw,600px);max-height:86vh;overflow:auto;padding:12px;touch-action:pan-y;-webkit-overflow-scrolling:touch}' +
      '#x6m .x6head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid rgba(201,162,39,.35);padding-bottom:7px;margin-bottom:8px;font-size:15px;color:#ffe08a}' +
      '#x6m .x6btn{background:#3b2a12;border:1.5px solid #c9a227;color:#ffe08a;border-radius:8px;padding:5px 10px;font:12px/1.2 sans-serif;cursor:pointer}' +
      '#x6m .x6btn.g{background:#1f5c3a;border-color:#7ddc9a;color:#e9ffe9}' +
      '#x6m .x6btn[disabled]{opacity:.45}' +
      '#x6m .x6btn:active{transform:scale(.96)}' +
      '#x6m .x6card{background:rgba(255,255,255,.05);border:1px solid rgba(201,162,39,.3);border-radius:10px;padding:8px;margin:7px 0}';
    document.head.appendChild(st);

    modal6 = document.createElement('div'); modal6.id = 'x6m';
    modal6.innerHTML = '<div class="box" id="x6box"></div>';
    document.body.appendChild(modal6);
    box6 = modal6.querySelector('#x6box');

    modal6.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-x6]') : null;
      if (!el) { if (e.target === modal6) closeModal6(); return; }
      if (el.disabled) return;
      var act = el.getAttribute('data-x6');
      var id = el.getAttribute('data-id');
      if (act === 'close') closeModal6();
      else if (act === 'campaign') { closeModal6(); startCampaignFromPanel(id); }
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      modal6.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
  }

  function showModal6(html) {
    if (!box6) return;
    box6.innerHTML = html;
    modal6.style.display = 'flex';
    box6.scrollTop = 0;
  }
  function closeModal6() { if (modal6) modal6.style.display = 'none'; }

  function openRealmPanel(id) {
    var X = window.__X3, R = null;
    if (X) for (var i = 0; i < X.realms.length; i++) if (X.realms[i].id === id) R = X.realms[i];
    if (!R) return;
    var info = REALM_INFO[id] || { ruler: 'Hukmdor', pop: 20000, title: 'Hukmdor' };
    var STx = X.state, conq = !!STx.conquered[id];
    var ai = realmAI[id];
    var armyTxt = conq ? 'Temuriylar garnizoni nazorat qilmoqda'
      : ai && !ai.dead
        ? (ai.phase === 'march' ? '⚔️ ' + (ai.dest ? ai.dest.name + ' tomon yurishda' : 'yurishda')
          : ai.phase === 'defend' ? '🛡️ Mudofaada'
            : ai.phase === 'return' ? '↩️ Qaytmoqda' : '🏰 Shaharda turibdi')
        : '—';
    var power = R.str < 1000 ? 'zaif' : R.str < 2500 ? "o'rtacha" : R.str < 4200 ? 'kuchli' : 'juda kuchli';
    var popTxt = String(info.pop).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    var h = '<div class="x6head"><b>🏯 ' + R.city + ' saroyi — ' + R.name + '</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>' +
      '<div class="x6card">' +
      '<div style="font-size:15px;color:#ffe08a"><b>' + info.title + ' ' + info.ruler + '</b></div>' +
      '<div>🏙️ Poytaxt: <b>' + R.city + '</b> · 🏯 Saroy: ' + R.city + ' saroyi</div>' +
      '<div>👥 Halqi: <b>' + popTxt + '</b> kishi</div>' +
      '<div>⚔️ Qo\'shin kuchi: <b>' + R.str + '</b> (' + power + ')</div>' +
      '<div>🚩 Holati: <b>' + (conq ? '✅ Temuriylar hukmronligida' : '🏰 Mustaqil davlat') + '</b></div>' +
      '<div>🎖️ Qo\'shini: ' + armyTxt + '</div>' +
      (conq
        ? '<div style="margin-top:5px;color:#9dffb0">Mahalliy xalq va saroy endi Sohibqiron saltanati tarkibida.</div>'
        : '<div style="margin-top:6px"><button class="x6btn g" data-x6="campaign" data-id="' + R.id + '">⚔️ Yurish boshlash</button></div>') +
      '</div>';
    showModal6(h);
  }

  function startCampaignFromPanel(id) {
    if (!window.__X3) return;
    var run = function () { if (window.__X3 && window.__X3.openSetup) window.__X3.openSetup(id); };
    if (typeof GameState !== 'undefined' && GameState.sceneMode !== 'steppe') {
      loadSteppeScene();
      setTimeout(run, 180);
    } else run();
  }

  /* ============================================================
     XARITA QO'SHIMCHALARI
     ============================================================ */
  function drawMapExtras(g, W, s, mapXY) {
    if (!built || !X3 || !ST) return;
    realmObjects.forEach(function (o) {
      var ai = realmAI[o.R.id];
      if (!ai || ai.dead || !ai.col || ST.conquered[o.R.id]) return;
      var p = mapXY(ai.col.position.x, ai.col.position.z, W);
      var rad = Math.max(3, 4.4 * s);
      g.beginPath(); g.arc(p.x, p.y, rad, 0, 7);
      g.fillStyle = hex6(o.R.col); g.fill();
      g.lineWidth = (ai.phase === 'march' || ai.phase === 'defend') ? 2 : 1.2;
      g.strokeStyle = (ai.phase === 'march' || ai.phase === 'defend') ? '#ffd54f' : '#ffffff';
      g.stroke();
      if (ai.phase === 'march' || ai.phase === 'defend') {
        g.beginPath(); g.arc(p.x, p.y, rad + 2.4, 0, 7);
        g.strokeStyle = 'rgba(255,213,79,.65)'; g.lineWidth = 1; g.stroke();
      }
    });
  }

  /* ============================================================
     KAMERA VA SAROY ICHIDAGI HARAKAT
     ============================================================ */
  function readCamAngles() {
    var y = 0, p = 0.42;
    try { if (typeof camYaw === 'number') y = camYaw; } catch (e) {}
    try { if (typeof camPitch === 'number') p = camPitch; } catch (e) {}
    return { yaw: y, pitch: clampF(p, 0.12, 1.08) };
  }

  function palaceCamera(dt) {
    if (!palaceRoom) return;
    var r = palaceRoom, p = playerGroup.position;
    var ca = readCamAngles();
    var cp = Math.cos(ca.pitch), sp = Math.sin(ca.pitch);
    var dist = 8.0 + (r.lv - 1) * 0.7;

    // Kamera uchun xavfsiz chegaralar (zal devorlari ichida qoladi)
    var b = {
      minX: -r.hw + 0.65, maxX: r.hw - 0.65,
      minZ: -r.hd + 0.65, maxZ: r.hd - 0.65,
      minY: 1.05, maxY: r.H - 0.45
    };

    // Orbit yo'nalishi: barmoq bilan gorizontal/vertikal aylantirish
    var offX = Math.sin(ca.yaw) * cp * dist;
    var offZ = Math.cos(ca.yaw) * cp * dist;
    var offY = sp * dist + 0.35;
    var baseY = 1.55;

    // To'siq devorga urilganda kamerani devorga yopishmasdan, joriy nuqtaga yaqinlashtiramiz
    var t = 1;
    function limitAxis(pos, delta, minV, maxV) {
      if (delta > 0.0001) t = Math.min(t, (maxV - pos) / delta);
      else if (delta < -0.0001) t = Math.min(t, (minV - pos) / delta);
    }
    limitAxis(p.x, offX, b.minX, b.maxX);
    limitAxis(p.z, offZ, b.minZ, b.maxZ);
    limitAxis(baseY, offY, b.minY, b.maxY);
    t = clampF(t, 0.16, 1);

    var tx = clampF(p.x + offX * t, b.minX, b.maxX);
    var tz = clampF(p.z + offZ * t, b.minZ, b.maxZ);
    var ty = clampF(baseY + offY * t, b.minY, b.maxY);

    camera.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 10));
    camera.lookAt(p.x, 1.55, p.z);
  }

  /* ============================================================
     ASOSIY SIKL VA HOOKLAR
     ============================================================ */
  function x6Tick(dt) {
    if (built && typeof GameState !== 'undefined' && GameState.started) {
      updateRealmConquest(false);
      updateRealmPeople(dt);
      updateRealmArmies(dt);
    }
    if (typeof GameState !== 'undefined' && GameState.started) {
      updateCampLife();
    }
  }

  var _upp6 = updateProjectilesAndParticles;
  updateProjectilesAndParticles = function (dt) {
    _upp6(dt);
    T6 += dt;
    try { x6Tick(dt); } catch (e) {
      if (!updateProjectilesAndParticles.err6) {
        updateProjectilesAndParticles.err6 = 1;
        console.error('extras6 tick:', e);
      }
    }
  };

  var _ls6 = loadSteppeScene;
  loadSteppeScene = function () {
    _ls6();
    if (built) attachRealmInteractables();
  };

  var _cam6 = updateCamera;
  updateCamera = function (dt) {
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace' && palaceRoom) {
      // Qasr ichida faqat erkin orbit kamera ishlaydi (eski qotib turuvchi kamera aralashmaydi)
      palaceCamera(dt);
      return;
    }
    _cam6(dt);
  };

  function tryInit() {
    if (window.__X3 && window.__X3.root && window.__X3.realms && window.__X3.scene && window.__X3.state) {
      if (!built) buildRealmExtras();
      return;
    }
    if (++initTries < 250) setTimeout(tryInit, 100);
  }

  // Eski oila saqlash ma'lumotlarini tozalash
  try { localStorage.removeItem('x6_oila_v1'); } catch (e) {}
  injectUI();
  setTimeout(tryInit, 60);

  window.__X6 = {
    onPalaceLoaded: onPalaceLoaded,
    drawMapExtras: drawMapExtras,
    openRealmPanel: openRealmPanel
  };
})();
