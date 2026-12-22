/* ============================================================
   extras6.js — Tirik dunyo, katta saroy va oila:
   - Boshqa davlatlarning saroylari, malikalari, halqi va qo'shinlari
   - Kengaytirilgan saroy: 5 ta alohida xotin xonasi, kelinlar xonasi, hovuz
   - 5 tagacha xotin olish; saroy malikalari va boshqa davlat malikalari
   - Har bir xotin o'z xonasida yashaydi; hovuzga chaqirib birga cho'milish
   - Xotinlar saltanatni boshqaradi (yurish paytida)
   - Harbiy lagerlarda askarlar olov atrofida ovqatlanadi va uxlaydi
   - Saroy ichida ham kamerani barmoq bilan aylantirish
   Asosiy o'yin kodini buzmasdan, extras5 dan keyin ishlaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X6_LOADED) return;
  window.__X6_LOADED = true;
  if (typeof THREE === 'undefined') return;

  var SAVE_KEY = 'x6_oila_v1';
  var T6 = 0;
  var MAX_WIVES = 5;

  /* ---------- KELIN VA MALIKALAR ---------- */
  var GIRLS = [
    {
      id: 'himoyatbegim', name: 'Himoyatbegim', emoji: '👸', trait: 'Oqila',
      desc: "Saroy ilm-fani va hisob-kitobni biladi. Xazina va soliq ishlarida ustoz.",
      bonus: "Soliq daromadi ko'proq (yurishda +35%)",
      bonusType: 'tax', tunic: 0x8e44ad, hat: 0xf5e6c4, hair: 0x24160e
    },
    {
      id: 'sevinch', name: 'Sevinch', emoji: '🏹', trait: 'Jasur',
      desc: "Harbiy yurishlar va qo'shin to'plashni yaxshi biladi.",
      bonus: "Yurishda qo'shin to'plab beradi va saltanatni qo'riqlaydi",
      bonusType: 'army', tunic: 0x1f618d, hat: 0xd4a347, hair: 0x1a0f0a
    },
    {
      id: 'dilnura', name: 'Dilnura', emoji: '🌸', trait: 'Mehribon',
      desc: "Uy-joy va oshxona ishlarida usta, xalqni o'ziga tortadi.",
      bonus: "Oziq-ovqat va aholi o'sishi ko'proq (yurishda +40%)",
      bonusType: 'home', tunic: 0xc0392b, hat: 0xf5e6c4, hair: 0x3b2314
    },
    /* Boshqa davlatlar malikalari */
    {
      id: 'aziza', name: 'Aziza', emoji: '🌹', trait: 'Dono', realmId: 'xorazm', realmName: 'Xorazm',
      desc: "Xorazm malikasi — savdo yo'llari va karvon hisobini biladi.",
      bonus: "Soliq va savdo daromadi qo'shimcha oshadi",
      bonusType: 'trade', tunic: 0x16a085, hat: 0xd4a347, hair: 0x2b1a10
    },
    {
      id: 'robiya', name: 'Robiya', emoji: '🐎', trait: 'Chavandoz', realmId: 'moguliston', realmName: "Mo'g'uliston",
      desc: "Dasht malikasi — otliq qo'shin va yurishlarni yaxshi biladi.",
      bonus: "Yurishda qo'shin to'plab beradi va otliqlarni ko'paytiradi",
      bonusType: 'army', tunic: 0x2e86c1, hat: 0xf5e6c4, hair: 0x1a0f0a
    },
    {
      id: 'halima', name: 'Halima', emoji: '📜', trait: 'Ziyoli', realmId: 'eron', realmName: 'Eron',
      desc: "Eron saroyining donishmand malikasi. Soliq va devon ishlarida usta.",
      bonus: "Soliq daromadi qo'shimcha oshadi",
      bonusType: 'tax', tunic: 0x1e8449, hat: 0xd4a347, hair: 0x24160e
    },
    {
      id: 'madina', name: 'Madina', emoji: '🛡️', trait: 'Botir', realmId: 'oltinorda', realmName: "Oltin O'rda",
      desc: "Dashtlar malikasi — jasur va qo'shin to'plashda mohir.",
      bonus: "Yurishda qo'shin to'plashni tezlashtiradi",
      bonusType: 'army', tunic: 0xd4ac0d, hat: 0xf5e6c4, hair: 0x3b2314
    },
    {
      id: 'komila', name: 'Komila', emoji: '🌺', trait: 'Nafis', realmId: 'gruziya', realmName: 'Gruziya',
      desc: "Tog'lar malikasi — uy-joy va xalq g'amxo'rligini biladi.",
      bonus: "Aholi va oziq-ovqat o'sishi qo'shimcha tezlashadi",
      bonusType: 'home', tunic: 0x7d3c98, hat: 0xf5e6c4, hair: 0x24160e
    },
    {
      id: 'sevara', name: 'Sevara', emoji: '💎', trait: 'Tadbirkor', realmId: 'hindiston', realmName: 'Hindiston',
      desc: "Hindiston malikasi — ziravor va javohir savdosidan xabardor.",
      bonus: "Soliq va savdo daromadi qo'shimcha oshadi",
      bonusType: 'trade', tunic: 0xe67e22, hat: 0xd4a347, hair: 0x1a0f0a
    },
    {
      id: 'sarvinos', name: 'Sarvinos', emoji: '🌾', trait: 'Mehribon', realmId: 'misr', realmName: 'Misr',
      desc: "Nil malikasi — don va oziq-ovqat zaxirasini boyitadi.",
      bonus: "Oziq-ovqat zaxirasi va aholi tez ko'payadi",
      bonusType: 'food', tunic: 0x2c3e50, hat: 0xf5e6c4, hair: 0x24160e
    },
    {
      id: 'gulnora', name: 'Gulnora', emoji: '🌷', trait: 'Oqila', realmId: 'usmonli', realmName: 'Usmonlilar',
      desc: "Anadolu malikasi — xazina va soliq hisob-kitobini mukammal biladi.",
      bonus: "Soliq daromadi qo'shimcha oshadi",
      bonusType: 'tax', tunic: 0x922b21, hat: 0xd4a347, hair: 0x2b1a10
    }
  ];

  var LEGACY_IDS = { saroybonu: 'himoyatbegim', humoyun: 'sevinch', laylo: 'dilnura' };

  /* ---------- OILA HOLATI ---------- */
  var F = {
    wives: [], children: [],
    reignGold: 0, reignFood: 0, taxT: 0, foodT: 0, armyT: 0,
    lastGovToast: -999, _wasDeployed: false
  };
  var childBirth = null;
  function esc6(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /* Eski kod bilan moslik uchun birinchi xotin xossalari */
  Object.defineProperties(F, {
    married: { get: function () { return F.wives.length > 0; } },
    wifeId: { get: function () { return F.wives.length ? F.wives[0].id : null; } },
    wifeName: { get: function () { var g = F.wives.length ? findGirl(F.wives[0].id) : null; return g ? g.name : ''; } },
    wifeTrait: { get: function () { var g = F.wives.length ? findGirl(F.wives[0].id) : null; return g ? g.trait : ''; } },
    wifeBonus: { get: function () { var g = F.wives.length ? findGirl(F.wives[0].id) : null; return g ? g.bonus : ''; } },
    bonusType: { get: function () { var g = F.wives.length ? findGirl(F.wives[0].id) : null; return g ? g.bonusType : ''; } },
    affection: { get: function () { return F.wives.length ? F.wives[0].affection : 0; } },
    lastLine: { get: function () { return F.wives.length ? F.wives[0].lastLine : ''; } }
  });

  function findGirl(id) {
    if (!id) return null;
    id = LEGACY_IDS[id] || id;
    for (var i = 0; i < GIRLS.length; i++) if (GIRLS[i].id === id) return GIRLS[i];
    return null;
  }
  function girlByRealm(realmId) {
    for (var i = 0; i < GIRLS.length; i++) if (GIRLS[i].realmId === realmId) return GIRLS[i];
    return null;
  }
  function getWife(id) {
    if (!id) return null;
    id = LEGACY_IDS[id] || id;
    for (var i = 0; i < F.wives.length; i++) if (F.wives[i].id === id) return F.wives[i];
    return null;
  }
  function nextFreeRoom() {
    var used = {};
    F.wives.forEach(function (w) { used[w.room | 0] = true; });
    for (var i = 0; i < MAX_WIVES; i++) if (!used[i]) return i;
    return -1;
  }
  function wifeByRoom(slot) {
    for (var i = 0; i < F.wives.length; i++) if ((F.wives[i].room | 0) === (slot | 0)) return F.wives[i];
    return null;
  }
  function wifeCountByType(t) {
    var n = 0;
    F.wives.forEach(function (w) {
      var g = findGirl(w.id);
      if (g && g.bonusType === t) n++;
    });
    return n;
  }
  function wifeNamesTxt(sep) {
    var a = [];
    F.wives.forEach(function (w) { var g = findGirl(w.id); if (g) a.push(g.name); });
    return a.join(sep || ', ');
  }
  function clampF(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function loadF() {
    var loaded = [];
    F.children = [];
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (Array.isArray(j.wives)) {
          j.wives.forEach(function (w) {
            if (!w) return;
            var g = findGirl(w.id);
            if (!g || loaded.length >= MAX_WIVES) return;
            for (var li = 0; li < loaded.length; li++) if (loaded[li].id === g.id) return;
            var pv = typeof w.pregnant === 'number' ? w.pregnant : 0;
            if (pv === -1) pv = 0.01;
            loaded.push({
              id: g.id,
              affection: typeof w.affection === 'number' ? clampF(w.affection, 0, 100) : 60,
              lastLine: typeof w.lastLine === 'string' ? w.lastLine : '',
              room: typeof w.room === 'number' ? w.room | 0 : -1,
              pregnant: pv > 0 ? pv : 0
            });
          });
        } else if (j.married && j.wifeId) {
          /* Eski bir xotinli saqlashni yangi tizimga ko'chirish */
          var og = findGirl(j.wifeId);
          if (og) loaded.push({
            id: og.id,
            affection: typeof j.affection === 'number' ? clampF(j.affection, 0, 100) : 60,
            lastLine: '',
            room: 0,
            pregnant: 0
          });
        }
        if (Array.isArray(j.children)) {
          j.children.forEach(function (ch) {
            if (!ch || !ch.name) return;
            var wid = ch.wifeId ? (LEGACY_IDS[ch.wifeId] || ch.wifeId) : null;
            F.children.push({
              id: typeof ch.id === 'string' ? ch.id : ('ch' + Date.now() + '_' + F.children.length),
              name: String(ch.name).slice(0, 20),
              wifeId: wid,
              gender: ch.gender === 'qiz' ? 'qiz' : "o'g'il",
              bornDay: typeof ch.bornDay === 'number' ? ch.bornDay | 0 : 1
            });
          });
        }
        if (typeof j.reignGold === 'number') F.reignGold = j.reignGold;
        if (typeof j.reignFood === 'number') F.reignFood = j.reignFood;
      }
    } catch (e) {}
    /* Xona raqamlarini tartibga solish: har bir xotinga alohida xona */
    var used = {};
    loaded.forEach(function (w) { if (w.room >= 0 && w.room < MAX_WIVES && !used[w.room]) used[w.room] = true; else w.room = -1; });
    loaded.forEach(function (w) {
      if (w.room >= 0) return;
      for (var i = 0; i < MAX_WIVES; i++) if (!used[i]) { w.room = i; used[i] = true; break; }
    });
    F.wives = loaded;
  }
  function saveF() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        version: 3,
        wives: F.wives,
        children: F.children,
        reignGold: F.reignGold,
        reignFood: F.reignFood
      }));
    } catch (e) {}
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

  function makeChild6(kid) {
    var g = new THREE.Group();
    var isGirl = kid && kid.gender === 'qiz';
    var cloth = mat6(isGirl ? 0xe91e63 : 0x1e88e5);
    var skin = mat6(0xf1c27d), hair = mat6(0x2b1a10), dark = mat6(0x2b1d0c);
    add6(g, cylG(0.17, 0.3, 0.62, 8), cloth, 0, 0.31, 0);
    add6(g, boxG(0.36, 0.4, 0.24), cloth, 0, 0.82, 0);
    add6(g, boxG(0.39, 0.07, 0.27), mat6(0xffd54f), 0, 0.65, 0);
    add6(g, cylG(0.055, 0.06, 0.42, 6), cloth, -0.24, 0.82, 0, 0, 0, 0.2);
    add6(g, cylG(0.055, 0.06, 0.42, 6), cloth, 0.24, 0.82, 0, 0, 0, -0.2);
    add6(g, sphG(0.19, 8, 6), skin, 0, 1.22, 0);
    add6(g, sphG(0.205, 8, 6), hair, 0, 1.28, -0.05);
    add6(g, sphG(0.038, 6, 5), dark, -0.065, 1.23, 0.175);
    add6(g, sphG(0.038, 6, 5), dark, 0.065, 1.23, 0.175);
    g.scale.setScalar(0.86);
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

    // Boshqa davlat malikasi saroy huzurida turadi
    var princess = null;
    var pg = girlByRealm(R.id);
    if (pg) {
      var pm = makeWoman6(pg);
      pm.position.set(3.0, 0.6, 10.9); pm.rotation.y = 0; g.add(pm);
      princess = { girl: pg, model: pm };
    }

    X3.root.add(g);
    return { R: R, palace: g, label: lab, banners: banners, ruler: ruler, conq: false, villagers: [], guards: [], princess: princess };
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
  function princessLabel(o) {
    var g = o.princess && o.princess.girl; if (!g) return '';
    return getWife(g.id)
      ? '💖 Malika ' + g.name + ' — xotiningiz (' + o.R.name + ' malikasi)'
      : '💍 Malika ' + g.name + ' (' + o.R.name + ') — tanishish va uylanish';
  }
  function princessAction(o) {
    var g = o.princess.girl;
    return function () {
      if (getWife(g.id)) openWifePanel(g.id);
      else openCandidatePanel(g.id);
    };
  }
  function updatePrincessInteractables() {
    if (typeof interactables === 'undefined') return;
    var map = {};
    interactables.forEach(function (it) { if (it && it.type === 'x6_princess') map[it.realmId] = it; });
    realmObjects.forEach(function (o) {
      if (!o.princess) return;
      var it = map[o.R.id];
      if (it) { it.label = princessLabel(o); it.action = princessAction(o); }
    });
  }
  function attachRealmInteractables() {
    if (!built) return;
    if (typeof GameState !== 'undefined' && GameState.sceneMode !== 'steppe') return;
    var existing = {}, existingP = {};
    interactables.forEach(function (it) {
      if (!it) return;
      if (it.type === 'realm_palace') existing[it.realmId] = it;
      if (it.type === 'x6_princess') existingP[it.realmId] = it;
    });
    realmObjects.forEach(function (o) {
      var lab = realmPalaceLabel(o.R);
      if (existing[o.R.id]) existing[o.R.id].label = lab;
      else interactables.push({
        mesh: o.palace, range: 22, type: 'realm_palace', realmId: o.R.id, label: lab,
        action: function () { openRealmPanel(o.R.id); }
      });
      if (o.princess) {
        var pl = princessLabel(o);
        if (existingP[o.R.id]) { existingP[o.R.id].label = pl; existingP[o.R.id].action = princessAction(o); }
        else interactables.push({
          mesh: o.princess.model, range: 4.8, type: 'x6_princess', realmId: o.R.id,
          label: pl, action: princessAction(o)
        });
      }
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
      var firstGirl = F.wives.length ? findGirl(F.wives[0].id) : null;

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
            toast6('⚠️ ' + R.name + " qo'shini poytaxt yaqiniga yetib keldi!" + (firstGirl && ST.deployed ? ' 👸 ' + firstGirl.name + ' ularni ortga qaytardi.' : ''));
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

  /* ============================================================
     SAROY QANOTI: 5 TA XOTIN XONASI + KELINLAR XONASI + HOVUZ
     ============================================================ */
  var actorGroup = null, wifeModels = {}, poolWaterMesh = null, poolInteractable = null;
  var poolSteam = [], poolZone = null, bathMesh = null;
  var bath = { wifeId: null, active: false, t: 0 };
  var roomSigns = [];

  function removeInteractablesByType(types) {
    for (var i = interactables.length - 1; i >= 0; i--) {
      if (interactables[i] && types.indexOf(interactables[i].type) !== -1) interactables.splice(i, 1);
    }
  }
  function findZoneByZ(z) {
    if (!palaceRoom || !palaceRoom.zones) return null;
    var zs = palaceRoom.zones;
    for (var i = 0; i < zs.length; i++) if (z >= zs[i].zb && z <= zs[i].ze) return zs[i];
    return null;
  }

  function updatePoolInteractable() {
    if (!poolInteractable) return;
    var w = bath.wifeId ? getWife(bath.wifeId) : null;
    var g = w ? findGirl(w.id) : null;
    if (g) poolInteractable.label = '🏊 Hovuz: ' + g.name + ' cho\'milmoqda — boshqa xotin chaqirish';
    else poolInteractable.label = F.wives.length ? '🏊 Hovuz: xotin chaqirib birga cho\'milish' : '🏊 Hovuz: avval uylanib, keyin xotin bilan cho\'miling';
  }

  function updateWingSigns() {
    if (!palaceRoom) return;
    palaceRoom.zones.forEach(function (zn) {
      if (!zn.sign) return;
      if (zn.type === 'wife') {
        var w = wifeByRoom(zn.slot), g = w ? findGirl(w.id) : null;
        if (g) {
          var kc = 0;
          F.children.forEach(function (c) { if (c.wifeId === g.id) kc++; });
          zn.sign.userData.draw('👸 ' + (zn.slot + 1) + '-xona: ' + g.name +
            (w.pregnant > 0 || w.pregnant === -1 ? ' 🤰' : '') + (kc ? ' 👶' + kc : ''), '#ffe08a');
        } else zn.sign.userData.draw('🚪 ' + (zn.slot + 1) + "-xona: Bo'sh", '#cfc09b');
      } else if (zn.type === 'brides') {
        zn.sign.userData.draw('💍 Kelinlar xonasi', '#ffe08a');
      } else if (zn.type === 'pool') {
        zn.sign.userData.draw('🏊 Hovuz va hammom', '#bff0ff');
      }
    });
  }

  function refreshWingActors() {
    if (!palaceRoom || typeof worldGroup === 'undefined') return;
    if (actorGroup && actorGroup.parent) actorGroup.parent.remove(actorGroup);
    removeInteractablesByType(['x6_wife', 'x6_girl', 'x6_pool', 'x6_bathwife', 'x6_child']);
    actorGroup = new THREE.Group(); actorGroup.name = 'x6_palace_actors'; worldGroup.add(actorGroup);
    wifeModels = {}; poolInteractable = null; bathMesh = null; poolSteam = [];
    var r = palaceRoom;
    updateWingSigns();

    r.zones.forEach(function (zn) {
      if (zn.type === 'wife') {
        var w = wifeByRoom(zn.slot);
        if (!w) return;
        var g = findGirl(w.id); if (!g) return;
        var model = makeWoman6(g);
        model.position.set(r.hw + 2.05, 0, zn.zc + 0.15);
        model.rotation.y = -Math.PI / 2;
        model.visible = bath.wifeId !== g.id;
        actorGroup.add(model);
        wifeModels[g.id] = model;
        interactables.push({
          mesh: model, range: 3.2, type: 'x6_wife', wifeId: g.id,
          label: '👸 ' + g.name + ' — ' + (zn.slot + 1) + '-xona. Gaplashish va boshqaruv',
          action: (function (id) { return function () { openWifePanel(id); }; })(g.id)
        });
        // Bu xonadagi farzandlar
        F.children.filter(function (c) { return c.wifeId === g.id; }).forEach(function (ch, ki) {
          var cm = makeChild6(ch);
          var cx = clampF(r.hw + 3.0 + (ki % 2) * 1.35, r.hw + 1.2, r.x1 - 2.4);
          var cz = clampF(zn.zc - 0.8 + Math.floor(ki / 2) * 1.15, zn.zb + 1.0, zn.ze - 1.0);
          cm.position.set(cx, 0, cz);
          cm.rotation.y = -Math.PI / 2;
          actorGroup.add(cm);
          interactables.push({
            mesh: cm, range: 2.4, type: 'x6_child',
            label: '👶 ' + ch.name + ' — ' + (ch.gender === 'qiz' ? 'qiz' : "o'g'il") + ' farzandingiz',
            action: (function (kid, mom) {
              return function () {
                toast6('👶 ' + kid.name + ' — ' + mom + ' bilan ' + (kid.gender === 'qiz' ? 'qizingiz' : "o'g'lingiz") + ' · ' + (GameState.day - (kid.bornDay || 1)) + ' kunlik', 3600);
              };
            })(ch, g.name)
          });
        });
      } else if (zn.type === 'brides') {
        var locals = GIRLS.filter(function (g) { return !g.realmId && !getWife(g.id); });
        var step = 2.55, startX = r.hw + (r.annexW - (locals.length - 1) * step) / 2;
        locals.forEach(function (g, idx) {
          if (idx >= 3) return;
          var model = makeWoman6(g);
          model.position.set(startX + idx * step, 0, zn.zc + 0.25);
          model.rotation.y = -Math.PI / 2;
          actorGroup.add(model);
          interactables.push({
            mesh: model, range: 3.0, type: 'x6_girl',
            label: '💍 ' + g.name + ' (' + g.trait + ') — tanishish va uylanish',
            action: (function (id) { return function () { openCandidatePanel(id); }; })(g.id)
          });
        });
      } else if (zn.type === 'pool') {
        poolZone = zn;
        if (poolWaterMesh) {
          poolInteractable = {
            mesh: poolWaterMesh, range: 5.2, type: 'x6_pool',
            label: '🏊 Hovuz: xotin chaqirib birga cho\'milish',
            action: openPoolPanel
          };
          interactables.push(poolInteractable);
          updatePoolInteractable();
        }
        // Hovuzdagi xotin
        if (bath.wifeId) {
          var bw = getWife(bath.wifeId), bg = bw ? findGirl(bw.id) : null;
          if (bg) {
            bathMesh = makeWoman6(bg);
            var pcx = poolWaterMesh ? poolWaterMesh.position.x : r.hw + r.annexW * 0.5;
            var pcz = poolWaterMesh ? poolWaterMesh.position.z : zn.zc;
            bathMesh.position.set(pcx, -0.22, pcz);
            bathMesh.rotation.y = -Math.PI / 2;
            bathMesh.userData.baseX = pcx; bathMesh.userData.baseZ = pcz;
            actorGroup.add(bathMesh);
            bath.active = true;
          } else {
            bath.wifeId = null; bath.active = false;
          }
        }
        // Bug' (steam) zarralari
        var pcx2 = poolWaterMesh ? poolWaterMesh.position.x : r.hw + r.annexW * 0.5;
        var pcz2 = poolWaterMesh ? poolWaterMesh.position.z : zn.zc;
        for (var si = 0; si < 8; si++) {
          var sm = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.16 });
          var st = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (si % 3) * 0.12, 6, 5), sm);
          st.position.set(pcx2 + (Math.random() - 0.5) * 4.6, 0.55 + Math.random() * 1.4, pcz2 + (Math.random() - 0.5) * Math.max(1.0, (zn.ze - zn.zb) * 0.35));
          st.userData.baseX = st.position.x; st.userData.ph = si * 1.2; st.userData.sp = 0.25 + (si % 3) * 0.08;
          actorGroup.add(st); poolSteam.push(st);
        }
      }
    });
  }

  /* ---------- FARZAND KO'RISH VA ISM QO'YISH ---------- */
  function isNightTime() {
    var h = (typeof GameState !== 'undefined' && typeof GameState.hour === 'number') ? GameState.hour : 12;
    return h >= 20 || h < 6;
  }

  function playerInWifeRoom(wifeId) {
    if (typeof GameState === 'undefined' || GameState.sceneMode !== 'palace' || !palaceRoom) return false;
    var wi = getWife(wifeId);
    if (!wi) return false;
    var p = playerGroup.position, r = palaceRoom;
    if (p.x < r.hw + 0.3) return false;
    var zn = findZoneByZ(p.z);
    return !!(zn && zn.type === 'wife' && zn.slot === (wi.room | 0));
  }

  function waitForNight() {
    if (typeof GameState === 'undefined' || GameState.sleeping) return;
    GameState.hour = 21;
    if (typeof updateHUD === 'function') updateHUD();
    closeModal6();
    toast6('🌙 Kechqurun bo\'ldi (21:00). Endi xotiningizning xonasida birga bo\'lishingiz mumkin!', 4400);
  }

  function openBedPanel(slot) {
    var w = wifeByRoom(slot), g = w ? findGirl(w.id) : null;
    var h = '<div class="x6head"><b>🛏️ ' + (slot + 1) + '-xona karavoti</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    if (w && g) {
      h += '<div class="x6card">Xonada: <b>' + g.emoji + ' ' + esc6(g.name) + '</b> · 💖 ' + Math.floor(w.affection || 0) + '/100' +
        (w.pregnant > 0 ? '<br>🤰 Homilador — tug\'ilishiga ~' + Math.ceil(w.pregnant) + ' soniya' : '') +
        (w.pregnant === -1 ? '<br>👶 Farzand tug\'ilmoqda — ism qo\'ying!' : '') + '</div>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap">';
      h += '<button class="x6btn" data-x6="bedrest" data-id="' + g.id + '">🛏️ Dam olish (tongacha)</button>';
      if (w.pregnant > 0) h += '<button class="x6btn" disabled>🤰 Homilador</button>';
      else if (w.pregnant === -1) h += '<button class="x6btn g" data-x6="nameagain" data-id="' + g.id + '">👶 Ism qo\'yish</button>';
      else if (isNightTime()) h += '<button class="x6btn g" data-x6="baby" data-id="' + g.id + '">💞 Birga bo\'lish (farzand ko\'rish)</button>';
      else h += '<button class="x6btn" data-x6="waitnight" data-id="' + g.id + '">🌙 Kechqurunni kutish</button>';
      h += '</div>';
      if (!isNightTime() && w.pregnant !== -1) {
        h += '<div style="margin-top:6px;font-size:11.5px;color:#d8c08a">💡 Birga bo\'lish va farzand ko\'rish uchun tunda (20:00–06:00) xotiningizning alohida xonasida bo\'ling.</div>';
      }
    } else {
      h += '<div class="x6card">Bu xona hozircha bo\'sh. Kelinlar xonasida uylanib, xotinlaringizni bu xonalarga joylashtiring.</div>' +
        '<button class="x6btn" data-x6="bedrest">🛏️ Dam olish (tongacha)</button>';
    }
    h += '<div style="margin-top:8px"><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    showModal6(h);
  }

  function showChildNameModal(wi, g, gender) {
    var h = '<div class="x6head"><b>👶 Farzand tug\'ildi!</b></div>' +
      '<div class="x6card">' +
      '<div style="font-size:15px;color:#ffe08a"><b>' + g.emoji + ' ' + esc6(g.name) + '</b> sizga ' +
      (gender === 'qiz' ? 'qiz' : "o'g'il") + ' farzand tug\'di!</div>' +
      '<div style="margin-top:6px">Farzandingizga ism qo\'ying — klaviaturada yozib, <b>✅ Ha</b> tugmasini bosing:</div>' +
      '</div>' +
      '<input id="x6childName" class="x6inp" type="text" maxlength="20" placeholder="Ism yozing..." autocomplete="off" autocapitalize="words">' +
      '<div style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end;align-items:center">' +
      '<button class="x6btn g" data-x6="nameok" style="font-size:14px;padding:8px 16px">✅ Ha</button></div>' +
      '<div id="x6nameErr" style="color:#ff9e80;font-size:11.5px;margin-top:5px;min-height:15px"></div>';
    showModal6(h);
    setTimeout(function () {
      var inp = document.getElementById('x6childName');
      if (inp) {
        try { inp.focus(); } catch (e) {}
        inp.addEventListener('keydown', function (ev) {
          ev.stopPropagation();
          if (ev.key === 'Enter') { ev.preventDefault(); confirmChildName(); }
        });
      }
    }, 90);
  }

  function startBirth(wifeId) {
    var wi = getWife(wifeId), g = wi ? findGirl(wi.id) : null;
    if (!wi || !g || childBirth) return;
    wi.pregnant = -1;
    childBirth = { wifeId: wifeId, gender: Math.random() < 0.5 ? 'qiz' : "o'g'il" };
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace' && palaceRoom) refreshWingActors();
    saveF();
    try { if (typeof AudioSys !== 'undefined' && AudioSys.coin) AudioSys.coin(); } catch (e) {}
    showChildNameModal(wi, g, childBirth.gender);
  }

  function reopenChildNameModal(wifeId) {
    if (childBirth) {
      var w0 = getWife(childBirth.wifeId), g0 = w0 ? findGirl(w0.id) : null;
      if (w0 && g0) { showChildNameModal(w0, g0, childBirth.gender); return; }
    }
    var wi = wifeId ? getWife(wifeId) : null;
    if (!wi) {
      for (var i = 0; i < F.wives.length; i++) if (F.wives[i].pregnant === -1) { wi = F.wives[i]; break; }
    }
    if (!wi) return;
    var g = findGirl(wi.id); if (!g) return;
    wi.pregnant = -1;
    childBirth = { wifeId: wi.id, gender: Math.random() < 0.5 ? 'qiz' : "o'g'il" };
    showChildNameModal(wi, g, childBirth.gender);
  }

  function confirmChildName() {
    if (!childBirth) { closeModal6(); return; }
    var inp = document.getElementById('x6childName');
    var name = inp ? inp.value.replace(/\s+/g, ' ').trim() : '';
    if (!name) {
      var err = document.getElementById('x6nameErr');
      if (err) err.textContent = '⚠️ Iltimos, ism yozing!';
      if (inp) { try { inp.focus(); } catch (e) {} }
      return;
    }
    name = name.slice(0, 20);
    var wi = getWife(childBirth.wifeId), g = wi ? findGirl(wi.id) : null;
    if (wi) wi.pregnant = 0;
    var kid = {
      id: 'ch' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      name: name,
      wifeId: wi ? wi.id : null,
      gender: childBirth.gender,
      bornDay: (typeof GameState !== 'undefined' && GameState.day) ? GameState.day : 1
    };
    F.children.push(kid);
    if (wi && g) wi.lastLine = '"Farzandimiz ' + name + ' — ko\'z nurimiz, amirim!"';
    childBirth = null;
    saveF();
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace' && palaceRoom) refreshWingActors();
    if (typeof updateHUD === 'function') updateHUD();
    closeModal6();
    toast6('👶 Ism qo\'yildi: ' + name + ' (' + kid.gender + ')! Farzandlar soni: ' + F.children.length, 5000);
  }

  function tryForBaby(id) {
    var wi = getWife(id), g = wi ? findGirl(wi.id) : null;
    if (!wi || !g) return;
    if (wi.pregnant === -1) { reopenChildNameModal(id); return; }
    if (wi.pregnant > 0) { closeModal6(); toast6('🤰 ' + g.name + ' allaqachon homilador! Tug\'ilishiga ~' + Math.ceil(wi.pregnant) + ' soniya qoldi.', 3600); return; }
    if (typeof GameState === 'undefined' || GameState.sceneMode !== 'palace' || !palaceRoom) {
      toast6('🏯 Farzand ko\'rish uchun saroy ichida, xotiningizning alohida xonasida bo\'ling.', 3800);
      return;
    }
    if (!playerInWifeRoom(id)) {
      toast6('🚪 Avval ' + g.name + 'ning alohida xonasiga kiring (' + ((wi.room | 0) + 1) + '-xona, o\'ng qanotda).', 4200);
      return;
    }
    if (!isNightTime()) {
      toast6('🌙 Birga bo\'lish faqat tunda (20:00–06:00) mumkin. Karavotda "Kechqurunni kutish" tugmasini bosing.', 4200);
      return;
    }
    wi.affection = Math.min(100, (wi.affection || 60) + 12);
    wi.pregnant = 40;
    wi.lastLine = '"Amirim, bugun oqshom juda baxtliman..."';
    saveF();
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace' && palaceRoom) refreshWingActors();
    closeModal6();
    toast6('💞 ' + g.name + ' bilan birga bo\'ldingiz! 🤰 ' + g.name + ' homilador bo\'ldi. ~40 soniyadan keyin farzand tug\'iladi.', 5200);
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
      var w = F.wives.length ? findGirl(F.wives[0].id) : null;
      toast6('☀️ Yangi kun! Kun ' + GameState.day + '. ' + (w ? w.name + ' bilan yaxshi dam oldingiz.' : 'Yaxshi dam oldingiz.'));
    }, 3800);
  }

  function onPalaceLoaded(opts) {
    if (!opts) return;
    var hw = opts.hw, hd = opts.hd, H = opts.H, lv = opts.lv || 1;
    var annexW = 10;
    var x0 = hw, x1 = hw + annexW;
    var zStart = -hd + 3.4, zEnd = hd - 3.0;
    var roomDepth = (zEnd - zStart) / 7;
    var zones = [];
    for (var zi = 0; zi < 7; zi++) {
      var zb = zStart + zi * roomDepth, ze = zb + roomDepth;
      zones.push({
        type: zi < MAX_WIVES ? 'wife' : (zi === MAX_WIVES ? 'brides' : 'pool'),
        slot: zi, zb: zb, ze: ze, zc: (zb + ze) / 2,
        doorHalf: 1.2, sign: null
      });
    }
    palaceRoom = {
      lv: lv, hw: hw, hd: hd, H: H, annexW: annexW, x1: x1,
      zStart: zStart, zEnd: zEnd, zones: zones, doorHalf: 1.2,
      roomW: annexW, roomD: roomDepth, roomZ: 0
    };
    if (window.__K4 && window.__K4.setPalaceBounds) {
      window.__K4.setPalaceBounds({ hw: hw + annexW, hd: hd, h: H });
    }

    // Eski hovuz holatini tozalash
    bath.wifeId = null; bath.active = false; bath.t = 0;
    bathMesh = null; actorGroup = null; poolWaterMesh = null; poolInteractable = null; poolSteam = []; poolZone = null;
    roomSigns = [];

    var wallColor = opts.wallColor != null ? opts.wallColor : 0x8a7454;
    var floorColor = opts.floorColor != null ? opts.floorColor : 0xc9b48a;
    var trimColor = opts.trimColor != null ? opts.trimColor : 0xd4a347;
    var carpetColor = opts.carpetColor != null ? opts.carpetColor : 0x154360;
    var ceilColor = lv === 1 ? 0x2f2a22 : 0x3a2c1a;

    // Asosiy zalning o'ng devori va hoshiyalarini olib tashlash
    var dimsD = opts.dims && opts.dims.d ? opts.dims.d : hd * 2;
    for (var ci = worldGroup.children.length - 1; ci >= 0; ci--) {
      var c = worldGroup.children[ci];
      if (!c || !c.isMesh || !c.geometry) continue;
      var remove = false;
      if (c.geometry.type === 'PlaneGeometry' &&
        Math.abs(c.position.x - hw) < 0.35 && Math.abs(c.position.z) < 0.35 && Math.abs(c.position.y - H / 2) < 0.35) remove = true;
      if (c.geometry.type === 'BoxGeometry' && c.geometry.parameters &&
        Math.abs(c.position.x - (hw - 0.15)) < 0.3 && Math.abs(c.position.z) < 0.3 &&
        Math.abs((c.geometry.parameters.width || 0) - dimsD) < 0.15) remove = true;
      if (remove) worldGroup.remove(c);
    }

    function wallX(x, zA, zB, h, yBase) {
      if (zB - zA <= 0.02) return;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(zB - zA, h), mat6d(wallColor));
      m.position.set(x, yBase + h / 2, (zA + zB) / 2);
      m.rotation.y = -Math.PI / 2;
      worldGroup.add(m); return m;
    }
    function nBox(w, h, d, col, x, y, z) {
      return add6(worldGroup, boxG(w, h, d), mat6(col), x, y, z);
    }

    var totalDepth = zEnd - zStart;
    // Qanot pollari va shifti
    nBox(annexW + 0.4, 0.3, totalDepth + 0.6, floorColor, hw + annexW / 2, -0.15, (zStart + zEnd) / 2);
    nBox(annexW + 0.5, 0.22, totalDepth + 0.7, ceilColor, hw + annexW / 2, H + 0.06, (zStart + zEnd) / 2);

    // Tashqi devorlar (o'ng, orqa, old)
    nBox(0.28, H, totalDepth + 0.6, wallColor, x1 + 0.12, H / 2, (zStart + zEnd) / 2);
    nBox(annexW + 0.4, H, 0.28, wallColor, hw + annexW / 2, H / 2, zStart - 0.12);
    nBox(annexW + 0.4, H, 0.28, wallColor, hw + annexW / 2, H / 2, zEnd + 0.12);
    // Qanot tashqarisida asosiy zalning o'ng devori yopiq qoladi
    wallX(hw, -hd, zStart, H, 0);
    wallX(hw, zEnd, hd, H, 0);

    // Xonalar orasidagi to'siqlar
    for (var pi = 1; pi < 7; pi++) {
      var pz = zStart + pi * roomDepth;
      nBox(annexW, H, 0.22, wallColor, hw + annexW / 2, H / 2, pz);
    }

    var doorW = 2.4, doorHalf = 1.2;
    var doorH = Math.min(H - 2.0, 4.0);
    var poolW = 6.2;

    zones.forEach(function (zn) {
      // Asosiy zal tomondagi devor va eshik teshigi
      wallX(hw, zn.zb, zn.zc - doorHalf, H, 0);
      wallX(hw, zn.zc + doorHalf, zn.ze, H, 0);
      wallX(hw, zn.zc - doorHalf, zn.zc + doorHalf, H - doorH, doorH);
      // Eshik ramkasi
      [-1, 1].forEach(function (s) {
        nBox(0.42, doorH + 0.3, 0.42, trimColor, hw, (doorH + 0.3) / 2, zn.zc + s * doorHalf);
        nBox(0.16, doorH - 0.35, 0.5, 0x8c231c, hw - 0.08, (doorH - 0.35) / 2, zn.zc + s * (doorHalf - 0.38));
      });
      nBox(0.5, 0.42, doorW + 0.85, trimColor, hw, doorH + 0.28, zn.zc);
      // Eshik ustidagi yozuv
      var sign = label6('', '#ffe08a', 0.8);
      sign.position.set(hw - 0.42, doorH + 1.02, zn.zc);
      worldGroup.add(sign); zn.sign = sign; roomSigns.push(sign);

      // Xona ichidagi gilam
      var rugD = Math.max(1.2, (zn.ze - zn.zb) - 2.3);
      nBox(annexW - 2.4, 0.035, rugD, zn.slot % 2 ? carpetColor : 0x154360, hw + annexW / 2, 0.025, zn.zc);
      nBox(annexW - 3.5, 0.045, Math.max(0.9, rugD - 0.9), trimColor, hw + annexW / 2, 0.035, zn.zc);

      // Chiroq
      var light = new THREE.PointLight(0xffc070, 0.42, 10);
      light.position.set(hw + annexW / 2, H - 1.6, zn.zc); worldGroup.add(light);
      add6(worldGroup, cylG(0.04, 0.04, 0.9, 5), mat6(0x4a3a1a), hw + annexW / 2, H - 0.85, zn.zc);
      add6(worldGroup, sphG(0.2, 8, 6), mat6(0xffd54f), hw + annexW / 2, H - 1.35, zn.zc);

      if (zn.type === 'wife') {
        // Alohida xotin xonasi: karavot, kiyinish stoli, sandiq
        var bedX = x1 - 1.55, bedZ = zn.zc;
        var bedBase = add6(worldGroup, boxG(2.25, 0.46, 2.85), mat6(0x5c3818), bedX, 0.23, bedZ);
        interactables.push({
          mesh: bedBase, range: 3.4, type: 'x6_bed',
          label: '🛏️ ' + (zn.slot + 1) + '-xona karavoti: dam olish / birga bo\'lish',
          action: (function (slot) { return function () { openBedPanel(slot); }; })(zn.slot)
        });
        add6(worldGroup, boxG(2.05, 0.26, 2.65), mat6(zn.slot % 2 ? 0x8c231c : 0x154360), bedX, 0.59, bedZ);
        add6(worldGroup, boxG(1.45, 0.2, 0.55), mat6(0xf5e6c4), bedX, 0.79, bedZ - 0.92);
        [[-1.02, -1.32], [1.02, -1.32], [-1.02, 1.32], [1.02, 1.32]].forEach(function (p) {
          add6(worldGroup, cylG(0.075, 0.075, 2.45, 6), mat6(0x5c3818), bedX + p[0], 1.45, bedZ + p[1]);
        });
        add6(worldGroup, boxG(2.5, 0.16, 3.1), mat6(trimColor), bedX, 2.72, bedZ);
        // Kiyinish stoli
        var tableX = hw + 0.95, tableZ = zn.ze - 1.0;
        add6(worldGroup, boxG(0.75, 0.78, 1.25), mat6(0x5c3818), tableX, 0.39, tableZ);
        add6(worldGroup, boxG(0.85, 0.08, 1.35), mat6(trimColor), tableX, 0.82, tableZ);
        add6(worldGroup, boxG(0.08, 1.2, 0.95), mat6(0xd4a347), hw + 0.22, 1.5, tableZ);
        add6(worldGroup, cylG(0.11, 0.15, 0.3, 8), mat6(0x1f618d), tableX, 1.0, tableZ - 0.35);
        add6(worldGroup, sphG(0.17, 8, 6), mat6(0xe74c3c), tableX, 1.28, tableZ - 0.35);
        // Sandiq
        add6(worldGroup, boxG(0.85, 1.1, 1.45), mat6(0x5c3818), x1 - 0.85, 0.55, zn.zb + 1.25);
        add6(worldGroup, boxG(0.95, 0.12, 1.55), mat6(trimColor), x1 - 0.85, 1.15, zn.zb + 1.25);
      } else if (zn.type === 'brides') {
        // Kelinlar xonasi uchun yumshoq taxt va stol
        add6(worldGroup, boxG(annexW - 2.4, 0.42, 0.85), mat6(0x8c231c), hw + annexW / 2, 0.21, zn.zb + 1.05);
        add6(worldGroup, boxG(annexW - 2.2, 0.14, 0.5), mat6(trimColor), hw + annexW / 2, 0.78, zn.zb + 1.0);
        add6(worldGroup, boxG(1.5, 0.78, 0.7), mat6(0x5c3818), hw + annexW / 2, 0.39, zn.ze - 1.0);
        add6(worldGroup, cylG(0.14, 0.19, 0.38, 8), mat6(0x1f618d), hw + annexW / 2 - 0.35, 0.95, zn.ze - 1.0);
        add6(worldGroup, sphG(0.2, 8, 6), mat6(0xf1c40f), hw + annexW / 2 + 0.3, 0.95, zn.ze - 1.0);
      } else if (zn.type === 'pool') {
        // Hovuz / hammom
        var poolCX = hw + annexW / 2, poolCZ = zn.zc;
        var poolD = Math.max(2.15, (zn.ze - zn.zb) - 2.25);
        var rimW = poolW + 0.75, rimD = poolD + 0.75;
        add6(worldGroup, boxG(rimW, 0.44, rimD), mat6(0xcfd8dc), poolCX, 0.22, poolCZ);
        add6(worldGroup, boxG(rimW + 0.14, 0.08, rimD + 0.14), mat6(trimColor), poolCX, 0.46, poolCZ);
        add6(worldGroup, boxG(poolW, 0.07, poolD), mat6(0x1b6f8a), poolCX, 0.34, poolCZ);
        var waterMat = new THREE.MeshLambertMaterial({ color: 0x39b7dd, transparent: true, opacity: 0.78 });
        var water = add6(worldGroup, boxG(poolW - 0.12, 0.05, poolD - 0.12), waterMat, poolCX, 0.405, poolCZ);
        poolWaterMesh = water;
        // Zinapoyalar
        add6(worldGroup, boxG(0.75, 0.22, 1.6), mat6(0xb0bec5), hw + 2.15, 0.24, poolCZ);
        add6(worldGroup, boxG(0.48, 0.16, 1.6), mat6(0x90a4ae), hw + 2.55, 0.18, poolCZ);
        // Kichik ustunlar
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
          add6(worldGroup, cylG(0.16, 0.2, H - 0.8, 8), mat6(0xd9c9a0), poolCX + p[0] * (poolW / 2 + 0.15), (H - 0.8) / 2, poolCZ + p[1] * (poolD / 2 + 0.18));
          add6(worldGroup, boxG(0.5, 0.16, 0.5), mat6(trimColor), poolCX + p[0] * (poolW / 2 + 0.15), H - 0.52, poolCZ + p[1] * (poolD / 2 + 0.18));
        });
        var pl = new THREE.PointLight(0x7fdcff, 0.55, 14);
        pl.position.set(poolCX, H - 1.8, poolCZ); worldGroup.add(pl);
      }
    });

    refreshWingActors();
    // Kamerani saroy uchun boshlang'ich holatga qaytarish
    try { if (typeof camYaw === 'number') camYaw = 0; } catch (e) {}
    try { if (typeof camPitch === 'number') camPitch = 0.42; } catch (e) {}
  }

  /* ---------- HOVUZ VA CHO'MILISH ---------- */
  function clearBath(silent) {
    var old = bath.wifeId;
    bath.wifeId = null; bath.active = false; bath.t = 0;
    if (bathMesh) bathMesh.visible = false;
    if (old && wifeModels[old]) wifeModels[old].visible = true;
    if (!silent) {
      updatePoolInteractable();
      if (typeof updateHUD === 'function') updateHUD();
      toast6('🚪 Xotin hovuzdan chiqdi.');
    }
  }

  function callWifeToPool(id) {
    if (typeof GameState === 'undefined' || GameState.sceneMode !== 'palace' || !palaceRoom) {
      toast6('🏊 Hovuzga faqat saroy ichida xotin chaqirish mumkin!');
      return;
    }
    var wi = getWife(id); if (!wi) return;
    var g = findGirl(id); if (!g) return;
    if (bath.wifeId === id) {
      closeModal6();
      toast6('🏊 ' + g.name + ' allaqachon hovuzda cho\'milmoqda!');
      return;
    }
    if (bath.wifeId) clearBath(true);
    bath.wifeId = id; bath.active = true; bath.t = 0;
    refreshWingActors();
    wi.affection = Math.min(100, (wi.affection || 60) + 10);
    wi.lastLine = '"Hovuz suvi juda yoqimli, amirim! Birga cho\'milish qanchalik maroqli..."';
    saveF();
    if (typeof updateHUD === 'function') updateHUD();
    updatePoolInteractable();
    closeModal6();
    toast6('🏊 ' + g.name + ' hovuzga chaqirildi va siz bilan cho\'milmoqda! 💖 +10', 4500);
  }

  function bathTick(dt) {
    if (GameState.sceneMode !== 'palace' || !palaceRoom) return;
    if (bath.active && bathMesh) {
      bath.t += dt;
      bathMesh.position.y = -0.22 + Math.sin(T6 * 2.2) * 0.045;
      bathMesh.rotation.y = -Math.PI / 2 + Math.sin(T6 * 0.9) * 0.22;
      if (bathMesh.userData.baseX != null) {
        bathMesh.position.x = bathMesh.userData.baseX + Math.cos(T6 * 0.7) * 0.18;
        bathMesh.position.z = bathMesh.userData.baseZ + Math.sin(T6 * 0.8) * 0.12;
      }
    }
    if (poolSteam.length && poolZone) {
      var H = palaceRoom.H;
      poolSteam.forEach(function (s, i) {
        s.position.y += dt * s.userData.sp;
        if (s.position.y > H - 1.2) {
          s.position.y = 0.55;
          s.position.x = s.userData.baseX + (Math.random() - 0.5) * 3.2;
        }
        s.position.x = s.userData.baseX + Math.sin(T6 * 0.6 + s.userData.ph) * 0.35;
        s.scale.setScalar(1 + Math.sin(T6 * 1.3 + s.userData.ph) * 0.12);
        s.material.opacity = 0.10 + 0.09 * (1 - Math.min(1, (s.position.y - 0.5) / Math.max(1, H - 1)));
      });
    }
  }

  function openPoolPanel() {
    var h = '<div class="x6head"><b>🏊 Hovuz va hammom</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    if (!F.wives.length) {
      h += '<div class="x6card">Hovuz hozircha bo\'sh. Avval <b>Kelinlar xonasida</b> yoki boshqa davlat saroyidagi malikaga uylanib, keyin xotiningizni chaqirib birga cho\'miling.</div>' +
        '<button class="x6btn g" data-x6="allgirls">💍 Kelin va malikalarni ko\'rish</button> <button class="x6btn" data-x6="close">Yopish</button>';
      showModal6(h); return;
    }
    h += '<div class="x6card">Xotiningizni hovuzga chaqiring — u siz bilan birga cho\'miladi, kayfiyati ko\'tariladi va mehribonligi <b>+10</b> ga oshadi.</div>';
    if (bath.wifeId) {
      var bg = findGirl(bath.wifeId);
      if (bg) h += '<div class="x6card" style="border-color:#7fdcff">🏊 Hozir hovuzda: <b>' + bg.emoji + ' ' + bg.name + '</b> siz bilan cho\'milmoqda! <button class="x6btn" data-x6="bathclear">🚪 Chiqarish</button></div>';
    }
    h += '<div class="x6grid">';
    F.wives.forEach(function (wi) {
      var g = findGirl(wi.id); if (!g) return;
      h += '<div class="x6girl">' +
        '<h4>' + g.emoji + ' ' + g.name + '</h4>' +
        '<div style="font-size:11.5px;color:#d8c08a">' + (wi.room + 1) + '-xona · 💖 ' + Math.floor(wi.affection || 0) + '/100</div>' +
        '<div class="x6bonus">✨ ' + g.bonus + '</div>' +
        '<button class="x6btn g" data-x6="bathwith" data-id="' + g.id + '">' + (bath.wifeId === g.id ? '🏊 Hozir hovuzda' : '🏊 Chaqirib cho\'milish') + '</button>' +
        '</div>';
    });
    h += '</div><div style="margin-top:8px"><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    showModal6(h);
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
      '#x6m .x6btn.on{background:#7a5a14;border-color:#ffe08a;box-shadow:0 0 8px rgba(255,224,138,.35)}' +
      '#x6m .x6btn[disabled]{opacity:.45}' +
      '#x6m .x6btn:active{transform:scale(.96)}' +
      '#x6m .x6card{background:rgba(255,255,255,.05);border:1px solid rgba(201,162,39,.3);border-radius:10px;padding:8px;margin:7px 0}' +
      '#x6m .x6res{font-size:12px;color:#f0d99a;margin-bottom:6px}' +
      '#x6m .x6grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}' +
      '#x6m .x6girl{border:1px solid rgba(201,162,39,.35);border-radius:10px;padding:8px;background:rgba(0,0,0,.18)}' +
      '#x6m .x6girl h4{margin:0 0 3px;color:#ffe08a;font-size:14px}' +
      '#x6m .x6bonus{color:#9dffb0;font-size:11.5px;margin:4px 0}' +
      '#x6m .x6sec{margin:9px 0 4px;color:#ffd573;font-size:13px;font-weight:700;border-left:3px solid #c9a227;padding-left:6px}' +
      '#x6m .x6tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px}' +
      '#x6m .x6inp{width:100%;box-sizing:border-box;margin-top:4px;padding:11px 12px;border-radius:10px;border:1.5px solid #c9a227;background:#150f07;color:#fff3c9;font:16px/1.3 sans-serif;outline:none;user-select:text!important;-webkit-user-select:text!important;touch-action:manipulation!important}' +
      '#x6m .x6inp:focus{border-color:#ffe08a;box-shadow:0 0 10px rgba(255,224,138,.35)}' +
      '#gov, #x6gov{position:fixed;left:8px;top:132px;z-index:11;display:none;background:linear-gradient(180deg,rgba(42,29,12,.96),rgba(20,14,7,.96));border:1.5px solid #c9a227;border-radius:8px;color:#ffe8b0;font:11px/1.35 sans-serif;padding:5px 8px;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,.55)}';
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
      if (el.disabled) return;
      var act = el.getAttribute('data-x6');
      var id = el.getAttribute('data-id');
      if (act === 'close') closeModal6();
      else if (act === 'marry') tryMarry(id);
      else if (act === 'talk') talkWife(id);
      else if (act === 'gift') giftWife(id);
      else if (act === 'wife') openWifePanel(id);
      else if (act === 'candidate') openCandidatePanel(id);
      else if (act === 'allgirls') openMarriagePanel();
      else if (act === 'bathwith') callWifeToPool(id);
      else if (act === 'bathclear') { clearBath(false); openPoolPanel(); }
      else if (act === 'campaign') { closeModal6(); startCampaignFromPanel(id); }
      else if (act === 'baby') tryForBaby(id);
      else if (act === 'bedrest') { closeModal6(); wifeRoomRest(); }
      else if (act === 'waitnight') waitForNight();
      else if (act === 'nameok') confirmChildName();
      else if (act === 'nameagain') reopenChildNameModal(id);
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

  function girlCard(g, focusId, compact) {
    var wi = getWife(g.id);
    var full = F.wives.length >= MAX_WIVES;
    var cost = (g.realmId ? 120 : 100) + '🪙 + ' + (g.realmId ? 24 : 20) + '🌾';
    var h = '<div class="x6girl" style="' + (focusId === g.id ? 'border-color:#ffd54f;box-shadow:0 0 10px rgba(255,213,79,.3)' : '') + '">' +
      '<h4>' + g.emoji + ' ' + g.name + ' <span style="color:#d8c08a;font-weight:400">· ' + g.trait + (g.realmName ? ' · ' + g.realmName : '') + '</span></h4>';
    if (!compact) h += '<div style="font-size:12px;color:#e8d8b0">' + g.desc + '</div>';
    h += '<div class="x6bonus">✨ ' + g.bonus + '</div>';
    if (wi) {
      h += '<div style="font-size:11.5px;color:#9dffb0;margin:3px 0">💖 Xotiningiz · ' + ((wi.room | 0) + 1) + '-xonada</div>' +
        '<button class="x6btn" data-x6="wife" data-id="' + g.id + '">👸 Xonasiga / panelga</button>';
    } else if (full) {
      h += '<div style="font-size:11.5px;color:#ffb38a;margin:3px 0">🚫 5 ta xotin to\'ldi</div>' +
        '<button class="x6btn" disabled>💍 Uylanish (' + cost + ')</button>';
    } else {
      h += '<button class="x6btn g" data-x6="marry" data-id="' + g.id + '">💍 Uylanish (' + cost + ')</button>';
    }
    h += '</div>';
    return h;
  }

  function openMarriagePanel(focusId) {
    var K = window.__K4 && window.__K4.state;
    var food = K ? Math.floor(K.food) : 0;
    var h = '<div class="x6head"><b>💍 Uylanish — kelin yoki malika tanlang</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>' +
      '<div class="x6res">🪙 Oltin: <b>' + Math.floor(GameState.gold) + '</b> · 🌾 Oziq-ovqat: <b>' + food + '</b> · 💖 Xotinlaringiz: <b>' + F.wives.length + '/' + MAX_WIVES + '</b></div>' +
      '<div style="margin-bottom:6px;font-size:12px">Ko\'pi bilan <b>5 ta xotinga</b> uylanish mumkin. Har bir xotingizning saroyda <b>alohida xonasi</b> bo\'ladi. To\'y ziyofati: saroy qizi uchun <b>100🪙 + 20🌾</b>, boshqa davlat malikasi uchun <b>120🪙 + 24🌾</b>. Uylangan xotiningiz hovuzga chaqirib birga cho\'milishingiz mumkin.</div>';
    if (F.wives.length >= MAX_WIVES) h += '<div class="x6card" style="border-color:#ff8a65">🚫 5 ta xotin to\'ldi. Yana uylanish uchun joy qolmagan.</div>';
    h += '<div class="x6sec">🏯 Saroy malikalari (Kelinlar xonasi)</div><div class="x6grid">';
    GIRLS.forEach(function (g) { if (!g.realmId) h += girlCard(g, focusId); });
    h += '</div><div class="x6sec">👑 Boshqa davlatlar malikalari</div><div class="x6grid">';
    GIRLS.forEach(function (g) { if (g.realmId) h += girlCard(g, focusId); });
    h += '</div><div style="margin-top:8px"><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    showModal6(h);
    if (focusId) {
      setTimeout(function () {
        try {
          var el = box6 && box6.querySelector('[data-id="' + focusId + '"]');
          if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' });
        } catch (e) {}
      }, 30);
    }
  }

  function openCandidatePanel(id) {
    var g = findGirl(id); if (!g) return;
    var wi = getWife(id);
    var full = F.wives.length >= MAX_WIVES;
    var cost = (g.realmId ? 120 : 100) + '🪙 + ' + (g.realmId ? 24 : 20) + '🌾';
    var h = '<div class="x6head"><b>' + g.emoji + ' ' + g.name + ' — ' + (g.realmId ? g.realmName + ' malikasi' : 'saroy malikasi') + '</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>' +
      '<div class="x6card">' +
      '<div style="font-size:15px;color:#ffe08a"><b>' + g.name + '</b> · ' + g.trait + (g.realmId ? ' · ' + g.realmName : '') + '</div>' +
      '<div style="margin-top:3px">' + g.desc + '</div>' +
      '<div class="x6bonus">✨ ' + g.bonus + '</div>' +
      '<div style="font-size:12px;color:#d8c08a">💍 To\'y ziyofati: <b>' + cost + '</b> · Xotinlaringiz: <b>' + F.wives.length + '/' + MAX_WIVES + '</b></div>' +
      (wi ? '<div style="margin-top:5px;color:#9dffb0">💖 Bu malika allaqachon sizning xotiningiz — ' + ((wi.room | 0) + 1) + '-xonada yashaydi.</div>' +
        '<div style="margin-top:6px"><button class="x6btn g" data-x6="wife" data-id="' + g.id + '">👸 Xotinim paneli</button> <button class="x6btn" data-x6="bathwith" data-id="' + g.id + '">🏊 Hovuzga chaqirish</button></div>'
        : full ? '<div style="margin-top:5px;color:#ffb38a">🚫 5 ta xotin to\'ldi. Yana uylanish uchun joy yo\'q.</div>'
          : '<div style="margin-top:6px"><button class="x6btn g" data-x6="marry" data-id="' + g.id + '">💍 Uylanish (' + cost + ')</button></div>') +
      '</div>' +
      '<div style="margin-top:8px"><button class="x6btn" data-x6="allgirls">📜 Barcha kelin va malikalarni ko\'rish</button> <button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    showModal6(h);
  }
  var openPrincessPanel = openCandidatePanel;

  function openWifePanel(wifeId) {
    if (!F.wives.length) { openMarriagePanel(); return; }
    var wi = wifeId ? getWife(wifeId) : null;
    if (!wi) wi = F.wives[0];
    var g = findGirl(wi.id);
    if (!g) { openMarriagePanel(); return; }
    var deployed = !!(window.__X3 && window.__X3.state && window.__X3.state.deployed);
    var kids = F.children.filter(function (c) { return c.wifeId === wi.id; });
    var kidsTxt = kids.length ? kids.map(function (c) {
      return esc6(c.name) + ' (' + (c.gender === 'qiz' ? 'qiz' : "o'g'il") + ')';
    }).join(', ') : "hali yo'q";
    var inRoom = playerInWifeRoom(wi.id), nightNow = isNightTime();
    var h = '<div class="x6head"><b>👸 Xotinim: ' + g.emoji + ' ' + g.name + '</b><button class="x6btn" data-x6="close">✕ Yopish</button></div>';
    if (F.wives.length > 1) {
      h += '<div class="x6tabs">';
      F.wives.forEach(function (w) {
        var wg = findGirl(w.id); if (!wg) return;
        h += '<button class="x6btn ' + (w.id === wi.id ? 'on' : '') + '" data-x6="wife" data-id="' + w.id + '">' + wg.emoji + ' ' + wg.name + ' (' + ((w.room | 0) + 1) + '-xona)</button>';
      });
      h += '</div>';
    }
    h += '<div class="x6card">' +
      '<div style="font-size:14px;color:#ffe08a"><b>' + g.name + '</b> · ' + g.trait + ' · ' + ((wi.room | 0) + 1) + '-xona' + (g.realmName ? ' · ' + g.realmName + ' malikasi' : '') + '</div>' +
      '<div style="margin-top:3px">' + g.desc + '</div>' +
      '<div class="x6bonus">✨ ' + g.bonus + '</div>' +
      '<div>💖 Mehribonlik: <b>' + Math.floor(wi.affection || 0) + '</b>/100</div>' +
      '<div>👶 Farzandlar: <b>' + kidsTxt + '</b></div>' +
      (wi.pregnant > 0 ? '<div style="color:#ffd8a8">🤰 Homilador — tug\'ilishiga ~' + Math.ceil(wi.pregnant) + ' soniya</div>' : '') +
      (wi.pregnant === -1 ? '<div style="color:#ffd8a8">👶 Farzand tug\'ilmoqda — ism qo\'ying!</div>' : '') +
      '</div>' +
      '<div class="x6card">' +
      (deployed
        ? '<div style="color:#9dffb0"><b>⚔️ Siz yurishdasiz — ' + wifeNamesTxt() + ' saltanatni boshqarayapti!</b></div><div>Ular soliq yig\'adi, qishloq va saroy ishlarini nazorat qiladi. Hozirgacha yig\'ilgan: 🪙 +' + Math.floor(F.reignGold) + ' · 🌾 +' + Math.floor(F.reignFood) + '</div>'
        : '<div><b>🏯 Siz saroyda — ' + g.name + ' o\'z xonasida sizni kutmoqda.</b></div><div>Siz boshqa davlatga yurish qilsangiz, xotinlaringiz davlatni boshqarib turadi va soliq yig\'adi.</div>') +
      '</div>' +
      (wi.lastLine ? '<div class="x6card" style="font-style:italic;color:#f5e6c4">' + esc6(wi.lastLine) + '</div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="x6btn g" data-x6="talk" data-id="' + g.id + '">💬 Suhbatlashish</button>' +
      '<button class="x6btn" data-x6="gift" data-id="' + g.id + '">🎁 Sovg\'a berish (20🪙)</button>' +
      (wi.pregnant > 0
        ? '<button class="x6btn" disabled>🤰 Homilador (~' + Math.ceil(wi.pregnant) + 's)</button>'
        : wi.pregnant === -1
          ? '<button class="x6btn g" data-x6="nameagain" data-id="' + g.id + '">👶 Farzandga ism qo\'yish</button>'
          : '<button class="x6btn g" data-x6="baby" data-id="' + g.id + '">' + (inRoom && nightNow ? '💞 Birga bo\'lish (farzand ko\'rish)' : '🌙 Birga bo\'lish (tunda, xonasida)') + '</button>') +
      '<button class="x6btn" data-x6="bathwith" data-id="' + g.id + '">' + (bath.wifeId === g.id ? '🏊 Hovuzda cho\'milmoqda' : '🏊 Hovuzga chaqirish') + '</button>' +
      (F.wives.length < MAX_WIVES ? '<button class="x6btn" data-x6="allgirls">💍 Yana uylanish (' + F.wives.length + '/' + MAX_WIVES + ')</button>' : '') +
      '<button class="x6btn" data-x6="close">✕ Yopish</button>' +
      '</div>';
    showModal6(h);
  }

  function tryMarry(id) {
    var girl = findGirl(id); if (!girl) return;
    if (getWife(girl.id)) { openWifePanel(girl.id); return; }
    if (F.wives.length >= MAX_WIVES) {
      toast6('🚫 Ko\'pi bilan 5 ta xotinga uylanish mumkin!');
      openMarriagePanel();
      return;
    }
    var needGold = girl.realmId ? 120 : 100;
    var needFood = girl.realmId ? 24 : 20;
    var K = window.__K4 && window.__K4.state;
    if (GameState.gold < needGold) { toast6('⚠️ To\'y ziyofati uchun ' + needGold + ' oltin kerak!'); return; }
    if (K && K.food < needFood) { toast6('⚠️ To\'y ziyofati uchun ' + needFood + ' ta oziq-ovqat kerak!'); return; }
    var slot = nextFreeRoom();
    if (slot < 0) { toast6('🚫 Bo\'sh xona qolmadi!'); return; }
    GameState.gold -= needGold;
    if (K) K.food = Math.max(0, K.food - needFood);
    var first = F.wives.length === 0;
    F.wives.push({ id: girl.id, affection: 60, lastLine: '', room: slot, pregnant: 0 });
    if (first) {
      F.reignGold = 0; F.reignFood = 0; F.taxT = 0; F.foodT = 0; F.armyT = 0;
      F.lastGovToast = -999; F._wasDeployed = false;
    }
    saveF();
    if (window.__K4 && window.__K4.save) window.__K4.save();
    try { if (typeof AudioSys !== 'undefined' && AudioSys.coin) AudioSys.coin(); } catch (e) {}
    if (typeof updateHUD === 'function') updateHUD();
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace' && palaceRoom) refreshWingActors();
    updatePrincessInteractables();
    openWifePanel(girl.id);
    toast6('💍 To\'y bo\'ldi! ' + girl.name + ' ' + (slot + 1) + '-xonada yashaydi. Xotinlaringiz: ' + wifeNamesTxt() + ' (' + F.wives.length + '/' + MAX_WIVES + ').', 5200);
  }

  function talkWife(id) {
    var wi = getWife(id); if (!wi) return;
    var g = findGirl(wi.id); if (!g) return;
    var deployed = !!(window.__X3 && window.__X3.state && window.__X3.state.deployed);
    var arr;
    if (deployed) {
      arr = [
        '"Saltanat ishlari joyida, amirim. Soliq va karvonlarni o\'zim nazorat qilyapman."',
        '"Siz yurishda bo\'lganingizda qishloq va saroy tinchligini saqlayman."',
        '"Xavotir olmang, qo\'shin va xazina hisobini yuritib turaman."'
      ];
    } else if (g.bonusType === 'tax' || g.bonusType === 'trade') {
      arr = ['"Bugun xazina hisobini ko\'rib chiqdim, soliqlar to\'liq kelmoqda."', '"Agar yurishga chiqsangiz, davlat ishlarini o\'zim boshqaraman."', '"Savdo karvonlari daromad keltiryapti, amirim."'];
    } else if (g.bonusType === 'army') {
      arr = ['"Yurishga chiqsangiz, orqada qolgan qo\'shinni to\'plab turaman."', '"Chegaradagi qo\'shinlarni kuzatib turibman, amirim."', '"Jasur navkarlar sizni kutmoqda!"'];
    } else if (g.bonusType === 'food') {
      arr = ['"Don va oziq-ovqat zaxirasini to\'ldirdim, amirim."', '"Xalq to\'q bo\'lsa, saltanat mustahkam bo\'ladi."'];
    } else {
      arr = ['"Oshxona va qishloq aholisi uchun yangi zaxira tayyorlatdim."', '"Siz yurishda bo\'lsangiz, xalqning g\'amini o\'zim yeyman."', '"Uyimizga kelganingizdan juda xursandman."'];
    }
    wi.lastLine = arr[Math.floor(Math.random() * arr.length)];
    saveF();
    openWifePanel(g.id);
  }

  function giftWife(id) {
    var wi = getWife(id); if (!wi) return;
    if (GameState.gold < 20) { toast6('⚠️ Sovg\'a uchun 20 oltin kerak!'); return; }
    GameState.gold -= 20;
    wi.affection = Math.min(100, (wi.affection || 60) + 8);
    var g = findGirl(wi.id);
    wi.lastLine = '"Rahmat, amirim! ' + (g ? g.name : '') + ' uchun sovg\'angiz juda chiroyli."';
    saveF();
    if (typeof updateHUD === 'function') updateHUD();
    openWifePanel(wi.id);
    toast6('🎁 Sovg\'a berildi. ' + (g ? g.name : 'Xotiningiz') + ' xursand!');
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
    // Boshqa davlat malikasi
    var pg = girlByRealm(id);
    if (pg) {
      var wi = getWife(pg.id);
      h += '<div class="x6card">' +
        '<div style="font-size:14px;color:#ffe08a"><b>' + pg.emoji + ' Malika ' + pg.name + '</b> · ' + pg.trait + '</div>' +
        '<div style="margin-top:3px">' + pg.desc + '</div>' +
        '<div class="x6bonus">✨ ' + pg.bonus + '</div>' +
        (wi
          ? '<div style="color:#9dffb0;margin-top:5px">💖 Malika ' + pg.name + ' sizning xotiningiz — ' + ((wi.room | 0) + 1) + '-xonada yashaydi.</div>' +
            '<div style="margin-top:6px"><button class="x6btn g" data-x6="wife" data-id="' + pg.id + '">👸 Xotinim paneli</button></div>'
          : '<div style="margin-top:6px"><button class="x6btn g" data-x6="candidate" data-id="' + pg.id + '">💍 Malika ' + pg.name + ' bilan tanishish va uylanish</button></div>') +
        '</div>';
    }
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
     XOTINLARNING DAVLATNI BOSHQARUVI
     ============================================================ */
  function updateGovBadge() {
    if (!govEl) return;
    var STx = window.__X3 && window.__X3.state;
    var deployed = !!(STx && STx.deployed);
    if (F.wives.length && deployed && typeof GameState !== 'undefined' && GameState.started) {
      var first = findGirl(F.wives[0].id);
      var avg = 0; F.wives.forEach(function (w) { avg += w.affection || 0; }); avg = Math.round(avg / F.wives.length);
      govEl.style.display = 'block';
      govEl.innerHTML = '👸 <b>' + (first ? first.name : 'Xotin') + '</b>' + (F.wives.length > 1 ? ' +' + (F.wives.length - 1) + ' xotin' : '') +
        ' saltanatni boshqarayapti<br>' + wifeNamesTxt() + '<br>🪙 +' + Math.floor(F.reignGold) + ' · 🌾 +' + Math.floor(F.reignFood) + ' · 💖 ' + avg;
    } else {
      govEl.style.display = 'none';
    }
  }

  function wifeTick(dt) {
    if (!F.wives.length || typeof GameState === 'undefined' || !GameState.started) return;
    // Homiladorlik muddatini kamaytirish va farzand tug'ilishini boshlash
    F.wives.forEach(function (w) {
      if (w.pregnant > 0) {
        w.pregnant -= dt;
        if (w.pregnant <= 0) {
          w.pregnant = 0;
          if (!childBirth) startBirth(w.id);
          else w.pregnant = 0.5;
        }
      }
    });
    var X = window.__X3, STx = X && X.state, K = window.__K4 && window.__K4.state;
    var deployed = !!(STx && STx.deployed);
    var first = findGirl(F.wives[0].id);
    var firstName = first ? first.name : 'Xotinlaringiz';

    if (deployed !== F._wasDeployed) {
      F._wasDeployed = deployed;
      if (deployed) {
        F.reignGold = 0; F.reignFood = 0; F.lastGovToast = -999;
        toast6('👸 ' + firstName + (F.wives.length > 1 ? ' va boshqa xotinlaringiz' : '') + ' saltanatni boshqarishni o\'z zimmasiga oldi!', 4500);
      } else {
        toast6('👸 ' + firstName + ' boshqaruvni sizga qaytardi. Saltanatda hamma ish joyida!', 4500);
      }
      updateGovBadge();
    }

    var taxN = wifeCountByType('tax'), tradeN = wifeCountByType('trade');
    var homeN = wifeCountByType('home'), foodN = wifeCountByType('food'), armyN = wifeCountByType('army');

    // Soliq bonuslari
    F.taxT += dt;
    if (F.taxT >= 15) {
      F.taxT = 0;
      var lv = K ? Math.max(1, K.villageLevel | 0) : 1;
      var base = 4 + lv * 2;
      var mult = (deployed ? 1.45 : 0.82) + taxN * 0.48 + tradeN * 0.30;
      base = Math.max(1, Math.round(base * mult));
      GameState.gold += base;
      F.reignGold += base;
      if (deployed && T6 - F.lastGovToast > 28) {
        F.lastGovToast = T6;
        toast6('👸 ' + firstName + ' davlatni boshqarib turibdi: soliqdan +' + base + '🪙');
      }
      if (typeof updateHUD === 'function') updateHUD();
      saveF();
    }

    // Oziq-ovqat va aholi o'sishi
    F.foodT += dt;
    if (F.foodT >= 20) {
      F.foodT = 0;
      if (K) {
        var addFood = (deployed ? 1.8 : 1.0) + (K.villageLevel || 1) * 0.25 +
          homeN * (deployed ? 2.7 : 2.0) + foodN * (deployed ? 2.1 : 1.3);
        K.food += addFood; F.reignFood += addFood;
        var popAdd = ((deployed ? 1.8 : 1.0) + homeN * (deployed ? 3.0 : 2.0) + foodN * (deployed ? 1.6 : 1.0)) * ((K.villageLevel || 1) * 0.3);
        K.population += popAdd;
        if (window.__K4 && window.__K4.save) window.__K4.save();
      }
      saveF();
    }

    // Jasur xotin(lar) yurishda qo'shin to'plab beradi
    if (armyN > 0 && deployed && STx) {
      F.armyT += dt;
      if (F.armyT >= 25) {
        F.armyT = 0;
        var cap = 300 + (STx.camps ? STx.camps.length : 0) * 1000;
        var d = STx.deployed;
        var total = STx.army.inf + STx.army.cav + (d ? d.inf + d.cav : 0);
        var room = cap - total;
        if (room > 0) {
          var addI = Math.min(6 + armyN * 6, room); room -= addI;
          var addC = Math.min(2 + armyN * 2, room);
          STx.army.inf += addI; STx.army.cav += addC;
          toast6('👸 ' + firstName + ' yurishdagi qo\'shinga yordamchi yubordi: +' + addI + ' piyoda' + (addC ? ', +' + addC + ' otliq' : ''));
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
    if (F.wives.length && ST.deployed) {
      var cp = mapXY(0, 0, W), r = Math.max(4, 6 * s);
      g.beginPath(); g.arc(cp.x, cp.y - r * 2.8, r, 0, 7);
      g.fillStyle = '#9dffb0'; g.fill(); g.strokeStyle = '#1f5c3a'; g.lineWidth = 1.5; g.stroke();
      if (F.wives.length > 1) {
        g.font = 'bold ' + Math.max(8, r * 1.15) + 'px sans-serif';
        g.fillStyle = '#123a22'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(F.wives.length), cp.x, cp.y - r * 2.8 + 0.5);
      }
    }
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

  function palaceCollide(prevX, prevZ) {
    if (!palaceRoom) return;
    var r = palaceRoom, p = playerGroup.position;
    function ok(x, z) {
      // Asosiy taxt zali
      if (x >= -r.hw + 2.2 && x <= r.hw - 0.30 && z >= -r.hd + 3.2 && z <= r.hd - 2.6) return true;
      // Eshik teshigi (zal va xona o'rtasidagi o'tish yo'lagi)
      for (var i = 0; i < r.zones.length; i++) {
        var zn = r.zones[i];
        if (x >= r.hw - 0.50 && x <= r.hw + 1.05 &&
          Math.abs(z - zn.zc) <= zn.doorHalf - 0.55 &&
          z >= -r.hd + 3.2 && z <= r.hd - 2.6) return true;
        // Xona ichi
        if (x >= r.hw + 0.55 && x <= r.x1 - 1.2 && z >= zn.zb + 0.82 && z <= zn.ze - 0.82) return true;
      }
      return false;
    }
    if (ok(p.x, p.z)) return;
    if (ok(p.x, prevZ)) { p.z = prevZ; return; }
    if (ok(prevX, p.z)) { p.x = prevX; return; }
    p.x = prevX; p.z = prevZ;
  }

  function palaceCamera(dt) {
    if (!palaceRoom) return;
    var r = palaceRoom, p = playerGroup.position;
    var ca = readCamAngles();
    var inAnnex = p.x > r.hw + 0.35;
    var zn = findZoneByZ(p.z);
    var cp = Math.cos(ca.pitch), sp = Math.sin(ca.pitch);
    var dist = inAnnex ? (4.8 + (r.lv - 1) * 0.32) : (8.0 + (r.lv - 1) * 0.7);

    // Kamera uchun xavfsiz chegaralar (devor ichida qoladi)
    var b;
    if (inAnnex && zn) {
      b = {
        minX: r.hw + 0.55, maxX: r.x1 - 0.55,
        minZ: zn.zb + 0.55, maxZ: zn.ze - 0.55,
        minY: 1.05, maxY: r.H - 0.45
      };
    } else {
      b = {
        minX: -r.hw + 0.65,
        maxX: Math.min(r.hw - 0.05, Math.max(r.hw - 0.65, p.x + 0.25)),
        minZ: -r.hd + 0.65, maxZ: r.hd - 0.65,
        minY: 1.05, maxY: r.H - 0.45
      };
    }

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
      wifeTick(dt);
      updateCampLife();
    }
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'palace') {
      bathTick(dt);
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

  var _upm6 = updatePlayerMovement;
  updatePlayerMovement = function (dt, el) {
    var prevX = playerGroup.position.x, prevZ = playerGroup.position.z;
    _upm6(dt, el);
    if (GameState.sceneMode === 'palace' && palaceRoom) palaceCollide(prevX, prevZ);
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
    state: F, girls: GIRLS, maxWives: MAX_WIVES,
    onPalaceLoaded: onPalaceLoaded,
    drawMapExtras: drawMapExtras,
    openMarriagePanel: openMarriagePanel,
    openWifePanel: openWifePanel,
    openPrincessPanel: openCandidatePanel,
    openRealmPanel: openRealmPanel,
    openPoolPanel: openPoolPanel,
    isMarried: function () { return F.wives.length > 0; },
    getWife: function (id) {
      var w = getWife(id == null ? F.wifeId : id);
      if (!w) return null;
      var g = findGirl(w.id);
      return g ? { id: g.id, name: g.name, room: w.room, affection: w.affection } : null;
    },
    getWives: function () {
      return F.wives.map(function (w) {
        var g = findGirl(w.id);
        return { id: w.id, name: g ? g.name : w.id, room: w.room, affection: w.affection };
      });
    },
    callWifeToPool: callWifeToPool,
    clearBath: function () { clearBath(false); }
  };
})();
