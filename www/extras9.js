/* ============================================================
   extras9.js — Taktik jang, askar yig'ish, bannerlar, resurs va savdo
   Amir Temur: Saltanat Yo'li (3D) uchun yangi qatlam.

   Yangiliklar:
   1) Taktik jang maydoni (3D): jangchilar guruhlari (markaz, qanotlar,
      kamonchilar, qo'riqchilar), dushman guruhlari va dushman qo'mondoni.
   2) Guruhlarga buyruq: hujum, qo'mondonga zarba, turish, chekinish.
   3) Umumiy taktikalar: Markaziy zarba, To'lg'ama, Qo'mondonni o'ldiring,
      Yoy yomg'iri, Ruh ko'tarish. Har birining sovutish vaqti bor.
   4) Askar yig'ish: piyoda, kamonchi, otliq, qo'riqchi (oltin, oziq, mol).
   5) Bannerlar: rang, tamg'a va nom tanlash; banner darajasini oshirish
      jangda ruh va hujum kuchini oshiradi.
   6) Resurs va savdo: jang o'ljasi oltin, oziq va mol bo'lib tushadi;
      savdo bozori (extras4) bilan bog'langan.
   7) extras3 dagi davlatlarga yurishlar endi avtomatik hisoblanmaydi —
      dushman shahriga yetganda jang taktik maydonda boshlanadi.

   Asosiy o'yin kodiga juda oz tegadi; asosan o'zini render sikliga ulaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X9_LOADED) return;
  window.__X9_LOADED = true;
  if (typeof THREE === 'undefined') return;

  /* ============================================================
     SOZLAMALAR
     ============================================================ */
  var SAVE_KEY = 'x9_taktik_v1';
  var BASE_DPS = 0.040;      // teng kuchlar uchun asosiy melee o'ldirish tezligi
  var RANGED_MULT = 2.2;     // kamonchilar uchun masofaviy ko'paytiruvchi
  var CONTACT = 4.2;         // yaqin jang masofasi
  var CAMPAIGN_ENEMY_MUL = 1.4; // davlat shahri mudofaasi: dala qo'shiniga nisbatan mustahkamroq
  var FIELD = { minX: -27, maxX: 27, minZ: -31, maxZ: 25, allyBaseZ: 24.4, enemyBaseZ: -30.4 };

  var COLORS = [
    { id: '#154360', name: "Temuriy ko'k" },
    { id: '#117a8b', name: 'Feruza' },
    { id: '#8c231c', name: 'Qirmizi' },
    { id: '#1e6b3a', name: 'Yashil' },
    { id: '#8a6d1b', name: 'Oltin' },
    { id: '#2b2b33', name: 'Qora' }
  ];
  var EMBLEMS = [
    { id: 'tamga', name: "Uch halqa" },
    { id: 'yulduz', name: 'Sakkiz yulduz' },
    { id: 'qilich', name: 'Qilich' },
    { id: 'tog', name: "Tog'lar" }
  ];
  // 0-indeks — 1-daraja. atk — hujum ko'paytiruvchisi, morale — qo'shimcha ruh.
  var BANNER_LEVELS = [
    { name: "Oddiy tug'", atk: 1.00, morale: 0 },
    { name: "Zarhal tug'", atk: 1.08, morale: 8, cost: { gold: 120, goods: 10 } },
    { name: "Sohibqiron tug'i", atk: 1.16, morale: 14, cost: { gold: 300, goods: 25 } }
  ];

  var STATS = {
    ally: {
      inf: { atk: 1.00, hp: 1.00, spd: 3.4, range: 0, icon: '🛡️' },
      archer: { atk: 0.62, hp: 0.70, spd: 3.0, range: 26, icon: '🏹' },
      cav: { atk: 1.55, hp: 1.25, spd: 6.2, range: 0, charge: 1.9, icon: '🐎' },
      guard: { atk: 1.45, hp: 1.55, spd: 3.8, range: 0, vsCmd: 1.5, icon: '👑' },
      elephant: { atk: 1.9, hp: 2.2, spd: 2.8, range: 0, vsCmd: 1.35, icon: '🐘' }
    },
    enemy: {
      inf: { atk: 0.88, hp: 1.00, spd: 3.3, range: 0, icon: '🛡️' },
      archer: { atk: 0.50, hp: 0.65, spd: 2.9, range: 25, icon: '🏹' },
      cav: { atk: 1.35, hp: 1.15, spd: 5.8, range: 0, charge: 1.7, icon: '🐎' },
      guard: { atk: 1.20, hp: 1.35, spd: 3.6, range: 0, vsCmd: 1.2, icon: '🛡️' },
      commander: { atk: 2.20, hp: 4.00, spd: 4.4, range: 0, icon: '👑' }
    }
  };
  var VIS = { inf: 6, archer: 5, cav: 4, guard: 4, elephant: 2, commander: 1 };

  var RECRUITS = [
    { key: 'inf', name: 'Piyoda', icon: '🛡️', qty: 10, cost: { gold: 200, food: 40, goods: 0 }, desc: "Qalqon va qilichli asosiy kuch. Markazda jang qiladi." },
    { key: 'archer', name: 'Kamonchi', icon: '🏹', qty: 5, cost: { gold: 150, food: 0, goods: 12 }, desc: "Uzoqdan o'q otadi. Otliq dushmondan qo'riqlang." },
    { key: 'cav', name: 'Otliq', icon: '🐎', qty: 5, cost: { gold: 275, food: 40, goods: 12 }, desc: "Tez harakatlanadi, birinchi zarbasi kuchli. Qanotlarda jang qiladi." },
    { key: 'guard', name: "Qo'riqchi", icon: '👑', qty: 3, cost: { gold: 240, food: 0, goods: 15 }, desc: "Sohibqiron qo'riqchisi. Chidamli, qo'mondonga qarshi ustun." },
    { key: 'elephant', name: 'Jangovar fil', icon: '🐘', qty: 1, cost: { gold: 650, food: 80, goods: 25 }, desc: "Harbiy fil: juda chidamli va kuchli zarba beradi. Hashamatli saf uchun. (Mustaqil jangda qatnashadi.)" }
  ];

  var FOES = [
    { id: 'patrol', name: 'Dushman patruli', icon: '🏹', ratio: 0.55, qm: "Patrul boshlig'i", desc: "Kichik otryad. Yangi jangchilar va taktika uchun sinov.", loot: { gold: 45, food: 12, goods: 4 } },
    { id: 'warband', name: "O'ljagar qo'shin", icon: '⚔️', ratio: 0.99, qm: "Bahodir Qutlug'", desc: "Teng kuchli qo'shin. Bu jangda taktika hal qiladi.", loot: { gold: 110, food: 28, goods: 10 } },
    { id: 'horde', name: "Ko'chmanchi qo'shin", icon: '🐎', ratio: 1.26, qm: "Xon To'xtamish", desc: "Sizdan kuchliroq qo'shin. Mahorat va banner yordam beradi.", loot: { gold: 220, food: 55, goods: 20 } }
  ];

  var REALM_QM = {
    xorazm: ['Sulaymon Sufi', 'Xorazmshoh'],
    moguliston: ['Xizr Xoja', "Mo'g'ul xoni"],
    eron: ['Mirzo Iskandar', 'Eron shohi'],
    oltinorda: ["To'xtamish", "Oltin O'rda xoni"],
    gruziya: ['Giorgi VII', 'Gruziya podshosi'],
    hindiston: ['Sulton Mahmud', 'Dehli sultoni'],
    misr: ['Sulton Barquq', 'Misr sultoni'],
    usmonli: ['Boyazid I', 'Usmonli sultoni']
  };

  /* ============================================================
     HOLAT
     ============================================================ */
  function defaultS() {
    return {
      archers: 20,
      guards: 6,
      elephants: 0,
      banner: { color: '#154360', emblem: 'tamga', name: "Temuriylar tug'i", level: 1 },
      wins: 0,
      losses: 0
    };
  }
  function loadS() {
    var s = defaultS();
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (typeof j.archers === 'number' && isFinite(j.archers)) s.archers = Math.max(0, Math.floor(j.archers));
        if (typeof j.guards === 'number' && isFinite(j.guards)) s.guards = Math.max(0, Math.floor(j.guards));
        if (typeof j.elephants === 'number' && isFinite(j.elephants)) s.elephants = Math.max(0, Math.floor(j.elephants));
        if (typeof j.wins === 'number') s.wins = Math.max(0, Math.floor(j.wins));
        if (typeof j.losses === 'number') s.losses = Math.max(0, Math.floor(j.losses));
        if (j.banner && typeof j.banner === 'object') {
          var b = j.banner;
          if (typeof b.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(b.color)) s.banner.color = b.color;
          if (typeof b.emblem === 'string' && EMBLEMS.some(function (e) { return e.id === b.emblem; })) s.banner.emblem = b.emblem;
          if (typeof b.name === 'string' && b.name.trim()) s.banner.name = b.name.slice(0, 18);
          if (typeof b.level === 'number') s.banner.level = Math.max(1, Math.min(3, b.level | 0));
        }
      }
    } catch (e) {}
    return s;
  }
  function saveS() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        archers: S.archers, guards: S.guards, elephants: S.elephants, wins: S.wins, losses: S.losses, banner: S.banner
      }));
    } catch (e) {}
  }

  var S = loadS();
  var battle = { active: false, squads: [], fx: [], cd: {}, buff: {} };
  var lastResult = null;
  var modalTab = 'army';
  var ui = { cards: {}, gbtns: {} };
  var msgs = [];
  var _clockT = 0;

  /* ============================================================
     YORDAMCHILAR
     ============================================================ */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function getX3() { return window.__X3 || null; }
  function getK4() { return window.__K4 || null; }

  function toast(msg, ms) {
    msgs.push(msg);
    if (msgs.length > 40) msgs.shift();
    try { if (typeof showToast === 'function') showToast(msg, ms); } catch (e) {}
  }
  function saveAll() {
    try { var X = getX3(); if (X && X.save) X.save(); } catch (e) {}
    try { var K = getK4(); if (K && K.save) K.save(); } catch (e) {}
    saveS();
  }

  function totalGoods() {
    var K = getK4();
    if (!K || !K.state || !K.state.goods) return 0;
    var s = 0;
    for (var k in K.state.goods) if (typeof K.state.goods[k] === 'number') s += K.state.goods[k];
    return s;
  }
  function res() {
    var K = getK4();
    return {
      gold: Math.floor(GameState.gold || 0),
      food: K && K.state ? Math.floor(K.state.food || 0) : 0,
      goods: Math.floor(totalGoods())
    };
  }
  function canAfford(cost) {
    if (!cost) return true;
    var r = res();
    if (r.gold < (cost.gold || 0)) return false;
    if (r.food < (cost.food || 0)) return false;
    if (r.goods < (cost.goods || 0)) return false;
    return true;
  }
  function spend(cost) {
    if (!canAfford(cost)) return false;
    var K = getK4();
    if (cost.gold) GameState.gold -= cost.gold;
    if (cost.food && K && K.state) K.state.food = Math.max(0, K.state.food - cost.food);
    var need = cost.goods || 0;
    if (need > 0 && K && K.state && K.state.goods) {
      var g = K.state.goods;
      for (var k in g) {
        if (need <= 0) break;
        var take = Math.min(typeof g[k] === 'number' ? g[k] : 0, need);
        if (take > 0) { g[k] -= take; need -= take; }
      }
    }
    return true;
  }
  function costText(c) {
    if (!c) return '—';
    var a = [];
    if (c.gold) a.push('🪙 ' + c.gold);
    if (c.food) a.push('🌾 ' + c.food);
    if (c.goods) a.push('📦 ' + c.goods);
    return a.join(' · ') || 'bepul';
  }
  function addLoot(loot, withGold) {
    if (!loot) return;
    var K = getK4();
    if (withGold && loot.gold) GameState.gold += loot.gold;
    if (K && K.state) {
      if (loot.food) K.state.food = (K.state.food || 0) + loot.food;
      if (loot.goods && K.state.goods) {
        var ids = ['grain', 'silk', 'spice', 'iron'];
        for (var i = 0; i < loot.goods; i++) {
          var id = ids[Math.floor(Math.random() * ids.length)];
          K.state.goods[id] = (K.state.goods[id] || 0) + 1;
        }
      }
      if (K.save) K.save();
    }
  }

  function roster() {
    var X = getX3();
    var a = X && X.state && X.state.army ? X.state.army : { inf: 0, cav: 0 };
    return {
      inf: Math.max(0, Math.floor(a.inf || 0)),
      cav: Math.max(0, Math.floor(a.cav || 0)),
      archer: Math.max(0, Math.floor(S.archers || 0)),
      guard: Math.max(0, Math.floor(S.guards || 0)),
      elephant: Math.max(0, Math.floor(S.elephants || 0))
    };
  }
  function totalOf(a) { return (a.inf || 0) + (a.cav || 0) + (a.archer || 0) + (a.guard || 0) + (a.elephant || 0); }
  function cap() {
    var X = getX3();
    var camps = X && X.state && X.state.camps ? X.state.camps.length : 0;
    return 300 + camps * 1000;
  }
  function powerOf(a) {
    return (a.inf || 0) * 1.0 + (a.cav || 0) * 2.0 + (a.archer || 0) * 1.1 + (a.guard || 0) * 2.1 + (a.elephant || 0) * 3.4;
  }
  function bannerLevel() { return Math.max(1, Math.min(3, S.banner.level | 0 || 1)); }
  function bannerAtk() { return BANNER_LEVELS[bannerLevel() - 1].atk; }
  function bannerMorale() { return BANNER_LEVELS[bannerLevel() - 1].morale; }

  function enemyCounts(P) {
    P = Math.max(30, P);
    return {
      inf: Math.max(6, Math.round(0.40 * P)),
      cavL: Math.max(2, Math.round(0.113 * P)),
      cavR: Math.max(2, Math.round(0.113 * P)),
      archer: Math.max(3, Math.round(0.14 * P)),
      guard: Math.max(2, Math.round(0.092 * P)),
      cmdHp: Math.round(65 + 0.10 * P)
    };
  }
  function getFoe(id) {
    for (var i = 0; i < FOES.length; i++) if (FOES[i].id === id) return FOES[i];
    return FOES[0];
  }
  function statsFor(side, type) { return (STATS[side] && STATS[side][type]) || STATS[side].inf; }

  /* ============================================================
     BANNER CHIZISH (canvas)
     ============================================================ */
  function hexToRgb(h) {
    h = String(h || '#154360').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (!isFinite(n)) n = 0x154360;
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function shade(h, k) {
    var c = hexToRgb(h);
    function f(v) { return Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); }
    return 'rgb(' + clamp(f(c.r), 0, 255) + ',' + clamp(f(c.g), 0, 255) + ',' + clamp(f(c.b), 0, 255) + ')';
  }
  function drawStar(c, cx, cy, r, color) {
    c.beginPath();
    for (var i = 0; i < 16; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 8;
      var rr = i % 2 === 0 ? r : r * 0.45;
      var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.fillStyle = color; c.fill();
  }
  function drawEmblem(c, emblem, cx, cy, r, accent) {
    c.save();
    if (emblem === 'yulduz') {
      drawStar(c, cx, cy, r * 1.05, accent);
      c.beginPath(); c.arc(cx, cy, r * 0.3, 0, Math.PI * 2); c.fillStyle = 'rgba(0,0,0,.35)'; c.fill();
    } else if (emblem === 'qilich') {
      // pichoq
      c.fillStyle = '#e8eef2';
      c.beginPath();
      c.moveTo(cx, cy - r * 1.15); c.lineTo(cx + r * 0.2, cy - r * 0.9);
      c.lineTo(cx + r * 0.16, cy + r * 0.45); c.lineTo(cx - r * 0.16, cy + r * 0.45);
      c.lineTo(cx - r * 0.2, cy - r * 0.9); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,40,50,.55)'; c.lineWidth = Math.max(1, r * 0.05); c.stroke();
      // qilichning kalta tili
      c.fillStyle = accent; c.fillRect(cx - r * 0.62, cy + r * 0.42, r * 1.24, r * 0.2);
      // dastasi
      c.fillStyle = '#6b4a2b'; c.fillRect(cx - r * 0.1, cy + r * 0.6, r * 0.2, r * 0.5);
      c.beginPath(); c.arc(cx, cy + r * 1.16, r * 0.17, 0, Math.PI * 2); c.fillStyle = accent; c.fill();
    } else if (emblem === 'tog') {
      function tri(px, py, w, h, col, snow) {
        c.beginPath(); c.moveTo(px, py - h); c.lineTo(px + w, py); c.lineTo(px - w, py); c.closePath();
        c.fillStyle = col; c.fill();
        if (snow) {
          c.beginPath(); c.moveTo(px, py - h);
          c.lineTo(px + w * 0.34, py - h * 0.66); c.lineTo(px + w * 0.1, py - h * 0.7);
          c.lineTo(px, py - h * 0.56); c.lineTo(px - w * 0.14, py - h * 0.7);
          c.lineTo(px - w * 0.34, py - h * 0.66); c.closePath();
          c.fillStyle = '#f4f7fa'; c.fill();
        }
      }
      tri(cx - r * 0.55, cy + r * 0.62, r * 0.75, r * 1.0, shade('#7d6b4a', 0.15), false);
      tri(cx + r * 0.5, cy + r * 0.62, r * 0.7, r * 0.9, shade('#7d6b4a', 0.05), false);
      tri(cx, cy + r * 0.62, r * 0.95, r * 1.55, '#8d7a55', true);
      c.fillStyle = accent; c.fillRect(cx - r * 1.0, cy + r * 0.62, r * 2.0, r * 0.1);
    } else {
      // Uch halqa — Temuriylar tamg'asi
      var rr = r * 0.56, oy = r * 0.42;
      var pts = [[cx, cy - oy], [cx - r * 0.58, cy + oy * 0.72], [cx + r * 0.58, cy + oy * 0.72]];
      c.strokeStyle = accent; c.lineWidth = Math.max(2, r * 0.22);
      for (var i = 0; i < pts.length; i++) {
        c.beginPath(); c.arc(pts[i][0], pts[i][1], rr, 0, Math.PI * 2); c.stroke();
      }
    }
    c.restore();
  }
  function drawBanner(canvas, opt) {
    if (!canvas || !canvas.getContext) return;
    var c = canvas.getContext('2d');
    if (!c) return;
    var W = canvas.width, H = canvas.height;
    c.clearRect(0, 0, W, H);
    var bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, opt.color || '#154360');
    bg.addColorStop(1, shade(opt.color || '#154360', -0.45));
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var border = opt.border || '#d4a347';
    var bw = Math.max(6, W * 0.045);
    c.strokeStyle = border; c.lineWidth = bw; c.strokeRect(bw / 2, bw / 2, W - bw, H - bw);
    c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = Math.max(1, W * 0.01);
    c.strokeRect(W * 0.08, H * 0.1, W * 0.84, H * 0.8);
    var level = Math.max(1, Math.min(3, opt.level || 1));
    drawEmblem(c, opt.emblem || 'tamga', W * 0.5, H * 0.40, Math.min(W, H) * 0.24, opt.accent || '#ffd54f');
    // yulduzchalar — banner darajasi
    for (var i = 0; i < level; i++) {
      drawStar(c, W * 0.5 + (i - (level - 1) / 2) * W * 0.075, H * 0.11, W * 0.026, '#ffe082');
    }
    // nom
    var name = String(opt.name || '').slice(0, 18);
    c.font = 'bold ' + Math.round(H * 0.15) + 'px sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(3, H * 0.03); c.strokeStyle = 'rgba(0,0,0,.55)';
    c.strokeText(name, W / 2, H * 0.79);
    c.fillStyle = '#fff3c9'; c.fillText(name, W / 2, H * 0.79);
  }
  function bannerTexture(opt) {
    var cv = document.createElement('canvas');
    cv.width = 256; cv.height = 156;
    drawBanner(cv, opt);
    return new THREE.CanvasTexture(cv);
  }

  /* ============================================================
     JANG MAYDONI MATERIAL VA GEOMETRIYALARI
     ============================================================ */
  var GEOS = {}, MATS = {};
  function G(key, fn) { if (!GEOS[key]) GEOS[key] = fn(); return GEOS[key]; }
  function Mt(c) { if (!MATS[c]) MATS[c] = new THREE.MeshLambertMaterial({ color: c }); return MATS[c]; }
  function Mb(c) { var k = 'b' + c; if (!MATS[k]) MATS[k] = new THREE.MeshBasicMaterial({ color: c }); return MATS[k]; }
  function addBox(parent, w, h, d, color, x, y, z, ry) {
    var m = new THREE.Mesh(G('bx' + w + '_' + h + '_' + d, function () { return new THREE.BoxGeometry(w, h, d); }), Mt(color));
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; parent.add(m); return m;
  }
  function addCyl(parent, rt, rb, h, color, x, y, z, seg) {
    seg = seg || 8;
    var m = new THREE.Mesh(G('cy' + rt + '_' + rb + '_' + h + '_' + seg, function () { return new THREE.CylinderGeometry(rt, rb, h, seg); }), Mt(color));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function addCone(parent, r, h, color, x, y, z, seg) {
    seg = seg || 8;
    var m = new THREE.Mesh(G('co' + r + '_' + h + '_' + seg, function () { return new THREE.ConeGeometry(r, h, seg); }), Mt(color));
    m.position.set(x, y, z); parent.add(m); return m;
  }
  function addPlane(parent, w, h, color, x, y, z, ry, rx) {
    var m = new THREE.Mesh(G('pl' + w + '_' + h, function () { return new THREE.PlaneGeometry(w, h); }), Mt(color));
    m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; parent.add(m); return m;
  }

  var UNIT_COLORS = {
    ally: {
      inf: { tunic: 0x1f4e79, hat: 0xd4a347, shield: 0x2e86c1 },
      archer: { tunic: 0x1e6b3a, hat: 0xc9a227, shield: 0x2d8f52 },
      cav: { tunic: 0x154360, hat: 0xd4a347, shield: 0x2874a6 },
      guard: { tunic: 0x0b2c4d, hat: 0xffd54f, shield: 0xd4a347 },
      elephant: { tunic: 0x6e4a2a, hat: 0xd4a347, shield: 0x8e6b3a }
    },
    enemy: {
      inf: { tunic: 0x7b241c, hat: 0x37474f, shield: 0x922b21 },
      archer: { tunic: 0x8a5a1c, hat: 0x37474f, shield: 0xa06a2c },
      cav: { tunic: 0x641e16, hat: 0x263238, shield: 0x7b241c },
      guard: { tunic: 0x4a1210, hat: 0x546e7a, shield: 0x922b21 },
      commander: { tunic: 0x8c1c13, hat: 0xffd54f, shield: 0xd4a347 }
    }
  };

  function makeSoldierVisual(side, type) {
    var col = (UNIT_COLORS[side] && (UNIT_COLORS[side][type] || UNIT_COLORS[side].inf)) || UNIT_COLORS.enemy.inf;
    var g = new THREE.Group();
    var skin = Mt(0xe0b48a), dark = Mt(0x2b2320), steel = Mt(0xd7dde2);
    void skin;
    // oyoqlar
    var l1 = new THREE.Mesh(G('leg', function () { return new THREE.BoxGeometry(0.24, 0.62, 0.26); }), dark);
    l1.position.set(-0.16, 0.31, 0); g.add(l1);
    var l2 = l1.clone(); l2.position.x = 0.16; g.add(l2);
    // tana
    addBox(g, 0.6, 0.86, 0.34, col.tunic, 0, 1.06, 0);
    // kamar
    addBox(g, 0.64, 0.11, 0.38, 0xffd54f, 0, 0.79, 0);
    // bosh
    addBox(g, 0.4, 0.4, 0.4, 0xe0b48a, 0, 1.74, 0);
    // dubulg'a / qalpoq
    var hat = addCone(g, 0.27, 0.4, col.hat, 0, 2.14, 0, 6);
    hat.material = Mt(col.hat);
    // qalqon
    if (type !== 'archer') {
      var sh = new THREE.Mesh(G('shield', function () { return new THREE.CylinderGeometry(0.31, 0.31, 0.07, 8); }), Mt(col.shield));
      sh.rotation.x = Math.PI / 2; sh.position.set(-0.42, 1.1, 0.2); g.add(sh);
    }
    // qurol qo'li
    var arm = new THREE.Group(); arm.position.set(0.4, 1.3, 0.04); g.add(arm);
    if (type === 'archer') {
      var bow = new THREE.Mesh(G('bow', function () { return new THREE.TorusGeometry(0.3, 0.03, 4, 8, Math.PI); }), Mt(0x6b4a2b));
      bow.rotation.z = Math.PI / 2; bow.position.set(0.05, 0, 0.2); arm.add(bow);
    } else {
      var blade = addBox(arm, 0.07, 0.78, 0.09, 0, 0, 0, 0);
      blade.material = steel; blade.position.set(0.05, 0.3, 0.22); blade.rotation.x = 0.55;
      var hilt = addBox(arm, 0.16, 0.08, 0.1, 0, 0, 0, 0); hilt.material = Mt(0xffd54f); hilt.position.set(0.05, 0.02, 0.08);
    }
    g.userData.arm = arm;
    g.userData.skin = skin;
    return g;
  }
  function makeHorseVisual(side, type) {
    var g = new THREE.Group();
    var coat = side === 'ally' ? 0x4a2f17 : 0x2f1d12;
    var cloth = (UNIT_COLORS[side] && UNIT_COLORS[side][type] && UNIT_COLORS[side][type].tunic) || 0x511812;
    addBox(g, 0.78, 0.74, 1.65, coat, 0, 1.05, 0);
    var neck = addBox(g, 0.42, 0.86, 0.46, coat, 0, 1.56, 0.82); neck.rotation.x = -0.32;
    addBox(g, 0.38, 0.36, 0.62, coat, 0, 1.92, 1.16);
    addBox(g, 0.86, 0.15, 0.74, cloth, 0, 1.46, -0.04);
    [[-0.27, 0.6], [0.27, 0.6], [-0.27, -0.6], [0.27, -0.6]].forEach(function (p) {
      addBox(g, 0.18, 0.82, 0.18, 0x241a12, p[0], 0.41, p[1]);
    });
    return g;
  }
  function makeElephantVisual() {
    var g = new THREE.Group();
    var hide = 0x6b5a4a, dark = 0x4b3d32, tusk = 0xf3ead2, cloth = 0x8a1f1a;
    addBox(g, 1.5, 1.15, 2.15, hide, 0, 1.35, 0);
    [[-0.55, 0.65], [0.55, 0.65], [-0.55, -0.65], [0.55, -0.65]].forEach(function (p) {
      addBox(g, 0.38, 1.05, 0.38, dark, p[0], 0.52, p[1]);
    });
    addBox(g, 0.95, 0.85, 0.95, hide, 0, 1.9, 1.2);
    addBox(g, 0.62, 0.78, 0.42, hide, 0, 1.6, 1.78);
    addBox(g, 0.54, 0.24, 1.0, cloth, 0, 2.03, 0.1);
    addBox(g, 1.65, 0.16, 0.62, 0xd4a347, 0, 1.95, 0.1);
    addBox(g, 0.16, 0.5, 0.16, tusk, -0.32, 1.35, 1.9);
    addBox(g, 0.16, 0.5, 0.16, tusk, 0.32, 1.35, 1.9);
    addBox(g, 0.26, 0.1, 0.1, dark, -0.45, 1.95, 1.55);
    addBox(g, 0.26, 0.1, 0.1, dark, 0.45, 1.95, 1.55);
    addBox(g, 0.75, 0.55, 0.7, 0x1e4e79, 0, 2.55, -0.1);
    var arm = new THREE.Group(); arm.position.set(-0.95, 2.5, 0.2); g.add(arm);
    addBox(arm, 0.05, 0.95, 0.05, 0x5b4026, 0, 0.45, 0);
    addBox(arm, 0.55, 0.35, 0.04, 0xd4a347, 0.3, 0.8, 0);
    g.userData.arm = arm;
    return g;
  }
  function makeRiderVisual(side, type) {
    var holder = new THREE.Group();
    holder.add(makeHorseVisual(side, type));
    var rider = makeSoldierVisual(side, type);
    rider.position.y = 1.02; rider.scale.setScalar(0.96);
    holder.add(rider);
    holder.userData.arm = rider.userData.arm;
    holder.userData.rider = rider;
    return holder;
  }
  function makeBannerMesh(texture, scale) {
    var g = new THREE.Group();
    var pole = new THREE.Mesh(G('pole', function () { return new THREE.CylinderGeometry(0.05, 0.06, 4.6, 5); }), Mt(0x4a3420));
    pole.position.y = 2.3; g.add(pole);
    var finial = new THREE.Mesh(G('finial', function () { return new THREE.SphereGeometry(0.1, 6, 5); }), Mt(0xffd54f));
    finial.position.y = 4.62; g.add(finial);
    var flag = new THREE.Mesh(G('flag', function () { return new THREE.PlaneGeometry(2.5, 1.5); }),
      new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
    flag.position.set(0, 3.85, 0.03); g.add(flag);
    g.scale.setScalar(scale || 1);
    g.userData.flag = flag;
    return g;
  }

  /* ============================================================
     GURUH (SQUAD) YARATISH
     ============================================================ */
  function formationOffsets(type, n, side) {
    var cols = type === 'cav' ? 2 : type === 'guard' ? 2 : type === 'elephant' ? 1 : 3;
    var sx = type === 'cav' ? 1.9 : type === 'guard' ? 1.5 : type === 'elephant' ? 2.9 : 1.2;
    var sz = type === 'cav' ? 1.7 : type === 'elephant' ? 3.1 : 1.12;
    var back = side === 'ally' ? 1 : -1;
    var arr = [];
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / cols), c = i % cols;
      var inRow = Math.min(cols, n - r * cols);
      var x = (c - (inRow - 1) / 2) * sx;
      var z = r === 0 ? back * -0.35 : back * (r * sz - 0.35);
      arr.push({ x: x, z: z });
    }
    arr.bannerPos = { x: (Math.min(cols, n) * sx) / 2 + 0.6, z: back * (Math.ceil(n / cols) * sz + 0.3) };
    return arr;
  }

  function buildSquadVisual(B, sq, tex, cmdTex) {
    var obj = new THREE.Group();
    obj.position.set(sq.x, 0, sq.z);
    B.group.add(obj);
    sq.obj = obj; sq.vis = [];

    if (sq.type === 'commander') {
      var holder = makeRiderVisual('enemy', 'commander');
      holder.scale.setScalar(1.28);
      // oltin yopinchiq / kapa
      var cape = addBox(holder, 0.9, 1.1, 0.12, 0xffd54f, 0, 1.95, -0.5);
      cape.rotation.x = 0.18;
      obj.add(holder);
      sq.vis.push({ g: holder, arm: holder.userData.arm, baseY: 0 });
      var ban = makeBannerMesh(cmdTex, 1.35);
      ban.position.set(-1.45, 0, -0.6);
      obj.add(ban); sq.banner = ban;
      // Qo'mondon yozuvi va HP chizig'i
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 72;
      var ctx = cv.getContext('2d');
      var tx = new THREE.CanvasTexture(cv);
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
      sp.scale.set(8.2, 2.3, 1); sp.position.set(0, 8.4, 0);
      obj.add(sp);
      sq.labelCv = cv; sq.labelCtx = ctx; sq.labelTex = tx; sq.labelSprite = sp;
      drawCmdLabelFor(sq);
      return;
    }

    var visN = Math.min(VIS[sq.type] || 4, Math.max(1, Math.ceil(sq.maxCount)));
    var offs = formationOffsets(sq.type, visN, sq.side);
    for (var i = 0; i < visN; i++) {
      var vg = sq.type === 'cav' ? makeRiderVisual(sq.side, sq.type) : sq.type === 'elephant' ? makeElephantVisual() : makeSoldierVisual(sq.side, sq.type);
      vg.position.set(offs[i].x, 0, offs[i].z);
      vg.rotation.y = sq.side === 'ally' ? Math.PI : 0;
      obj.add(vg);
      sq.vis.push({ g: vg, arm: vg.userData.arm, baseY: 0 });
    }
    var bm = makeBannerMesh(tex, sq.type === 'cav' ? 0.95 : 1.0);
    bm.position.set(offs.bannerPos.x, 0, offs.bannerPos.z);
    obj.add(bm);
    sq.banner = bm;
  }

  function drawCmdLabelFor(cmd) {
    if (!cmd || !cmd.labelCtx) return;
    var c = cmd.labelCtx, W = cmd.labelCv.width, H = cmd.labelCv.height;
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(20,14,8,.82)';
    c.beginPath();
    if (c.roundRect) c.roundRect(4, 4, W - 8, H - 8, 12); else c.rect(4, 4, W - 8, H - 8);
    c.fill();
    c.strokeStyle = '#d4a347'; c.lineWidth = 3; c.stroke();
    c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffe08a';
    c.fillText('👑 ' + String(cmd.title || "Qo'mondon").slice(0, 22), W / 2, 24);
    var pct = clamp(cmd.hp / Math.max(1, cmd.maxHp), 0, 1);
    c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(20, 42, W - 40, 18);
    c.fillStyle = pct > 0.5 ? '#e05545' : pct > 0.25 ? '#f0a030' : '#c0392b';
    c.fillRect(22, 44, Math.max(0, (W - 44) * pct), 14);
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.strokeRect(20, 42, W - 40, 18);
    c.fillStyle = '#fff3d6'; c.font = 'bold 14px sans-serif';
    c.fillText(Math.ceil(cmd.hp) + ' / ' + cmd.maxHp, W / 2, 51);
    if (cmd.labelTex) cmd.labelTex.needsUpdate = true;
  }

  function createSquad(B, def, tex) {
    var st = statsFor(def.side, def.type);
    var sq = {
      id: def.id, side: def.side, type: def.type, name: def.name, title: def.title || def.name,
      bucket: def.bucket || null,
      count: def.count, maxCount: def.count, orig: def.count,
      x: def.x, z: def.z, homeX: def.x,
      hp: def.hp || 0, maxHp: def.hp || 0,
      active: true, routing: false, escaped: 0,
      morale: def.side === 'ally' ? 100 + bannerMorale() : 100,
      order: def.order || { type: 'advance' },
      flankSide: 0, flankGo: false, postX: def.postX || 0,
      volleyT: rnd(0.5, 1.5), chargeT: 0, playerT: rnd(0.4, 1.0),
      wasEngaged: false, engaged: false, animMoving: false,
      seed: Math.random() * 6, stats: st, obj: null, vis: [], banner: null,
      icon: (st && st.icon) || '⚔️'
    };
    sq.moraleMax = sq.morale;
    B.squads.push(sq);
    buildSquadVisual(B, sq, tex, B.cmdTex);
    return sq;
  }

  /* ============================================================
     JANG MAYDONI (3D BEZAK)
     ============================================================ */
  function buildField(B, btex, etex, ctex) {
    var g = B.group;
    // yer
    var ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 200), new THREE.MeshLambertMaterial({ color: 0xaaa35e }));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -4); g.add(ground);
    addPlane(g, 260, 34, 0xb4ad66, 0, 0.015, 12, 0, -Math.PI / 2);
    addPlane(g, 260, 30, 0xa49f5b, 0, 0.02, -20, 0, -Math.PI / 2);
    addPlane(g, 7, 96, 0xcdb87f, 0, 0.03, -8, 0, -Math.PI / 2);

    // Dushman qal'asi devori (shimolda)
    var wallZ = -35;
    addBox(g, 66, 6, 2.2, 0x9a8a70, 0, 3, wallZ);
    for (var x = -30; x <= 30; x += 4) addBox(g, 2, 1.2, 2.4, 0xa89880, x, 6.6, wallZ);
    [-33, -17, 0, 17, 33].forEach(function (tx) {
      addCyl(g, 2.8, 3.2, 10, 0xa2937a, tx, 5, wallZ + 0.6, 8);
      addCone(g, 3.7, 2.8, 0x7a2a22, tx, 11.4, wallZ + 0.6, 8);
    });
    addBox(g, 6.4, 5.2, 2.6, 0x3a2a1c, 0, 2.6, wallZ + 1.4);
    addBox(g, 7.2, 0.5, 2.8, 0xd4a347, 0, 5.4, wallZ + 1.4);
    // devordagi dushman bayroqlari
    [-24, -10, 10, 24].forEach(function (bx) {
      var fl = new THREE.Mesh(G('wflag', function () { return new THREE.PlaneGeometry(3.2, 1.9); }),
        new THREE.MeshBasicMaterial({ map: etex, side: THREE.DoubleSide }));
      fl.position.set(bx, 8.6, wallZ + 1.25); g.add(fl);
      addCyl(g, 0.07, 0.07, 4.4, 0x4a3420, bx - 1.7, 6.5, wallZ + 1.2, 5);
    });

    // Temuriylar lageri (janubda, orqada)
    [-11, -4.5, 4.5, 11].forEach(function (tx, i) {
      addCone(g, 3.1, 4.4, i % 2 ? 0x1f4e78 : 0x2e6b8a, tx, 2.2, 30.5, 10);
      addBox(g, 1.1, 2.0, 0.12, 0x3e2723, tx, 1.0, 27.8);
    });
    [-7.6, 0, 7.6].forEach(function (bx) {
      var fl = new THREE.Mesh(G('aflag', function () { return new THREE.PlaneGeometry(2.6, 1.55); }),
        new THREE.MeshBasicMaterial({ map: btex, side: THREE.DoubleSide }));
      fl.position.set(bx, 3.55, 27.4); g.add(fl);
      addCyl(g, 0.05, 0.06, 4.2, 0x4a3420, bx - 1.35, 2.1, 27.3, 5);
    });

    // yon daraxtlar
    [[-35, 8], [-37, -8], [-34, -22], [35, 8], [37, -8], [34, -22], [-31, 22], [31, 22]].forEach(function (p) {
      addCyl(g, 0.32, 0.45, 2.2, 0x5b4026, p[0], 1.1, p[1], 6);
      addCone(g, 2.2, 3.6, 0x2f5f37, p[0], 3.4, p[1], 7);
      addCone(g, 1.6, 3.0, 0x37693e, p[0], 5.2, p[1], 7);
    });
    // toshlar
    [[-22, 4], [21, 2], [-26, -14], [25, -17], [16, 21], [-16, 20]].forEach(function (p) {
      var r = addBox(g, 1.5, 0.8, 1.1, 0x8b867c, p[0], 0.4, p[1], rnd(0, 1));
      r.rotation.z = rnd(-0.2, 0.2);
    });
  }

  /* ============================================================
     JANG BOSHLASH
     ============================================================ */
  function canStart() {
    if (battle.active) { toast("⚔️ Jang allaqachon ketmoqda!"); return false; }
    if (!GameState.started) { toast("⚠️ Avval o'yinni boshlang!"); return false; }
    var X = getX3();
    if (!X || !X.state) { toast("⚠️ Saltanat tizimi hali yuklanmoqda, biroz kuting..."); return false; }
    if (X.state.deployed) { toast("🐎 Yurishdagi qo'shin hali qaytmagan. Avval o'sha yurishni yakunlang."); return false; }
    if (GameState.sceneMode === 'battle' || GameState.sceneMode === 'council' || GameState.sceneMode === 'tactical') {
      toast("⚔️ Hozir jang yoki harbiy kengash ketmoqda!"); return false;
    }
    return true;
  }

  function makeBattleState(cfg) {
    var X = getX3();
    var B = {
      active: true, kind: cfg.kind, foe: cfg.foe || null, d: cfg.d || null, R: cfg.R || null,
      ctx: { mode: GameState.sceneMode, x3vis: !!(X && X.root && X.root.visible), snooze: X && X.state ? (X.state.orderSnooze || 0) : 0 },
      time: 0, speed: 1,
      skill: cfg.kind === 'campaign' ? 0.95 + Math.min(0.2, (cfg.R.str || 0) / 6000) : 0.78 + 0.25 * Math.min(1.3, (cfg.foe ? cfg.foe.ratio : 1)) / 1.3,
      enemyPower: cfg.enemyPower, enemyLabel: cfg.enemyLabel,
      commanderName: cfg.commanderName, commanderTitle: cfg.commanderTitle || "Qo'mondon",
      cmdDead: false, enemyAggro: false,
      buff: { center: 0, flank: 0, commander: 0, volley: 0, rally: 0 },
      cd: { center: 0, flank: 0, commander: 0, volley: 0, rally: 0 },
      squads: [], fx: [], cmd: null, group: new THREE.Group(),
      hudT: 0, labelT: 0, selected: null,
      orig: { inf: cfg.army.inf || 0, cav: cfg.army.cav || 0, archer: cfg.army.archer || 0, guard: cfg.army.guard || 0, elephant: cfg.army.elephant || 0 },
      enemyOrig: null
    };
    return B;
  }

  function startBattle(cfg) {
    var X = getX3(), ST = X ? X.state : null;
    if (!X || !ST || battle.active) return false;
    var prevMode = GameState.sceneMode;
    var prevVis = !!(X.root && X.root.visible);
    var prevSnooze = ST.orderSnooze || 0;
    try { if (X.closePanel) X.closePanel(); } catch (e) {}
    try { var K = getK4(); if (K && K.closePanel) K.closePanel(); } catch (e) {}
    closePanel();
    try { if (typeof clearWorld === 'function') clearWorld(); } catch (e) {}
    if (X.root) X.root.visible = false;
    ST.orderSnooze = 1e15;
    GameState.sceneMode = 'tactical';
    GameState.isMounted = false;
    try { if (typeof updatePlayerMountVisuals === 'function') updatePlayerMountVisuals(); } catch (e) {}
    GameState.hp = GameState.maxHp;
    if (GameState.arrows < 10) GameState.arrows = 10;
    playerGroup.position.set(0, 0, 16);
    playerGroup.rotation.y = Math.PI;

    // osmon va yorug'lik
    scene.background = new THREE.Color(cfg.kind === 'campaign' ? 0x9fc2dc : 0x86b9e6);
    scene.fog = new THREE.FogExp2(0xc7d6d8, 0.0038);
    ambientLight.color.setHex(0xfff2d8); ambientLight.intensity = 0.9;
    dirLight.intensity = 1.0;

    var B = makeBattleState(cfg);
    B.ctx = { mode: prevMode, x3vis: prevVis, snooze: prevSnooze };
    battle = B;
    lastResult = null;
    B.group.name = 'x9_battlefield';
    worldGroup.add(B.group);
    B.cmdTex = bannerTexture({ color: '#4a1210', emblem: 'qilich', name: cfg.commanderName, level: 2, border: '#ffd54f', accent: '#ffe082' });
    var btex = bannerTexture({ color: S.banner.color, emblem: S.banner.emblem, name: S.banner.name, level: S.banner.level, border: '#e8c15a', accent: '#ffd54f' });
    var etex = bannerTexture({ color: '#6d1f1a', emblem: 'yulduz', name: cfg.enemyLabel.slice(0, 16), level: 1, border: '#b08a3c', accent: '#e9c46a' });
    buildField(B, btex, etex, B.cmdTex);

    // ittifoqchilar guruhlari
    var a = cfg.army;
    if (a.inf > 0) createSquad(B, { id: 'a_inf', side: 'ally', type: 'inf', name: 'Markaz (piyoda)', count: a.inf, x: 0, z: 11, bucket: 'inf', order: { type: 'advance' } }, btex);
    if (a.cav > 0) {
      var cl = Math.ceil(a.cav / 2), cr = a.cav - cl;
      if (cl > 0) createSquad(B, { id: 'a_cavL', side: 'ally', type: 'cav', name: 'Chap qanot (otliq)', count: cl, x: -11, z: 10, bucket: 'cav', order: { type: 'advance' } }, btex);
      if (cr > 0) createSquad(B, { id: 'a_cavR', side: 'ally', type: 'cav', name: "O'ng qanot (otliq)", count: cr, x: 11, z: 10, bucket: 'cav', order: { type: 'advance' } }, btex);
    }
    if (a.archer > 0) createSquad(B, { id: 'a_arc', side: 'ally', type: 'archer', name: 'Kamonchilar', count: a.archer, x: 0, z: 17, bucket: 'archer', order: { type: 'advance' } }, btex);
    if (a.guard > 0) createSquad(B, { id: 'a_grd', side: 'ally', type: 'guard', name: "Qo'riqchilar", count: a.guard, x: 8.5, z: 14, bucket: 'guard', order: { type: 'advance' } }, btex);
    if (a.elephant > 0) createSquad(B, { id: 'a_ele', side: 'ally', type: 'elephant', name: "Jangovar fillar", count: a.elephant, x: -8.5, z: 14, bucket: 'elephant', order: { type: 'advance' } }, btex);

    // dushman guruhlari
    var ec = enemyCounts(B.enemyPower);
    B.enemyOrig = { inf: ec.inf, cavL: ec.cavL, cavR: ec.cavR, archer: ec.archer, guard: ec.guard, commander: 1 };
    createSquad(B, { id: 'e_inf', side: 'enemy', type: 'inf', name: 'Markaziy guruh', count: ec.inf, x: 0, z: -11, order: { type: 'advance' } }, etex);
    createSquad(B, { id: 'e_cavL', side: 'enemy', type: 'cav', name: 'Chap qanot otliqlari', count: ec.cavL, x: -12, z: -8, order: { type: 'advance' } }, etex);
    createSquad(B, { id: 'e_cavR', side: 'enemy', type: 'cav', name: "O'ng qanot otliqlari", count: ec.cavR, x: 12, z: -8, order: { type: 'advance' } }, etex);
    createSquad(B, { id: 'e_arc', side: 'enemy', type: 'archer', name: 'Kamonchilar', count: ec.archer, x: 0, z: -17, order: { type: 'advance' } }, etex);
    createSquad(B, { id: 'e_grd', side: 'enemy', type: 'guard', name: "Qo'mondon qo'riqchilari", count: ec.guard, x: 3.5, z: -23, order: { type: 'guardCmd' }, postX: 3.5 }, etex);
    B.cmd = createSquad(B, { id: 'e_cmd', side: 'enemy', type: 'commander', name: "Qo'mondon: " + cfg.commanderName, title: cfg.commanderTitle + ' ' + cfg.commanderName, count: 1, hp: ec.cmdHp, x: 0, z: -25, order: { type: 'hold' } }, B.cmdTex);

    // birinchi tanlangan guruh
    var first = B.squads.filter(function (s) { return s.side === 'ally'; })[0];
    B.selected = first ? first.id : null;

    buildTacticalHud(B);
    if (ui.hud) ui.hud.style.display = 'flex';
    try { document.body.classList.add('x9-battle'); } catch (e) {}
    updateHUD();
    refreshTacticalHud();
    toast('⚔️ Jang boshlandi! Dushman: ' + B.enemyLabel + ' — qo\'mondon: ' + cfg.commanderName, 3500);
    return true;
  }

  function startStandaloneBattle(foeId) {
    if (!canStart()) return false;
    var foe = getFoe(foeId);
    var a = roster();
    if (totalOf(a) < 15) { toast("⚠️ Kamida 15 jangchi kerak. Askarlar bo'limidan askar yig'ing!"); return false; }
    var p = powerOf(a);
    var P = Math.max(35, p * foe.ratio);
    return startBattle({
      kind: 'standalone', foe: foe, army: a, enemyPower: P, enemyLabel: foe.name,
      commanderName: foe.qm, commanderTitle: "Dushman qo'mondoni"
    });
  }

  // extras3 dagi yurish jangi: avtomatik hisob o'rniga taktik maydonga kiradi
  function requestCampaignBattle(d, R) {
    if (battle.active) return false;
    if (!getX3() || !d || !R) return false;
    var archer = Math.round((d.inf || 0) * 0.18);
    var guard = Math.round((d.inf || 0) * 0.12);
    var markaz = Math.max(0, (d.inf || 0) - archer - guard);
    var army = { inf: markaz, cav: d.cav || 0, archer: archer, guard: guard };
    if (totalOf(army) < 5) return false;
    var qm = REALM_QM[R.id] || ['Dushman sarkardasi', 'Sarkarda'];
    return startBattle({
      kind: 'campaign', d: d, R: R, realmId: R.id, army: army, enemyPower: Math.max(40, Math.round((R.str || 100) * CAMPAIGN_ENEMY_MUL)),
      enemyLabel: R.name + " qo'shini", commanderName: qm[0], commanderTitle: qm[1]
    });
  }

  // extras3 dagi "kuchlar nisbati" ko'rsatkichi uchun taxminiy baho
  function campaignEstimate(inf, cav, R) {
    var power = (inf || 0) * 1.15 + (cav || 0) * 2.0;
    var ep = Math.max(40, (R && R.str ? R.str : 100) * CAMPAIGN_ENEMY_MUL);
    return power / ep;
  }

  /* ============================================================
     TAKTIK HUD (jang paytida)
     ============================================================ */
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function mkBtn(act, txt, attrs, cls) {
    var b = el('button', 'x9btn' + (cls ? ' ' + cls : ''), txt);
    b.setAttribute('type', 'button');
    b.setAttribute('data-x9', act);
    if (attrs) for (var k in attrs) b.setAttribute(k, attrs[k]);
    return b;
  }

  function buildTacticalHud(B) {
    if (!ui.hud) return;
    var rows = ui.hud.children;
    if (!rows || rows.length < 3) return;
    var rSquads = rows[0], rOrders = rows[1], rGlobal = rows[2];
    rSquads.innerHTML = ''; rOrders.innerHTML = ''; rGlobal.innerHTML = '';
    ui.cards = {}; ui.gbtns = {};

    B.squads.forEach(function (sq) {
      if (sq.side !== 'ally') return;
      var c = el('button', 'x9card', '');
      c.setAttribute('type', 'button');
      c.setAttribute('data-x9', 'select'); c.setAttribute('data-id', sq.id);
      var nm = el('div', 'nm', sq.icon + ' ' + sq.name);
      var cnt = el('div', 'cnt', '');
      var mb = el('div', 'mb', ''); var bar = el('i'); mb.appendChild(bar);
      var st = el('div', 'st', '');
      c.appendChild(nm); c.appendChild(cnt); c.appendChild(mb); c.appendChild(st);
      rSquads.appendChild(c);
      ui.cards[sq.id] = { root: c, cnt: cnt, bar: bar, st: st };
    });

    ui.selName = el('span', 'x9sel', '');
    rOrders.appendChild(ui.selName);
    var ob = [
      mkBtn('order', '⚔️ Hujum', { 'data-o': 'attack' }),
      mkBtn('order', "👑 Qo'mondon", { 'data-o': 'commander' }),
      mkBtn('order', '🛡️ Tur', { 'data-o': 'hold' }),
      mkBtn('order', '↩️ Orqaga', { 'data-o': 'fallback' })
    ];
    ob.forEach(function (b) { rOrders.appendChild(b); });
    ui.orderBtns = ob;

    var gdefs = [
      ['center', '⚔️ Markaz', 'Markaziy zarba: yaqin jangchilarga +12% hujum (8s), sovutish 16s'],
      ['flank', "🐎 To'lg'ama", "To'lg'ama: otliqlar dushman kamonchilariga yon tomondan (+15% hujum), sovutish 18s"],
      ['commander', "🎯 Qo'mondon", "Qo'mondonni o'ldirish: barcha jangchilar sarkardaga (+25% zarar). Erta bersangiz xavfli! Sovutish 20s"],
      ['volley', '🏹 Yoy', "Yoy yomg'iri: kamonchilar dushman sarkardasiga (+45% zarar), sovutish 18s"],
      ['rally', '🚩 Ruh', "Sohibqiron bayrog'i: ruh +25, hujum +6% (8s), sovutish 26s"]
    ];
    gdefs.forEach(function (g) {
      var b = mkBtn('tactic', g[1], { 'data-t': g[0] });
      b._base = g[1]; b.title = g[2];
      ui.gbtns[g[0]] = b; rGlobal.appendChild(b);
    });
    ui.speedBtn = mkBtn('speed', '⏩ 2x', { title: 'Jang tezligi: 1x / 2x' }); rGlobal.appendChild(ui.speedBtn);
    ui.retreatBtn = mkBtn('retreat', '🏳️ Chekinish', { title: "Jangdan chekinish (mag'lubiyat, askarlarning 75% qaytadi)" }, 'r'); rGlobal.appendChild(ui.retreatBtn);
    ui.stat = el('span', 'x9stat', ''); rGlobal.appendChild(ui.stat);
  }

  function orderName(o) {
    var t = o ? o.type : 'advance';
    if (t === 'hold') return 'Turibdi';
    if (t === 'fallback') return 'Chekinmoqda';
    if (t === 'flank') return "To'lg'ama";
    if (t === 'guardCmd') return "Qo'riqlashda";
    if (t === 'target') return o.targetId === 'e_cmd' ? "Qo'mondonga" : 'Nishonda';
    if (t === 'retreat') return 'Qochmoqda';
    return 'Hujumda';
  }

  function aliveOf(B, side) {
    return B.squads.filter(function (s) { return s.side === side && s.active && !s.routing && s.count > 0.5; });
  }
  function enemySoldiers(B) {
    var n = 0;
    B.squads.forEach(function (s) { if (s.side === 'enemy' && s.active && !s.routing && s.type !== 'commander' && s.count > 0.5) n += s.count; });
    return Math.ceil(n);
  }
  function fmtTime(t) {
    var s = Math.max(0, Math.floor(t));
    var m = Math.floor(s / 60); s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function setGBtn(btn, k, enabled, B) {
    if (!btn) return;
    var cd = B.cd[k] > 0 ? Math.ceil(B.cd[k]) : 0;
    btn.disabled = !enabled || cd > 0;
    btn.innerHTML = btn._base + (cd > 0 ? ' (' + cd + ')' : '');
  }

  function refreshTacticalHud() {
    var B = battle;
    if (!B || !B.active || !ui.cards) return;
    if (!B.selected) {
      var f = B.squads.filter(function (s) { return s.side === 'ally' && s.active && !s.routing; })[0];
      B.selected = f ? f.id : null;
    }
    var sel = null;
    B.squads.forEach(function (sq) {
      if (sq.side !== 'ally') return;
      var c = ui.cards[sq.id]; if (!c) return;
      if (sq.id === B.selected) sel = sq;
      var alive = sq.active && !sq.routing && sq.count > 0.5;
      if (c.cnt) c.cnt.textContent = Math.max(0, Math.ceil(sq.count)) + ' / ' + Math.round(sq.maxCount);
      if (c.bar) {
        var pct = clamp(sq.morale / Math.max(1, sq.moraleMax) * 100, 0, 100);
        c.bar.style.width = pct + '%';
        c.bar.style.background = pct > 55 ? '#5bd66f' : pct > 25 ? '#f0c040' : '#e05a4a';
      }
      if (c.st) c.st.textContent = !sq.active ? (sq.routing ? 'Qochib ketdi' : 'Halok bo\'ldi') : sq.routing ? 'Qochmoqda...' : orderName(sq.order);
      c.root.className = 'x9card' + (sq.id === B.selected ? ' sel' : '') + ((!alive) ? ' dead' : '');
    });
    if (ui.selName) ui.selName.textContent = sel ? ('🎖️ ' + sel.name) : '🎖️ Guruh tanlang';
    var selOk = !!(sel && sel.active && !sel.routing);
    // tanlangan guruh buyruq tugmalari
    if (ui.orderBtns) {
      ui.orderBtns.forEach(function (b) { b.disabled = !selOk; });
    }
    var hasCav = B.squads.some(function (s) { return s.side === 'ally' && s.type === 'cav' && s.active && !s.routing && s.count > 0.5; });
    var hasArc = B.squads.some(function (s) { return s.side === 'ally' && s.type === 'archer' && s.active && !s.routing && s.count > 0.5; });
    var cmdAlive = !!(B.cmd && B.cmd.active);
    setGBtn(ui.gbtns.center, 'center', true, B);
    setGBtn(ui.gbtns.flank, 'flank', hasCav, B);
    setGBtn(ui.gbtns.commander, 'commander', cmdAlive, B);
    setGBtn(ui.gbtns.volley, 'volley', hasArc, B);
    setGBtn(ui.gbtns.rally, 'rally', true, B);
    if (ui.speedBtn) ui.speedBtn.innerHTML = B.speed > 1 ? '▶️ 1x' : '⏩ 2x';
    var st = '⏱ ' + fmtTime(B.time) + ' · Dushman: ' + enemySoldiers(B);
    if (B.cmd) st += B.cmd.active ? (' · 👑 ' + Math.ceil(B.cmd.hp) + '/' + B.cmd.maxHp) : ' · 👑 halok';
    if (ui.stat) ui.stat.textContent = st;
  }

  function doHudAction(act, elm) {
    var B = battle;
    if (!B.active || !elm) return;
    if (act === 'select') { selectSquad(elm.getAttribute('data-id')); }
    else if (act === 'order') { giveOrder(elm.getAttribute('data-o')); }
    else if (act === 'tactic') { useTactic(elm.getAttribute('data-t')); }
    else if (act === 'speed') { B.speed = B.speed > 1 ? 1 : 2; refreshTacticalHud(); }
    else if (act === 'retreat') { retreatBattle(); }
  }

  function selectSquad(id) {
    var B = battle;
    var sq = B.squads.filter(function (s) { return s.id === id && s.side === 'ally'; })[0];
    if (!sq) return;
    B.selected = id;
    refreshTacticalHud();
  }
  function selectedSquad() {
    var B = battle;
    return B.squads.filter(function (s) { return s.id === B.selected && s.side === 'ally'; })[0] || null;
  }

  function giveOrder(o) {
    var B = battle;
    var sq = selectedSquad();
    if (!sq || !sq.active || sq.routing) { toast('⚠️ Avval jangdagi guruhni tanlang!'); return; }
    if (o === 'attack') { sq.order = { type: 'advance' }; sq.flankGo = false; toast('⚔️ ' + sq.name + ': hujum!', 1600); }
    else if (o === 'commander') {
      if (B.cmd && B.cmd.active) sq.order = { type: 'target', targetId: 'e_cmd' };
      else sq.order = { type: 'advance' };
      sq.flankGo = false;
      toast('🎯 ' + sq.name + ": qo'mondonga zarba!", 1600);
    }
    else if (o === 'hold') { sq.order = { type: 'hold' }; sq.flankGo = false; toast('🛡️ ' + sq.name + ': turibdi', 1600); }
    else if (o === 'fallback') { sq.order = { type: 'fallback' }; sq.flankGo = false; toast('↩️ ' + sq.name + ': orqaga chekinmoqda', 1600); }
    refreshTacticalHud();
  }

  function useTactic(t) {
    var B = battle;
    if (!B.active || !t || B.cd[t] > 0) return;
    var allies = B.squads.filter(function (s) { return s.side === 'ally' && s.active && !s.routing && s.count > 0.5; });
    var foes = aliveOf(B, 'enemy');
    if (!allies.length || !foes.length) return;
    function findFoe(id) { return B.squads.filter(function (s) { return s.id === id && s.active && !s.routing; })[0]; }
    var enemyInf = findFoe('e_inf') || foes.filter(function (f) { return f.type === 'inf'; })[0] || foes[0];

    if (t === 'center') {
      B.buff.center = 8; B.cd.center = 16;
      toast("⚔️ Markaziy zarba! Jangchilar bir maromda hujumga otildi: yaqin jangchilarga +12% hujum (8s).", 2400);
    } else if (t === 'flank') {
      var cavs = allies.filter(function (s) { return s.type === 'cav'; });
      if (!cavs.length) { toast("🐎 To'lg'ama uchun otliq qo'shin kerak!"); return; }
      var target = foes.filter(function (f) { return f.type === 'archer'; })[0] || enemyInf;
      cavs.sort(function (a, b) { return a.x - b.x; });
      cavs.forEach(function (s, i) {
        s.flankSide = (cavs.length === 1) ? 1 : (i === 0 ? -1 : 1);
        s.flankGo = false;
        s.order = { type: 'flank', targetId: target.id };
      });
      allies.forEach(function (s) {
        if (s.type === 'cav' || s.stats.range > 0) return;
        s.order = { type: 'target', targetId: enemyInf.id }; s.flankGo = false;
      });
      B.buff.flank = 8; B.cd.flank = 18;
      toast("🐎 To'lg'ama! Otliqlar qanotlardan o'rab olmoqda (+15% hujum), piyoda dushmanni ushlab turibdi.", 2400);
    } else if (t === 'commander') {
      var cmd = B.cmd;
      if (!cmd || !cmd.active) { toast("👑 Dushman qo'mondoni allaqachon halok bo'lgan!"); return; }
      allies.forEach(function (s) {
        if (s.stats.range > 0) return;
        s.order = { type: 'target', targetId: 'e_cmd' }; s.flankGo = false;
      });
      B.buff.commander = 10; B.cd.commander = 20;
      toast("🎯 Qo'mondonni o'ldiring! Barcha jangchilar dushman sarkardasiga yo'naltirildi (+25% zarar). Diqqat: erta bersangiz dushman safini yorib o'tish xavfli!", 3000);
    } else if (t === 'volley') {
      var arcs = allies.filter(function (s) { return s.type === 'archer'; });
      if (!arcs.length) { toast('🏹 Kamonchilar yo\'q!'); return; }
      B.buff.volley = 8; B.cd.volley = 18;
      toast("🏹 Yoy yomg'iri! Kamonchilar dushman qo'mondoniga o'q yog'dirmoqda (+45% zarar).", 2400);
    } else if (t === 'rally') {
      allies.forEach(function (s) { s.morale = Math.min(s.moraleMax + 28, s.morale + 25); });
      B.buff.rally = 8; B.cd.rally = 26;
      toast("🚩 Sohibqiron bayrog'i baland ko'tarildi! Jangchilar ruhi ko'tarildi.", 2400);
    }
  }

  function retreatBattle() {
    if (!battle.active) return;
    endBattle(false, 'retreat');
  }

  /* ============================================================
     JANG MANTIQI
     ============================================================ */
  function sqDist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function nearestOf(sq, list) {
    var best = null, bd = 1e9;
    for (var i = 0; i < list.length; i++) {
      var d = sqDist(sq, list[i]);
      if (d < bd) { bd = d; best = list[i]; }
    }
    return best;
  }
  function nearestDist(sq, list) {
    var bd = 1e9;
    for (var i = 0; i < list.length; i++) bd = Math.min(bd, sqDist(sq, list[i]));
    return bd;
  }
  function findSquad(B, id) {
    for (var i = 0; i < B.squads.length; i++) if (B.squads[i].id === id) return B.squads[i];
    return null;
  }
  function moveSq(sq, tx, tz, spd, dt, stop) {
    var dx = tx - sq.x, dz = tz - sq.z, d = Math.hypot(dx, dz);
    if (d <= stop + 0.001) return false;
    var step = Math.min(spd * dt, d - stop);
    sq.x = clamp(sq.x + dx / d * step, FIELD.minX, FIELD.maxX);
    sq.z = clamp(sq.z + dz / d * step, FIELD.minZ, FIELD.maxZ);
    sq.animMoving = true;
    return true;
  }

  function attackMods(att, tgt, ranged) {
    var B = battle, m = 1;
    if (att.side === 'ally') {
      m *= bannerAtk();
      if (GameState.hp > 0 && Math.hypot(att.x - playerGroup.position.x, att.z - playerGroup.position.z) < 16) m *= 1.06;
      if (!ranged && B.buff.center > 0) m *= 1.12;
      if (!ranged && tgt && tgt.type === 'commander' && B.buff.commander > 0) m *= 1.25;
      if (!ranged && att.type === 'cav' && B.buff.flank > 0) m *= 1.15;
      if (B.buff.rally > 0) m *= 1.06;
    } else {
      m *= (B.cmd && B.cmd.active) ? (0.95 + 0.10 * B.skill) : 0.85;
    }
    if (!ranged && att.type === 'cav' && att.chargeT > 0) m *= (att.stats.charge || 1.7);
    if (!ranged && tgt && tgt.type === 'commander' && att.type === 'guard') m *= (att.stats.vsCmd || 1.4);
    return m;
  }

  function pickTarget(sq, foes) {
    if (!foes.length) return null;
    var o = sq.order || { type: 'advance' };
    if ((o.type === 'target' || (o.type === 'flank' && sq.flankGo)) && o.targetId) {
      var t = findSquad(battle, o.targetId);
      if (t && t.active && !t.routing && t.count > 0.5) return t;
    }
    if (sq.side === 'enemy' && sq.type === 'cav') {
      var arcs = foes.filter(function (f) { return f.type === 'archer'; });
      var near = nearestOf(sq, arcs);
      if (near && sqDist(sq, near) < 26) return near;
    }
    return nearestOf(sq, foes);
  }

  function applyCasualties(tgt, raw) {
    if (!tgt || !tgt.active || tgt.routing) return;
    var B = battle;
    var eff = raw / Math.max(0.5, tgt.stats.hp || 1);
    if (eff <= 0) return;
    var before = tgt.count;
    tgt.count = Math.max(0, tgt.count - eff);
    tgt.morale -= (eff / Math.max(1, before)) * 62;
    if (tgt.count <= 0.4) {
      tgt.count = 0; tgt.active = false;
      if (tgt.obj) tgt.obj.visible = false;
      if (tgt.side === 'ally') toast('☠️ ' + tgt.name + ' yo\'q qilindi!', 2000);
      else toast('☠️ Dushman ' + tgt.name + ' yo\'q qilindi!', 1600);
    }
  }

  function damageCommander(amount, src) {
    var B = battle, cmd = B.cmd;
    if (!B.active || !cmd || !cmd.active || amount <= 0) return;
    cmd.hp -= amount;
    B.enemyAggro = true;
    if (cmd.hp <= 0) {
      cmd.hp = 0; cmd.active = false; cmd.count = 0;
      if (cmd.obj) cmd.obj.visible = false;
      B.cmdDead = true;
      B.squads.forEach(function (s) {
        if (s.side === 'enemy' && s.active && !s.routing && s.type !== 'commander') s.morale -= 40;
        else if (s.side === 'ally' && s.active && !s.routing) s.morale = Math.min(s.moraleMax + 15, s.morale + 10);
      });
      if (src && src.type) src.killedCmd = true;
      toast("👑 Dushman qo'mondoni halok bo'ldi! G'anim ruhi sindi!", 3000);
      try {
        if (typeof spawnHitParticles === 'function') spawnHitParticles(new THREE.Vector3(cmd.x, 1.2, cmd.z), 0xffd54f);
        if (typeof AudioSys !== 'undefined' && AudioSys.horn) AudioSys.horn();
      } catch (e) {}
    } else if (src && src.type === 'commander') {
      // o'zaro holat uchun
    }
  }

  function hurtPlayer(dmg) {
    if (!battle.active) return;
    GameState.hp = Math.max(0, GameState.hp - dmg);
    try {
      if (typeof AudioSys !== 'undefined' && AudioSys.hit) AudioSys.hit();
      if (typeof spawnHitParticles === 'function') spawnHitParticles(new THREE.Vector3(playerGroup.position.x, 1.0, playerGroup.position.z), 0xd32f2f);
    } catch (e) {}
    updateHUD();
    if (GameState.hp <= 0) {
      endBattle(false, 'Amir Temur og\'ir yaralandi');
    }
  }

  function routSquad(sq) {
    if (!sq.active || sq.routing) return;
    sq.routing = true;
    sq.order = { type: 'retreat' };
    if (sq.side === 'ally') {
      sq.escaped = Math.floor(sq.count * 0.5);
      toast('🏳️ ' + sq.name + ' ruhi sindi — orqaga chekindi!', 2200);
    } else {
      toast('🏳️ Dushman ' + sq.name + ' qochdi!', 1800);
    }
  }

  function meleeDps(sq, tgt, dt) {
    var m = attackMods(sq, tgt, false);
    return sq.count * sq.stats.atk * BASE_DPS * m * dt;
  }

  function fireVolley(att, tgt) {
    var B = battle;
    var d = sqDist(att, tgt);
    var fall = d > 16 ? 0.72 : 1;
    var raw = att.count * att.stats.atk * BASE_DPS * RANGED_MULT * 1.65 * fall * attackMods(att, tgt, true);
    if (att.side === 'ally' && B.buff.volley > 0) raw *= 1.45;
    if (tgt.type === 'commander') damageCommander(raw * 3.2, att);
    else applyCasualties(tgt, raw);
    spawnArrows(att, tgt, 4 + (att.count > 30 ? 2 : 0));
  }

  function spawnArrows(att, tgt, n) {
    var B = battle;
    if (!B.group) return;
    var mat = Mb(0xffe082);
    for (var i = 0; i < n; i++) {
      var m = new THREE.Mesh(G('arrow', function () { return new THREE.BoxGeometry(0.06, 0.06, 0.95); }), mat);
      var sx = att.x + rnd(-1.6, 1.6), sz = att.z + rnd(-0.8, 0.8);
      var ex = tgt.x + rnd(-1.8, 1.8), ez = tgt.z + rnd(-1.4, 1.4);
      m.position.set(sx, 1.6, sz);
      m.rotation.y = Math.atan2(ex - sx, ez - sz);
      B.group.add(m);
      B.fx.push({ mesh: m, x0: sx, z0: sz, x1: ex, z1: ez, t: 0, dur: rnd(0.38, 0.6), arc: rnd(2.0, 3.4) });
    }
  }

  function stepCommander(cmd, dt) {
    var B = battle;
    if (!cmd.active) return;
    cmd.animMoving = false;
    var allies = aliveOf(B, 'ally');
    var pp = playerGroup.position;
    var dp = Math.hypot(pp.x - cmd.x, pp.z - cmd.z);
    if (!B.enemyAggro) {
      if (cmd.hp < cmd.maxHp * 0.985) B.enemyAggro = true;
      for (var i = 0; i < allies.length; i++) {
        if (Math.hypot(allies[i].x - cmd.x, allies[i].z - cmd.z) < 13) { B.enemyAggro = true; break; }
      }
      if (pp.z < -2) B.enemyAggro = true;
    }
    if (B.enemyAggro && allies.length) {
      var target = nearestOf(cmd, allies);
      var dT = sqDist(cmd, target);
      if (dT > 3.9) moveSq(cmd, target.x, target.z, cmd.stats.spd, dt, 3.9);
      if (dT <= 4.8) {
        var kills = (0.45 + 0.30 * B.skill) * dt;
        // qo'mondon zirhni chetlab o'tadi
        applyCasualties(target, kills * target.stats.hp);
      }
    }
    cmd.playerT -= dt;
    if (dp < 4.0 && cmd.playerT <= 0) {
      cmd.playerT = 1.25;
      hurtPlayer(Math.round(11 + 5 * B.skill));
    }
  }

  function stepSquad(sq, dt) {
    var B = battle, side = sq.side, st = sq.stats, o = sq.order || { type: 'advance' };
    sq.animMoving = false;
    if (sq.routing) {
      var bz = side === 'ally' ? FIELD.allyBaseZ : FIELD.enemyBaseZ;
      moveSq(sq, sq.x, bz, st.spd * 1.6, dt, 1.0);
      if (Math.abs(sq.z - bz) < 1.3) { sq.active = false; if (sq.obj) sq.obj.visible = false; }
      return;
    }
    var foes = aliveOf(B, side === 'ally' ? 'enemy' : 'ally');
    if (!foes.length) return;
    var target = pickTarget(sq, foes);
    var ranged = st.range > 0;

    if (o.type === 'flank' && sq.type === 'cav' && !sq.flankGo) {
      var ft = findSquad(B, o.targetId) || target;
      if (ft) {
        var wpx = clamp(ft.x + sq.flankSide * 19, FIELD.minX + 2, FIELD.maxX - 2);
        var wpz = clamp(ft.z + (side === 'ally' ? 5 : -5), FIELD.minZ + 2, FIELD.maxZ - 2);
        var dw = Math.hypot(wpx - sq.x, wpz - sq.z);
        if (dw < 3.4 || sqDist(sq, ft) < 13) { sq.flankGo = true; target = ft; }
        else moveSq(sq, wpx, wpz, st.spd * 1.35, dt, 0.4);
      }
    } else if (o.type === 'hold') {
      // joyida turadi
    } else if (o.type === 'fallback') {
      if (nearestDist(sq, foes) > CONTACT + 0.4) {
        var bz2 = side === 'ally' ? FIELD.allyBaseZ - 5 : FIELD.enemyBaseZ + 5;
        moveSq(sq, sq.x, bz2, st.spd * 1.25, dt, 0.5);
      }
    } else if (o.type === 'guardCmd') {
      var C = B.cmd;
      var threat = null, td = 1e9;
      for (var fi = 0; fi < foes.length; fi++) {
        var f = foes[fi];
        var dCmd = C ? Math.hypot(f.x - C.x, f.z - C.z) : 1e9;
        var dSq = sqDist(sq, f);
        if ((dCmd < 10 || dSq < CONTACT + 1.5) && dSq < td) { td = dSq; threat = f; }
      }
      if (threat) target = threat;
      else if (C) { moveSq(sq, C.x + sq.postX, C.z + 3.2, st.spd, dt, 0.6); target = null; }
    } else if (target) {
      if (ranged) {
        var dT = sqDist(sq, target);
        // yaqin jangchi tahdid qilsa — kamonchilar orqaga chekinib, o'q otishda davom etadi
        var threat = null, thD = 1e9;
        for (var ti = 0; ti < foes.length; ti++) {
          if (foes[ti].stats.range > 0) continue;
          var td2 = sqDist(sq, foes[ti]);
          if (td2 < thD) { thD = td2; threat = foes[ti]; }
        }
        if (threat && thD < 6.0) {
          // tahdid yaqinlashsa — undan uzoqlashadi, lekin maydon chetiga qochib ketmaydi
          var ax = sq.x - threat.x, az = sq.z - threat.z, al = Math.hypot(ax, az) || 1;
          var rx = sq.x + ax / al * 6;
          var rz = sq.z + az / al * 6;
          if (Math.abs(rx) > 11) rx -= (rx > 0 ? 1 : -1) * (Math.abs(rx) - 11) * 0.55;
          rx = clamp(rx, -20, 20);
          rz = side === 'enemy' ? clamp(rz, -20.5, -4) : clamp(rz, 4, 20.5);
          moveSq(sq, rx, rz, st.spd * 1.06, dt, 0.3);
        } else if (dT > 19.5) moveSq(sq, target.x, target.z, st.spd, dt, 19.5);
      } else if (nearestDist(sq, foes) > CONTACT + 0.15) {
        moveSq(sq, target.x, target.z, st.spd, dt, CONTACT);
      }
    }

    if (!ranged) {
      var inRange = foes.filter(function (f) { return sqDist(sq, f) <= CONTACT + 0.9; });
      sq.engaged = inRange.length > 0;
      if (sq.engaged && !sq.wasEngaged) sq.chargeT = 2.4;
      if (!sq.engaged) sq.chargeT = 0;
      if (sq.chargeT > 0) sq.chargeT -= dt;
      sq.wasEngaged = sq.engaged;
      if (sq.engaged) {
        for (var i = 0; i < inRange.length; i++) {
          var f2 = inRange[i];
          var raw = meleeDps(sq, f2, dt);
          if (f2.type === 'commander') damageCommander(raw * 2.0, sq);
          else applyCasualties(f2, raw);
          if (!B.active) return;
        }
      }
    } else {
      sq.volleyT -= dt;
      var range = st.range;
      var pool = foes.filter(function (f) { return sqDist(sq, f) <= range; });
      var rt = null;
      if (pool.length) {
        if (side === 'ally' && B.buff.volley > 0) {
          rt = pool.filter(function (f) { return f.type === 'commander'; })[0] || null;
        }
        if (!rt) rt = nearestOf(sq, pool);
      }
      if (rt && sq.volleyT <= 0) {
        sq.volleyT = 1.6 + Math.random() * 0.25;
        fireVolley(sq, rt);
        if (!B.active) return;
      }
    }

    // dushman jangchilari Amir Temurga yaqinlashsa — zarba beradi
    if (side === 'enemy' && st.range === 0) {
      sq.playerT -= dt;
      var dp2 = Math.hypot(playerGroup.position.x - sq.x, playerGroup.position.z - sq.z);
      if (dp2 < 4.1 && sq.playerT <= 0) {
        sq.playerT = 1.25 + Math.random() * 0.25;
        hurtPlayer(sq.type === 'cav' ? 9 : sq.type === 'guard' ? 11 : 7);
      }
    }
  }

  function updateFx(dt) {
    var B = battle;
    for (var i = B.fx.length - 1; i >= 0; i--) {
      var f = B.fx[i];
      f.t += dt / f.dur;
      if (f.t >= 1) {
        if (f.mesh && f.mesh.parent) f.mesh.parent.remove(f.mesh);
        B.fx.splice(i, 1);
        continue;
      }
      var t = f.t;
      f.mesh.position.set(f.x0 + (f.x1 - f.x0) * t, 1.5 + Math.sin(Math.PI * t) * f.arc, f.z0 + (f.z1 - f.z0) * t);
    }
  }

  function animateSquads(dt) {
    var B = battle, t = B.time;
    B.squads.forEach(function (sq) {
      if (sq.type === 'commander') {
        if (sq.obj) sq.obj.position.set(sq.x, 0, sq.z);
        if (sq.banner) sq.banner.rotation.y = Math.sin(t * 2.2 + 1) * 0.1;
        return;
      }
      if (!sq.active) return;
      if (sq.obj) sq.obj.position.set(sq.x, 0, sq.z);
      var visN = sq.vis.length;
      var showN = sq.count > 0 ? Math.min(visN, Math.max(1, Math.ceil(sq.count / Math.max(1, sq.maxCount) * visN))) : 0;
      for (var i = 0; i < visN; i++) {
        var v = sq.vis[i];
        var on = i < showN;
        if (v.g.visible !== on) v.g.visible = on;
        if (!on) continue;
        v.g.position.y = v.baseY + (sq.animMoving ? Math.abs(Math.sin(t * 8 + i * 1.7 + sq.seed)) * 0.12 : 0);
        if (v.arm) {
          var target = 0.15;
          if (sq.type === 'archer') target = sq.volleyT > 1.42 ? (-0.4 + Math.sin(t * 14 + i) * 0.5) : 0.12;
          else if (sq.engaged) target = -0.45 + Math.sin(t * 11 + i * 1.3) * 0.85;
          v.arm.rotation.x += (target - v.arm.rotation.x) * Math.min(1, dt * 9);
        }
      }
      if (sq.banner) sq.banner.rotation.y = Math.sin(t * 2.6 + sq.seed) * 0.12;
    });
  }

  function tickBattle(dtRaw) {
    var B = battle;
    if (!B || !B.active) return;
    var dt = Math.min(0.05, Math.max(0, dtRaw)) * (B.speed || 1);
    if (dt <= 0) return;
    B.time += dt;
    for (var k in B.cd) if (B.cd[k] > 0) B.cd[k] = Math.max(0, B.cd[k] - dt);
    for (var k2 in B.buff) if (B.buff[k2] > 0) B.buff[k2] = Math.max(0, B.buff[k2] - dt);

    var list = B.squads.slice();
    for (var i = 0; i < list.length; i++) {
      if (!B.active) return;
      var sq = list[i];
      if (!sq.active) continue;
      if (sq.type === 'commander') stepCommander(sq, dt);
      else stepSquad(sq, dt);
    }
    if (!B.active) return;

    // ruhi sindirilgan guruhlar
    list = B.squads.slice();
    for (var j = 0; j < list.length; j++) {
      var s = list[j];
      if (!s.active || s.routing || s.type === 'commander') continue;
      if (s.count < s.maxCount * 0.28) s.morale -= dt * 9;
      if (s.morale <= 0) routSquad(s);
    }

    updateFx(dt);
    animateSquads(dt);

    if (!B.active) return;
    var enemyAlive = aliveOf(B, 'enemy').length;
    var allyAlive = aliveOf(B, 'ally').length;
    if (enemyAlive === 0) { endBattle(true, 'Dushman tor-mor etildi'); return; }
    if (allyAlive === 0) { endBattle(false, 'Qo\'shin mag\'lub bo\'ldi'); return; }
    if (B.time > 300) {
      var ae = 0, aa = 0;
      B.squads.forEach(function (x) {
        if (!x.active || x.routing) return;
        var w = x.type === 'commander' ? 0 : x.count;
        if (x.side === 'enemy') ae += w; else aa += w;
      });
      endBattle(aa >= ae, 'Vaqt tugadi — qoldiq kuchlar bo\'yicha qaror');
      return;
    }

    B.hudT -= dt;
    if (B.hudT <= 0) {
      B.hudT = 0.18;
      refreshTacticalHud();
      B.labelT -= 0.18;
      if (B.labelT <= 0) { B.labelT = 0.25; if (B.cmd) drawCmdLabelFor(B.cmd); }
    }
  }

  /* ============================================================
     O'YINCHINING JANGI (qilich va kamon)
     ============================================================ */
  function forwardDot(sq) {
    var dx = sq.x - playerGroup.position.x, dz = sq.z - playerGroup.position.z;
    var d = Math.hypot(dx, dz) || 1;
    var rx = Math.sin(playerGroup.rotation.y), rz = Math.cos(playerGroup.rotation.y);
    return { d: d, dot: (dx * rx + dz * rz) / d, dx: dx, dz: dz };
  }

  function tacticalSword() {
    var B = battle;
    if (!B.active) return;
    if (GameState.attackCooldown > 0) return;
    GameState.attackCooldown = 0.5;
    GameState.playerSwingAnim = 1.0;
    try { AudioSys.swordSwing(); } catch (e) {}
    var reach = 4.8, hit = false;
    // qo'mondon
    var cmd = B.cmd;
    if (cmd && cmd.active) {
      var fw = forwardDot(cmd);
      if (fw.d <= reach + 1.0 && (fw.dot > 0.05 || fw.d < 2.4)) {
        damageCommander(34, { type: 'player' });
        hit = true;
        try { spawnHitParticles(new THREE.Vector3(cmd.x, 1.6, cmd.z), 0xffd54f); } catch (e) {}
      }
    }
    // dushman guruhlari
    var foes = aliveOf(B, 'enemy').filter(function (s) { return s.type !== 'commander'; });
    for (var i = 0; i < foes.length; i++) {
      var f = forwardDot(foes[i]);
      if (f.d <= reach && (f.dot > 0.1 || f.d < 2.2)) {
        applyCasualties(foes[i], 2.2 * foes[i].stats.hp);
        hit = true;
        try { spawnHitParticles(new THREE.Vector3(foes[i].x, 1.2, foes[i].z), 0xd32f2f); } catch (e) {}
      }
    }
    if (hit) updateHUD();
  }

  function tacticalBow() {
    var B = battle;
    if (!B.active) return;
    if (GameState.bowCooldown > 0) return;
    if (GameState.arrows <= 0) { toast("⚠️ Kamon o'qlari tugadi!"); return; }
    var rt = null, bd = 1e9;
    B.squads.forEach(function (s) {
      if (s.side !== 'enemy' || !s.active || s.routing) return;
      if (s.type !== 'commander' && s.count <= 0.5) return;
      var d = Math.hypot(s.x - playerGroup.position.x, s.z - playerGroup.position.z);
      var fw = forwardDot(s);
      if (d <= 34 && (fw.dot > 0.25 || d < 6) && d < bd) { bd = d; rt = s; }
    });
    if (!rt) { toast('🏹 Oldinda nishon yo\'q — dushmanga yaqinroq boring yoki o\'ng tomonga buriling.', 1800); return; }
    GameState.arrows--;
    GameState.bowCooldown = 0.6;
    try { AudioSys.bowShoot(); } catch (e) {}
    if (rt.type === 'commander') damageCommander(26, { type: 'player' });
    else applyCasualties(rt, 1.6 * rt.stats.hp);
    // o'q vizuali
    var m = new THREE.Mesh(G('arrow', function () { return new THREE.BoxGeometry(0.06, 0.06, 0.95); }), Mb(0xffe082));
    var sx = playerGroup.position.x, sz = playerGroup.position.z;
    m.position.set(sx, 1.6, sz);
    m.rotation.y = Math.atan2(rt.x - sx, rt.z - sz);
    B.group.add(m);
    B.fx.push({ mesh: m, x0: sx, z0: sz, x1: rt.x, z1: rt.z, t: 0, dur: 0.28, arc: 1.2 });
    try { spawnHitParticles(new THREE.Vector3(rt.x, 1.3, rt.z), 0xffe082); } catch (e) {}
    updateHUD();
  }

  /* ============================================================
     JANG NATIJASI VA SAHNANI TIKLASH
     ============================================================ */
  function collectResult(B, win, reason) {
    var factor = win ? 1 : (reason === 'retreat' ? 0.75 : 0.85);
    var surv = { inf: 0, cav: 0, archer: 0, guard: 0, elephant: 0 };
    B.squads.forEach(function (s) {
      if (s.side !== 'ally') return;
      var left = 0;
      if (s.routing) left = s.escaped || 0;
      else if (s.active) left = s.count * factor;
      if (s.bucket && surv[s.bucket] != null) surv[s.bucket] += left;
    });
    for (var k in surv) surv[k] = clamp(Math.round(surv[k]), 0, B.orig[k] || 0);
    return { surv: surv, orig: B.orig };
  }

  function standaloneLoot(B) {
    var base = (B.foe && B.foe.loot) || { gold: 40, food: 10, goods: 3 };
    var P = B.enemyPower || 100;
    return { gold: Math.round(base.gold + P * 0.05), food: Math.round(base.food + P * 0.012), goods: Math.round(base.goods + P * 0.02) };
  }
  function campaignLoot(B) {
    var str = (B.R && B.R.str) || 100;
    return { gold: 0, food: Math.round(8 + str * 0.012), goods: Math.round(4 + str * 0.01) };
  }

  function restoreAfterBattle(B, campaign) {
    if (ui.hud) ui.hud.style.display = 'none';
    try { document.body.classList.remove('x9-battle'); } catch (e) {}
    var X = getX3();
    GameState.hp = GameState.maxHp;
    if (campaign) {
      try { if (typeof loadSteppeScene === 'function') loadSteppeScene(); } catch (e) {}
      if (X && X.root) X.root.visible = true;
      if (X && X.state) X.state.orderSnooze = 0;
    } else {
      var ctx = B.ctx || {};
      if (X && X.state) X.state.orderSnooze = ctx.snooze || 0;
      if (ctx.mode === 'steppe' || ctx.mode === 'council') {
        try { if (typeof loadSteppeScene === 'function') loadSteppeScene(); } catch (e) {}
      } else {
        try { if (typeof loadYurtScene === 'function') loadYurtScene(); } catch (e) {}
      }
      if (X && X.root) X.root.visible = !!ctx.x3vis;
    }
    GameState.isMounted = GameState.sceneMode === 'steppe';
  }

  function endBattle(win, reason) {
    var B = battle;
    if (!B || !B.active) return;
    B.active = false;
    var result = collectResult(B, win, reason);
    var X = getX3(), ST = X ? X.state : null;
    var loot = { gold: 0, food: 0, goods: 0 };
    var campaign = B.kind === 'campaign';

    if (campaign) {
      if (win) { loot = campaignLoot(B); addLoot(loot, false); S.wins++; }
      else S.losses++;
      saveS();
      var si = result.surv.inf + result.surv.archer + result.surv.guard;
      var sc = result.surv.cav;
      lastResult = {
        win: win, reason: reason, campaign: true, kind: 'campaign', foeName: B.enemyLabel, commanderName: B.commanderName,
        surv: result.surv, orig: result.orig, loot: loot, cmdDead: !!B.cmdDead, time: B.time,
        foesKilled: 0
      };
      restoreAfterBattle(B, true);
      if (X && X.finishCampaign) {
        try { X.finishCampaign(win, si, sc); } catch (e) { console.error('x9 finishCampaign:', e); }
      } else if (ST) {
        ST.army.inf += si; ST.army.cav += sc;
        var d = B.d;
        if (d) { d.surv = { inf: si, cav: sc }; d.win = win; }
        saveAll();
      }
      if (win && (loot.food || loot.goods)) {
        try { if (X && X.toast) X.toast("🎁 Qo'shimcha o'lja: +" + loot.food + " 🌾, +" + loot.goods + " 📦", 4500); } catch (e) {}
      }
      updateHUD();
      return;
    }

    // mustaqil jang
    if (ST) {
      ST.army.inf = result.surv.inf;
      ST.army.cav = result.surv.cav;
    }
    S.archers = result.surv.archer;
    S.guards = result.surv.guard;
    S.elephants = result.surv.elephant || 0;
    if (win) {
      loot = standaloneLoot(B);
      addLoot(loot, true);
      S.wins++;
    } else {
      S.losses++;
    }
    saveS();
    lastResult = {
      win: win, reason: reason, campaign: false, kind: 'standalone', foeName: B.enemyLabel, commanderName: B.commanderName,
      surv: result.surv, orig: result.orig, loot: loot, cmdDead: !!B.cmdDead, time: B.time
    };
    restoreAfterBattle(B, false);
    saveAll();
    updateHUD();
    renderResult();
  }

  /* ============================================================
     MODAL OYNALAR
     ============================================================ */
  function resHtml() {
    var r = res(), a = roster(), tot = totalOf(a);
    return '🪙 <b>' + r.gold + '</b> · 🌾 <b>' + r.food + '</b> · 📦 <b>' + r.goods + '</b><br>' +
      '🛡️ ' + a.inf + ' · 🏹 ' + a.archer + ' · 🐎 ' + a.cav + ' · 👑 ' + a.guard + ' · 🐘 ' + a.elephant +
      ' <span class="x9muted">(jami ' + tot + '/' + cap() + ')</span>';
  }

  function renderManager() {
    if (!ui.box) return;
    var r = res(), a = roster(), tot = totalOf(a);
    var h = '<div class="x9head"><b>⚔️ Jang va Qo\'shin</b><button class="x9btn" data-x9m="close">✕ Yopish</button></div>';
    h += '<div class="x9res">' + resHtml() + '</div>';
    h += '<div class="x9tabs">' +
      '<button class="x9btn' + (modalTab === 'army' ? ' on' : '') + '" data-x9m="tab" data-tab="army">🛡️ Askarlar</button>' +
      '<button class="x9btn' + (modalTab === 'banner' ? ' on' : '') + '" data-x9m="tab" data-tab="banner">🚩 Bannerlar</button>' +
      '<button class="x9btn' + (modalTab === 'battle' ? ' on' : '') + '" data-x9m="tab" data-tab="battle">⚔️ Jang maydoni</button>' +
      '</div>';

    if (modalTab === 'army') {
      h += '<div class="x9muted" style="margin-bottom:4px">Askarlar oltin, oziq (🌾) va mol (📦) evaziga yollanadi. Oziq va molni savdo bozorida ham topasiz.</div>';
      RECRUITS.forEach(function (rc) {
        var afford = canAfford(rc.cost), room = tot + rc.qty <= cap();
        var cur = a[rc.key] || 0;
        h += '<div class="x9card2"><div class="x9row2"><div><b>' + rc.icon + ' ' + rc.name + '</b> <span class="x9muted">× ' + rc.qty + ' ta</span><br><span class="x9muted">' + rc.desc + '</span></div>' +
          '<div style="text-align:right">' + costText(rc.cost) + '<br>' +
          '<button class="x9btn g" data-x9m="recruit" data-key="' + rc.key + '"' + ((!afford || !room) ? ' disabled' : '') + '>➕ ' + rc.qty + ' ta yollash</button></div></div>' +
          '<div class="x9muted">Hozir: <b>' + cur + '</b>' + (!room ? ' · ⚠️ sig\'im to\'ldi' : '') + (!afford ? ' · resurs yetarli emas' : '') + '</div></div>';
      });
      h += '<div class="x9card2"><div class="x9row2"><div><b>🧺 Savdo bozori</b><br><span class="x9muted">Oziq, ipak, ziravor, ot, temir va zeb-ziynatni davlatlar bilan savdo qiling. Jangda qo\'lga kiritgan mollarni sotib, oltin ishlang.</span></div>' +
        '<button class="x9btn" data-x9m="trade">🧺 Savdoga o\'tish</button></div></div>';
      h += '<div class="x9card2"><div class="x9muted">💡 Yana askar kerak bo\'lsa katta xaritada harbiy lager quring (🏕️) — o\'sha lagerlar har necha soniyada yangi navkarlar yig\'adi.</div></div>';
    } else if (modalTab === 'banner') {
      var lv = bannerLevel(), info = BANNER_LEVELS[lv - 1], nxt = lv < 3 ? BANNER_LEVELS[lv] : null;
      h += '<div style="text-align:center"><canvas id="x9ban" width="256" height="156"></canvas></div>';
      h += '<div class="x9card2"><b>🎨 Rang</b><br>';
      COLORS.forEach(function (c) {
        h += '<span class="x9sw' + (S.banner.color === c.id ? ' on' : '') + '" data-x9m="bcolor" data-color="' + c.id + '" title="' + c.name + '" style="background:' + c.id + '"></span>';
      });
      h += '</div><div class="x9card2"><b>🔱 Tamg\'a</b><br>';
      EMBLEMS.forEach(function (e) {
        h += '<button class="x9btn' + (S.banner.emblem === e.id ? ' on' : '') + '" data-x9m="bemblem" data-emblem="' + e.id + '">' + e.name + '</button> ';
      });
      h += '</div><div class="x9card2"><b>✍️ Banner nomi</b><br>' +
        '<input id="x9name" type="text" maxlength="18" value="' + esc(S.banner.name) + '" placeholder="Banner nomi"> ' +
        '<span class="x9muted">(18 harfgacha)</span></div>';
      h += '<div class="x9card2"><div class="x9row2"><div><b>⭐ Daraja: ' + lv + ' — ' + info.name + '</b><br>' +
        '<span class="x9muted">Jangda hujum kuchi: ×' + info.atk.toFixed(2) + ' · ruh: +' + info.morale + '</span></div>' +
        (nxt ? '<div style="text-align:right">' + costText(nxt.cost) + '<br><button class="x9btn g" data-x9m="bannerup"' + (canAfford(nxt.cost) ? '' : ' disabled') + '>⬆️ ' + nxt.name + ' yasash</button></div>' : '<span class="x9muted">Eng yuqori daraja!</span>') +
        '</div></div>';
      h += '<div class="x9muted" style="margin:6px 0">Banner jangda barcha Temuriy guruhlar ustida hilpiraydi va ruhni baland tutadi. «🚩 Ruh» taktikasi bilan birga ayniqsa kuchli.</div>';
    } else {
      var p = powerOf(a);
      var blocked = '';
      var X = getX3();
      if (X && X.state && X.state.deployed) blocked = '🐎 Hozir yurishdagi qo\'shin bor — u qaytgach yangi jang boshlashingiz mumkin.';
      h += '<div class="x9card2"><b>🎖️ Sizning qo\'shiningiz</b><div style="margin-top:3px">' +
        '🛡️ Piyoda: <b>' + a.inf + '</b> · 🏹 Kamonchi: <b>' + a.archer + '</b> · 🐎 Otliq: <b>' + a.cav + '</b> · 👑 Qo\'riqchi: <b>' + a.guard + '</b> · 🐘 Fil: <b>' + a.elephant + '</b><br>' +
        '<span class="x9muted">Jang kuchi: ~' + Math.round(p) + ' · Banner: ' + BANNER_LEVELS[bannerLevel() - 1].name + ' (×' + bannerAtk().toFixed(2) + ')</span></div>' +
        '<div class="x9muted" style="margin-top:4px">G\'alaba: <b>' + S.wins + '</b> · Mag\'lubiyat: <b>' + S.losses + '</b></div>' +
        (blocked ? '<div style="margin-top:4px;color:#ffb199">' + blocked + '</div>' : '') + '</div>';
      if (tot < 15) h += '<div class="x9card2" style="color:#ffb199">⚠️ Jang uchun kamida 15 jangchi kerak. «🛡️ Askarlar» bo\'limida askar yollang.</div>';
      FOES.forEach(function (foe) {
        var P = Math.max(35, p * foe.ratio), ec = enemyCounts(P);
        var est = ec.inf + ec.cavL + ec.cavR + ec.archer + ec.guard;
        var can = tot >= 15 && !blocked;
        h += '<div class="x9card2"><div class="x9row2"><div><b>' + foe.icon + ' ' + foe.name + '</b> <span class="x9muted">· qo\'mondon: ' + foe.qm + '</span><br>' +
          '<span class="x9muted">' + foe.desc + '</span><br>' +
          '<span class="x9muted">Dushman: ~' + est + ' jangchi · qo\'mondon HP ' + ec.cmdHp + ' · o\'lja: 🪙 ' + Math.round(foe.loot.gold + P * 0.05) + ' · 🌾 ' + Math.round(foe.loot.food + P * 0.012) + ' · 📦 ' + Math.round(foe.loot.goods + P * 0.02) + '</span></div>' +
          '<button class="x9btn g" data-x9m="start" data-foe="' + foe.id + '"' + (can ? '' : ' disabled') + '>⚔️ Jangni boshlash</button></div></div>';
      });
      h += '<div class="x9card2"><b>🏰 Davlatlarga yurish</b><br><span class="x9muted">Katta xaritadagi harbiy lagerlardan qo\'shin to\'plab, davlatga yurish qiling. Qo\'shin dushman shahriga yetganda jang avtomatik hisoblanmaydi — aynan shu taktik maydonda jang qilasiz. G\'alaba saltanatga yangi yurt qo\'shadi.</span></div>';
    }
    h += '<div class="x9muted" style="text-align:center;margin-top:6px">Jangda: qilich (⚔️) va kamon (🏹) tugmalari, joystik bilan harakat. Guruh kartasini bosib buyruq bering. Taktikalar: ⚔️ Markaz — yaqin jangga +12%; 🐎 To\'lg\'ama — otliqlar dushman kamonchilariga; 🎯 Qo\'mondon — barcha kuch sarkardaga (faqat dushman charchagach ishlating, aks holda saf buziladi); 🏹 Yoy — kamonchilar sarkardaga; 🚩 Ruh — ruhni tiklaydi.</div>';
    ui.box.innerHTML = h;
    ui.modal.style.display = 'flex';
    if (modalTab === 'banner') drawBannerPreview();
  }

  function drawBannerPreview() {
    var cv = document.getElementById('x9ban');
    if (!cv) return;
    drawBanner(cv, {
      color: S.banner.color, emblem: S.banner.emblem, name: S.banner.name, level: S.banner.level,
      border: '#e8c15a', accent: '#ffd54f'
    });
  }

  function renderResult() {
    var r = lastResult;
    if (!r || !ui.box) return;
    var title = r.win ? '🏆 ZAFAR!' : (r.reason === 'retreat' ? '🏳️ Chekinish' : '💀 Mag\'lubiyat');
    var sub = r.win ? ("Dushman " + esc(r.foeName) + " tor-mor etildi.") : esc(r.reason || 'Jangda mag\'lub bo\'ldingiz.');
    function row(icon, name, surv, orig) {
      return '<div class="x9row2"><span>' + icon + ' ' + name + '</span><span>omon qoldi: <b>' + surv + '</b> / ' + orig + ' <span class="x9muted">(yo\'qotish: ' + (orig - surv) + ')</span></span></div>';
    }
    var h = '<div class="x9head"><b>' + title + '</b><button class="x9btn" data-x9m="close">✕ Yopish</button></div>';
    h += '<div style="font-size:14px;color:#ffe08a;font-weight:700;margin-bottom:4px">' + sub + '</div>';
    h += '<div class="x9card2">' +
      '<div class="x9row2"><span>👑 Dushman qo\'mondoni: <b>' + esc(r.commanderName) + '</b></span><span>' + (r.cmdDead ? '☠️ halok bo\'ldi' : '🏃 qochib qutuldi') + '</span></div>' +
      '<div class="x9row2"><span>⏱ Jang davomiyligi</span><span>' + fmtTime(r.time) + '</span></div>' +
      row('🛡️', 'Piyoda', r.surv.inf, r.orig.inf) +
      row('🏹', 'Kamonchi', r.surv.archer, r.orig.archer) +
      row('🐎', 'Otliq', r.surv.cav, r.orig.cav) +
      row('👑', "Qo'riqchi", r.surv.guard, r.orig.guard) +
      (r.orig.elephant ? row('🐘', 'Jangovar fil', r.surv.elephant || 0, r.orig.elephant) : '') +
      '</div>';
    if (r.win) {
      h += '<div class="x9card2"><b>🎁 O\'lja</b><div class="x9row2"><span>🪙 Oltin</span><span><b>+' + r.loot.gold + '</b></span></div>' +
        '<div class="x9row2"><span>🌾 Oziq</span><span><b>+' + r.loot.food + '</b></span></div>' +
        '<div class="x9row2"><span>📦 Mol (savdoga)</span><span><b>+' + r.loot.goods + '</b></span></div></div>';
    } else {
      h += '<div class="x9card2 x9muted">Jangda yaralangan va tarqalgan askarlar hisobdan chiqarildi. «Askarlar» bo\'limida yangi kuch to\'plab, yana urinib ko\'ring. Kamonchilar va otliqlarni orqada va qanotlarda saqlang.</div>';
    }
    h += '<div class="x9tabs" style="margin-top:6px">' +
      '<button class="x9btn g" data-x9m="again">🔁 Yana jang</button>' +
      '<button class="x9btn" data-x9m="close">✅ Davom etish</button></div>';
    ui.box.innerHTML = h;
    ui.modal.style.display = 'flex';
  }

  function openPanel(tab) {
    if (!GameState.started) { toast("⚠️ Avval o'yinni boshlang!"); return; }
    if (battle.active) { toast('⚔️ Jang ketmoqda — avval jangni tugating!'); return; }
    var X = getX3();
    if (!X || !X.state) { toast('⚠️ Katta dunyo hali yuklanmoqda, biroz kuting...'); return; }
    try { if (X.closePanel) X.closePanel(); } catch (e) {}
    try { var K = getK4(); if (K && K.closePanel) K.closePanel(); } catch (e) {}
    if (tab) modalTab = tab;
    renderManager();
  }
  function closePanel() {
    if (ui.modal) ui.modal.style.display = 'none';
  }

  function doRecruit(key) {
    var rc = null;
    for (var i = 0; i < RECRUITS.length; i++) if (RECRUITS[i].key === key) rc = RECRUITS[i];
    if (!rc) return false;
    var a = roster(), tot = totalOf(a);
    if (tot + rc.qty > cap()) { toast("⚠️ Qo'shin sig'imi to'ldi (" + tot + '/' + cap() + "). Katta xaritada yangi lager quring (🏕️)."); return false; }
    if (!canAfford(rc.cost)) { toast('⚠️ Resurs yetarli emas. Kerak: ' + costText(rc.cost)); return false; }
    spend(rc.cost);
    var X = getX3();
    if (rc.key === 'inf' && X) X.state.army.inf += rc.qty;
    else if (rc.key === 'cav' && X) X.state.army.cav += rc.qty;
    else if (rc.key === 'archer') S.archers += rc.qty;
    else if (rc.key === 'guard') S.guards += rc.qty;
    else if (rc.key === 'elephant') S.elephants += rc.qty;
    saveAll();
    toast(rc.icon + ' +' + rc.qty + ' ' + rc.name + " qo'shildi!", 2000);
    updateHUD();
    renderManager();
    return true;
  }

  function setBannerPart(part, value) {
    if (part === 'color') {
      if (!COLORS.some(function (c) { return c.id === value; })) return false;
      S.banner.color = value;
    } else if (part === 'emblem') {
      if (!EMBLEMS.some(function (e) { return e.id === value; })) return false;
      S.banner.emblem = value;
    } else if (part === 'name') {
      S.banner.name = String(value || '').slice(0, 18) || "Temuriylar tug'i";
    } else return false;
    saveS();
    if (modalTab === 'banner' && ui.modal && ui.modal.style.display === 'flex') {
      if (part === 'name') drawBannerPreview(); else renderManager();
    }
    return true;
  }

  function upgradeBanner() {
    var lv = bannerLevel();
    if (lv >= 3) { toast('🏳️ Banner allaqachon eng yuqori darajada.'); return false; }
    var nxt = BANNER_LEVELS[lv];
    if (!canAfford(nxt.cost)) { toast("⚠️ Banner yasash uchun resurs yetarli emas: " + costText(nxt.cost)); return false; }
    spend(nxt.cost);
    S.banner.level = lv + 1;
    saveAll();
    toast('🏳️ Yangi banner: ' + nxt.name + '! Hujum ×' + nxt.atk.toFixed(2) + ', ruh +' + nxt.morale, 2600);
    renderManager();
    return true;
  }

  function doModalAction(act, elm) {
    if (act === 'close') { closePanel(); }
    else if (act === 'tab') { modalTab = elm.getAttribute('data-tab') || 'army'; renderManager(); }
    else if (act === 'recruit') { doRecruit(elm.getAttribute('data-key')); }
    else if (act === 'bcolor') { setBannerPart('color', elm.getAttribute('data-color')); }
    else if (act === 'bemblem') { setBannerPart('emblem', elm.getAttribute('data-emblem')); }
    else if (act === 'bannerup') { upgradeBanner(); }
    else if (act === 'trade') {
      closePanel();
      var K = getK4();
      if (K && K.openPanel) K.openPanel('trade'); else toast("⚠️ Savdo bozori hali yuklanmadi.");
    } else if (act === 'start') { startStandaloneBattle(elm.getAttribute('data-foe')); }
    else if (act === 'again') { openPanel('battle'); }
  }

  /* ============================================================
     UI YARATISH VA HODISALAR
     ============================================================ */
  function injectUI() {
    var st = document.createElement('style');
    st.textContent =
      '#x9b{position:fixed;right:7px;top:calc(44% + 108px);z-index:13;display:none;align-items:center;justify-content:center;gap:3px;height:34px;padding:0 9px;border-radius:10px;border:1px solid #e0b93c;background:linear-gradient(180deg,#1d3b5e,#11243b);color:#ffe08a;font:700 11px/1 sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.55);touch-action:manipulation}' +
      '#x9b:active{transform:scale(.95)}' +
      '#x9hud{position:fixed;left:96px;right:132px;bottom:4px;z-index:60;display:none;flex-direction:column;gap:3px;font-family:sans-serif;color:#f5ebd6;pointer-events:auto;touch-action:manipulation}' +
      '.x9row{display:flex;gap:4px;align-items:center;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 4px;background:rgba(11,22,36,.84);border:1px solid rgba(201,162,39,.7);border-radius:8px;min-height:24px}' +
      '.x9row::-webkit-scrollbar{display:none}' +
      '.x9card{flex:0 0 auto;min-width:72px;background:rgba(30,48,72,.92);border:1px solid #8a6d1b;border-radius:6px;padding:2px 5px;color:#f5ebd6;font:10px/1.25 sans-serif;text-align:left;cursor:pointer;touch-action:manipulation}' +
      '.x9card.sel{border-color:#ffd573;background:rgba(60,86,120,.96);box-shadow:0 0 6px rgba(255,213,115,.5)}' +
      '.x9card.dead{opacity:.45}' +
      '.x9card .nm{font-weight:700;color:#ffe08a;white-space:nowrap}' +
      '.x9card .mb{height:3px;background:#1a130a;border-radius:2px;overflow:hidden;margin-top:2px}' +
      '.x9card .mb i{display:block;height:100%;width:100%;background:#5bd66f}' +
      '.x9card .st{font-size:9px;color:#cdb98a}' +
      '.x9btn{background:#1d3b5e;border:1px solid #d4a347;color:#f9eccf;border-radius:7px;padding:3px 7px;font:700 10.5px/1.25 sans-serif;white-space:nowrap;cursor:pointer;touch-action:manipulation}' +
      '.x9btn:active{transform:scale(.95)}' +
      '.x9btn:disabled{opacity:.4}' +
      '.x9btn.g{background:#1e6b3a;border-color:#7ddc9a}' +
      '.x9btn.r{background:#7a231c;border-color:#ffb199}' +
      '.x9btn.on{background:#9c6a25;border-color:#ffe082;box-shadow:0 0 8px rgba(255,213,115,.4)}' +
      '.x9sel{font:700 10.5px/1.3 sans-serif;color:#ffd573;white-space:nowrap;padding:0 3px}' +
      '.x9stat{margin-left:auto;font:10px/1.3 sans-serif;color:#d8c9a8;white-space:nowrap;padding:0 4px}' +
      'body.x9-battle .hud-nav{display:none!important}' +
      'body.x9-battle #x3b,body.x9-battle #x3h,body.x9-battle #x9b,body.x9-battle #btn-interact,body.x9-battle #btn-mount{display:none!important}' +
      '#x9m{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.66);z-index:9600;touch-action:none}' +
      '#x9m .x9box{background:linear-gradient(180deg,#241a0d,#171008);border:2px solid #c9a227;border-radius:14px;color:#f3e3b5;font:12.5px/1.45 sans-serif;width:min(94vw,620px);max-height:88vh;overflow:auto;padding:10px;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 8px 30px rgba(0,0,0,.7)}' +
      '#x9m .x9head{position:sticky;top:-10px;margin:-10px -10px 6px;padding:7px 9px;background:#1d150b;display:flex;justify-content:space-between;align-items:center;gap:8px;z-index:3;border-bottom:1px solid rgba(201,162,39,.4)}' +
      '#x9m .x9head b{color:#ffe08a;font-size:15px}' +
      '#x9m .x9res{font-size:11.5px;color:#ffe9b0;background:rgba(122,90,20,.32);border:1px solid rgba(201,162,39,.4);border-radius:8px;padding:4px 8px;margin-bottom:6px;line-height:1.6}' +
      '#x9m .x9tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:7px}' +
      '#x9m .x9btn{font-size:12px;padding:5px 9px}' +
      '#x9m .x9card2{background:rgba(12,23,38,.65);border:1px solid rgba(201,162,39,.35);border-radius:10px;padding:7px 9px;margin:6px 0}' +
      '#x9m .x9row2{display:flex;gap:6px;align-items:center;justify-content:space-between;flex-wrap:wrap;border-bottom:1px solid rgba(201,162,39,.2);padding:4px 0}' +
      '#x9m .x9row2:last-child{border-bottom:none}' +
      '#x9m .x9muted{color:#c9b58e;font-size:11px}' +
      '#x9m .x9sw{display:inline-block;width:28px;height:28px;border-radius:50%;border:2px solid #d4a347;margin:3px;cursor:pointer;vertical-align:middle}' +
      '#x9m .x9sw.on{box-shadow:0 0 0 2px #fff,0 0 9px #ffd573}' +
      '#x9m #x9name{background:#0e1a2a;border:1px solid #c9a227;color:#ffe9b0;border-radius:6px;padding:4px 6px;font-size:12px;width:180px;max-width:60vw}' +
      '#x9m #x9ban{display:block;border-radius:6px;margin:2px auto 4px;max-width:230px;width:100%;height:auto}' +
      '@media (max-width:620px){#x9hud{left:92px;right:118px}#x9b{top:calc(44% + 98px);height:30px;font-size:10px;padding:0 7px}.x9btn{font-size:9.5px;padding:2px 5px}.x9card{min-width:64px}}';
    document.head.appendChild(st);

    var btn = el('button', '', '⚔️ Jang');
    btn.id = 'x9b'; btn.style.display = 'none';
    btn.title = "Taktik jang, askarlar va bannerlar";
    btn.setAttribute('type', 'button');
    btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openPanel(); });
    document.body.appendChild(btn);
    ui.btn = btn;

    var hud = el('div', '', '');
    hud.id = 'x9hud';
    var r1 = el('div', 'x9row', ''); var r2 = el('div', 'x9row', ''); var r3 = el('div', 'x9row', '');
    hud.appendChild(r1); hud.appendChild(r2); hud.appendChild(r3);
    document.body.appendChild(hud);
    ui.hud = hud;
    // buyruq tugmalarini eslab qolamiz
    ui.orderBtns = null;

    hud.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-x9]') : null;
      if (!t || t.disabled) return;
      e.preventDefault(); e.stopPropagation();
      doHudAction(t.getAttribute('data-x9'), t);
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup'].forEach(function (ev) {
      hud.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });

    var modal = el('div', '', '');
    modal.id = 'x9m';
    var box = el('div', 'x9box', '');
    modal.appendChild(box);
    document.body.appendChild(modal);
    ui.modal = modal; ui.box = box;

    modal.addEventListener('click', function (e) {
      if (e.target === modal) { closePanel(); return; }
      var t = e.target && e.target.closest ? e.target.closest('[data-x9m]') : null;
      if (!t || t.disabled) return;
      e.preventDefault(); e.stopPropagation();
      doModalAction(t.getAttribute('data-x9m'), t);
    });
    modal.addEventListener('input', function (e) {
      if (e.target && e.target.id === 'x9name') setBannerPart('name', e.target.value);
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      modal.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
    window.addEventListener('keydown', function (e) {
      if (ui.modal && ui.modal.style.display === 'flex') e.stopPropagation();
    }, true);
  }

  /* ============================================================
     ASOSIY SIKLGA ULAYISH
     ============================================================ */
  var _upp9 = typeof updateProjectilesAndParticles === 'function' ? updateProjectilesAndParticles : null;
  updateProjectilesAndParticles = function (dt) {
    if (_upp9) _upp9(dt);
    _clockT += dt || 0;
    if (battle.active) {
      try { tickBattle(dt); } catch (e) {
        if (!updateProjectilesAndParticles.err9) { updateProjectilesAndParticles.err9 = 1; console.error('extras9 tick:', e); }
      }
    }
  };

  var _upm9 = typeof updatePlayerMovement === 'function' ? updatePlayerMovement : null;
  updatePlayerMovement = function (dt, el) {
    if (_upm9) _upm9(dt, el);
    if (battle.active && playerGroup) {
      var p = playerGroup.position;
      p.x = clamp(p.x, -26, 26);
      p.z = clamp(p.z, -10, 21);
    }
  };

  var _uc9 = typeof updateCamera === 'function' ? updateCamera : null;
  updateCamera = function (dt) {
    if (battle.active) {
      var cx = clamp(playerGroup.position.x * 0.32, -6, 6);
      var tp = new THREE.Vector3(cx, 33, 42);
      var look = new THREE.Vector3(cx * 0.6, 0.5, -9);
      camera.position.lerp(tp, Math.min(1, dt * 4));
      camera.lookAt(look);
      return;
    }
    if (_uc9) _uc9(dt);
  };

  var _uh9 = typeof updateHUD === 'function' ? updateHUD : null;
  updateHUD = function () {
    if (_uh9) _uh9();
    if (ui.btn) ui.btn.style.display = (GameState.started && !battle.active) ? 'inline-flex' : 'none';
    if (battle.active) {
      var loc = document.getElementById('hud-location');
      var ic = document.getElementById('hud-location-icon');
      var mt = document.getElementById('btn-mount');
      if (ic) ic.textContent = '⚔️';
      if (loc) loc.textContent = 'Jang maydoni • Dushman: ' + enemySoldiers(battle);
      if (mt) mt.classList.add('hidden');
    }
  };

  var _sw9 = typeof triggerSwordAttack === 'function' ? triggerSwordAttack : null;
  triggerSwordAttack = function () {
    if (battle.active) { tacticalSword(); return; }
    if (_sw9) return _sw9.apply(this, arguments);
  };
  var _bw9 = typeof triggerBowAttack === 'function' ? triggerBowAttack : null;
  triggerBowAttack = function () {
    if (battle.active) { tacticalBow(); return; }
    if (_bw9) return _bw9.apply(this, arguments);
  };

  /* ============================================================
     ISHGA TUSHIRISH
     ============================================================ */
  injectUI();
  try { saveS(); } catch (e) {}

  window.__X9 = {
    openPanel: openPanel,
    closePanel: closePanel,
    startBattle: startStandaloneBattle,
    requestCampaignBattle: requestCampaignBattle,
    campaignEstimate: campaignEstimate,
    tick: tickBattle,
    recruit: doRecruit,
    setBanner: setBannerPart,
    upgradeBanner: upgradeBanner,
    tactic: useTactic,
    order: giveOrder,
    selectSquad: selectSquad,
    retreat: retreatBattle,
    roster: roster,
    power: function () { return powerOf(roster()); },
    bannerBonus: function () { return { level: bannerLevel(), atk: bannerAtk(), morale: bannerMorale() }; },
    state: S,
    battle: function () { return battle; },
    lastResult: function () { return lastResult; },
    foes: FOES,
    recruits: RECRUITS,
    stats: STATS
  };
})();
