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
  var REALMS = [
    { id: 'xorazm', name: 'Xorazm', city: 'Urganch', ang: 300, dist: 1100, str: 700, col: 0x16a085, vill: ['Hazorasp', 'Kat'] },
    { id: 'moguliston', name: "Mo'g'uliston", city: 'Olmaliq', ang: 40, dist: 1400, str: 1000, col: 0x2e86c1, vill: ['Kuchar', 'Turfon'] },
    { id: 'eron', name: 'Eron', city: 'Isfahon', ang: 235, dist: 1900, str: 2000, col: 0x1e8449, vill: ['Kashon', 'Yazd'] },
    { id: 'oltinorda', name: "Oltin O'rda", city: 'Saroy', ang: 350, dist: 2100, str: 2200, col: 0xd4ac0d, vill: ['Astraxon', 'Bulg\'or'] },
    { id: 'gruziya', name: 'Gruziya', city: 'Tiflis', ang: 275, dist: 2600, str: 1800, col: 0x7d3c98, vill: ['Gori', 'Kutaisi'] },
    { id: 'hindiston', name: 'Hindiston', city: 'Dehli', ang: 125, dist: 2700, str: 4000, col: 0xe67e22, vill: ['Multon', 'Lohur'] },
    { id: 'misr', name: 'Misr (Mamluklar)', city: 'Dimashq', ang: 225, dist: 3600, str: 4200, col: 0x2c3e50, vill: ['Halab', 'Hamo'] },
    { id: 'usmonli', name: 'Usmonlilar', city: 'Ankara', ang: 255, dist: 3900, str: 5000, col: 0x922b21, vill: ['Sivas', 'Bursa'] }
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
      '#x3map .x3map-top{display:flex;align-items:center;gap:10px;width:100%;justify-content:space-between}' +
      '#x3map .x3map-top b{color:#ffe08a;font-size:14px}' +
      '#x3map #x3map-info{font-size:11px;color:#d8c08a;flex:1;text-align:center}' +
      '#x3map canvas{border:2px solid #d4a347;border-radius:8px;background:#dcc998;display:block;max-width:92vw}' +
      '#x3map .x3map-legend{font-size:10px;color:#d8c08a;text-align:center}';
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
    $('x3vi').textContent = i; $('x3vc').textContent = c;
    $('x3sum').innerHTML = 'Jami: <b>' + (i + c) + '</b> jangchi — ' + (r > 1.25 ? '✅ ustunlik sizda' : r > 0.9 ? '⚠️ kuchlar teng' : "❌ xavfli, yengilish ehtimoli katta");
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
      var a = R.ang * Math.PI / 180;
      R.x = Math.sin(a) * R.dist; R.z = -Math.cos(a) * R.dist;
      var ux = -R.x / R.dist, uz = -R.z / R.dist;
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
      if (d.t >= 7) resolveBattle(d, R);
    }
    if (d.leader !== 'me') {
      var L = cmdById(d.leader).obj; L.position.x = col.position.x + Math.sin(col.rotation.y) * 6; L.position.z = col.position.z + Math.cos(col.rotation.y) * 6; L.rotation.y = col.rotation.y;
    }
  }
  function resolveBattle(d, R) {
    var skill = d.leader === 'me' ? 1.08 : cmdById(d.leader).skill;
    var A = (d.inf + d.cav * 1.8) * skill * rnd(0.88, 1.14), D = R.str * rnd(0.9, 1.2), win = A > D, ratio = D / A, lf;
    lf = win ? clamp(ratio * 0.55, 0.05, 0.6) : clamp(rnd(0.75, 0.95), 0.75, 0.98);
    var si = Math.round(d.inf * (1 - lf)), sc = Math.round(d.cav * (1 - lf * 0.9)), loot = 0;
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
    var d = ST.deployed; if (d) s += '<br>⚔️ ' + (d.phase === 'out' ? "Yurish davom etmoqda" : d.phase === 'battle' ? 'Jang ketmoqda: ' + Math.min(100, Math.round(d.t / 7 * 100)) + '%' : 'Qaytmoqda');
    $('x3h').innerHTML = s;
  }

  /* ---------- DUNYO XARITASI ---------- */
  var MAPR = 4400, mapEl = null, mapCv = null, mapTimer = null, mapBlobs = null;
  function mapXY(x, z, W) {
    var pad = 22, half = W / 2 - pad, k = half / MAPR;
    return { x: W / 2 + clamp(x * k, -half, half), y: W / 2 + clamp(z * k, -half, half) };
  }
  function ensureMapUI() {
    if (mapEl) return;
    mapEl = document.createElement('div'); mapEl.id = 'x3map';
    mapEl.innerHTML = '<div class="x3map-wrap"><div class="x3map-top"><b>🗺️ Saltanat xaritasi</b><span id="x3map-info"></span><button class="x3btn" id="x3map-close">✕ Yopish</button></div><canvas id="x3map-cv"></canvas><div class="x3map-legend">🏰 Davlat · 🏕️ Lager · 🟡 Siz · ⚔️ Yurish · 🏔️ Tog\'lar (davlatga bossangiz — tez safar)</div></div>';
    document.body.appendChild(mapEl);
    mapCv = mapEl.querySelector('#x3map-cv');
    mapEl.querySelector('#x3map-close').addEventListener('click', closeWorldMap);
    mapEl.addEventListener('click', function (e) { if (e.target === mapEl) closeWorldMap(); });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      mapEl.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
    mapCv.addEventListener('click', function (e) {
      var rect = mapCv.getBoundingClientRect(), W = rect.width;
      var px = (e.clientX - rect.left) / rect.width * W, py = (e.clientY - rect.top) / rect.height * W;
      var best = null, bd = 1e9;
      REALMS.forEach(function (R) {
        var p = mapXY(R.x, R.z, W), d = Math.hypot(p.x - px, p.y - py);
        if (d < bd) { bd = d; best = R; }
      });
      if (best && bd < 34) {
        teleport(best.gx, best.gz); closeWorldMap();
        toast('📍 ' + best.city + ' darvozasi oldidasiz', 3000);
      }
    });
    mapBlobs = [];
    for (var i = 0; i < 90; i++) mapBlobs.push({ x: rnd(-MAPR, MAPR), z: rnd(-MAPR, MAPR), r: rnd(120, 520), c: Math.random() < 0.5 ? 'rgba(120,140,70,.16)' : 'rgba(170,145,90,.18)' });
  }
  function drawWorldMap() {
    if (!mapEl || mapEl.style.display === 'none') return;
    var size = Math.max(220, Math.floor(Math.min(window.innerWidth * 0.9, window.innerHeight * 0.72)));
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (mapCv._sz !== size + 'x' + dpr) {
      mapCv._sz = size + 'x' + dpr; mapCv.style.width = mapCv.style.height = size + 'px';
      mapCv.width = mapCv.height = Math.floor(size * dpr);
    }
    var g = mapCv.getContext('2d'), W = size, H = size;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#dcc998'; g.fillRect(0, 0, W, H);
    var grad = g.createRadialGradient(W / 2, H / 2, W * 0.08, W / 2, H / 2, W * 0.72);
    grad.addColorStop(0, 'rgba(255,246,214,.55)'); grad.addColorStop(1, 'rgba(120,95,50,.35)');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    mapBlobs.forEach(function (b) {
      var p = mapXY(b.x, b.z, W);
      g.fillStyle = b.c; g.beginPath(); g.arc(p.x, p.y, b.r / (2 * MAPR) * W, 0, 7); g.fill();
    });
    g.strokeStyle = 'rgba(90,70,35,.22)'; g.lineWidth = 1;
    for (var gi = 1; gi < 4; gi++) {
      var q = W * gi / 4;
      g.beginPath(); g.moveTo(q, 2); g.lineTo(q, H - 2); g.moveTo(2, q); g.lineTo(W - 2, q); g.stroke();
    }
    for (var m = 0; m < 48; m++) {
      var a = m / 48 * Math.PI * 2, d = 4080 + (m % 3) * 100;
      var p = mapXY(Math.cos(a) * d, Math.sin(a) * d, W);
      if (p.x < 6 || p.x > W - 6 || p.y < 6 || p.y > H - 6) continue;
      g.fillStyle = '#7f8c8d'; g.beginPath(); g.moveTo(p.x, p.y - 7); g.lineTo(p.x + 6, p.y + 4); g.lineTo(p.x - 6, p.y + 4); g.closePath(); g.fill();
    }
    REALMS.forEach(function (R) {
      var p = mapXY(R.x, R.z, W), conq = !!ST.conquered[R.id];
      var col = '#' + ('000000' + R.col.toString(16)).slice(-6);
      var ux = R.x / R.dist, uz = R.z / R.dist;
      var lx = clamp(p.x + ux * 22, 42, W - 42), ly = clamp(p.y + uz * 22, 18, H - 16);
      g.strokeStyle = 'rgba(60,45,20,.45)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(lx, ly); g.stroke();
      g.fillStyle = col; g.globalAlpha = 0.22; g.beginPath(); g.arc(p.x, p.y, 20, 0, 7); g.fill(); g.globalAlpha = 1;
      g.fillStyle = conq ? '#27ae60' : col; g.strokeStyle = '#2b1d0c'; g.lineWidth = 2;
      g.beginPath(); g.arc(p.x, p.y, 8, 0, 7); g.fill(); g.stroke();
      g.fillStyle = '#fff3c9'; g.font = 'bold 10px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('🏰', p.x, p.y + 1);
      g.font = 'bold 11px sans-serif'; g.fillStyle = '#2b1d0c'; g.textBaseline = 'alphabetic';
      g.fillText(R.name, lx, ly - 2);
      g.font = '9px sans-serif'; g.fillStyle = conq ? '#17692f' : '#5a4424';
      g.fillText((conq ? '✔ ' : '') + R.city, lx, ly + 9);
    });
    ST.camps.forEach(function (c) {
      var p = mapXY(c.x, c.z, W);
      g.fillStyle = '#8a5a14'; g.strokeStyle = '#ffe08a'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(p.x, p.y - 8); g.lineTo(p.x + 8, p.y + 6); g.lineTo(p.x - 8, p.y + 6); g.closePath(); g.fill(); g.stroke();
      g.font = '10px sans-serif'; g.fillStyle = '#3a2a12'; g.textAlign = 'center'; g.fillText('Lager', p.x, p.y + 18);
    });
    if (ST.deployed && ST.deployed.col) {
      var cp = mapXY(ST.deployed.col.position.x, ST.deployed.col.position.z, W);
      g.fillStyle = '#c0392b'; g.strokeStyle = '#fff'; g.lineWidth = 2;
      g.beginPath(); g.arc(cp.x, cp.y, 6, 0, 7); g.fill(); g.stroke();
    }
    var pp = pPos(), pl = mapXY(pp.x, pp.z, W);
    var pg = gv('playerGroup'), rot = pg ? pg.rotation.y : 0;
    g.save(); g.translate(pl.x, pl.y); g.rotate(Math.PI - rot);
    g.fillStyle = '#ffd54f'; g.strokeStyle = '#2b1d0c'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke();
    g.restore();
    g.font = 'bold 14px sans-serif'; g.fillStyle = '#5a4424'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillText('N', W / 2, 17);
    var info = mapEl.querySelector('#x3map-info');
    if (info) info.textContent = 'Siz: ' + Math.round(pp.x) + ', ' + Math.round(pp.z) + ' · Davlatlar: ' + Object.keys(ST.conquered).length + '/' + REALMS.length;
  }
  function openWorldMap() {
    ensureMapUI();
    var old = gv('mapModal'); if (old) { old.classList.add('hidden'); old.classList.remove('flex'); old.style.display = 'none'; }
    mapEl.style.display = 'flex';
    drawWorldMap(); clearInterval(mapTimer); mapTimer = setInterval(drawWorldMap, 250);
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
      if (e.code === 'KeyM' && (typeof GameState === 'undefined' || GameState.started)) {
        e.stopImmediatePropagation();
        if (mapEl.style.display === 'flex') closeWorldMap(); else openWorldMap();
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
    annT += dt; if (annT > 3) { annT = 0; if (annT >= 0 && T > 6) announce(); }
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
      openSetup: function (id) { ST.setup = { realm: id }; openPanel('setup'); }
    };
    toast('🏰 extras3 yuklandi: katta xarita, davlatlar, lagerlar', 4000);
  }
})();
