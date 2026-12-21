/* ============================================================
   extras6.js — Tirik dunyo va oila:
   - Boshqa davlatlarning saroylari, halqi (aholisi), qo'shinlari
   - Boshqa davlat qo'shinlarining yurishlari (AI)
   - Saroyda alohida "Oila xonasi"
   - Qizga uylanish (3 nomzod), xotin va uning fazilatlari
   - Siz yurishda bo'lganda xotiningiz saltanatni boshqaradi
   Asosiy o'yin kodini buzmasdan, extras5 dan keyin ishlaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X6_LOADED) return;
  window.__X6_LOADED = true;
  if (typeof THREE === 'undefined') return;

  var SAVE_KEY = 'x6_oila_v1';
  var T6 = 0;

  /* ---------- KELIN NOMZODLARI ---------- */
  var GIRLS = [
    {
      id: 'saroybonu', name: 'Saroybonu', emoji: '👸', trait: 'Oqila',
      desc: "Saroy ilm-fani va hisob-kitobni biladi. Xazina va soliq ishlarida ustoz.",
      bonus: "Soliq daromadi ko'proq (yurishda +35%)",
      bonusType: 'tax', tunic: 0x8e44ad, hat: 0xf5e6c4, hair: 0x24160e
    },
    {
      id: 'humoyun', name: 'Humoyun', emoji: '🏹', trait: 'Jasur',
      desc: "Harbiy yurishlar va qo'shin to'plashni yaxshi biladi.",
      bonus: "Yurishda qo'shin to'plab beradi va saltanatni qo'riqlaydi",
      bonusType: 'army', tunic: 0x1f618d, hat: 0xd4a347, hair: 0x1a0f0a
    },
    {
      id: 'laylo', name: 'Laylo', emoji: '🌸', trait: 'Mehribon',
      desc: "Uy-joy va oshxona ishlarida usta, xalqni o'ziga tortadi.",
      bonus: "Oziq-ovqat va aholi o'sishi ko'proq (yurishda +40%)",
      bonusType: 'home', tunic: 0xc0392b, hat: 0xf5e6c4, hair: 0x3b2314
    }
  ];

  var F = {
    married: false, wifeId: null, wifeName: '', wifeTrait: '', wifeBonus: '', bonusType: '',
    affection: 60, reignGold: 0, reignFood: 0, taxT: 0, foodT: 0, armyT: 0,
    lastGovToast: -999, _wasDeployed: false, lastLine: ''
  };

  function loadF() {
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (j && typeof j === 'object') {
        F.married = !!j.married;
        F.wifeId = j.wifeId || null;
        F.wifeName = j.wifeName || '';
        F.wifeTrait = j.wifeTrait || '';
        F.wifeBonus = j.wifeBonus || '';
        F.bonusType = j.bonusType || '';
        F.affection = typeof j.affection === 'number' ? j.affection : 60;
        F.reignGold = j.reignGold || 0;
        F.reignFood = j.reignFood || 0;
      }
    } catch (e) {}
    if (F.married && !findGirl(F.wifeId)) { F.married = false; F.wifeId = null; }
  }
  function saveF() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        married: F.married, wifeId: F.wifeId, wifeName: F.wifeName,
        wifeTrait: F.wifeTrait, wifeBonus: F.wifeBonus, bonusType: F.bonusType,
        affection: F.affection, reignGold: F.reignGold, reignFood: F.reignFood
      }));
    } catch (e) {}
  }
  function findGirl(id) {
    for (var i = 0; i < GIRLS.length; i++) if (GIRLS[i].id === id) return GIRLS[i];
    return null;
  }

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

  function makeWoman6(girl) {
    var g = new THREE.Group();
    var dress = mat6(girl.tunic), skin = mat6(0xf1c27d), hair = mat6(girl.hair || 0x24160e);
    var gold = mat6(0xffd54f), cream = mat6(0xf5e6c4), dark = mat6(0x2b1d0c);
    add6(g, cylG(0.26, 0.58, 1.1, 12), dress, 0, 0.55, 0);
    add6(g, boxG(0.56, 0.62, 0.34), dress, 0, 1.32, 0);
    add6(g, boxG(0.6, 0.11, 0.38), gold, 0, 1.04, 0);
    add6(g, cylG(0.085, 0.075, 0.58, 8), dress, -0.36, 1.28, 0, 0, 0, 0.22);
    add6(g, cylG(0.085, 0.075, 0.58, 8), dress, 0.36, 1.28, 0, 0, 0, -0.22);
    add6(g, sphG(0.24, 10, 8), skin, 0, 1.98, 0);
    add6(g, sphG(0.265, 10, 8), hair, 0, 2.05, -0.07);
    add6(g, sphG(0.05, 6, 5), dark, -0.085, 2.02, 0.22);
    add6(g, sphG(0.05, 6, 5), dark, 0.085, 2.02, 0.22);
    add6(g, cylG(0.22, 0.3, 0.14, 10), gold, 0, 2.22, 0);
    add6(g, sphG(0.055, 6, 5), mat6(0xc0392b), 0, 2.25, 0.22);
    add6(g, cylG(0.09, 0.06, 0.95, 6), hair, 0, 1.55, -0.2);
    add6(g, boxG(0.18, 0.07, 0.05), gold, 0, 1.62, 0.18);
    add6(g, boxG(0.7, 0.9, 0.08), cream, 0, 1.42, -0.22);
    g.userData.legs = [];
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
  var modal6 = null, box6 = null, govEl = null, initTries = 0, lastWorldToast = -999;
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
    interactables.forEach(function (it) { if (it && it.type === 'realm_palace') existing[it.realmId] = it; });
    realmObjects.forEach(function (o) {
      var lab = realmPalaceLabel(o.R);
      if (existing[o.R.id]) { existing[o.R.id].label = lab; return; }
      interactables.push({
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
            toast6('⚠️ ' + R.name + " qo'shini poytaxt yaqiniga yetib keldi!" + (F.married && ST.deployed ? ' 👸 ' + F.wifeName + ' ularni ortga qaytardi.' : ''));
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
     SAROYDA OILA XONASI
     ============================================================ */
  var roomWomen = [];

  function removeInteractablesByType(types) {
    for (var i = interactables.length - 1; i >= 0; i--) {
      if (interactables[i] && types.indexOf(interactables[i].type) !== -1) interactables.splice(i, 1);
    }
  }

  function buildRoomWomen(r) {
    removeInteractablesByType(['x6_girl', 'x6_wife']);
    roomWomen = [];
    var gx0 = r.x0 + r.roomW * 0.22;
    var gxStep = r.roomW * 0.27;
    GIRLS.forEach(function (girl, idx) {
      var model = makeWoman6(girl);
      model.position.set(gx0 + idx * gxStep, 0, r.z0 + 1.8);
      model.rotation.y = 0;
      worldGroup.add(model);
      roomWomen.push({ id: girl.id, model: model, girl: girl });
    });
    if (F.married) {
      roomWomen.forEach(function (w) {
        if (w.id === F.wifeId) {
          w.model.visible = true;
          w.model.position.set(r.x0 + r.roomW * 0.38, 0, r.roomZ);
          w.model.rotation.y = -Math.PI / 2;
          interactables.push({
            mesh: w.model, range: 3.2, type: 'x6_wife',
            label: '👸 Xotinim: ' + w.girl.name + ' — gaplashish va boshqaruv',
            action: openWifePanel
          });
        } else {
          w.model.visible = false;
        }
      });
    } else {
      roomWomen.forEach(function (w) {
        w.model.visible = true;
        interactables.push({
          mesh: w.model, range: 1.6, type: 'x6_girl',
          label: '👸 ' + w.girl.name + ' bilan tanishish',
          action: function () { openMarriagePanel(w.id); }
        });
      });
    }
  }

  function onPalaceLoaded(opts) {
    if (!opts) return;
    var hw = opts.hw, hd = opts.hd, H = opts.H, lv = opts.lv || 1;
    var roomW = Math.min(10, Math.max(7.2, hw * 0.72));
    var roomD = Math.min(11, Math.max(8.5, hd * 0.75));
    var roomZ = 2;
    var doorW = 3.4, doorH = Math.min(3.9, H - 1.8);
    var x0 = hw, x1 = hw + roomW, z0 = roomZ - roomD / 2, z1 = roomZ + roomD / 2;
    palaceRoom = {
      hw: hw, hd: hd, H: H, x0: x0, x1: x1, z0: z0, z1: z1,
      roomZ: roomZ, doorHalf: doorW / 2, roomW: roomW, roomD: roomD
    };
    if (window.__K4 && window.__K4.setPalaceBounds) window.__K4.setPalaceBounds({ hw: hw + roomW, hd: hd, h: H });

    var wallColor = opts.wallColor != null ? opts.wallColor : 0x8a7454;
    var floorColor = opts.floorColor != null ? opts.floorColor : 0xc9b48a;
    var trimColor = opts.trimColor != null ? opts.trimColor : 0xd4a347;
    var carpetColor = opts.carpetColor != null ? opts.carpetColor : 0x154360;

    // Eski o'ng devorni, uning hoshiyasini va eshik oldidagi ustunni olib tashlash
    var dimsD = opts.dims && opts.dims.d ? opts.dims.d : hd * 2;
    for (var i = worldGroup.children.length - 1; i >= 0; i--) {
      var c = worldGroup.children[i];
      if (!c || !c.isMesh || !c.geometry) continue;
      var remove = false;
      if (c.geometry.type === 'PlaneGeometry' &&
        Math.abs(c.position.x - hw) < 0.35 && Math.abs(c.position.z) < 0.35 && Math.abs(c.position.y - H / 2) < 0.35) remove = true;
      if (c.geometry.type === 'BoxGeometry' && c.geometry.parameters &&
        Math.abs(c.position.x - (hw - 0.15)) < 0.3 && Math.abs(c.position.z) < 0.3 &&
        Math.abs((c.geometry.parameters.width || 0) - dimsD) < 0.15) remove = true;
      if (Math.abs(c.position.x - (hw - 2.4)) < 0.35 && Math.abs(c.position.z - roomZ) < 2.8) remove = true;
      if (remove) worldGroup.remove(c);
    }
    function wall6(w, h, x, y, z, ry) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat6d(wallColor));
      m.position.set(x, y, z); m.rotation.y = ry; worldGroup.add(m); return m;
    }
    var segA = (roomZ - doorW / 2) - (-hd);
    var segB = hd - (roomZ + doorW / 2);
    if (segA > 0.1) wall6(segA, H, hw, H / 2, (-hd + (roomZ - doorW / 2)) / 2, -Math.PI / 2);
    if (segB > 0.1) wall6(segB, H, hw, H / 2, ((roomZ + doorW / 2) + hd) / 2, -Math.PI / 2);
    if (H > doorH) wall6(doorW, H - doorH, hw, doorH + (H - doorH) / 2, roomZ, -Math.PI / 2);

    // Eshik ramkasi va pardalari
    [roomZ - doorW / 2, roomZ + doorW / 2].forEach(function (z) {
      add6(worldGroup, boxG(0.5, doorH + 0.35, 0.5), mat6(trimColor), hw, (doorH + 0.35) / 2, z);
    });
    add6(worldGroup, boxG(0.55, 0.5, doorW + 1.0), mat6(trimColor), hw, doorH + 0.35, roomZ);
    [roomZ - doorW / 2 + 0.42, roomZ + doorW / 2 - 0.42].forEach(function (z) {
      add6(worldGroup, boxG(0.14, doorH - 0.3, 0.55), mat6(0x8c231c), hw - 0.05, (doorH - 0.3) / 2, z);
    });

    // Xona pollari va gilamlar
    add6(worldGroup, boxG(roomW, 0.3, roomD), mat6(floorColor), (x0 + x1) / 2, -0.15, roomZ);
    function carpet6(w, d, col, y) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat6(col));
      m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, roomZ); worldGroup.add(m); return m;
    }
    carpet6(roomW - 2.2, roomD - 2.4, carpetColor, 0.02);
    carpet6(roomW - 3.6, roomD - 3.8, 0xd4a347, 0.03);
    carpet6(roomW - 4.6, roomD - 4.8, carpetColor, 0.04);

    // Xona devorlari va shifti
    wall6(roomD, H, x1, H / 2, roomZ, -Math.PI / 2);
    wall6(roomW, H, (x0 + x1) / 2, H / 2, z0, 0);
    wall6(roomW, H, (x0 + x1) / 2, H / 2, z1, Math.PI);
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), mat6(lv === 1 ? 0x2f2a22 : 0x3a2c1a));
    ceil.rotation.x = Math.PI / 2; ceil.position.set((x0 + x1) / 2, H, roomZ); worldGroup.add(ceil);

    // Devor bezaklari
    [[x1 - 0.08, roomZ, -Math.PI / 2, roomD], [(x0 + x1) / 2, z0 + 0.08, 0, roomW], [(x0 + x1) / 2, z1 - 0.08, Math.PI, roomW]].forEach(function (t) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(t[3], 0.28, 0.2), mat6(trimColor));
      m.position.set(t[0], 1.2, t[1]); m.rotation.y = t[2]; worldGroup.add(m);
      var m2 = m.clone(); m2.position.y = H - 1.1; worldGroup.add(m2);
    });

    // Katta oilaviy karavot
    var bedX = x1 - 1.7, bedZ = z1 - 2.4;
    var bedBase = add6(worldGroup, boxG(2.5, 0.5, 3.4), mat6(0x5c3818), bedX, 0.25, bedZ);
    add6(worldGroup, boxG(2.3, 0.3, 3.2), mat6(0x8c231c), bedX, 0.62, bedZ);
    add6(worldGroup, boxG(1.8, 0.22, 0.7), mat6(0xf5e6c4), bedX, 0.88, bedZ - 1.2);
    [[-1.25, -1.6], [1.25, -1.6], [-1.25, 1.6], [1.25, 1.6]].forEach(function (p) {
      add6(worldGroup, cylG(0.09, 0.09, 2.8, 6), mat6(0x5c3818), bedX + p[0], 1.4, bedZ + p[1]);
    });
    add6(worldGroup, boxG(2.8, 0.18, 3.7), mat6(trimColor), bedX, 2.85, bedZ);
    interactables.push({ mesh: bedBase, range: 3.8, type: 'x6_bed', label: '🛏️ Oilaviy yotoqxona: dam olish', action: wifeRoomRest });

    // Kiyinish stoli, oyna va gullar
    var tableX = x0 + 2.4, tableZ = z1 - 1.5;
    add6(worldGroup, boxG(2.2, 0.75, 1.0), mat6(0x5c3818), tableX, 0.38, tableZ);
    add6(worldGroup, boxG(2.0, 0.06, 0.8), mat6(trimColor), tableX, 0.78, tableZ);
    add6(worldGroup, boxG(1.2, 1.6, 0.12), mat6(0xd4a347), tableX, 1.7, tableZ + 0.48);
    add6(worldGroup, boxG(1.0, 1.4, 0.06), mat6(0xbfe3ea), tableX, 1.7, tableZ + 0.42);
    add6(worldGroup, cylG(0.16, 0.22, 0.45, 8), mat6(0x1f618d), tableX - 0.65, 1.03, tableZ);
    add6(worldGroup, sphG(0.28, 8, 6), mat6(0xe74c3c), tableX - 0.65, 1.45, tableZ);
    add6(worldGroup, sphG(0.2, 8, 6), mat6(0xf1c40f), tableX - 0.45, 1.36, tableZ + 0.05);

    // Chiroq
    var lamp = new THREE.PointLight(0xffc070, 0.9, 16);
    lamp.position.set((x0 + x1) / 2, H - 1.8, roomZ); worldGroup.add(lamp);
    add6(worldGroup, cylG(0.05, 0.05, 1.2, 5), mat6(0x4a3a1a), (x0 + x1) / 2, H - 1.0, roomZ);
    add6(worldGroup, sphG(0.3, 8, 6), mat6(0xffd54f), (x0 + x1) / 2, H - 1.7, roomZ);

    // Sandiq / shkaf
    add6(worldGroup, boxG(1.6, 1.8, 0.9), mat6(0x5c3818), x1 - 1.0, 0.9, z0 + 1.3);
    add6(worldGroup, boxG(1.7, 0.14, 1.0), mat6(trimColor), x1 - 1.0, 1.82, z0 + 1.3);

    // Eshik ustidagi yozuv
    var sign = label6('👸 Oila xonasi', '#ffe08a', 0.9);
    sign.position.set(hw - 0.6, doorH + 1.25, roomZ); worldGroup.add(sign);

    buildRoomWomen(palaceRoom);
  }

  function wifeRoomRest() {
    if (GameState.sleeping) return;
    GameState.sleeping = true;
    try { if (typeof sleepOv !== 'undefined' && sleepOv) sleepOv.style.opacity = 1; } catch (e) {}
    setTimeout(function () {
      if (GameState.hour >= 12) GameState.day++;
      GameState.hour = 7; GameState.energy = 100; GameState.hp = GameState.maxHp;
      GameState.hunger = Math.max(10, GameState.hunger - 15);
      if (typeof updateHUD === 'function') updateHUD();
      if (window.__K4 && window.__K4.save) window.__K4.save();
    }, 1600);
    setTimeout(function () { try { if (typeof sleepOv !== 'undefined' && sleepOv) sleepOv.style.opacity = 0; } catch (e) {} }, 3000);
    setTimeout(function () {
      GameState.sleeping = false;
      toast6('☀️ Yangi kun! Kun ' + GameState.day + '. ' + (F.married ? F.wifeName + ' bilan yaxshi dam oldingiz.' : 'Yaxshi dam oldingiz.'));
    }, 3800);
  }

  /* ============================================================
     MODAL OYNALAR
     ============================================================ */
  function injectUI() {
    var st = document.createElement('style');
    st.textContent =
      '#x6m{position:fixed;inset:0;background:rgba(5,8,14,.78);z-index:9500;display:none;align-items:center;justify-content:center;padding:12px}' +
      '#x6m .box{background:linear-gradient(180deg,#2a1d0c,#1a130a);border:2px solid #c9a227;border-radius:14px;color:#f3e3b5;font:13px/1.45 sans-serif;width:min(94vw,560px);max-height:84vh;overflow:auto;padding:12px;touch-action:pan-y;-webkit-overflow-scrolling:touch}' +
      '#x6m .x6head{display:flex;justify-content:space-between;align-items:center;gap:8px;border-bottom:1px solid rgba(201,162,39,.35);padding-bottom:7px;margin-bottom:8px;font-size:15px;color:#ffe08a}' +
      '#x6m .x6btn{background:#3b2a12;border:1.5px solid #c9a227;color:#ffe08a;border-radius:8px;padding:5px 10px;font:12px/1.2 sans-serif;cursor:pointer}' +
      '#x6m .x6btn.g{background:#1f5c3a;border-color:#7ddc9a;color:#e9ffe9}' +
      '#x6m .x6btn:active{transform:scale(.96)}' +
      '#x6m .x6card{background:rgba(255,255,255,.05);border:1px solid rgba(201,162,39,.3);border-radius:10px;padding:8px;margin:7px 0}' +
      '#x6m .x6res{font-size:12px;color:#f0d99a;margin-bottom:6px}' +
      '#x6m .x6grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}' +
      '#x6m .x6girl{border:1px solid rgba(201,162,39,.35);border-radius:10px;padding:8px;background:rgba(0,0,0,.18)}' +
      '#x6m .x6girl h4{margin:0 0 3px;color:#ffe08a;font-size:14px}' +
      '#x6m .x6bonus{color:#9dffb0;font-size:11.5px;margin:4px 0}' +
      '#x6gov{position:fixed;left:8px;top:132px;z-index:11;display:none;background:linear-gradient(180deg,rgba(42,29,12,.96),rgba(20,14,7,.96));border:1.5px solid #c9a227;border-radius:8px;color:#ffe8b0;font:11px/1.35 sans-serif;padding:5px 8px;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,.55)}';
    document.head.appendChild(st);

    modal6 = document.createElement('div'); modal6.id = 'x6m';
    modal6.innerHTML = '<div class="box" id="x6box"></div>';
    document.body.appendChild(modal6);
    box6 = modal6.querySelector('#x6box');

    govEl = document.createElement('div'); govEl.id = 'x6gov';
    document.body.appendChild(govEl);

    modal6.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-x6]') : null;
      if (!el) { if (e.target === modal6) closeModal6(); return; }
      var act = el.getAttribute('data-x6');
      if (act === 'close') closeModal6();
      else if (act === 'marry') tryMarry(el.getAttribute('data-id'));
      else if (act === 'talk') { F.lastLine = wifeLine(); saveF(); openWifePanel(); }
      else if (act === 'gift') giftWife();
      else if (act === 'campaign') { var id = el.getAttribute('data-id'); closeModal6(); startCampaignFromPanel(id); }
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      modal6.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
  }

  function showModal6(html) {
    if (!box6) return;
    box6.innerHTML = html;
    modal6.style.display = 'flex';
  }
  function closeModal6() { if (modal6) modal6.style.display = 'none'; }

  function openMarriagePanel(focusId) {
    if (F.married) { openWifePanel(); return; }
    var K = window.__K4 && window.__K4.state;
    var food = K ? Math.floor(K.food) : 0;
    var h = '<div class="x6head"><b>💍 Uylanish — kelin tanlang</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>' +
      '<div class="x6res">🪙 Oltin: <b>' + Math.floor(GameState.gold) + '</b> · 🌾 Oziq-ovqat: <b>' + food + '</b> · To\'y ziyofati: <b>100 🪙 + 20 🌾</b></div>' +
      '<div style="margin-bottom:6px">Saroyingizdagi oila xonasida uchta nomzod bor. Qaysi qizga uylanmoqchisiz? Uylanganingizdan so\'ng xotiningiz shu xonada yashaydi va siz boshqa davlatga yurish qilganingizda saltanatni boshqarib turadi.</div>' +
      '<div class="x6grid">';
    GIRLS.forEach(function (g) {
      h += '<div class="x6girl" style="' + (focusId === g.id ? 'border-color:#ffd54f;box-shadow:0 0 10px rgba(255,213,79,.25)' : '') + '">' +
        '<h4>' + g.emoji + ' ' + g.name + ' <span style="color:#d8c08a;font-weight:400">· ' + g.trait + '</span></h4>' +
        '<div style="font-size:12px;color:#e8d8b0">' + g.desc + '</div>' +
        '<div class="x6bonus">✨ ' + g.bonus + '</div>' +
        '<button class="x6btn g" data-x6="marry" data-id="' + g.id + '">💍 Uylanish (100🪙 + 20🌾)</button>' +
        '</div>';
    });
    h += '</div>';
    showModal6(h);
  }

  function openWifePanel() {
    if (!F.married) { openMarriagePanel(); return; }
    var g = findGirl(F.wifeId) || { emoji: '👸', name: F.wifeName, trait: F.wifeTrait, desc: '', bonus: F.wifeBonus };
    var deployed = !!(window.__X3 && window.__X3.state && window.__X3.state.deployed);
    var h = '<div class="x6head"><b>👸 Xotinim: ' + g.emoji + ' ' + g.name + '</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>' +
      '<div class="x6card">' +
      '<div style="font-size:14px;color:#ffe08a"><b>' + g.name + '</b> · ' + (F.wifeTrait || g.trait) + '</div>' +
      '<div style="margin-top:3px">' + (g.desc || '') + '</div>' +
      '<div class="x6bonus">✨ ' + (F.wifeBonus || g.bonus) + '</div>' +
      '<div>💖 Mehribonlik: <b>' + Math.floor(F.affection) + '</b>/100</div>' +
      '</div>' +
      '<div class="x6card">' +
      (deployed
        ? '<div style="color:#9dffb0"><b>⚔️ Siz yurishdasiz — ' + F.wifeName + ' saltanatni boshqarayapti!</b></div><div>U soliq yig\'adi, qishloq va saroy ishlarini nazorat qiladi. Hozirgacha yig\'ilgan: 🪙 +' + Math.floor(F.reignGold) + ' · 🌾 +' + Math.floor(F.reignFood) + '</div>'
        : '<div><b>🏯 Siz saroyda — ' + F.wifeName + ' sizni kutmoqda.</b></div><div>Siz boshqa davlatga yurish qilsangiz, u davlatni boshqarib turadi va soliq yig\'adi.</div>') +
      '</div>' +
      (F.lastLine ? '<div class="x6card" style="font-style:italic;color:#f5e6c4">' + F.lastLine + '</div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="x6btn g" data-x6="talk">💬 Suhbatlashish</button>' +
      '<button class="x6btn" data-x6="gift">🎁 Sovg\'a berish (20🪙)</button>' +
      '<button class="x6btn" data-x6="close">✕ Yopish</button>' +
      '</div>';
    showModal6(h);
  }

  function tryMarry(id) {
    if (F.married) { openWifePanel(); return; }
    var girl = findGirl(id); if (!girl) return;
    var K = window.__K4 && window.__K4.state;
    if (GameState.gold < 100) { toast6('⚠️ To\'y ziyofati uchun 100 oltin kerak!'); return; }
    if (K && K.food < 20) { toast6('⚠️ To\'y ziyofati uchun 20 ta oziq-ovqat kerak!'); return; }
    GameState.gold -= 100;
    if (K) K.food = Math.max(0, K.food - 20);
    F.married = true; F.wifeId = girl.id; F.wifeName = girl.name;
    F.wifeTrait = girl.trait; F.wifeBonus = girl.bonus; F.bonusType = girl.bonusType;
    F.affection = 60; F.reignGold = 0; F.reignFood = 0; F.taxT = 0; F.foodT = 0; F.armyT = 0;
    F.lastLine = ''; F.lastGovToast = -999; F._wasDeployed = false;
    saveF();
    if (window.__K4 && window.__K4.save) window.__K4.save();
    try { if (typeof AudioSys !== 'undefined' && AudioSys.coin) AudioSys.coin(); } catch (e) {}
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof worldGroup !== 'undefined' && palaceRoom) buildRoomWomen(palaceRoom);
    openWifePanel();
    toast6('💍 To\'y bo\'ldi! Xotiningiz ' + girl.name + ' saroydagi oila xonasida yashaydi. Siz yurishda bo\'lganda u saltanatni boshqaradi!', 5000);
  }

  function wifeLine() {
    var deployed = !!(window.__X3 && window.__X3.state && window.__X3.state.deployed);
    var arr;
    if (deployed) {
      arr = [
        '"Saltanat ishlari joyida, amirim. Soliq va karvonlarni o\'zim nazorat qilyapman."',
        '"Siz yurishda bo\'lganingizda qishloq va saroy tinchligini saqlayman."',
        '"Xavotir olmang, qo\'shin va xazina hisobini yuritib turaman."'
      ];
    } else if (F.bonusType === 'tax') {
      arr = ['"Bugun xazina hisobini ko\'rib chiqdim, soliqlar to\'liq kelmoqda."', '"Agar yurishga chiqsangiz, davlat ishlarini o\'zim boshqaraman."'];
    } else if (F.bonusType === 'army') {
      arr = ['"Yurishga chiqsangiz, orqada qolgan qo\'shinni to\'plab turaman."', '"Chegaradagi qo\'shinlarni kuzatib turibman, amirim."'];
    } else {
      arr = ['"Oshxona va qishloq aholisi uchun yangi zaxira tayyorlatdim."', '"Siz yurishda bo\'lsangiz, xalqning g\'amini o\'zim yeyman."'];
    }
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function giftWife() {
    if (!F.married) return;
    if (GameState.gold < 20) { toast6('⚠️ Sovg\'a uchun 20 oltin kerak!'); return; }
    GameState.gold -= 20;
    F.affection = Math.min(100, (F.affection || 60) + 8);
    F.lastLine = '"Rahmat, amirim! Sovg\'angiz juda chiroyli."';
    saveF();
    if (typeof updateHUD === 'function') updateHUD();
    openWifePanel();
    toast6('🎁 Sovg\'a berildi. Xotinigiz xursand!');
  }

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
     XOTININING DAVLATNI BOSHQARUVI
     ============================================================ */
  function updateGovBadge() {
    if (!govEl) return;
    var STx = window.__X3 && window.__X3.state;
    var deployed = !!(STx && STx.deployed);
    if (F.married && deployed && typeof GameState !== 'undefined' && GameState.started) {
      govEl.style.display = 'block';
      govEl.innerHTML = '👸 <b>' + F.wifeName + '</b> saltanatni boshqarayapti<br>🪙 +' + Math.floor(F.reignGold) + ' · 🌾 +' + Math.floor(F.reignFood) + ' · 💖 ' + Math.floor(F.affection);
    } else {
      govEl.style.display = 'none';
    }
  }

  function wifeTick(dt) {
    if (!F.married || typeof GameState === 'undefined' || !GameState.started) return;
    var X = window.__X3, STx = X && X.state, K = window.__K4 && window.__K4.state;
    var deployed = !!(STx && STx.deployed);

    if (deployed !== F._wasDeployed) {
      F._wasDeployed = deployed;
      if (deployed) {
        F.reignGold = 0; F.reignFood = 0; F.lastGovToast = -999;
        toast6('👸 ' + F.wifeName + ' saltanatni boshqarishni o\'z zimmasiga oldi!', 4500);
      } else {
        toast6('👸 ' + F.wifeName + ' boshqaruvni sizga qaytardi. Saltanatda hamma ish joyida!', 4500);
      }
      updateGovBadge();
    }

    // Soliq bonuslari
    F.taxT += dt;
    if (F.taxT >= 15) {
      F.taxT = 0;
      var lv = K ? Math.max(1, K.villageLevel | 0) : 1;
      var base = 4 + lv * 2;
      if (F.bonusType === 'tax') base = Math.round(base * (deployed ? 2.1 : 1.5));
      else base = Math.round(base * (deployed ? 1.15 : 0.8));
      GameState.gold += base;
      F.reignGold += base;
      if (deployed && T6 - F.lastGovToast > 28) {
        F.lastGovToast = T6;
        toast6('👸 ' + F.wifeName + ' davlatni boshqarib turibdi: soliqdan +' + base + '🪙');
      }
      if (typeof updateHUD === 'function') updateHUD();
      saveF();
    }

    // Oziq-ovqat va aholi o'sishi
    F.foodT += dt;
    if (F.foodT >= 20) {
      F.foodT = 0;
      if (K) {
        var addFood = (F.bonusType === 'home' ? (deployed ? 4.5 : 3) : (deployed ? 1.8 : 1.0)) + (K.villageLevel || 1) * 0.25;
        K.food += addFood; F.reignFood += addFood;
        var popAdd = (F.bonusType === 'home' ? (deployed ? 3 : 2) : 1) * ((K.villageLevel || 1) * 0.3);
        K.population += popAdd;
        if (window.__K4 && window.__K4.save) window.__K4.save();
      }
      saveF();
    }

    // Jasur xotin yurishda qo'shin to'plab beradi
    if (F.bonusType === 'army' && deployed && STx) {
      F.armyT += dt;
      if (F.armyT >= 25) {
        F.armyT = 0;
        var cap = 300 + (STx.camps ? STx.camps.length : 0) * 1000;
        var d = STx.deployed;
        var total = STx.army.inf + STx.army.cav + (d ? d.inf + d.cav : 0);
        var room = cap - total;
        if (room > 0) {
          var addI = Math.min(12, room); STx.army.inf += addI; room -= addI;
          var addC = Math.min(4, room); STx.army.cav += addC;
          toast6('👸 ' + F.wifeName + ' yurishdagi qo\'shinga yordamchi yubordi: +' + addI + ' piyoda' + (addC ? ', +' + addC + ' otliq' : ''));
          if (typeof updateHUD === 'function') updateHUD();
        }
      }
    } else {
      F.armyT = 0;
    }
    updateGovBadge();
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
    if (F.married && ST.deployed) {
      var cp = mapXY(0, 0, W), r = Math.max(4, 6 * s);
      g.beginPath(); g.arc(cp.x, cp.y - r * 2.8, r, 0, 7);
      g.fillStyle = '#9dffb0'; g.fill(); g.strokeStyle = '#1f5c3a'; g.lineWidth = 1.5; g.stroke();
    }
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
    if (typeof GameState !== 'undefined' && GameState.started) wifeTick(dt);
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

  var _upm6 = updatePlayerMovement;
  updatePlayerMovement = function (dt, el) {
    var prevX = playerGroup.position.x;
    _upm6(dt, el);
    if (GameState.sceneMode === 'palace' && palaceRoom) {
      var p = playerGroup.position, r = palaceRoom;
      var inDoorZ = Math.abs(p.z - r.roomZ) <= r.doorHalf - 0.55;
      if (p.x > r.hw + 0.6) {
        p.x = Math.min(r.x1 - 1.3, p.x);
        p.z = Math.max(r.z0 + 1.1, Math.min(r.z1 - 1.1, p.z));
        if (!inDoorZ) p.x = Math.max(r.hw + 0.6, p.x);
      } else if (p.x > r.hw - 2.2) {
        if (!inDoorZ) p.x = prevX >= r.hw + 0.5 ? r.hw + 0.6 : r.hw - 2.2;
      }
    }
  };

  var _cam6 = updateCamera;
  updateCamera = function (dt) {
    _cam6(dt);
    if (GameState.sceneMode === 'palace' && palaceRoom && playerGroup.position.x > palaceRoom.hw - 1.6) {
      var r = palaceRoom, p = playerGroup.position;
      var tx = Math.max(r.hw + 1.5, Math.min(r.x1 - 1.4, p.x + 1.0));
      var ty = Math.min(r.H - 1.2, 6.0);
      var tz = Math.max(r.z0 + 1.2, Math.min(r.z1 - 1.0, p.z + 6.0));
      camera.position.lerp(new THREE.Vector3(tx, ty, tz), Math.min(1, dt * 6.5));
      camera.lookAt(p.x, 1.6, p.z - 2.2);
    }
  };

  var _uh6 = updateHUD;
  updateHUD = function () {
    _uh6();
    updateGovBadge();
  };

  function tryInit() {
    if (window.__X3 && window.__X3.root && window.__X3.realms && window.__X3.scene && window.__X3.state) {
      if (!built) buildRealmExtras();
      return;
    }
    if (++initTries < 250) setTimeout(tryInit, 100);
  }

  loadF();
  injectUI();
  updateGovBadge();
  setTimeout(tryInit, 60);

  window.__X6 = {
    state: F, girls: GIRLS,
    onPalaceLoaded: onPalaceLoaded,
    drawMapExtras: drawMapExtras,
    openMarriagePanel: openMarriagePanel,
    openWifePanel: openWifePanel,
    openRealmPanel: openRealmPanel,
    isMarried: function () { return F.married; },
    getWife: function () { return findGirl(F.wifeId); }
  };
})();
