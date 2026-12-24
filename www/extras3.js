/* ============================================================
   extras3.js — Sohibqiron Amir Temur: Saltanat Yo'li
   Asosiy kodga tegmaydi. Faqat THREE.WebGLRenderer.render ni o'rab,
   sahna (scene) va kamerani o'zi topadi.

   1) Katta xarita (14 000 x 14 000, tog'lar, daraxtlar)
   2) 8 ta davlat: qal'a + 2 tadan qishloq, tez safar (📍)
   3) Sarkardalar (Shohrux, Mironshoh...) + ularga buyruqlar,
      Amir Temur sizga buyruq beradi
   4) Harbiy lagerlar (🏕️): qo'shin sig'imi, yig'ish
   5) Yurish: piyoda/otliq sonini o'zingiz tanlaysiz
   ============================================================ */
(function () {
  'use strict';
  if (window.__X3_LOADED) return;
  window.__X3_LOADED = true;
  if (typeof THREE === 'undefined') { console.error('extras3: THREE topilmadi'); return; }

  /* ---------- SOZLAMALAR (kerak bo'lsa o'zgartiring) ---------- */
  var CFG = {
    worldSize: 14000,   // yangi yer maydoni
    groundY: -0.25,     // eski yer 0 da bo'lsa, shu qoldi
    marchSpeed: 45,     // yurish tezligi (metr/soniya)
    baseCap: 300,       // lagersiz qo'shin sig'imi
    campCap: 1000,      // har bir lager sig'imi
    maxCamps: 8,
    spawnTemur: true,   // Amir Temur haykalini qo'yish
    btnTop: '36%'       // tugmalar balandligi
  };

  /* ---------- HOLAT ---------- */
  var ST = { army: { inf: 120, cav: 60 }, deployed: null, camps: [], conquered: {}, fast: false, panel: null, setup: null, lastKey: '', tick: 0 };
  var KEY = 'x3_save_v1';
  function load() {
    try {
      var j = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (j) { ST.army = j.army || ST.army; ST.camps = j.camps || []; ST.conquered = j.conquered || {}; }
    } catch (e) {}
  }
  function save() {
    try {
      var d = ST.deployed;
      localStorage.setItem(KEY, JSON.stringify({
        army: { inf: ST.army.inf + (d ? d.inf : 0), cav: ST.army.cav + (d ? d.cav : 0) },
        camps: ST.camps.map(function (c) { return { x: c.x, z: c.z }; }),
        conquered: ST.conquered
      }));
    } catch (e) {}
  }

  /* ---------- YORDAMCHILAR ---------- */
  var $ = function (id) { return document.getElementById(id); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var GC = {}, MC = {};
  function geo(k, f) { return GC[k] || (GC[k] = f()); }
  function mat(h) {
    return MC[h] || (MC[h] = new THREE.MeshLambertMaterial({ color: h, emissive: new THREE.Color(h).multiplyScalar(0.22) }));
  }
  function shade(h) { return new THREE.Color(h).multiplyScalar(0.6).getHex(); }
  function add(p, g, m, x, y, z) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); p.add(o); return o; }
  function B(p, w, h, d, c, x, y, z) { return add(p, geo('b' + w + '_' + h + '_' + d, function () { return new THREE.BoxGeometry(w, h, d); }), mat(c), x, y, z); }
  function C(p, rt, rb, h, c, x, y, z, seg) {
    seg = seg || 10;
    return add(p, geo('c' + rt + '_' + rb + '_' + h + '_' + seg, function () { return new THREE.CylinderGeometry(rt, rb, h, seg); }), mat(c), x, y, z);
  }
  function SP(p, r, c, x, y, z) { return add(p, geo('s' + r, function () { return new THREE.SphereGeometry(r, 8, 6); }), mat(c), x, y, z); }
  function gv(n) { try { return (0, eval)('typeof ' + n + '!=="undefined"?' + n + ':undefined'); } catch (e) { return undefined; } }

  function label(text, color, h) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    s.scale.set(h * 5.33, h, 1);
    s.userData.draw = function (t, col) {
      var g = c.getContext('2d'); g.clearRect(0, 0, 512, 96);
      g.font = 'bold 42px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.85)'; g.strokeText(t, 256, 48);
      g.fillStyle = col || '#ffe08a'; g.fillText(t, 256, 48);
      s.material.map.needsUpdate = true;
    };
    s.userData.draw(text, color);
    return s;
  }

  /* ---------- ODAMLAR ---------- */
  function person(col, hat, sc, crown) {
    var g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
    var legs = [];
    [-0.2, 0.2].forEach(function (x) {
      var l = new THREE.Group(); l.position.set(x, 0.9, 0);
      C(l, 0.15, 0.13, 0.9, 0x3b2f2f, 0, -0.45, 0, 6); inner.add(l); legs.push(l);
    });
    B(inner, 0.8, 0.9, 0.45, col, 0, 1.35, 0);
    B(inner, 0.7, 0.8, 0.08, shade(col), 0, 1.3, -0.28);
    SP(inner, 0.27, 0xe0b48a, 0, 2.0, 0);
    if (hat) C(inner, 0, 0.33, 0.38, hat, 0, 2.32, 0, 8);
    if (crown) C(inner, 0.3, 0.3, 0.14, 0xf1c40f, 0, 2.28, 0, 8);
    C(inner, 0.05, 0.05, 2.3, 0x8b5a2b, 0.55, 1.3, 0.1, 5);
    C(inner, 0, 0.08, 0.3, 0xcfd8dc, 0.55, 2.55, 0.1, 5);
    inner.scale.setScalar(sc || 1);
    g.userData.legs = legs;
    return g;
  }
  function rider(col, hat) {
    var g = new THREE.Group();
    B(g, 0.7, 0.8, 1.8, 0x6b4423, 0, 1.3, 0);
    B(g, 0.35, 0.9, 0.5, 0x6b4423, 0, 1.9, 1.0);
    B(g, 0.3, 0.35, 0.6, 0x5a3a1c, 0, 2.35, 1.3);
    [[-0.25, -0.7], [0.25, -0.7], [-0.25, 0.7], [0.25, 0.7]].forEach(function (p) { C(g, 0.1, 0.08, 1.0, 0x4a2f17, p[0], 0.5, p[1], 5); });
    var p = person(col, hat, 0.9); p.position.y = 1.5; g.add(p);
    g.userData.legs = [];
    return g;
  }
  function animLegs(o, moving, t) {
    var L = o.userData.legs; if (!L) return;
    var a = moving ? Math.sin(t * 10) * 0.7 : 0;
    for (var i = 0; i < L.length; i++) L[i].rotation.x = (i ? -a : a);
  }
  function stepTo(o, tx, tz, speed, dt, stop) {
    var dx = tx - o.position.x, dz = tz - o.position.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d > stop) {
      var s = Math.min(speed * dt, d - stop);
      o.position.x += dx / d * s; o.position.z += dz / d * s;
      var ty = Math.atan2(dx, dz), da = ((ty - o.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      o.rotation.y += da * Math.min(1, dt * 8);
      return true;
    }
    return false;
  }

  /* ---------- MA'LUMOTLAR ---------- */
  // Haqiqiy geografik koordinatalar (lon, lat) -> o'yin dunyosi (x, z).
  // Markaz: Samarqand (66.96E, 39.65N). 1 birlik ≈ 0.74 km.
  var GEO = { lon0: 66.96, lat0: 39.65, sx: 115.65, sz: 150.28 };
  function geoToWorld(lon, lat) {
    return { x: (lon - GEO.lon0) * GEO.sx, z: -(lat - GEO.lat0) * GEO.sz };
  }
  var REALMS = [
    { id: 'xorazm', name: 'Xorazm', short: 'Xorazm', city: 'Urganch', lon: 60.63, lat: 41.55, lab: [-52, 18], str: 700, col: 0x16a085, vill: ['Hazorasp', 'Kat'] },
    { id: 'moguliston', name: "Mo'g'uliston", short: "Mo'g'uliston", city: 'Olmaliq', lon: 80.5, lat: 43.9, lab: [54, -14], str: 1000, col: 0x2e86c1, vill: ['Kuchar', 'Turfon'] },
    { id: 'eron', name: 'Eron', short: 'Eron', city: 'Isfahon', lon: 51.67, lat: 32.65, lab: [54, 16], str: 2000, col: 0x1e8449, vill: ['Kashon', 'Yazd'] },
    { id: 'oltinorda', name: "Oltin O'rda", short: "Oltin O'rda", city: 'Saroy', lon: 47.5, lat: 47.2, lab: [-52, -14], str: 2200, col: 0xd4ac0d, vill: ['Astraxon', 'Bulg\'or'] },
    { id: 'gruziya', name: 'Gruziya', short: 'Gruziya', city: 'Tiflis', lon: 44.8, lat: 41.7, lab: [56, -14], str: 1800, col: 0x7d3c98, vill: ['Gori', 'Kutaisi'] },
    { id: 'hindiston', name: 'Hindiston', short: 'Hindiston', city: 'Dehli', lon: 77.21, lat: 28.61, lab: [50, 16], str: 4000, col: 0xe67e22, vill: ['Multon', 'Lohur'] },
    { id: 'misr', name: 'Misr (Mamluklar)', short: 'Misr', city: 'Dimashq', lon: 36.29, lat: 33.51, lab: [52, 18], str: 4200, col: 0x2c3e50, vill: ['Halab', 'Hamo'] },
    { id: 'usmonli', name: 'Usmonlilar', short: 'Usmonlilar', city: 'Ankara', lon: 32.85, lat: 39.93, lab: [50, 24], str: 5000, col: 0x922b21, vill: ['Sivas', 'Bursa'] }
  ];
  var VOFF = [[150, 60], [-140, -90]];
  var CMDS = [
    { id: 'temur', name: 'Amir Temur', title: 'Sohibqiron', col: 0x1e8449, hat: 0, crown: true, skill: 1.3, ruler: true },
    { id: 'shohrux', name: 'Shohrux Mirzo', title: 'Shahzoda', col: 0x2471a3, hat: 0xc0c6cc, skill: 1.15 },
    { id: 'mironshoh', name: 'Mironshoh Mirzo', title: 'Shahzoda', col: 0x8e44ad, hat: 0xc0c6cc, skill: 1.10 },
    { id: 'jahongir', name: 'Jahongir Mirzo', title: 'Shahzoda', col: 0xb9770e, hat: 0xc0c6cc, skill: 1.12 },
    { id: 'sayfiddin', name: 'Hoji Sayfiddin', title: 'Amir', col: 0xa93226, hat: 0x7f8c8d, skill: 1.18 },
    { id: 'jaku', name: 'Amir Jaku Barlos', title: 'Amir', col: 0x117a65, hat: 0x7f8c8d, skill: 1.20 },
    { id: 'sulaymon', name: 'Sulaymonshoh', title: 'Amir', col: 0x5d6d7e, hat: 0x7f8c8d, skill: 1.08 }
  ];
  var MODE_TXT = { follow: 'Ergashmoqda', hold: 'Turibdi', guard: "Qo'riqlamoqda", camp: 'Lagerda', lead: 'Yurishda' };
  var QUOTE = { follow: 'Ortingizdan boraman, Sohibqiron!', hold: 'Shu yerda turaman!', guard: "Qo'riqlashni boshladim!", camp: "Lagerga yo'l oldim!" };

  function realm(id) { for (var i = 0; i < REALMS.length; i++) if (REALMS[i].id === id) return REALMS[i]; }
  function cmdById(id) { for (var i = 0; i < CMDS.length; i++) if (CMDS[i].id === id) return CMDS[i]; }
  function strTxt(R) { var s = R.str; return s < 1000 ? 'zaif' : s < 2500 ? "o'rtacha" : s < 4200 ? 'kuchli' : 'juda kuchli'; }
  function totalArmy() { var d = ST.deployed; return ST.army.inf + ST.army.cav + (d ? d.inf + d.cav : 0); }
  function capacity() { return CFG.baseCap + ST.camps.length * CFG.campCap; }

  /* ---------- SAHNA ---------- */
  var scene = null, camera = null, renderer = null, root = null, ready = false, lastT = performance.now(), T = 0;
  var CAMPS = [], playerObj = null;
  var _pp = new THREE.Vector3(), _d = new THREE.Vector3(), RC = new THREE.Raycaster();

  function findPlayer() {
    if (playerObj) return playerObj;
    var names = ['player', 'hero', 'playerMesh', 'playerGroup'];
    for (var i = 0; i < names.length; i++) {
      var v = window[names[i]] || gv(names[i]);
      if (v && v.position && v.position.isVector3) { playerObj = v; return v; }
      if (v && v.mesh && v.mesh.position && v.mesh.position.isVector3) { playerObj = v.mesh; return playerObj; }
    }
    return null;
  }
  function pPos() {
    var p = findPlayer();
    if (p) { if (p.getWorldPosition) p.getWorldPosition(_pp); else _pp.copy(p.position); return _pp; }
    camera.getWorldDirection(_d); _d.y = 0; _d.normalize();
    _pp.copy(camera.position).addScaledVector(_d, 12); _pp.y = 0;
    return _pp;
  }
  function teleport(x, z) {
    var p = findPlayer();
    if (p) { p.position.x = x; p.position.z = z; return true; }
    var c = pPos(); camera.position.x += x - c.x; camera.position.z += z - c.z; return false;
  }
  function groundAt(x, z) {
    try {
      RC.set(new THREE.Vector3(x, 60, z), new THREE.Vector3(0, -1, 0)); RC.far = 200;
      var list = scene.children.filter(function (c) { return c !== root; });
      var hs = RC.intersectObjects(list, true);
      for (var i = 0; i < hs.length; i++) {
        var o = hs[i].object; if (o.isSprite || o.isPoints || o.isLine) continue;
        var y = hs[i].point.y; if (y > -3 && y < 4) return y;
      }
    } catch (e) {}
    return 0;
  }

  /* Three.js r128 da renderer.render har bir nusxaning o'zida (own property)
     bo'ladi, prototipda emas. Shuning uchun mavjud renderer nusxasini ham,
     kelajakda yaratiladigan rendererlarni ham to'g'ri o'rab olamiz. */
  function onRender(r, s, c) {
    if (!scene && s && s.isScene && c && c.isCamera) {
      scene = s; camera = c; renderer = r;
      try { init(); } catch (e) { console.error('extras3 init:', e); toast('extras3 xato: ' + e.message, 8000); }
    }
    if (ready && s === scene && r === renderer) {
      camera = c;
      var n = performance.now(), dt = Math.min(0.1, (n - lastT) / 1000); lastT = n; T += dt;
      try { update(dt); } catch (e) { if (!update.err) { update.err = 1; console.error('extras3 update:', e); } }
    }
  }
  function hookRenderer(r) {
    if (!r || r.__x3Hooked || typeof r.render !== 'function') return;
    var orig = r.render;
    r.__x3Hooked = true;
    r.render = function (s, c) {
      onRender(this, s, c);
      return orig.apply(this, arguments);
    };
  }
  var existingRenderer = gv('renderer');
  if (existingRenderer) hookRenderer(existingRenderer);
  else {
    var tries = 0;
    var hookTimer = setInterval(function () {
      var r = gv('renderer');
      if (r) { hookRenderer(r); clearInterval(hookTimer); }
      else if (++tries > 50) clearInterval(hookTimer);
    }, 100);
  }
  if (THREE.WebGLRenderer && THREE.WebGLRenderer.prototype && typeof THREE.WebGLRenderer.prototype.render === 'function') {
    var protoRender = THREE.WebGLRenderer.prototype.render;
    THREE.WebGLRenderer.prototype.render = function (s, c) {
      if (!this.__x3Hooked) onRender(this, s, c);
      return protoRender.apply(this, arguments);
    };
  }

  /* ---------- UI ---------- */
  function injectUI() {
    var css = '#x3b{position:fixed;right:6px;top:' + CFG.btnTop + ';display:flex;flex-direction:column;gap:6px;z-index:9000}' +
      '#x3b button{width:42px;height:42px;border-radius:12px;border:1px solid #c9a227;background:rgba(40,28,12,.82);color:#ffe08a;font-size:20px;line-height:1;padding:0}' +
      '#x3h{position:fixed;left:50%;top:4px;transform:translateX(-50%);z-index:8999;background:rgba(30,20,8,.72);color:#ffe9b0;border:1px solid #8a6d1b;border-radius:10px;padding:3px 10px;font:12px/1.35 sans-serif;max-width:78vw;text-align:center;pointer-events:none}' +
      '#x3m{position:fixed;left:0;top:0;right:0;bottom:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:9100}' +
      '#x3m .box{background:#2a1d0c;border:2px solid #c9a227;border-radius:14px;color:#f3e3b5;font:13px/1.45 sans-serif;width:min(92vw,520px);max-height:82vh;overflow:auto;padding:12px;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
      '#x3m h3{margin:0 0 6px;font-size:16px;color:#ffe08a}' +
      '#x3m input[type=range]{touch-action:none}' +
      '.x3btn{background:#7a5a14;border:1px solid #e0b93c;color:#fff3c9;border-radius:8px;padding:6px 10px;margin:2px;font-size:13px;touch-action:manipulation}' +
      '.x3btn.g{background:#1e6b3a}.x3btn.r{background:#8b2a22}.x3btn[disabled]{opacity:.4}' +
      '.x3row{display:flex;gap:6px;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(201,162,39,.25);padding:5px 0;flex-wrap:wrap}' +
      '#x3t{position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:9200;display:flex;flex-direction:column;gap:4px;align-items:center;pointer-events:none}' +
      '#x3t div{background:rgba(20,14,6,.9);color:#ffe9b0;border:1px solid #c9a227;border-radius:10px;padding:5px 12px;font:13px sans-serif;max-width:86vw;text-align:center}' +
      '#x3map{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(8,6,3,.8);z-index:9300;touch-action:none}' +
      '#x3map .x3map-wrap{background:#2a1d0c;border:2px solid #c9a227;border-radius:14px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:5px;max-width:96vw;max-height:96vh;font:12px sans-serif;color:#f3e3b5;touch-action:pan-y}' +
      '#x3map .x3map-top{display:flex;align-items:center;gap:8px;width:100%;justify-content:space-between;flex-wrap:wrap}' +
      '#x3map .x3map-top b{color:#ffe08a;font-size:13px}' +
      '#x3map #x3map-info{font-size:11px;color:#d8c08a;flex:1;text-align:center}' +
      '#x3map canvas{border:2px solid #d4a347;border-radius:8px;background:#dcc998;display:block;max-width:92vw}' +
      '#x3map .x3map-legend{font-size:10px;color:#d8c08a;text-align:center;max-width:92vw;line-height:1.35}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    var b = document.createElement('div'); b.id = 'x3b';
    b.innerHTML = '<button data-a="panel" data-p="temur">👑</button><button data-a="map">🗺️</button><button data-a="panel" data-p="cmd">⚔️</button><button data-a="panel" data-p="camp">🏕️</button><button data-a="speed" id="x3sp" style="display:none">⏩</button>';
    var h = document.createElement('div'); h.id = 'x3h';
    var m = document.createElement('div'); m.id = 'x3m'; m.innerHTML = '<div class="box" id="x3box"></div>';
    var t = document.createElement('div'); t.id = 't3'; t.id = 'x3t';
    document.body.appendChild(b); document.body.appendChild(h); document.body.appendChild(m); document.body.appendChild(t);

    [b, m, h].forEach(function (el) {
      ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
      });
    });
    function act(e) {
      var el = e.target.closest ? e.target.closest('[data-a]') : null;
      if (el && !el.disabled) onAct(el.getAttribute('data-a'), el);
    }
    b.addEventListener('click', act); m.addEventListener('click', act);
    m.addEventListener('click', function (e) { if (e.target === m && ST.panel) closeModal(); });
    m.addEventListener('input', function (e) { if (ST.panel === 'setup') updSetup(); });
  }
  function toast(msg, ms) {
    var t = $('x3t'); if (!t) { console.log(msg); return; }
    var d = document.createElement('div'); d.textContent = msg; t.appendChild(d);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, ms || 3500);
  }
  function showModal(html) {
    $('x3box').innerHTML = '<div style="position:sticky;top:-12px;margin:-12px -12px 6px;padding:6px 8px;background:#2a1d0c;display:flex;justify-content:flex-end;z-index:3;border-bottom:1px solid rgba(201,162,39,.35)">' + btn('close', '✕ Yopish') + '</div>' + html;
    $('x3m').style.display = 'flex';
  }
  function closeModal() {
    var was = ST.panel; ST.panel = null; $('x3m').style.display = 'none';
    if (was === 'order' || was === 'setup') ST.orderSnooze = T + 25;
  }
  function btn(a, txt, attrs, cls) { return '<button class="x3btn ' + (cls || '') + '" data-a="' + a + '" ' + (attrs || '') + '>' + txt + '</button>'; }

  /* ---------- BUYRUQ TIZIMI (Amir Temur) ---------- */
  function nextOrder() {
    var left = REALMS.filter(function (r) { return !ST.conquered[r.id]; }).sort(function (a, b) { return a.str - b.str; });
    if (!ST.camps.length) return { type: 'camp', text: "Harbiy lager qur (🏕️ tugmasi)" };
    if (!left.length) return { type: 'done', text: "Barcha yurtlar Sohibqiron bayrog'i ostida!" };
    var R = left[0], need = Math.ceil(R.str * 0.9), tot = totalArmy();
    if (ST.deployed) return { type: 'wait', text: realm(ST.deployed.realm).name + ' tomon yurish davom etmoqda', R: realm(ST.deployed.realm) };
    if (need > capacity() && ST.camps.length < CFG.maxCamps) return { type: 'camp', text: "Yana lager qur: sig'im yetmaydi (" + capacity() + '/' + need + ')', R: R };
    if (tot < need) return { type: 'recruit', text: "Qo'shin to'pla: " + tot + '/' + need, R: R, need: need };
    return { type: 'campaign', text: R.name + 'ga yurish qil (kamida ' + need + ' jangchi)', R: R, need: need };
  }
  function announce() {
    if (ST.deployed || ST.panel || T < (ST.orderSnooze || 0)) return;
    var o = nextOrder();
    var key = o.type + (o.R ? o.R.id : '') + ST.camps.length;
    if (key === ST.lastKey) return;
    ST.lastKey = key;
    if (o.type === 'camp') toast("👑 Temur: Qo'shinsiz saltanat bo'lmas. " + o.text, 6000);
    else if (o.type === 'recruit') toast("👑 Temur: " + o.R.name + " kuchli. " + o.text, 6000);
    else if (o.type === 'done') toast('👑 Temur: ' + o.text, 7000);
    else if (o.type === 'campaign') openPanel('order');
  }

  /* ---------- PANELLAR ---------- */
  function openPanel(p) {
    ST.panel = p; var h = '';
    var armyTxt = '🛡️ Piyoda: <b>' + ST.army.inf + '</b> &nbsp; 🐎 Otliq: <b>' + ST.army.cav + '</b> &nbsp; Sig\'im: ' + totalArmy() + '/' + capacity();
    if (p === 'temur') {
      var o = nextOrder();
      h = '<h3>👑 Sohibqiron Amir Temur</h3><p style="font-style:italic">«' + o.text + '»</p><div>' + armyTxt + '</div><div style="margin-top:6px"><b>Davlatlar:</b></div>';
      REALMS.forEach(function (R) {
        var dn = ST.conquered[R.id];
        h += '<div class="x3row"><div>' + (dn ? '✅ ' : '🏰 ') + '<b>' + R.name + '</b> (' + R.city + ')<br><small>' + (dn ? "bo'ysundirilgan" : 'kuch: ' + strTxt(R)) + '</small></div><div>' +
          btn('goto', '📍', 'data-id="' + R.id + '"') + (dn ? '' : btn('attack', 'Yurish', 'data-id="' + R.id + '"', 'g')) + '</div></div>';
      });
      h += '<div style="text-align:right;margin-top:8px">' + btn('close', 'Yopish') + '</div>';
    } else if (p === 'order') {
      var od = nextOrder(); if (od.type !== 'campaign') return closeModal();
      h = '<h3>👑 Sohibqiron buyrug\'i</h3><p>«Ey sarkarda! <b>' + od.R.name + '</b> yurtiga yurish qilasan. Qo\'shin ol — piyoda va otliqni o\'zing tanla, ' + od.need + ' ta jangchidan kam bo\'lmasin.»</p><div>' + armyTxt + '</div>' +
        '<div style="text-align:right;margin-top:8px">' + btn('attack', 'Qabul qilaman', 'data-id="' + od.R.id + '"', 'g') + btn('close', 'Keyinroq') + '</div>';
    } else if (p === 'cmd') {
      h = '<h3>⚔️ Sarkardalar</h3>';
      CMDS.forEach(function (c) {
        if (c.ruler) return;
        h += '<div class="x3row" style="display:block"><b>' + c.name + '</b> <small>(' + MODE_TXT[c.mode] + ', mahorat ×' + c.skill + ')</small><div>' +
          btn('cmd', 'Ergash', 'data-id="' + c.id + '" data-m="follow"') + btn('cmd', 'Tur', 'data-id="' + c.id + '" data-m="hold"') +
          btn('cmd', "Qo'riqla", 'data-id="' + c.id + '" data-m="guard"') + btn('cmd', 'Lagerga', 'data-id="' + c.id + '" data-m="camp"') + '</div></div>';
      });
      h += '<div style="text-align:right;margin-top:8px">' + btn('close', 'Yopish') + '</div>';
    } else if (p === 'camp') {
      h = '<h3>🏕️ Harbiy lagerlar</h3><div>' + armyTxt + '</div><div>Lagerlar: ' + ST.camps.length + '/' + CFG.maxCamps + ' (har biri +' + CFG.campCap + " sig'im, o'zi ham jangchi yig'adi)</div><div style=\"margin:6px 0\">" +
        btn('build', '🏕️ Shu yerda lager qur', '', 'g') + '</div><div><b>Qo\'shin yig\'ish:</b><br>' +
        btn('rec', "+100 piyoda", 'data-t="inf"', ST.camps.length ? '' : '') + btn('rec', '+50 otliq', 'data-t="cav"') + '</div>' +
        (ST.camps.length ? '' : '<small>Yig\'ish uchun avval lager qurish kerak.</small>') +
        '<div style="text-align:right;margin-top:8px">' + btn('close', 'Yopish') + '</div>';
    } else if (p === 'setup') {
      var R = realm(ST.setup.realm);
      h = '<h3>⚔️ ' + R.name + ' yurishi</h3><div>Dushman: <b>' + R.city + '</b>, kuchi ~' + (Math.round(R.str / 100) * 100) + ' (' + strTxt(R) + ')</div>' +
        '<div style="margin-top:6px">🛡️ Piyoda: <b id="x3vi"></b><input id="x3i" type="range" min="0" max="' + ST.army.inf + '" value="' + ST.army.inf + '" style="width:100%"></div>' +
        '<div>🐎 Otliq: <b id="x3vc"></b><input id="x3c" type="range" min="0" max="' + ST.army.cav + '" value="' + ST.army.cav + '" style="width:100%"></div>' +
        '<div id="x3sum" style="margin:4px 0"></div><div><b>Qo\'mondon:</b></div>' +
        '<label style="display:block"><input type="radio" name="x3ld" value="me" checked> Men (×1.08)</label>';
      CMDS.forEach(function (c) {
        if (c.ruler || c.mode === 'lead') return;
        h += '<label style="display:block"><input type="radio" name="x3ld" value="' + c.id + '"> ' + c.name + ' (×' + c.skill + ')</label>';
      });
      h += '<div style="text-align:right;margin-top:8px">' + btn('launch', 'Yurishni boshlash', '', 'g') + btn('close', 'Bekor') + '</div>';
    }
    showModal(h);
    if (p === 'setup') updSetup();
  }
  function updSetup() {
    var i = +$('x3i').value, c = +$('x3c').value, R = realm(ST.setup.realm), pw = i + c * 1.8, r = pw / R.str;
    // extras9 yuklangan bo'lsa — taktik jangdagi haqiqiy kuch nisbatini ko'rsatamiz
    var tactical = !!(window.__X9 && window.__X9.campaignEstimate);
    if (tactical) r = window.__X9.campaignEstimate(i, c, R);
    $('x3vi').textContent = i; $('x3vc').textContent = c;
    $('x3sum').innerHTML = 'Jami: <b>' + (i + c) + '</b> jangchi — ' + (tactical
      ? (r > 0.8 ? '✅ ustunlik sizda' : r > 0.72 ? '⚠️ kuchlar teng' : "❌ xavfli, yengilish ehtimoli katta")
      : (r > 1.25 ? '✅ ustunlik sizda' : r > 0.9 ? '⚠️ kuchlar teng' : "❌ xavfli, yengilish ehtimoli katta"));
  }

  /* ---------- HARAKATLAR ---------- */
  function onAct(a, el) {
    var id = el.getAttribute('data-id');
    if (a === 'panel') { if (ST.panel === el.getAttribute('data-p')) closeModal(); else openPanel(el.getAttribute('data-p')); }
    else if (a === 'map') openWorldMap();
    else if (a === 'close') closeModal();
    else if (a === 'speed') { ST.fast = !ST.fast; toast(ST.fast ? '⏩ Yurish tezlashtirildi' : '▶️ Oddiy tezlik', 1500); }
    else if (a === 'goto') {
      var R = realm(id); var ok = teleport(R.gx, R.gz);
      closeModal(); toast(ok ? '📍 ' + R.city + ' darvozasi oldidasiz' : "📍 Kamera ko'chirildi (o'yinchi obyekti topilmadi)", 3000);
    }
    else if (a === 'attack') {
      if (ST.deployed) return toast("Qo'shin allaqachon yurishda!", 2500);
      if (ST.army.inf + ST.army.cav < 30) return toast("Qo'shin yetarli emas (kamida 30).", 3000);
      ST.setup = { realm: id }; openPanel('setup');
    }
    else if (a === 'launch') launch();
    else if (a === 'cmd') setMode(cmdById(id), el.getAttribute('data-m'));
    else if (a === 'build') buildCampHere();
    else if (a === 'rec') recruit(el.getAttribute('data-t'));
  }
  function setMode(c, m) {
    if (c.mode === 'lead') return toast(c.name + ' yurishda!', 2000);
    if (m === 'camp' && !ST.camps.length) return toast("Avval lager qurish kerak!", 2500);
    c.mode = m; var p = c.obj.position; c.home = { x: p.x, z: p.z };
    toast('⚔️ ' + c.name + ': ' + QUOTE[m], 2500); openPanel('cmd');
  }
  function addArmy(inf, cav) {
    var room = capacity() - totalArmy(); if (room <= 0) return false;
    var a = Math.min(inf, room); room -= a; var b = Math.min(cav, room);
    ST.army.inf += a; ST.army.cav += b; save(); return true;
  }
  function recruit(t) {
    if (!ST.camps.length) return toast('Avval lager qur!', 2500);
    if (ST.recCool && T < ST.recCool) return;
    ST.recCool = T + 1.5;
    if (!addArmy(t === 'inf' ? 100 : 0, t === 'cav' ? 50 : 0)) toast("Sig'im to'lgan — yana lager qur!", 3000);
    openPanel('camp');
  }

  /* ---------- KATTA XARITA ---------- */
  function makeWorld() {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d');
    g.fillStyle = '#8a7d4a'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 2600; i++) {
      var r = Math.random();
      g.fillStyle = r < 0.5 ? 'rgba(110,130,60,.35)' : r < 0.8 ? 'rgba(150,125,70,.35)' : 'rgba(90,100,50,.3)';
      g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 5, 2 + Math.random() * 5);
    }
    var tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(CFG.worldSize / 40, CFG.worldSize / 40);
    var gr = new THREE.Mesh(new THREE.PlaneGeometry(CFG.worldSize, CFG.worldSize), new THREE.MeshLambertMaterial({ map: tx, emissive: 0x222211 }));
    gr.rotation.x = -Math.PI / 2; gr.position.y = CFG.groundY; root.add(gr);

    for (var m = 0; m < 40; m++) {
      var a = m / 40 * Math.PI * 2 + rnd(-0.05, 0.05), d = rnd(5200, 6400), h = rnd(300, 700), rad = rnd(400, 700);
      var x = Math.cos(a) * d, z = Math.sin(a) * d;
      C(root, 0, rad, h, 0x7f8c8d, x, h / 2, z, 7);
      C(root, 0, rad * 0.35, h * 0.3, 0xf2f4f4, x, h * 0.85, z, 7);
    }
    var N = 1400, tm = new THREE.InstancedMesh(geo('tr', function () { return new THREE.CylinderGeometry(0.4, 0.6, 4, 5); }), mat(0x6b4a2b), N),
      cm = new THREE.InstancedMesh(geo('cr', function () { return new THREE.ConeGeometry(3, 8, 6); }), mat(0x2f6b34), N);
    var mx = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), k = 0, guard = 0;
    while (k < N && guard++ < 20000) {
      var an = Math.random() * 6.283, rr = 150 + Math.random() * 4800, xx = Math.cos(an) * rr, zz = Math.sin(an) * rr;
      var near = false;
      for (var j = 0; j < REALMS.length; j++) { var dx = xx - REALMS[j].x, dz = zz - REALMS[j].z; if (dx * dx + dz * dz < 160 * 160) { near = true; break; } }
      if (near) continue;
      var sc = rnd(0.7, 1.8); s.set(sc, sc, sc);
      p.set(xx, 2 * sc, zz); mx.compose(p, q, s); tm.setMatrixAt(k, mx);
      p.set(xx, 8 * sc, zz); mx.compose(p, q, s); cm.setMatrixAt(k, mx); k++;
    }
    tm.count = cm.count = k; tm.frustumCulled = cm.frustumCulled = false; root.add(tm); root.add(cm);

    if (scene.fog) {
      if (scene.fog.isFog) scene.fog.far = Math.max(scene.fog.far, 2200);
      else if (scene.fog.density) scene.fog.density *= 0.35;
    }
    camera.far = Math.max(camera.far, 9000); camera.updateProjectionMatrix();
  }

  /* ---------- DAVLATLAR ---------- */
  function tower(g, x, z, rc, wc) { C(g, 3.2, 3.6, 15, wc, x, 7.5, z, 10); C(g, 0, 4.4, 5, rc, x, 17.5, z, 10); }
  function house(g, x, z, s, rc) {
    B(g, s, s * 0.7, s * 0.9, 0xc9b48a, x, s * 0.35, z);
    var r = C(g, 0, s * 0.85, s * 0.5, rc, x, s * 0.7 + s * 0.25, z, 4); r.rotation.y = Math.PI / 4;
  }
  function freeze(g) { g.updateMatrixWorld(true); g.traverse(function (o) { o.matrixAutoUpdate = false; }); }

  function buildCity(R) {
    var g = new THREE.Group(); g.position.set(R.x, 0, R.z); g.rotation.y = Math.atan2(-R.x, -R.z);
    var W = 64, WH = 8, Tk = 3, wc = 0xb8a37a, rc = R.col;
    C(g, W * 0.8, W * 0.8, 0.1, 0x9c8c63, 0, 0.05, 0, 24);
    B(g, W, WH, Tk, wc, 0, WH / 2, -W / 2); B(g, Tk, WH, W, wc, -W / 2, WH / 2, 0); B(g, Tk, WH, W, wc, W / 2, WH / 2, 0);
    var gw = (W - 16) / 2;
    B(g, gw, WH, Tk, wc, -(8 + gw / 2), WH / 2, W / 2); B(g, gw, WH, Tk, wc, 8 + gw / 2, WH / 2, W / 2);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { tower(g, s[0] * W / 2, s[1] * W / 2, rc, wc); });
    tower(g, -8, W / 2, rc, wc); tower(g, 8, W / 2, rc, wc);
    for (var i = 0; i < 10; i++) {
      var x = rnd(-24, 24), z = rnd(-24, 18);
      if (Math.abs(x) < 11 && z > -16 && z < 8) continue;
      house(g, x, z, rnd(5, 8), 0x8e5a3a);
    }
    B(g, 14, 12, 14, 0xcdb98a, 0, 6, -4); B(g, 10, 6, 10, 0xcdb98a, 0, 15, -4); C(g, 0, 6.5, 5, rc, 0, 20.5, -4, 4);
    C(g, 0.3, 0.3, 14, 0x4a3a1a, 0, 27, -4, 5);
    R.bannerMat = new THREE.MeshLambertMaterial({ color: R.col, emissive: new THREE.Color(R.col).multiplyScalar(0.3) });
    add(g, geo('bn', function () { return new THREE.BoxGeometry(7, 3.5, 0.3); }), R.bannerMat, 3.8, 31, -4);
    R.label = label(R.city + ' · ' + R.name, '#ffe08a', 5); R.label.position.set(0, 42, -4); g.add(R.label);
    freeze(g); root.add(g);
  }
  function buildVillage(R, name, x, z) {
    var g = new THREE.Group(); g.position.set(x, 0, z);
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; house(g, Math.cos(a) * 14, Math.sin(a) * 14, rnd(4.5, 6.5), 0x9a6a3a); }
    C(g, 1.2, 1.4, 1.2, 0x8d8d8d, 0, 0.6, 0, 8);
    var l = label(name, '#e8d8a8', 3); l.position.set(0, 12, 0); g.add(l);
    freeze(g); root.add(g); R.vills.push({ label: l, name: name });
  }
  function buildRealms() {
    REALMS.forEach(function (R) {
      if (typeof R.lon === 'number' && typeof R.lat === 'number') {
        var w = geoToWorld(R.lon, R.lat);
        R.x = w.x; R.z = w.z;
      } else {
        var a = R.ang * Math.PI / 180;
        R.x = Math.sin(a) * R.dist; R.z = -Math.cos(a) * R.dist;
      }
      var len = Math.hypot(R.x, R.z) || 1;
      R.dist = len;
      R.ang = Math.atan2(R.x, -R.z) * 180 / Math.PI;
      var ux = -R.x / len, uz = -R.z / len;
      R.gx = R.x + ux * 80; R.gz = R.z + uz * 80;
      R.vills = []; buildCity(R);
      for (var i = 0; i < 2; i++) buildVillage(R, R.vill[i], R.x + VOFF[i][0], R.z + VOFF[i][1]);
      if (ST.conquered[R.id]) markConquered(R);
    });
  }
  function markConquered(R) {
    R.bannerMat.color.set(0x27ae60); R.bannerMat.emissive.set(0x0b3d1c);
    R.label.userData.draw(R.city + ' ✔ Temurlilar', '#9dffb0');
    R.vills.forEach(function (v) { v.label.userData.draw(v.name + ' ✔', '#9dffb0'); });
  }

  /* ---------- SARKARDALAR ---------- */
  function spawnCmds() {
    var p0 = pPos(), n = 0;
    CMDS.forEach(function (c, i) {
      c.obj = c.ruler ? person(c.col, c.hat, 1.2, true) : person(c.col, c.hat, 1.1);
      var l = label(c.title + ' ' + c.name, '#ffe08a', 0.9); l.position.set(0, 3.6, 0); c.obj.add(l);
      var x, z;
      if (c.ruler) { x = p0.x + 12; z = p0.z - 16; }
      else { var a = (n++ / 6) * Math.PI * 2; x = p0.x + Math.cos(a) * 12; z = p0.z + Math.sin(a) * 12; }
      c.obj.position.set(x, groundAt(x, z), z); c.home = { x: x, z: z };
      c.mode = c.ruler ? 'hold' : 'follow'; c.slot = i;
      if (c.ruler && !CFG.spawnTemur) return;
      root.add(c.obj);
      if (c.ruler) {
        [-3, 3].forEach(function (dx) { var s = person(0x2e6b3a, 0x9aa0a6, 1); s.position.set(x + dx, c.obj.position.y, z + 2); root.add(s); });
      }
    });
  }
  function updCmd(c, dt) {
    if (c.ruler) { var pp0 = pPos(), dx = pp0.x - c.obj.position.x, dz = pp0.z - c.obj.position.z; if (dx * dx + dz * dz < 900) c.obj.rotation.y = Math.atan2(dx, dz); return; }
    var o = c.obj, pp = pPos(), tx = o.position.x, tz = o.position.z, sp = 6, stop = 1.5, a;
    if (c.mode === 'lead') return;
    if (c.mode === 'follow') {
      a = c.slot * 1.1; tx = pp.x + Math.cos(a) * (5 + c.slot); tz = pp.z + Math.sin(a) * (5 + c.slot);
      var fx = tx - o.position.x, fz = tz - o.position.z;
      if (fx * fx + fz * fz > 120 * 120) { o.position.x = tx; o.position.z = tz; }
    } else if (c.mode === 'hold') { tx = c.home.x; tz = c.home.z; }
    else if (c.mode === 'guard') { a = T * 0.3 + c.slot; tx = c.home.x + Math.cos(a) * 12; tz = c.home.z + Math.sin(a) * 12; sp = 3.5; stop = 0.5; }
    else if (c.mode === 'camp') {
      var cp = nearestCamp(o.position.x, o.position.z);
      if (!cp) c.mode = 'follow'; else { a = c.slot * 0.9; tx = cp.x + Math.cos(a) * 7; tz = cp.z + Math.sin(a) * 7; }
    }
    var d = Math.hypot(tx - o.position.x, tz - o.position.z); if (d > 25) sp *= 1.8;
    animLegs(o, stepTo(o, tx, tz, sp, dt, stop), T);
  }
  function nearestCamp(x, z) {
    var best = null, bd = 1e12;
    CAMPS.forEach(function (c) { var d = (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z); if (d < bd) { bd = d; best = c; } });
    return best;
  }

  /* ---------- LAGERLAR ---------- */
  function buildCamp(x, z, grow) {
    var g = new THREE.Group(); g.position.set(x, groundAt(x, z), z);
    for (var i = 0; i < 30; i++) {
      var a = i / 30 * Math.PI * 2; if (Math.abs(a - Math.PI / 2) < 0.28) continue;
      C(g, 0.3, 0.4, 3.4, 0x6b4a2b, Math.cos(a) * 22, 1.7, Math.sin(a) * 22, 5);
      C(g, 0, 0.35, 0.9, 0x6b4a2b, Math.cos(a) * 22, 3.8, Math.sin(a) * 22, 5);
    }
    for (var k = 0; k < 7; k++) {
      var b = k / 7 * Math.PI * 2 + 0.3;
      C(g, 0, 3.6, 4, k % 2 ? 0xd9c9a0 : 0xb5453a, Math.cos(b) * 12, 2, Math.sin(b) * 12, 6);
    }
    C(g, 0, 5, 6, 0x1e8449, 0, 3, -6, 8);
    C(g, 0.3, 0.3, 0.1, 0x3b2a18, 0, 0.1, 3, 5);
    var fire = C(g, 0, 0.9, 1.6, 0xff7a1a, 0, 0.9, 3, 6);
    C(g, 0.25, 0.25, 12, 0x4a3a1a, 6, 6, -6, 5);
    add(g, geo('cb', function () { return new THREE.BoxGeometry(4, 2.2, 0.2); }), mat(0x1e8449), 8, 10.5, -6);
    [-4, 4].forEach(function (px) { var s = person(0x2e6b3a, 0x9aa0a6, 1); s.position.set(px, 0, 24.5); g.add(s); });
    var l = label('Harbiy lager', '#ffe08a', 2.5); l.position.set(0, 10, 0); g.add(l);
    if (grow) g.scale.setScalar(0.01);
    root.add(g);
    CAMPS.push({ x: x, z: z, g: g, fire: fire, grow: grow ? 0 : 1 });
  }
  function buildCampHere() {
    if (ST.camps.length >= CFG.maxCamps) return toast('Lagerlar soni chegarada (' + CFG.maxCamps + ')', 3000);
    var p = pPos(); camera.getWorldDirection(_d); _d.y = 0; _d.normalize();
    var x = p.x + _d.x * 32, z = p.z + _d.z * 32, i;
    for (i = 0; i < CAMPS.length; i++) if (Math.hypot(CAMPS[i].x - x, CAMPS[i].z - z) < 55) return toast('Boshqa lager juda yaqin!', 3000);
    for (i = 0; i < REALMS.length; i++) if (Math.hypot(REALMS[i].x - x, REALMS[i].z - z) < 120) return toast("Qal'a yonida lager qurib bo'lmaydi!", 3000);
    ST.camps.push({ x: x, z: z }); buildCamp(x, z, true); save(); lastKeyReset();
    toast("🏕️ Lager qurildi! Sig'im: " + capacity(), 3500); openPanel('camp');
  }
  function lastKeyReset() { ST.lastKey = ''; }

  /* ---------- YURISH ---------- */
  function launch() {
    var inf = +$('x3i').value, cav = +$('x3c').value;
    if (inf + cav < 30) return toast('Kamida 30 jangchi tanlang!', 2500);
    var ld = 'me', rs = document.getElementsByName('x3ld'); for (var i = 0; i < rs.length; i++) if (rs[i].checked) ld = rs[i].value;
    var R = realm(ST.setup.realm), pp = pPos(), cp = nearestCamp(pp.x, pp.z);
    var sx = cp ? cp.x : pp.x, sz = cp ? cp.z : pp.z;
    ST.army.inf -= inf; ST.army.cav -= cav;
    var col = makeColumn(inf, cav); col.position.set(sx, groundAt(sx, sz), sz); root.add(col);
    var dx = R.gx - sx, dz = R.gz - sz; col.rotation.y = Math.atan2(dx, dz);
    ST.deployed = { inf: inf, cav: cav, realm: R.id, leader: ld, col: col, phase: 'out', sx: sx, sz: sz, t: 0 };
    if (ld !== 'me') { var c = cmdById(ld); c.mode = 'lead'; }
    save(); closeModal(); $('x3sp').style.display = 'block';
    toast('⚔️ ' + (inf + cav) + " jangchi " + R.name + ' tomon yo\'lga chiqdi!', 4000);
  }
  function makeColumn(inf, cav) {
    var g = new THREE.Group(), tot = inf + cav, n = Math.min(36, Math.max(2, Math.ceil(tot / 20)));
    var cn = Math.round(n * cav / tot), i, f;
    for (i = 0; i < n; i++) {
      f = i < cn ? rider(0x2e6b3a, 0x9aa0a6) : person(0x2e6b3a, 0x9aa0a6, 1);
      f.position.set((i % 6 - 2.5) * 3.2, 0, -Math.floor(i / 6) * 4); g.add(f);
    }
    C(g, 0.2, 0.2, 9, 0x4a3a1a, 0, 4.5, 6, 5);
    add(g, geo('cb', function () { return new THREE.BoxGeometry(4, 2.2, 0.2); }), mat(0x1e8449), 2, 8, 6);
    return g;
  }
  function updCampaign(dt) {
    if (typeof GameState !== 'undefined' && GameState.sceneMode === 'worldmap') return;
    var d = ST.deployed; if (!d) return;
    var R = realm(d.realm), col = d.col, k = ST.fast ? 4 : 1, i;
    if (d.phase === 'out' || d.phase === 'back') {
      var tx = d.phase === 'out' ? R.gx : d.sx, tz = d.phase === 'out' ? R.gz : d.sz;
      var dx = tx - col.position.x, dz = tz - col.position.z, dist = Math.hypot(dx, dz), step = CFG.marchSpeed * k * dt;
      col.rotation.y = Math.atan2(dx, dz);
      if (dist <= step + 0.5) {
        if (d.phase === 'out') { d.phase = 'battle'; d.t = 0; toast("⚔️ Jang boshlandi: " + R.city + '!', 3000); }
        else finishReturn();
      } else { col.position.x += dx / dist * step; col.position.z += dz / dist * step; }
      for (i = 0; i < col.children.length; i++) animLegs(col.children[i], true, T);
    } else if (d.phase === 'battle') {
      d.t += dt * k;
      for (i = 0; i < col.children.length; i++) { var c = col.children[i]; c.position.x += Math.sin(T * 9 + i) * 0.05; c.position.z += Math.sin(T * 7 + i * 2) * 0.05; animLegs(c, true, T * 1.5); }
      if (d.t >= 7) {
        // extras9 mavjud bo'lsa — jang avtomatik hisoblanmaydi, taktik maydonda boshlanadi
        if (window.__X9 && window.__X9.requestCampaignBattle && window.__X9.requestCampaignBattle(d, R)) d.phase = 'x9wait';
        else resolveBattle(d, R);
      }
    }
    if (d.leader !== 'me') {
      var L = cmdById(d.leader).obj; L.position.x = col.position.x + Math.sin(col.rotation.y) * 6; L.position.z = col.position.z + Math.cos(col.rotation.y) * 6; L.rotation.y = col.rotation.y;
    }
  }
  var x9Pending = null; // extras9 taktik jangidan kelgan natijani kutish
  function resolveBattle(d, R) {
    var win, ratio, lf, si, sc, loot = 0;
    var xr = (x9Pending && x9Pending.d === d) ? x9Pending : null;
    x9Pending = null;
    if (xr) {
      win = !!xr.win;
      si = clamp(Math.round(xr.si || 0), 0, d.inf);
      sc = clamp(Math.round(xr.sc || 0), 0, d.cav);
    } else {
      var skill = d.leader === 'me' ? 1.08 : cmdById(d.leader).skill;
      var A = (d.inf + d.cav * 1.8) * skill * rnd(0.88, 1.14), D = R.str * rnd(0.9, 1.2);
      win = A > D; ratio = D / A;
      lf = win ? clamp(ratio * 0.55, 0.05, 0.6) : clamp(rnd(0.75, 0.95), 0.75, 0.98);
      si = Math.round(d.inf * (1 - lf)); sc = Math.round(d.cav * (1 - lf * 0.9));
    }
    var lostI = d.inf - si, lostC = d.cav - sc;
    if (win) { ST.conquered[R.id] = true; markConquered(R); loot = Math.round(R.str * 0.12); si += Math.round(loot * 0.8); sc += Math.round(loot * 0.2); }
    d.surv = { inf: si, cav: sc }; d.win = win; d.phase = 'back';
    root.remove(d.col); d.col = null;
    var back = (si + sc) > 0;
    if (back) { d.col = makeColumn(Math.max(si, 1), sc); d.col.position.set(R.gx, 0, R.gz); root.add(d.col); }
    else finishReturn();
    lastKeyReset(); save();
    showModal('<h3>' + (win ? '🏆 G\'alaba!' : '💀 Mag\'lubiyat') + '</h3><p>' + R.city + ' (' + R.name + '): ' + (win ? "qal'a Sohibqiron bayrog'i ostida." : "qo'shin tor-mor bo'ldi.") + '</p><div>🛡️ Piyoda yo\'qotish: <b>' + lostI + '</b><br>🐎 Otliq yo\'qotish: <b>' + lostC + '</b>' +
      (win ? '<br>🎖️ Yangi jangchilar qo\'shildi: <b>+' + loot + '</b>' : '') + '</div><div style="text-align:right;margin-top:8px">' + btn('close', 'Yopish') + '</div>');
    ST.panel = 'result';
  }
  // extras9 taktik jangi tugagach natijani shu yerga topshiradi
  function finishCampaign(win, inf, cav) {
    var d = ST.deployed; if (!d) return false;
    var R = realm(d.realm); if (!R) return false;
    x9Pending = { d: d, win: !!win, si: inf, sc: cav };
    resolveBattle(d, R);
    return true;
  }
  function finishReturn() {
    var d = ST.deployed; if (!d) return;
    if (d.col) { root.remove(d.col); d.col = null; }
    ST.army.inf += d.surv ? d.surv.inf : 0; ST.army.cav += d.surv ? d.surv.cav : 0;
    if (d.leader !== 'me') { var c = cmdById(d.leader); c.mode = 'follow'; }
    ST.deployed = null; $('x3sp').style.display = 'none'; ST.fast = false; save(); lastKeyReset();
    toast('🛡️ Qo\'shin lagerga qaytdi: ' + ST.army.inf + ' piyoda, ' + ST.army.cav + ' otliq', 4000);
  }

  /* ---------- HUD ---------- */
  var ARR = ['⬆️', '↗️', '➡️', '↘️', '⬇️', '↙️', '⬅️', '↖️'];
  function updHud() {
    var o = nextOrder(), pp = pPos(), s = '👑 ' + o.text;
    if (o.R && o.type !== 'done') {
      var dx = o.R.x - pp.x, dz = o.R.z - pp.z; camera.getWorldDirection(_d);
      var rel = Math.atan2(dx, -dz) - Math.atan2(_d.x, -_d.z); rel = ((rel + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      s += ' ' + ARR[(Math.round(rel / (Math.PI / 4)) + 8) % 8] + ' ' + Math.round(Math.hypot(dx, dz)) + ' m';
    }
    s += '<br>🛡️ ' + ST.army.inf + ' &nbsp;🐎 ' + ST.army.cav + ' &nbsp;🏕️ ' + ST.camps.length + ' &nbsp;(' + totalArmy() + '/' + capacity() + ')';
    var d = ST.deployed; if (d) s += '<br>⚔️ ' + (d.phase === 'x9wait' ? 'Taktik jang ketmoqda' : d.phase === 'out' ? "Yurish davom etmoqda" : d.phase === 'battle' ? 'Jang boshlanmoqda: ' + Math.min(100, Math.round(d.t / 7 * 100)) + '%' : 'Qaytmoqda');
    $('x3h').innerHTML = s;
  }

  /* ---------- DUNYO XARITASI (Temuriylar davri, XIV–XV asrlar) ---------- */
  var MAPR = 4400, mapEl = null, mapCv = null, mapTimer = null, mapBase = null;
  var MAPLOG = 900, mapFull = null, mapLayer = 'political', mapZoom = 1, mapPanX = 0, mapPanY = 0;
  var mapFilter = 'all', mapSearch = '', mapSelId = '', mapPointers = {}, mapDrag = null, mapPinch = null;
  var MAP_RULERS = {
    temur: 'Amir Temur', xorazm: 'Sulaymon Sufi', moguliston: "Xizr Xoja", eron: 'Mirzo Iskandar',
    oltinorda: "To'xtamish", gruziya: 'Giorgi VII', hindiston: 'Sulton Mahmud', misr: 'Sulton Barquq', usmonli: 'Boyazid I'
  };
  var MAP_GROUPS = {
    temur: 'asia', xorazm: 'asia', moguliston: 'asia', oltinorda: 'asia', eron: 'asia', hindiston: 'asia',
    gruziya: 'europe', usmonli: 'europe', misr: 'africa'
  };
  function mapXY(x, z, W) {
    var pad = 22, half = W / 2 - pad, k = half / MAPR;
    return { x: W / 2 + clamp(x * k, -half, half), y: W / 2 + clamp(z * k, -half, half) };
  }
  function worldPosForMap() {
    var pp = pPos();
    if (window.__X10 && window.__X10.isMap && window.__X10.isMap() && window.__X10.MS) {
      return { x: pp.x / window.__X10.MS, z: pp.z / window.__X10.MS };
    }
    return pp;
  }
  function mapGeo(lon, lat, W) { var w = geoToWorld(lon, lat); return mapXY(w.x, w.z, W); }
  function hexCol(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function rgbaCol(n, a) { return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function roundRectPath(g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function fillGeoPoly(g, pts, W) {
    g.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = mapGeo(pts[i][0], pts[i][1], W);
      if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
    }
    g.closePath();
  }
  function strokeGeoLine(g, pts, W) {
    g.beginPath();
    for (var i = 0; i < pts.length; i++) {
      var p = mapGeo(pts[i][0], pts[i][1], W);
      if (i === 0) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y);
    }
  }
  function pillLayout(g, cx, cy, text, fs, bold, W) {
    g.font = (bold ? 'bold ' : '') + fs + 'px sans-serif';
    var tw = g.measureText(text).width, w = tw + fs * 1.25, h = fs + 7;
    var x = clamp(cx - w / 2, 10, W - w - 10), y = clamp(cy - h / 2, 10, W - h - 10);
    return { x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2, text: text, fs: fs, bold: bold };
  }
  function paintPill(g, b, bg, border, color) {
    roundRectPath(g, b.x, b.y, b.w, b.h, 4);
    g.fillStyle = bg; g.fill();
    g.strokeStyle = border; g.lineWidth = 1.4; g.stroke();
    g.font = (b.bold ? 'bold ' : '') + b.fs + 'px sans-serif';
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(b.text, b.cx, b.cy + 0.5);
  }

  var MAP_SEAS = [
    [[29, 36.8], [31, 37.2], [34, 36.8], [36.2, 36.2], [35.8, 34], [34.5, 32], [32, 31.2], [29.5, 31.5], [29, 33]],
    [[29, 41.2], [32, 42.2], [36, 42], [40, 41.5], [41.5, 42.5], [41, 44.5], [38, 45.5], [34, 46], [31, 45.8], [29, 44.5]],
    [[47.2, 47.2], [49.5, 47.3], [52, 46.6], [53.4, 44.5], [53.2, 41], [52, 38.2], [50.5, 36.8], [49, 37.8], [48.3, 40.5], [47.2, 43.2], [46.8, 45.5]],
    [[58.2, 46.4], [60, 46.8], [61.8, 46.3], [61.8, 44.8], [60.5, 43.6], [58.8, 44.2]],
    [[47.5, 30.5], [50, 29.5], [53, 27.5], [56.5, 26.5], [57, 25.5], [54.5, 25.8], [51.5, 27.8], [48.5, 29.6]],
    [[32.5, 30], [34.5, 28], [37, 24], [40, 19], [43, 12.8], [43.6, 12.2], [42, 13.5], [39.5, 18], [36.5, 23], [33.5, 28], [31.5, 30]],
    [[43.5, 11.5], [45, 12.8], [50, 14.5], [54, 17.5], [57.5, 22], [60.5, 24], [64, 24.8], [67.5, 24], [70.5, 21.5], [73.5, 16.5], [76.5, 10.2], [72, 10.2], [60, 10.2], [52, 10.2], [51, 11], [48, 11.8], [45, 11.5]],
    [[79.5, 10.2], [96, 10.2], [97, 15], [96, 19], [93.5, 21.5], [90.5, 22], [88, 20.5], [85, 19], [82, 16], [80, 13]]
  ];
  var MAP_RIVERS = [
    [[72.8, 37.6], [71, 37.6], [69.5, 37.3], [67.5, 37.2], [65.5, 37.8], [63.5, 39.2], [62, 40.8], [60.8, 42.2], [59.8, 43.8], [59.4, 44.4]],
    [[72.5, 40.8], [70.5, 40.4], [68.5, 40.2], [66, 40.9], [64, 42], [62.2, 43.5], [61, 45], [60.5, 45.8]],
    [[40, 58], [43, 54], [45.5, 50.5], [47, 47.5], [47.8, 46.3]],
    [[40, 38.5], [42, 36.5], [44, 34], [46, 31.5], [48, 30.2]],
    [[74, 36], [72.5, 33.5], [71, 30.5], [69.5, 28], [68, 25.5], [67.3, 24.2]],
    [[78.5, 30.5], [80.5, 28], [83, 25.8], [86, 24.5], [88.5, 23]],
    [[31, 31.2], [31.5, 27], [32.5, 22], [33.5, 17], [33, 12]]
  ];
  var MAP_RIVER_LABELS = [
    { t: 'Amudaryo', lon: 62, lat: 43.2, rot: -0.45 },
    { t: 'Volga', lon: 43.2, lat: 52.2, rot: -0.7 },
    { t: 'Ind', lon: 70.2, lat: 29.6, rot: -1.0 },
    { t: 'Ganga', lon: 86, lat: 24.5, rot: -0.35 },
    { t: 'Nil', lon: 31.8, lat: 24.5, rot: -1.35 }
  ];
  var MAP_MOUNTAINS = [
    [[45, 37], [47, 35], [49, 32.5], [51, 30], [53, 28]],
    [[39, 43.5], [42, 43.2], [45, 42.5], [48, 41.8]],
    [[48, 36.2], [50.5, 36.5], [53, 36.6], [55.5, 36.8]],
    [[55, 38], [57, 37.8], [59, 37.2], [61, 36.5]],
    [[64, 35], [66, 35.5], [68, 35.8], [70, 36.5]],
    [[70, 39], [72, 39.5], [74, 40.5], [76, 41.5], [78, 42], [80, 42.5], [84, 42.2], [88, 42.6], [92, 43.2]],
    [[73, 34], [76, 32.5], [79, 30.5], [82, 29.5], [85, 28.5], [88, 28]],
    [[57, 54], [58.5, 57], [59.5, 60], [60, 63]],
    [[66, 35], [68, 36], [70, 36.8], [72, 37.4]],
    [[37, 38.5], [39.5, 39], [42, 39.2], [44, 39]]
  ];
  var MAP_DESERTS = [
    [59.5, 39.2, 2.6, 1.8], [63.5, 42.2, 2.4, 1.5], [54.5, 33.5, 2.8, 1.7], [58, 31.5, 1.5, 1.3],
    [48.5, 20.5, 4, 2], [71, 26, 1.8, 2], [97, 43, 5, 2], [80, 38, 2.2, 1.1]
  ];
  var MAP_FORESTS = [
    [43, 55, 5, 3], [34, 52, 4, 3], [58, 57, 5, 3], [72, 57, 5, 3], [88, 51, 5, 2.4],
    [41, 45, 2.8, 1.8], [80, 21, 4, 2], [87, 19, 3, 1.8], [75, 13, 3, 1.8], [92, 25, 5, 1.6], [68, 45.5, 3, 1.8]
  ];
  var MAP_REGIONS = [
    { t: 'MOVAROUNNAHR', lon: 72.5, lat: 42.2, sz: 10.5 },
    { t: 'XUROSON', lon: 59.5, lat: 34.8, sz: 9.5 },
    { t: 'ERON', lon: 57.5, lat: 33.2, sz: 10.5 },
    { t: 'DASHTI QIPCHOQ', lon: 56, lat: 51, sz: 10.5 },
    { t: "MO'G'ULISTON", lon: 85, lat: 49, sz: 9.5 },
    { t: 'HINDISTON', lon: 80.5, lat: 22.5, sz: 10.5 },
    { t: 'ARABISTON', lon: 45.5, lat: 23.5, sz: 9.5 },
    { t: 'TIBET', lon: 88, lat: 33.5, sz: 9.5 },
    { t: 'RUS YURTLARI', lon: 42, lat: 55, sz: 9.5 }
  ];
  var MAP_SEALABELS = [
    { t: 'KASPIY DENGIZI', lon: 50.2, lat: 45.4, rot: 0 },
    { t: 'OROL DENGIZI', lon: 60.2, lat: 45.3, rot: 0 },
    { t: 'QORA DENGIZ', lon: 34.5, lat: 43.6, rot: 0 },
    { t: "O'RTA DENGIZ", lon: 32.5, lat: 35.2, rot: 0 },
    { t: "FORS QO'LTIG'I", lon: 52.5, lat: 27.5, rot: 0.5 },
    { t: 'QIZIL DENGIZ', lon: 37.5, lat: 21, rot: 1.1 },
    { t: 'ARAB DENGIZI', lon: 63, lat: 17, rot: 0 },
    { t: "BENGAL QO'LTIG'I", lon: 88, lat: 15.5, rot: 0 },
    { t: 'HIND OKEANI', lon: 62, lat: 11.8, rot: 0 }
  ];

  function ensureMapUI() {
    if (mapEl) return;
    var st = document.createElement('style'); st.id = 'x3map-style';
    st.textContent =
      '#x3map{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 45%,#0d2a24,#040a09 78%);z-index:9300;touch-action:none;padding:4px}' +
      '#x3map .x3map-shell{width:min(99vw,1280px);height:min(97vh,740px);background:linear-gradient(180deg,#0d221d,#07130f);border:2px solid #c9a227;border-radius:14px;box-shadow:0 12px 44px rgba(0,0,0,.85),inset 0 0 26px rgba(201,162,39,.09);display:flex;flex-direction:column;overflow:hidden;color:#f3e3b5;font:12px sans-serif}' +
      '#x3map .x3map-bar{display:flex;align-items:center;gap:6px;justify-content:space-between;padding:4px 8px;background:linear-gradient(180deg,#1c2b18,#0f1c13);border-bottom:1px solid rgba(201,162,39,.55);flex:0 0 auto}' +
      '#x3map .x3map-title{font-weight:800;color:#ffe08a;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#x3map .x3map-tools{display:flex;align-items:center;gap:4px;flex:0 0 auto}' +
      '#x3map .x3map-tools button{min-width:27px;height:27px;border-radius:6px;border:1px solid #b9932e;background:linear-gradient(180deg,#4b3a16,#251b09);color:#ffe08a;font:700 13px/1 sans-serif;cursor:pointer;padding:0 6px;touch-action:manipulation}' +
      '#x3map .x3map-tools button:active{transform:scale(.94)}' +
      '#x3map #x3map-speed{background:linear-gradient(180deg,#6e531d,#3b2b0d);color:#ffe9a6;font-size:11px}' +
      '#x3map #x3map-center{background:linear-gradient(180deg,#8a681d,#4d380d);font-size:10.5px;color:#fff3c2}' +
      '#x3map .x3map-body{display:flex;flex:1 1 auto;min-height:0}' +
      '#x3map .x3map-side{width:186px;flex:0 0 auto;display:flex;flex-direction:column;gap:5px;padding:6px;background:linear-gradient(180deg,rgba(10,24,17,.96),rgba(7,16,12,.98));border-right:1px solid rgba(201,162,39,.4);min-height:0}' +
      '#x3map #x3map-search{width:100%;background:#0a1711;border:1px solid rgba(201,162,39,.55);border-radius:6px;color:#f3e3b5;padding:4px 6px;font:11px sans-serif;outline:none}' +
      '#x3map #x3map-search::placeholder{color:#9d946e}' +
      '#x3map .x3map-filters{display:flex;flex-wrap:wrap;gap:3px}' +
      '#x3map .x3map-filters button{flex:1 1 auto;border:1px solid rgba(201,162,39,.4);background:#122019;color:#c9bd8e;border-radius:5px;padding:2px 4px;font:700 9px sans-serif;cursor:pointer;touch-action:manipulation}' +
      '#x3map .x3map-filters button.on{background:linear-gradient(180deg,#a77a22,#68480f);color:#fff6d4;border-color:#ffe08a}' +
      '#x3map #x3map-list{flex:1 1 auto;overflow-y:auto;display:flex;flex-direction:column;gap:3px;padding-right:2px;touch-action:pan-y;-webkit-overflow-scrolling:touch}' +
      '#x3map .x3map-item{display:flex;gap:6px;align-items:flex-start;padding:4px 5px;border-radius:6px;border:1px solid rgba(201,162,39,.16);background:rgba(17,34,25,.74);cursor:pointer;text-align:left;color:#f3e3b5;touch-action:manipulation}' +
      '#x3map .x3map-item.on{border-color:#ffe08a;background:rgba(58,47,18,.78);box-shadow:0 0 8px rgba(255,213,115,.25)}' +
      '#x3map .x3map-item i{width:9px;height:9px;border-radius:50%;margin-top:3px;flex:0 0 auto;border:1px solid rgba(255,255,255,.45);box-shadow:0 0 4px rgba(0,0,0,.5)}' +
      '#x3map .x3map-item b{display:block;font-size:10.5px;color:#ffe9ad;line-height:1.25}' +
      '#x3map .x3map-item span{display:block;font-size:9px;color:#b8ae86;line-height:1.25}' +
      '#x3map .x3map-view{position:relative;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden;background:#204a5c;cursor:grab}' +
      '#x3map .x3map-view.drag{cursor:grabbing}' +
      '#x3map #x3map-cv{position:absolute;inset:0;width:100%;height:100%;display:block}' +
      '#x3map .x3map-badge{position:absolute;left:8px;bottom:8px;background:rgba(8,18,13,.86);border:1.5px solid #c9a227;border-radius:7px;color:#ffe08a;font:800 12px/1 sans-serif;padding:6px 10px;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.55);touch-action:manipulation}' +
      '#x3map .x3map-badge small{display:block;font:600 8px sans-serif;color:#b9ab7e;margin-top:2px}' +
      '#x3map #x3map-walk{position:absolute;right:8px;bottom:8px;background:linear-gradient(180deg,#1f7a43,#0f4528);border:1.5px solid #7ddc9a;border-radius:8px;color:#f2ffe9;font:800 11px/1 sans-serif;padding:7px 10px;cursor:pointer;box-shadow:0 3px 12px rgba(0,0,0,.55);touch-action:manipulation}' +
      '#x3map #x3map-walk:active{transform:scale(.96)}' +
      '#x3map .x3map-hint{position:absolute;right:8px;top:6px;background:rgba(8,18,13,.72);border:1px solid rgba(201,162,39,.3);border-radius:5px;color:#cfc49b;font:9px sans-serif;padding:3px 6px;pointer-events:none}' +
      '#x3map #x3map-info{font-size:9.5px;color:#bdb18a;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;text-align:center}' +
      '@media (max-width:620px){#x3map .x3map-side{width:142px;padding:4px;gap:3px}#x3map .x3map-title{font-size:11px}#x3map .x3map-item b{font-size:9.5px}#x3map .x3map-hint{display:none}}';
    document.head.appendChild(st);

    mapEl = document.createElement('div'); mapEl.id = 'x3map';
    mapEl.innerHTML =
      '<div class="x3map-shell">' +
        '<div class="x3map-bar">' +
          '<div class="x3map-title">🗺️ 1300-yil Siyosiy Chegara Xaritasi</div>' +
          '<span id="x3map-info"></span>' +
          '<div class="x3map-tools">' +
            '<button id="x3map-speed" title="Vaqt tezligi">⏩ 4x</button>' +
            '<button id="x3map-zoomin" title="Kattalashtirish">+</button>' +
            '<button id="x3map-zoomout" title="Kichraytirish">−</button>' +
            '<button id="x3map-center" title="Siz turgan joy">◎ Siz</button>' +
            '<button id="x3map-close" title="Yopish">✕</button>' +
          '</div>' +
        '</div>' +
        '<div class="x3map-body">' +
          '<aside class="x3map-side">' +
            '<input id="x3map-search" type="text" placeholder="🔍 Davlat / hukmdor..." autocomplete="off">' +
            '<div class="x3map-filters">' +
              '<button data-f="all" class="on">Barchasi</button>' +
              '<button data-f="asia">Osiyo</button>' +
              '<button data-f="europe">Yevropa</button>' +
              '<button data-f="africa">Afrika</button>' +
            '</div>' +
            '<div id="x3map-list"></div>' +
          '</aside>' +
          '<div class="x3map-view" id="x3map-view">' +
            '<canvas id="x3map-cv"></canvas>' +
            '<button class="x3map-badge" id="x3map-mode">Siyosiy xarita<small>Tabiiy xaritaga o‘tish</small></button>' +
            '<button id="x3map-walk">🐎 Xaritada yurish</button>' +
            '<div class="x3map-hint">Sudrang — siljiting · Bosish — yo‘lga chiqish</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(mapEl);
    mapCv = mapEl.querySelector('#x3map-cv');
    var viewEl = mapEl.querySelector('#x3map-view');

    mapEl.querySelector('#x3map-close').addEventListener('click', closeWorldMap);
    mapEl.addEventListener('click', function (e) { if (e.target === mapEl) closeWorldMap(); });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click', 'wheel'].forEach(function (ev) {
      mapEl.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
    mapEl.querySelector('#x3map-zoomin').addEventListener('click', function () { setMapZoom(mapZoom * 1.28); });
    mapEl.querySelector('#x3map-zoomout').addEventListener('click', function () { setMapZoom(mapZoom / 1.28); });
    mapEl.querySelector('#x3map-center').addEventListener('click', function () {
      var pp = worldPosForMap(), p = mapXY(pp.x, pp.z, MAPLOG);
      mapZoom = 1.55; centerMapAt(p.x, p.y); drawWorldMap();
    });
    mapEl.querySelector('#x3map-speed').addEventListener('click', function () {
      ST.fast = !ST.fast;
      mapEl.querySelector('#x3map-speed').textContent = ST.fast ? '⏩ 4x' : '▶ 1x';
      toast(ST.fast ? '⏩ Vaqt 4x tezlashtirildi' : '▶ Oddiy vaqt tezligi', 1400);
    });
    mapEl.querySelector('#x3map-mode').addEventListener('click', function () {
      mapLayer = mapLayer === 'political' ? 'terrain' : 'political';
      renderMapSide(); drawWorldMap();
    });
    mapEl.querySelector('#x3map-walk').addEventListener('click', function () {
      if (window.__X10 && window.__X10.enter) {
        var ok = window.__X10.enter();
        if (ok !== false) closeWorldMap();
      }
      else toast("Xaritada yurish moduli yuklanmadi", 2000);
    });
    mapEl.querySelector('#x3map-search').addEventListener('input', function (e) {
      mapSearch = (e.target.value || '').toLowerCase(); renderMapSide();
    });
    mapEl.querySelectorAll('.x3map-filters button').forEach(function (b) {
      b.addEventListener('click', function () {
        mapFilter = b.getAttribute('data-f');
        mapEl.querySelectorAll('.x3map-filters button').forEach(function (x) { x.classList.toggle('on', x === b); });
        renderMapSide();
      });
    });
    var listEl = mapEl.querySelector('#x3map-list');
    listEl.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('.x3map-item') : null;
      if (!it) return;
      var id = it.getAttribute('data-id');
      mapSelId = id;
      var R = id === 'temur' ? { x: 0, z: 0 } : realm(id);
      if (R) {
        var p = mapXY(R.x, R.z, MAPLOG);
        mapZoom = Math.max(1.5, mapZoom); centerMapAt(p.x, p.y);
        frameMap();
      }
      renderMapSide(); drawWorldMap();
    });

    // Sichqoncha/barmoq bilan surish, ikki barmoq bilan kattalashtirish
    mapCv.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      try { mapCv.setPointerCapture(e.pointerId); } catch (er) {}
      mapPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(mapPointers);
      if (ids.length === 1) {
        mapDrag = { x: e.clientX, y: e.clientY, px: mapPanX, py: mapPanY, moved: false };
      } else if (ids.length === 2) {
        var a = mapPointers[ids[0]], b = mapPointers[ids[1]];
        mapPinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: mapZoom };
        mapDrag = null;
      }
      viewEl.classList.add('drag');
    });
    mapCv.addEventListener('pointermove', function (e) {
      if (!mapPointers[e.pointerId]) return;
      mapPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(mapPointers);
      if (ids.length === 2 && mapPinch) {
        var a = mapPointers[ids[0]], b = mapPointers[ids[1]];
        var nd = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        mapZoom = clamp(mapPinch.z * nd / mapPinch.d, 1, 3.4);
        frameMap();
      } else if (mapDrag) {
        var dx = e.clientX - mapDrag.x, dy = e.clientY - mapDrag.y;
        if (Math.hypot(dx, dy) > 5) mapDrag.moved = true;
        mapPanX = mapDrag.px + dx; mapPanY = mapDrag.py + dy;
        clampMapPan(); drawWorldMap();
      }
    });
    function endPtr(e) {
      if (!mapPointers[e.pointerId]) return;
      var wasDrag = mapDrag && Object.keys(mapPointers).length === 1;
      delete mapPointers[e.pointerId];
      if (Object.keys(mapPointers).length < 2) mapPinch = null;
      if (Object.keys(mapPointers).length === 0) {
        if (wasDrag && !mapDrag.moved) mapTap(e.clientX, e.clientY);
        mapDrag = null; viewEl.classList.remove('drag');
      }
    }
    mapCv.addEventListener('pointerup', endPtr);
    mapCv.addEventListener('pointercancel', endPtr);
    mapCv.addEventListener('wheel', function (e) {
      e.preventDefault();
      setMapZoom(mapZoom * (e.deltaY < 0 ? 1.12 : 0.89));
    }, { passive: false });
  }

  function setMapZoom(nz) {
    mapZoom = clamp(nz, 1, 3.4);
    clampMapPan(); frameMap();
  }
  function mapDisp() {
    var vw = mapCv.clientWidth || 600, vh = mapCv.clientHeight || 380;
    return { vw: vw, vh: vh, disp: Math.max(vw, vh) * 1.08 * mapZoom };
  }
  function clampMapPan() {
    var d = mapDisp(), maxX = Math.max(0, (d.disp - d.vw) / 2 + d.disp * 0.14), maxY = Math.max(0, (d.disp - d.vh) / 2 + d.disp * 0.14);
    mapPanX = clamp(mapPanX, -maxX, maxX);
    mapPanY = clamp(mapPanY, -maxY, maxY);
  }
  function centerMapAt(fx, fy) {
    var d = mapDisp();
    mapPanX = -(fx / MAPLOG - 0.5) * d.disp;
    mapPanY = -(fy / MAPLOG - 0.5) * d.disp;
    clampMapPan();
  }
  function mapTap(clientX, clientY) {
    var rect = mapCv.getBoundingClientRect(), d = mapDisp();
    var px = clientX - rect.left, py = clientY - rect.top;
    var ox = (d.vw - d.disp) / 2 + mapPanX, oy = (d.vh - d.disp) / 2 + mapPanY;
    var fx = (px - ox) / d.disp * MAPLOG, fy = (py - oy) / d.disp * MAPLOG;
    if (fx < 0 || fy < 0 || fx > MAPLOG || fy > MAPLOG) return;
    if (window.__X7 && window.__X7.mapClick && window.__X7.mapClick(fx, fy, MAPLOG)) return;
    var best = null, bd = 1e9;
    REALMS.forEach(function (R) {
      var p = mapXY(R.x, R.z, MAPLOG), dd = Math.hypot(p.x - fx, p.y - fy);
      if (dd < bd) { bd = dd; best = R; }
    });
    if (best && bd < Math.max(26, MAPLOG * 0.04)) {
      teleport(best.gx, best.gz); closeWorldMap();
      toast('📍 ' + best.city + ' darvozasi oldidasiz', 3000);
    }
  }

  function renderMapSide() {
    if (!mapEl) return;
    var badge = mapEl.querySelector('#x3map-mode');
    if (badge) badge.innerHTML = (mapLayer === 'political' ? 'Siyosiy xarita' : 'Tabiiy xarita') + '<small>' + (mapLayer === 'political' ? 'Tabiiy xaritaga o‘tish' : 'Siyosiy xaritaga o‘tish') + '</small>';
    var list = mapEl.querySelector('#x3map-list');
    if (!list) return;
    var items = [{ id: 'temur', name: 'Temuriylar saltanati', city: 'Samarqand', ruler: 'Amir Temur', col: 0x2e7d32, conq: true }];
    REALMS.forEach(function (R) {
      items.push({ id: R.id, name: R.name, city: R.city, ruler: MAP_RULERS[R.id] || '', col: R.col, conq: !!ST.conquered[R.id] });
    });
    var html = '';
    items.forEach(function (it) {
      if (mapFilter !== 'all' && MAP_GROUPS[it.id] !== mapFilter) return;
      if (mapSearch && (it.name + ' ' + it.city + ' ' + it.ruler).toLowerCase().indexOf(mapSearch) < 0) return;
      var c = it.conq ? '#27ae60' : hexCol(it.col);
      html += '<button class="x3map-item' + (mapSelId === it.id ? ' on' : '') + '" data-id="' + it.id + '">' +
        '<i style="background:' + c + '"></i><div><b>' + (it.conq ? '✔ ' : '') + it.name + '</b><span>' + it.ruler + (it.city ? ' · ' + it.city : '') + '</span></div></button>';
    });
    list.innerHTML = html || '<div style="padding:8px;color:#9d946e;font-size:10px">Hech narsa topilmadi</div>';
  }

  function buildMapBase(W, dpr) {
    var c = document.createElement('canvas');
    c.width = c.height = Math.floor(W * dpr);
    c._sz = W + 'x' + dpr;
    var g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    var s = W / 560, i, j;
    var fz = function (n) { return Math.max(8, n * s); };
    var seed = 1357911;
    function mr() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var half = W / 2 - 22, MK = half / MAPR;
    // Tabiiy yer sathi — yashil-sariq dasht va o'rmonlar
    g.fillStyle = '#b8bd7d'; g.fillRect(0, 0, W, W);
    for (i = 0; i < 520; i++) {
      var px = mr() * W, py = mr() * W, rr = (8 + mr() * 46) * s;
      var r0 = mr();
      g.fillStyle = r0 < 0.34 ? 'rgba(126,160,86,.24)' : r0 < 0.64 ? 'rgba(205,195,131,.26)' : r0 < 0.82 ? 'rgba(154,175,99,.22)' : 'rgba(218,201,143,.24)';
      g.beginPath(); g.ellipse(px, py, rr, rr * (0.5 + mr() * 0.6), mr() * 3.1, 0, 7); g.fill();
    }
    var grad = g.createRadialGradient(W * 0.44, W * 0.42, W * 0.05, W * 0.5, W * 0.5, W * 0.74);
    grad.addColorStop(0, 'rgba(255,248,214,.16)');
    grad.addColorStop(0.62, 'rgba(70,92,52,.05)');
    grad.addColorStop(1, 'rgba(24,38,26,.42)');
    g.fillStyle = grad; g.fillRect(0, 0, W, W);
    // graticule
    g.strokeStyle = 'rgba(40,55,38,.13)'; g.lineWidth = 1; g.setLineDash([2, 5]);
    for (var lo = 30; lo <= 100; lo += 10) { strokeGeoLine(g, [[lo, 10.2], [lo, 69]], W); g.stroke(); }
    for (var la = 20; la <= 60; la += 10) { strokeGeoLine(g, [[29, la], [105, la]], W); g.stroke(); }
    g.setLineDash([]);
    // cho'llar
    MAP_DESERTS.forEach(function (d) {
      var p = mapGeo(d[0], d[1], W);
      var rx = d[2] * GEO.sx * MK, ry = d[3] * GEO.sz * MK;
      g.save(); g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, 7);
      g.fillStyle = 'rgba(222,193,115,.68)'; g.fill();
      g.strokeStyle = 'rgba(170,134,68,.34)'; g.lineWidth = 1; g.stroke(); g.clip();
      for (j = 0; j < 180; j++) {
        var ang = mr() * Math.PI * 2, rad = Math.sqrt(mr());
        var dx = p.x + Math.cos(ang) * rx * rad, dy = p.y + Math.sin(ang) * ry * rad;
        g.fillStyle = mr() < 0.55 ? 'rgba(181,144,76,.38)' : 'rgba(248,228,166,.38)';
        g.beginPath(); g.arc(dx, dy, Math.max(0.7, 1.2 * s), 0, 7); g.fill();
      }
      g.restore();
    });
    // o'rmonlar (kichik daraxt belgilari)
    MAP_FORESTS.forEach(function (f) {
      var p = mapGeo(f[0], f[1], W);
      var rx = f[2] * GEO.sx * MK, ry = f[3] * GEO.sz * MK;
      var cnt = Math.min(150, Math.max(35, Math.round(rx * ry / Math.max(12, 190 * s * s))));
      for (j = 0; j < cnt; j++) {
        var ang = mr() * Math.PI * 2, rad = Math.sqrt(mr());
        var tx = p.x + Math.cos(ang) * rx * rad, ty = p.y + Math.sin(ang) * ry * rad;
        var ts = Math.max(3.2, 5.4 * s);
        g.beginPath(); g.moveTo(tx, ty - ts); g.lineTo(tx + ts * 0.62, ty + ts * 0.15); g.lineTo(tx + ts * 0.22, ty + ts * 0.15);
        g.lineTo(tx + ts * 0.22, ty + ts * 0.55); g.lineTo(tx - ts * 0.22, ty + ts * 0.55); g.lineTo(tx - ts * 0.22, ty + ts * 0.15); g.lineTo(tx - ts * 0.62, ty + ts * 0.15); g.closePath();
        g.fillStyle = mr() < 0.5 ? 'rgba(46,104,57,.72)' : 'rgba(64,124,63,.68)'; g.fill();
      }
    });
    // dengizlar
    g.lineJoin = 'round';
    MAP_SEAS.forEach(function (pts) {
      fillGeoPoly(g, pts, W); g.fillStyle = '#2b6c88'; g.fill();
      g.strokeStyle = 'rgba(184,222,222,.75)'; g.lineWidth = Math.max(1.4, 2.2 * s); g.stroke();
    });
    // daryolar
    MAP_RIVERS.forEach(function (pts) {
      g.lineCap = 'round'; g.lineJoin = 'round';
      strokeGeoLine(g, pts, W); g.strokeStyle = 'rgba(236,246,226,.4)'; g.lineWidth = Math.max(2.2, 3.4 * s); g.stroke();
      strokeGeoLine(g, pts, W); g.strokeStyle = '#3b879b'; g.lineWidth = Math.max(1.1, 1.7 * s); g.stroke();
    });
    // tog'lar
    var mh = Math.max(4.2, 7.2 * s), mw = Math.max(3.4, 5.6 * s);
    MAP_MOUNTAINS.forEach(function (pts) {
      for (var k = 0; k < pts.length - 1; k++) {
        var a = mapGeo(pts[k][0], pts[k][1], W), b = mapGeo(pts[k + 1][0], pts[k + 1][1], W);
        var len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(len / Math.max(5, 7.5 * s)));
        for (j = 0; j <= n; j++) {
          var t = j / n, mx = a.x + (b.x - a.x) * t + Math.sin((k * 9 + j) * 1.7) * 1.6 * s;
          var my = a.y + (b.y - a.y) * t + Math.cos((k * 7 + j) * 1.3) * 1.6 * s;
          var hh = mh * (0.78 + 0.28 * ((j + k) % 3 === 0 ? 1 : 0));
          g.beginPath(); g.moveTo(mx, my - hh); g.lineTo(mx + mw, my + hh * 0.55); g.lineTo(mx - mw, my + hh * 0.55); g.closePath();
          g.fillStyle = '#9b7f58'; g.fill(); g.strokeStyle = '#5a4428'; g.lineWidth = Math.max(0.7, 0.9 * s); g.stroke();
          g.beginPath(); g.moveTo(mx, my - hh); g.lineTo(mx + mw * 0.42, my - hh * 0.28); g.lineTo(mx - mw * 0.42, my - hh * 0.28); g.closePath();
          g.fillStyle = 'rgba(250,246,232,.88)'; g.fill();
        }
      }
    });
    // hudud nomlari
    g.textAlign = 'center'; g.textBaseline = 'middle';
    MAP_REGIONS.forEach(function (r) {
      var p = mapGeo(r.lon, r.lat, W);
      g.save(); g.translate(p.x, p.y); if (r.rot) g.rotate(r.rot);
      g.font = 'bold ' + fz(r.sz || 10) + 'px serif';
      g.lineWidth = Math.max(2, 2.6 * s); g.strokeStyle = 'rgba(240,232,196,.42)'; g.strokeText(r.t, 0, 0);
      g.fillStyle = 'rgba(64,52,26,.55)'; g.fillText(r.t, 0, 0);
      g.restore();
    });
    // daryo nomlari
    g.font = 'italic ' + fz(8.6) + 'px serif';
    MAP_RIVER_LABELS.forEach(function (r) {
      var p = mapGeo(r.lon, r.lat, W);
      g.save(); g.translate(p.x, p.y); g.rotate(r.rot || 0);
      g.lineWidth = Math.max(2, 2.4 * s); g.strokeStyle = 'rgba(240,232,206,.6)'; g.strokeText(r.t, 0, 0);
      g.fillStyle = 'rgba(28,88,108,.95)'; g.fillText(r.t, 0, 0);
      g.restore();
    });
    // dengiz nomlari
    g.font = 'italic ' + fz(9.6) + 'px serif';
    MAP_SEALABELS.forEach(function (r) {
      var p = mapGeo(r.lon, r.lat, W);
      g.save(); g.translate(p.x, p.y); g.rotate(r.rot || 0);
      g.lineWidth = Math.max(2.2, 2.8 * s); g.strokeStyle = 'rgba(230,242,240,.5)'; g.strokeText(r.t, 0, 0);
      g.fillStyle = 'rgba(235,248,246,.92)'; g.fillText(r.t, 0, 0);
      g.restore();
    });
    // kompas
    var cx = W - Math.max(34, 44 * s), cy = Math.max(34, 44 * s), cr = Math.max(15, 21 * s);
    g.save(); g.translate(cx, cy);
    g.beginPath(); g.arc(0, 0, cr + 5, 0, 7); g.fillStyle = 'rgba(246,236,208,.9)'; g.fill();
    g.strokeStyle = '#7a5a14'; g.lineWidth = 1.4; g.stroke();
    for (i = 0; i < 8; i++) {
      var aa = i * Math.PI / 4 - Math.PI / 2, ln = (i % 2 === 0) ? cr : cr * 0.62;
      g.save(); g.rotate(aa);
      g.beginPath(); g.moveTo(0, -ln); g.lineTo(cr * 0.22, 0); g.lineTo(0, cr * 0.12); g.lineTo(-cr * 0.22, 0); g.closePath();
      g.fillStyle = (i % 2 === 0) ? '#8c2a1e' : '#c9962c'; g.fill();
      g.strokeStyle = 'rgba(60,38,12,.55)'; g.lineWidth = 0.8; g.stroke();
      g.restore();
    }
    g.beginPath(); g.arc(0, 0, cr * 0.16, 0, 7); g.fillStyle = '#f4e3b4'; g.fill(); g.strokeStyle = '#6b4a12'; g.stroke();
    g.font = 'bold ' + fz(11.5) + 'px serif'; g.fillStyle = '#4a3210'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('N', 0, -cr - 10);
    g.restore();
    // hoshiya
    g.strokeStyle = 'rgba(60,44,18,.7)'; g.lineWidth = Math.max(1.6, 2 * s); g.strokeRect(4, 4, W - 8, W - 8);
    g.strokeStyle = 'rgba(212,163,71,.9)'; g.lineWidth = 1; g.strokeRect(7.5, 7.5, W - 15, W - 15);
    return c;
  }

  function drawMapBuffer() {
    if (!mapBase || mapBase._sz !== MAPLOG + 'x1') mapBase = buildMapBase(MAPLOG, 1);
    if (!mapFull) { mapFull = document.createElement('canvas'); mapFull.width = mapFull.height = MAPLOG; }
    var g = mapFull.getContext('2d'), W = MAPLOG, s = W / 560, compact = false;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(mapBase, 0, 0);
    if (window.__X7 && window.__X7.drawMapUnder) {
      try { window.__X7.drawMapUnder(g, W, s, ST, mapLayer === 'terrain'); } catch (e) {}
    }
    if (mapLayer === 'political') {
      // davlat hududlari shu'lasi
      REALMS.forEach(function (R) {
        var p = mapXY(R.x, R.z, W), rad = Math.max(18, 30 * s), conq = !!ST.conquered[R.id];
        var grd = g.createRadialGradient(p.x, p.y, 2, p.x, p.y, rad);
        grd.addColorStop(0, conq ? 'rgba(39,174,96,.34)' : rgbaCol(R.col, .30));
        grd.addColorStop(1, conq ? 'rgba(39,174,96,0)' : rgbaCol(R.col, 0));
        g.fillStyle = grd; g.beginPath(); g.arc(p.x, p.y, rad, 0, 7); g.fill();
      });
    }
    // Temuriylar poytaxti — Samarqand
    var cp = mapXY(0, 0, W), crad = Math.max(22, 34 * s);
    var cg = g.createRadialGradient(cp.x, cp.y, 2, cp.x, cp.y, crad);
    cg.addColorStop(0, 'rgba(255,213,79,.55)'); cg.addColorStop(1, 'rgba(255,213,79,0)');
    g.fillStyle = cg; g.beginPath(); g.arc(cp.x, cp.y, crad, 0, 7); g.fill();
    var cr = Math.max(8, 10 * s);
    g.fillStyle = '#d4a347'; g.strokeStyle = '#5a3a0a'; g.lineWidth = Math.max(1.6, 2 * s);
    g.beginPath(); g.arc(cp.x, cp.y, cr, 0, 7); g.fill(); g.stroke();
    g.font = Math.max(8, 11 * s) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#3d2606'; g.fillText('👑', cp.x, cp.y + 0.5);
    var cfs = Math.max(9, 10.5 * s);
    var cb = pillLayout(g, cp.x, cp.y + 24 * s, 'Samarqand', cfs, true, W);
    paintPill(g, cb, 'rgba(255,244,201,.96)', '#9c6f20', '#5a3608');
    // davlatlar
    var fs = Math.max(7.5, 10.2 * s), mr = Math.max(5.5, 7.5 * s);
    if (mapLayer === 'political') {
      REALMS.forEach(function (R) {
        var p = mapXY(R.x, R.z, W), conq = !!ST.conquered[R.id], col = hexCol(R.col);
        g.fillStyle = conq ? '#27ae60' : col; g.strokeStyle = '#2b1d0c'; g.lineWidth = Math.max(1.4, 2 * s);
        g.beginPath(); g.arc(p.x, p.y, mr, 0, 7); g.fill(); g.stroke();
        g.font = Math.max(7.5, 9.2 * s) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#fff3c9'; g.fillText('🏰', p.x, p.y + 0.5);
        var off = R.lab || [50, 14];
        var txt = (conq ? '✔ ' : '') + R.city + ' · ' + (R.short || R.name);
        var b = pillLayout(g, p.x + off[0] * s, p.y + off[1] * s, txt, fs, true, W);
        g.strokeStyle = conq ? 'rgba(30,132,73,.65)' : rgbaCol(R.col, .65);
        g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(b.cx, b.cy); g.stroke();
        paintPill(g, b, conq ? 'rgba(222,246,226,.94)' : 'rgba(248,238,212,.94)', conq ? '#1e8449' : col, conq ? '#17692f' : '#2b1d0c');
      });
    }
    // lagerlar
    ST.camps.forEach(function (c) {
      var p = mapXY(c.x, c.z, W), ts = Math.max(4.5, 6 * s);
      g.fillStyle = '#8a5a14'; g.strokeStyle = '#ffe08a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(p.x, p.y - ts); g.lineTo(p.x + ts, p.y + ts * 0.75); g.lineTo(p.x - ts, p.y + ts * 0.75); g.closePath(); g.fill(); g.stroke();
      g.font = Math.max(7, 8.5 * s) + 'px sans-serif'; g.fillStyle = '#ffe9ad'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 2; g.strokeText('Lager', p.x, p.y + ts * 2.3 + 3); g.fillText('Lager', p.x, p.y + ts * 2.3 + 3);
    });
    // yurishdagi qo'shin
    if (ST.deployed && ST.deployed.col) {
      var dp = mapXY(ST.deployed.col.position.x, ST.deployed.col.position.z, W), dr = Math.max(4.5, 6 * s);
      g.fillStyle = '#c0392b'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(dp.x, dp.y, dr, 0, 7); g.fill(); g.stroke();
    }
    // o'yinchi
    var pp = worldPosForMap(), pl = mapXY(pp.x, pp.z, W);
    var pg = gv('playerGroup'), rot = pg ? pg.rotation.y : 0, ps = Math.max(7, 9.5 * s);
    var pgr = g.createRadialGradient(pl.x, pl.y, 1, pl.x, pl.y, ps * 2.4);
    pgr.addColorStop(0, 'rgba(255,224,130,.6)'); pgr.addColorStop(1, 'rgba(255,224,130,0)');
    g.fillStyle = pgr; g.beginPath(); g.arc(pl.x, pl.y, ps * 2.4, 0, 7); g.fill();
    g.save(); g.translate(pl.x, pl.y); g.rotate(Math.PI - rot);
    g.fillStyle = '#ffd54f'; g.strokeStyle = '#2b1d0c'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -ps); g.lineTo(ps * 0.72, ps * 0.8); g.lineTo(0, ps * 0.4); g.lineTo(-ps * 0.72, ps * 0.8); g.closePath(); g.fill(); g.stroke();
    g.restore();
    if (window.__X6 && window.__X6.drawMapExtras) { try { window.__X6.drawMapExtras(g, W, s, mapXY, REALMS, ST); } catch (e) {} }
    var info = mapEl.querySelector('#x3map-info');
    if (info) info.textContent = 'Davlatlar: ' + Object.keys(ST.conquered).length + '/' + REALMS.length +
      (window.__X7 ? ' · Viloyatlar: ' + window.__X7.provinces.length + ' · Qishloqlar: ' + window.__X7.villages.length : '');
  }

  function frameMap() {
    if (!mapEl || mapEl.style.display === 'none' || !mapCv) return;
    var vw = mapCv.clientWidth || 600, vh = mapCv.clientHeight || 380;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pw = Math.floor(vw * dpr), ph = Math.floor(vh * dpr);
    if (mapCv.width !== pw || mapCv.height !== ph) { mapCv.width = pw; mapCv.height = ph; }
    if (!mapFull) drawMapBuffer();
    var g = mapCv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#1b4455'; g.fillRect(0, 0, vw, vh);
    var d = mapDisp();
    var ox = (vw - d.disp) / 2 + mapPanX, oy = (vh - d.disp) / 2 + mapPanY;
    g.imageSmoothingEnabled = true;
    g.drawImage(mapFull, ox, oy, d.disp, d.disp);
    // tashqi ramka soyasi
    g.strokeStyle = 'rgba(201,162,39,.35)'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, vw - 1, vh - 1);
  }

  function drawWorldMap() {
    if (!mapEl || mapEl.style.display === 'none') return;
    drawMapBuffer();
    frameMap();
  }
  function openWorldMap() {
    ensureMapUI();
    var old = gv('mapModal'); if (old) { old.classList.add('hidden'); old.classList.remove('flex'); old.style.display = 'none'; }
    mapEl.style.display = 'flex';
    var sp = mapEl.querySelector('#x3map-speed'); if (sp) sp.textContent = ST.fast ? '⏩ 4x' : '▶ 1x';
    renderMapSide();
    drawWorldMap(); clearInterval(mapTimer); mapTimer = setInterval(drawWorldMap, 300);
  }
  function closeWorldMap() {
    if (mapEl) mapEl.style.display = 'none';
    clearInterval(mapTimer); mapTimer = null;
  }

  function hookMapButton() {
    ensureMapUI();
    var oldBtn = gv('mapBtn');
    if (oldBtn && oldBtn.parentNode && !oldBtn.__x3Map) {
      var nb = oldBtn.cloneNode(true); nb.__x3Map = true;
      oldBtn.parentNode.replaceChild(nb, oldBtn);
      nb.addEventListener('click', function (e) { e.preventDefault(); openWorldMap(); });
    }
    window.addEventListener('keydown', function (e) {
      if (!mapEl || mapEl.style.display !== 'flex') return;
      if (e.code === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation(); closeWorldMap(); return;
      }
      if (e.code === 'KeyM' && (typeof GameState === 'undefined' || GameState.started)) {
        e.preventDefault(); e.stopImmediatePropagation(); closeWorldMap();
      }
    }, true);
    window.addEventListener('keydown', function (e) {
      if (e.code === 'KeyM' && (typeof GameState === 'undefined' || GameState.started) && (!mapEl || mapEl.style.display !== 'flex')) {
        if (window.__X11 && window.__X11.isInterior && window.__X11.isInterior()) {
          e.preventDefault(); e.stopImmediatePropagation(); return;
        }
        if (window.__X12 && window.__X12.blockWorldMap && window.__X12.blockWorldMap()) {
          e.preventDefault(); e.stopImmediatePropagation(); return;
        }
        e.stopImmediatePropagation(); openWorldMap();
      }
    }, true);
  }

  /* ---------- ASOSIY SIKL ---------- */
  var hudT = 0, annT = 0;
  function update(dt) {
    CMDS.forEach(function (c) { updCmd(c, dt); });
    CAMPS.forEach(function (c) {
      if (c.grow < 1) { c.grow = Math.min(1, c.grow + dt / 1.5); c.g.scale.setScalar(Math.max(0.01, c.grow)); }
      var f = 1 + Math.sin(T * 12 + c.x) * 0.25; c.fire.scale.set(f, 1 + Math.sin(T * 9) * 0.3, f);
    });
    updCampaign(dt);
    ST.tick += dt;
    if (ST.tick >= 20) { ST.tick = 0; if (ST.camps.length) addArmy(ST.camps.length * 8, ST.camps.length * 2); }
    hudT += dt; if (hudT > 0.5) { hudT = 0; updHud(); }
    annT += dt; if (annT > 3) { annT = 0; if (annT >= 0 && T > 6 && !(typeof GameState !== 'undefined' && GameState.sceneMode === 'worldmap')) announce(); }
  }

  function init() {
    load(); injectUI(); hookMapButton();
    root = new THREE.Group(); root.name = 'extras3'; scene.add(root);
    buildRealms(); makeWorld(); spawnCmds();
    ST.camps.forEach(function (c) { buildCamp(c.x, c.z, false); });
    ready = true; updHud();
    window.__X3 = {
      realms: REALMS, state: ST, cmds: CMDS, camps: CAMPS, scene: scene, root: root,
      openPanel: openPanel, closePanel: closeModal, teleport: teleport, toast: toast,
      openWorldMap: openWorldMap, closeWorldMap: closeWorldMap,
      save: save, finishCampaign: finishCampaign,
      openSetup: function (id) { ST.setup = { realm: id }; openPanel('setup'); }
    };
    toast('🏰 extras3 yuklandi: katta xarita, davlatlar, lagerlar', 4000);
  }
})();
