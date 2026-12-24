/* ============================================================
   extras12.js — Diplomatiya, topshiriqlar, savdo, qurilish,
   NPC, yangi askar va ob-havo/tun-kun qatlami.
   extras11 ustiga ishlaydi, asosiy o'yin sahnasini buzmaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X12_LOADED) return;
  window.__X12_LOADED = true;
  if (typeof THREE === 'undefined') return;

  var SAVE_KEY = 'x12_saltanat_v1';

  function X3() { return window.__X3 || null; }
  function X7() { return window.__X7 || null; }
  function X9() { return window.__X9 || null; }
  function X10() { return window.__X10 || null; }
  function X11() { return window.__X11 || null; }
  function K4() { return window.__K4 || null; }

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rndInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg, ms) {
    var x3 = X3();
    if (x3 && x3.toast) x3.toast(msg, ms || 3000);
  }
  function mapIn() {
    var x10 = X10();
    return !!(x10 && x10.isMap && x10.isMap());
  }
  function interiorActive() {
    var x = X11();
    return !!(x && x.isInterior && x.isInterior());
  }
  function heightAt(x, z) {
    var x10 = X10();
    if (x10 && x10.heightAt) return x10.heightAt(x, z);
    return 1;
  }
  function realmById(id) {
    var x3 = X3();
    if (!x3 || !x3.realms) return null;
    for (var i = 0; i < x3.realms.length; i++) if (x3.realms[i].id === id) return x3.realms[i];
    return null;
  }
  function rulerName(id) {
    var x = X11();
    if (x && x.rulerOf) return x.rulerOf(id).name;
    var R = realmById(id);
    return (R && R.name) || id;
  }
  function realmCityName(id) {
    var R = realmById(id);
    if (R && R.city) return R.city;
    var x7 = X7();
    if (x7 && x7.provinces) {
      for (var i = 0; i < x7.provinces.length; i++) {
        var p = x7.provinces[i];
        if (p.realm === id && p.city) return p.name;
      }
    }
    return (R && R.name) || id;
  }
  function isOwnProv(pr) {
    if (!pr) return false;
    if (pr.realm === 'temur') return true;
    var x3 = X3();
    return !!(x3 && x3.state && x3.state.conquered && x3.state.conquered[pr.realm]);
  }
  function gold() { return Math.floor(GameState.gold || 0); }
  function food() {
    var K = K4();
    return K && K.state ? Math.floor(K.state.food || 0) : 0;
  }
  function totalGoods() {
    var K = K4();
    if (!K || !K.state || !K.state.goods) return 0;
    var s = 0;
    for (var k in K.state.goods) if (typeof K.state.goods[k] === 'number') s += K.state.goods[k];
    return Math.floor(s);
  }
  function saveEconomy() {
    try { var K = K4(); if (K && K.save) K.save(); } catch (e) {}
    try { var x3 = X3(); if (x3 && x3.save) x3.save(); } catch (e) {}
  }

  /* ---------- SAQLANADIGAN HOLAT ---------- */
  var ST = { quests: {}, cities: {}, gifts: {} };

  function loadST() {
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (j.quests && typeof j.quests === 'object') ST.quests = j.quests;
        if (j.cities && typeof j.cities === 'object') ST.cities = j.cities;
        if (j.gifts && typeof j.gifts === 'object') ST.gifts = j.gifts;
      }
    } catch (e) {}
  }
  function saveST() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(ST)); } catch (e) {}
  }
  loadST();

  function provKey(pr) {
    if (!pr) return 'unknown';
    return pr.id || pr.name || ('p_' + Math.round((pr.x || 0)) + '_' + Math.round((pr.z || 0)));
  }

  /* ---------- DIPLOMATIK MUNOSABAT ---------- */
  function relation(id) {
    var x = X11();
    if (!x || !x.state) return 0;
    if (!x.state.relations) x.state.relations = {};
    if (typeof x.state.relations[id] !== 'number') x.state.relations[id] = 0;
    return x.state.relations[id];
  }
  function addRelation(id, delta) {
    var x = X11();
    if (!x || !x.state) return 0;
    if (!x.state.relations) x.state.relations = {};
    var v = clamp((x.state.relations[id] || 0) + delta, -100, 100);
    x.state.relations[id] = v;
    if (x.saveDiplo) x.saveDiplo();
    return v;
  }
  function isAllied(id) {
    var x = X11();
    return !!(x && x.state && x.state.alliances && x.state.alliances[id]);
  }

  /* ---------- SHAHAR HOLATI ---------- */
  var CITY_LEVELS = [
    { name: 'Qishloq', icon: '🏘️' },
    { name: 'Shaharcha', icon: '🏘️' },
    { name: 'Shahar', icon: '🏙️' },
    { name: 'Yirik shahar', icon: '🌆' },
    { name: 'Poytaxt', icon: '👑' }
  ];
  var CITY_UP_COST = {
    1: { gold: 180, food: 60 },
    2: { gold: 420, food: 140 },
    3: { gold: 850, food: 260 },
    4: { gold: 1600, food: 420 }
  };
  var BUILDINGS = {
    bozor: { name: 'Bozor', icon: '🧺', cost: { gold: 220, food: 40 }, desc: 'Savdoda sotish narxi +15% bo\'ladi.' },
    karvonsaroy: { name: 'Karvonsaroy', icon: '🏨', cost: { gold: 380, food: 60 }, desc: 'Soliq daromadi +25% bo\'ladi.' },
    qala: { name: "Qal'a", icon: '🏯', cost: { gold: 450, goods: 20 }, desc: 'Shahar mudofaasi +30%, soliq +10%.' }
  };

  function cityState(pr) {
    var k = provKey(pr);
    if (!ST.cities[k] || typeof ST.cities[k] !== 'object') {
      ST.cities[k] = { lvl: 1, buildings: {}, lastTax: 0, npcT: {} };
    }
    var c = ST.cities[k];
    if (!c.lvl || c.lvl < 1) c.lvl = 1;
    if (c.lvl > 5) c.lvl = 5;
    if (!c.buildings || typeof c.buildings !== 'object') c.buildings = {};
    if (typeof c.lastTax !== 'number') c.lastTax = 0;
    if (!c.npcT || typeof c.npcT !== 'object') c.npcT = {};
    return c;
  }
  function cityLevel(c) { return clamp(c.lvl | 0 || 1, 1, 5); }
  function taxCooldown() { return 45 * 1000; }
  function taxAmount(c) {
    var lvl = cityLevel(c);
    var base = 32 + lvl * 26;
    if (c.buildings.karvonsaroy) base = Math.round(base * 1.25);
    if (c.buildings.qala) base = Math.round(base * 1.1);
    return base;
  }
  function cityPriceBonus(pr) {
    var c = cityState(pr);
    return c.buildings.bozor ? 0.9 : 1.0;
  }

  /* ---------- RESURS TO'LOVLARI ---------- */
  function canPay(cost) {
    if (!cost) return true;
    if (gold() < (cost.gold || 0)) return false;
    if (food() < (cost.food || 0)) return false;
    if ((cost.goods || 0) > totalGoods()) return false;
    return true;
  }
  function pay(cost) {
    if (!cost || !canPay(cost)) return false;
    var K = K4();
    if (cost.gold) GameState.gold -= cost.gold;
    if (cost.food && K && K.state) K.state.food = Math.max(0, (K.state.food || 0) - cost.food);
    var need = cost.goods || 0;
    if (need > 0 && K && K.state && K.state.goods) {
      var g = K.state.goods;
      for (var k in g) {
        if (need <= 0) break;
        var take = Math.min(typeof g[k] === 'number' ? g[k] : 0, need);
        if (take > 0) { g[k] -= take; need -= take; }
      }
    }
    saveEconomy();
    return true;
  }
  function costTxt(c) {
    var a = [];
    if (c.gold) a.push('🪙 ' + c.gold);
    if (c.food) a.push('🌾 ' + c.food);
    if (c.goods) a.push('📦 ' + c.goods);
    return a.join(' · ') || 'bepul';
  }

  /* ---------- UI ---------- */
  var modal = null, box = null, wxEl = null, wxBadge = null;
  var view = null;

  function injectUI() {
    if (document.getElementById('x12m')) return;
    var st = document.createElement('style');
    st.id = 'x12-style';
    st.textContent =
      '#x12ov{position:fixed;inset:0;pointer-events:none;z-index:30;background-color:transparent;transition:background-color 1.2s;opacity:1;display:none}' +
      '#x12ov.on{display:block}' +
      '#x12ov.wx-rain{animation:x12rain .55s linear infinite}' +
      '@keyframes x12rain{from{background-position:0 0}to{background-position:-90px 140px}}' +
      '#x12wx{position:fixed;left:7px;top:7px;z-index:8996;display:none;align-items:center;gap:5px;background:rgba(20,14,6,.78);color:#ffe9b0;border:1px solid rgba(201,162,39,.65);border-radius:16px;padding:3px 9px;font:700 10.5px/1.3 sans-serif;pointer-events:none;box-shadow:0 2px 10px rgba(0,0,0,.4)}' +
      '#x12wx.on{display:inline-flex}' +
      '#x12wx small{font-weight:500;color:#d8c998}' +
      '#x12m{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,8,4,.62);z-index:9850;padding:10px;box-sizing:border-box;touch-action:none}' +
      '#x12m.on{display:flex}' +
      '#x12m .x12box{width:min(96vw,650px);max-height:88vh;overflow:auto;background:linear-gradient(180deg,#2a1d0c,#140d05);border:2px solid #c9a227;border-radius:16px;padding:11px 12px;color:#f3e3b5;font:12.5px/1.45 sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.8);box-sizing:border-box;touch-action:pan-y;-webkit-overflow-scrolling:touch}' +
      '.x12head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:6px}' +
      '.x12head b{display:block;color:#ffe08a;font-size:16px;line-height:1.2}' +
      '.x12head small{display:block;color:#cbb98b;font-size:10.5px;margin-top:2px}' +
      '.x12x{flex:0 0 auto;width:30px;height:30px;border-radius:8px;border:1px solid #ffb199;background:#5a1e18;color:#fff1e6;font:700 13px sans-serif;cursor:pointer}' +
      '.x12res{background:rgba(0,0,0,.25);border:1px solid rgba(201,162,39,.35);border-radius:9px;padding:5px 8px;margin-bottom:7px;font-size:11.5px;color:#f1e2b8}' +
      '.x12note{background:rgba(122,90,20,.22);border:1px solid rgba(201,162,39,.35);border-radius:9px;padding:6px 8px;margin-bottom:7px;font-size:11.5px;color:#f0dfb6}' +
      '.x12row{display:flex;gap:6px;align-items:center;justify-content:space-between;background:rgba(70,45,16,.28);border:1px solid rgba(201,162,39,.28);border-radius:9px;padding:6px 8px;margin-bottom:5px}' +
      '.x12row .x12info{flex:1 1 auto;min-width:0}' +
      '.x12row b{color:#ffe6a6}' +
      '.x12row small{display:block;color:#cdbb8f;font-size:10.5px}' +
      '.x12btns{display:flex;flex-wrap:wrap;gap:5px}' +
      '.x12btn{background:linear-gradient(180deg,#7a5a14,#4a350a);border:1px solid #e0b93c;color:#fff3c9;border-radius:8px;padding:6px 9px;font:700 11.5px/1.25 sans-serif;cursor:pointer;touch-action:manipulation}' +
      '.x12btn:active{transform:scale(.97)}' +
      '.x12btn.p{background:linear-gradient(180deg,#1d6b45,#10422b);border-color:#7ddc9a}' +
      '.x12btn.d{background:linear-gradient(180deg,#8b2a22,#521510);border-color:#ffb199}' +
      '.x12btn.on{box-shadow:0 0 0 2px #ffe08a inset}' +
      '.x12btn[disabled]{opacity:.45}' +
      '.x12btn small{display:block;font-weight:400;font-size:9.5px;color:#eadcb7;margin-top:1px}' +
      '.x12extra{margin-top:7px;padding-top:7px;border-top:1px dashed rgba(201,162,39,.4)}' +
      '.x12rel{display:flex;align-items:center;gap:6px;font-size:11px;color:#f0dfb6;margin-bottom:5px;flex-wrap:wrap}' +
      '.x12bar{display:inline-block;width:80px;height:7px;border-radius:4px;background:rgba(0,0,0,.45);border:1px solid rgba(201,162,39,.4);overflow:hidden}' +
      '.x12bar i{display:block;height:100%;background:linear-gradient(90deg,#c0392b,#d4a347,#2ecc71)}' +
      '.x12ok{color:#b8ffd0;border:1px solid #7ddc9a;border-radius:10px;padding:1px 6px;font-size:9.5px;background:rgba(25,105,61,.5)}' +
      '.x12tag{color:#ffd6a0;border:1px solid #c9a227;border-radius:10px;padding:1px 6px;font-size:9.5px;background:rgba(90,60,15,.45)}' +
      '.x12npc{width:100%;text-align:left;margin-bottom:5px}' +
      '@media (max-width:620px){#x12m .x12box{padding:9px 10px;font-size:11.5px}#x12wx{font-size:9.5px;padding:2px 7px}.x12btn{padding:6px 8px;font-size:10.5px}}';
    document.head.appendChild(st);

    wxEl = document.createElement('div');
    wxEl.id = 'x12ov';
    document.body.appendChild(wxEl);

    wxBadge = document.createElement('div');
    wxBadge.id = 'x12wx';
    document.body.appendChild(wxBadge);

    modal = document.createElement('div');
    modal.id = 'x12m';
    box = document.createElement('div');
    box.className = 'x12box';
    modal.appendChild(box);
    document.body.appendChild(modal);

    modal.addEventListener('click', function (e) {
      if (e.target === modal) { closeModal(); return; }
      var b = e.target && e.target.closest ? e.target.closest('[data-x12a]') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation();
      onModalAction(b.getAttribute('data-x12a'), b);
    });
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'wheel'].forEach(function (ev) {
      modal.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });

    var dlg = document.getElementById('x11dlg');
    if (dlg) {
      dlg.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-x12]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        onExtraAction(b.getAttribute('data-x12'), b);
      });
    }
  }

  function showModal(html) {
    if (!modal) return;
    box.innerHTML = html;
    modal.classList.add('on');
  }
  function closeModal() {
    if (modal) modal.classList.remove('on');
    view = null;
  }
  function refreshX11() {
    var x = X11();
    if (x && x.refresh && interiorActive()) x.refresh();
  }
  function renderView() {
    if (!view) { closeModal(); return; }
    if (view.type === 'market') renderMarket();
    else if (view.type === 'build') renderBuild();
    else if (view.type === 'quest') renderQuest();
    else if (view.type === 'npc') renderNpc();
    else closeModal();
  }

  /* ---------- SAROY / SHAHAR QO'SHIMCHA TUGMALARI ---------- */
  function renderHook(dlg, ctx) {
    if (!dlg || !ctx) return;
    var old = dlg.querySelector('.x12extra');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.className = 'x12extra';
    if (ctx.kind === 'palace') {
      var id = ctx.realmId;
      var rel = relation(id);
      var pct = clamp((rel + 100) / 2, 0, 100);
      var allied = isAllied(id);
      var giftCost = 120;
      wrap.innerHTML =
        '<div class="x12rel">🤝 Munosabat: <b>' + (rel >= 0 ? '+' : '') + rel + '</b>' +
        '<span class="x12bar"><i style="width:' + pct.toFixed(0) + '%"></i></span>' +
        (allied ? '<span class="x12ok">🤝 Ittifoqchi</span>' : '<span class="x12tag">Ittifoq uchun +20 kerak</span>') +
        '</div>' +
        '<div class="x12btns">' +
        '<button type="button" class="x12btn" data-x12="gift"' + (gold() < giftCost || rel >= 100 ? ' disabled' : '') + '>🎁 Sovg\'a berish<small>' + giftCost + '🪙 · +12 munosabat</small></button>' +
        '<button type="button" class="x12btn" data-x12="quest">👑 Sulton topshirig\'i</button>' +
        '</div>';
    } else if (ctx.kind === 'city') {
      var pr = ctx.prov;
      var own = !!ctx.own;
      var c = cityState(pr);
      var lvl = cityLevel(c);
      var remain = Math.max(0, Math.ceil((taxCooldown() - (Date.now() - (c.lastTax || 0))) / 1000));
      var blds = (c.buildings.bozor ? '🧺' : '') + (c.buildings.karvonsaroy ? '🏨' : '') + (c.buildings.qala ? '🏯' : '');
      var buttons =
        '<button type="button" class="x12btn p" data-x12="trade">🛒 Savdo bozori</button>' +
        (own
          ? '<button type="button" class="x12btn" data-x12="tax"' + (remain > 0 ? ' disabled' : '') + '>💰 Soliq yig\'ish<small>' + (remain > 0 ? 'yana ' + remain + 's' : '+' + taxAmount(c) + '🪙') + '</small></button>' +
            '<button type="button" class="x12btn" data-x12="build">🏗️ Shaharni rivojlantirish</button>' +
            '<button type="button" class="x12btn" data-x12="elephant">🐘 Jangovar fil yollash</button>'
          : '') +
        '<button type="button" class="x12btn" data-x12="npc">💬 Aholi bilan suhbat</button>';
      wrap.innerHTML =
        '<div class="x12rel">' + CITY_LEVELS[lvl - 1].icon + ' <b>' + CITY_LEVELS[lvl - 1].name + '</b> <small>' +
        (blds ? '· ' + blds : '· binolar yo\'q') + '</small></div>' +
        '<div class="x12btns">' + buttons + '</div>';
    }
    dlg.appendChild(wrap);
  }

  function onExtraAction(act) {
    var x = X11();
    var it = x && x.getInterior ? x.getInterior() : null;
    if (!it || !it.active) return;
    if (act === 'gift') {
      var id = it.realmId;
      if (gold() < 120) { toast('⚠️ Sovg\'a uchun 120🪙 kerak.', 2400); return; }
      if (relation(id) >= 100) { toast('🤝 Munosabat allaqachon eng yuqori darajada.', 2200); return; }
      GameState.gold -= 120;
      addRelation(id, 12);
      saveEconomy();
      if (x.setAudience) x.setAudience('"Sovg\'angiz uchun rahmat, Sohibqiron! Ishonchingiz ortmoqda." (Munosabat: ' + relation(id) + ')');
      toast('🎁 Sovg\'a topshirildi: munosabat +12 (' + relation(id) + ').', 2400);
    } else if (act === 'quest') {
      view = { type: 'quest', realm: it.realmId };
      renderQuest();
    } else if (act === 'trade') {
      view = { type: 'market', prov: it.prov, qty: 1 };
      renderMarket();
    } else if (act === 'tax') {
      var c = cityState(it.prov);
      var now = Date.now();
      var cd = taxCooldown() - (now - (c.lastTax || 0));
      if (cd > 0) { toast('⏳ Soliq yana ' + Math.ceil(cd / 1000) + ' soniyadan keyin yig\'iladi.', 2200); return; }
      var amt = taxAmount(c);
      GameState.gold += amt;
      c.lastTax = now;
      saveST(); saveEconomy();
      toast('💰 Soliq yig\'ildi: +' + amt + '🪙', 2400);
      refreshX11();
    } else if (act === 'build') {
      view = { type: 'build', prov: it.prov };
      renderBuild();
    } else if (act === 'npc') {
      view = { type: 'npc', prov: it.prov, npc: null, text: '' };
      renderNpc();
    } else if (act === 'elephant') {
      var x9 = X9();
      if (!x9 || !x9.recruit) { toast('⚠️ Jang tizimi yuklanmagan.', 2200); return; }
      var ok = x9.recruit('elephant');
      if (ok && x9.closePanel) x9.closePanel();
      if (ok) {
        toast('🐘 Jangovar fil safga qo\'shildi!', 2600);
        refreshX11();
      }
    }
  }

  /* ---------- BOZOR ---------- */
  var FALLBACK_GOODS = [
    { id: 'grain', name: "Bug'doy", icon: '🌾', base: 6 },
    { id: 'silk', name: 'Ipak', icon: '🧵', base: 18 },
    { id: 'spice', name: 'Ziravor', icon: '🌶️', base: 14 },
    { id: 'horse', name: 'Ot', icon: '🐎', base: 42 },
    { id: 'iron', name: 'Temir', icon: '⚒️', base: 12 },
    { id: 'jewel', name: 'Zeb-ziynat', icon: '💎', base: 58 }
  ];
  function goodsDefs() {
    var K = K4();
    return K && K.goods && K.goods.length ? K.goods : FALLBACK_GOODS;
  }
  function stateModFor(realmId, gid) {
    var K = K4();
    if (!K || !K.states) return 1;
    for (var i = 0; i < K.states.length; i++) {
      var s = K.states[i];
      if (s.id === realmId) return (s.mods && s.mods[gid]) || 1;
    }
    return 1;
  }
  function buyPriceFor(pr, gid, base) {
    var mod = stateModFor(pr.realm, gid);
    var c = cityState(pr);
    var mult = c.buildings.bozor ? 0.9 : 1.0;
    return Math.max(1, Math.round(base * mod * 1.15 * mult));
  }
  function sellPriceFor(pr, gid, base) {
    var mod = stateModFor(pr.realm, gid);
    var c = cityState(pr);
    var mult = c.buildings.bozor ? 1.15 : 1.0;
    if (c.buildings.karvonsaroy) mult *= 1.05;
    return Math.max(1, Math.round(base * mod * 0.85 * mult));
  }
  function ensureGoodsObj() {
    var K = K4();
    if (!K || !K.state) return null;
    if (!K.state.goods) K.state.goods = {};
    return K.state.goods;
  }
  function renderMarket() {
    if (!view || view.type !== 'market') return;
    var pr = view.prov;
    if (!pr) { closeModal(); return; }
    var c = cityState(pr);
    var lvl = cityLevel(c);
    var K = K4();
    var g = ensureGoodsObj() || {};
    var qty = view.qty || 1;
    var h = '<div class="x12head"><div><b>🛒 ' + esc(pr.name) + ' bozori</b><small>' + CITY_LEVELS[lvl - 1].name + (c.buildings.bozor ? ' · 🧺 Bozor binosi' : '') + '</small></div>' +
      '<button type="button" class="x12x" data-x12a="close">✕</button></div>';
    h += '<div class="x12res">🪙 Oltin: <b>' + gold() + '</b> · 🌾 Oziq: <b>' + food() + '</b> · 📦 Mol: <b>' + totalGoods() + '</b></div>';
    h += '<div class="x12note">Bu shaharda narxlar davlatning tabiiy boyligiga qarab o\'zgaradi. Bozor binosi bo\'lsa, sotish narxi yanada foydali.</div>';
    h += '<div class="x12btns" style="margin-bottom:7px">Miqdor: ' +
      '<button type="button" class="x12btn' + (qty === 1 ? ' on' : '') + '" data-x12a="mqty" data-q="1">1 ta</button>' +
      '<button type="button" class="x12btn' + (qty === 5 ? ' on' : '') + '" data-x12a="mqty" data-q="5">5 ta</button></div>';
    var list = goodsDefs();
    for (var i = 0; i < list.length; i++) {
      var gd = list[i];
      var bp = buyPriceFor(pr, gd.id, gd.base || 10) * qty;
      var sp = sellPriceFor(pr, gd.id, gd.base || 10) * qty;
      var have = (g[gd.id] || 0) | 0;
      h += '<div class="x12row"><div class="x12info"><b>' + (gd.icon || '📦') + ' ' + esc(gd.name) + '</b> <small>Omborda: ' + have + ' ta · sotib olish: ' + bp + '🪙 · sotish: ' + sp + '🪙</small></div>' +
        '<div class="x12btns">' +
        '<button type="button" class="x12btn p" data-x12a="buy" data-id="' + gd.id + '" data-base="' + (gd.base || 10) + '"' + (gold() < bp ? ' disabled' : '') + '>🛒 Olish</button>' +
        '<button type="button" class="x12btn" data-x12a="sell" data-id="' + gd.id + '" data-base="' + (gd.base || 10) + '"' + (have < qty ? ' disabled' : '') + '>💰 Sotish</button>' +
        '</div></div>';
    }
    h += '<div class="x12row"><div class="x12info"><b>🌾 Oziq-ovqat</b><small>20 🌾 — 18🪙 ga sotib olish yoki 20 🌾 ni 12🪙 ga sotish</small></div>' +
      '<div class="x12btns">' +
      '<button type="button" class="x12btn p" data-x12a="foodbuy"' + (gold() < 18 ? ' disabled' : '') + '>🛒 +20 🌾</button>' +
      '<button type="button" class="x12btn" data-x12a="foodsell"' + (food() < 20 ? ' disabled' : '') + '>💰 -20 🌾</button>' +
      '</div></div>';
    h += '<div class="x12btns" style="margin-top:7px"><button type="button" class="x12btn" data-x12a="close">⬅️ Orqaga</button></div>';
    showModal(h);
  }

  /* ---------- SHAHAR QURILISHI ---------- */
  function renderBuild() {
    if (!view || view.type !== 'build') return;
    var pr = view.prov;
    var c = cityState(pr);
    var lvl = cityLevel(c);
    var up = CITY_UP_COST[lvl];
    var h = '<div class="x12head"><div><b>🏗️ ' + esc(pr.name) + ' shahrini rivojlantirish</b><small>' + CITY_LEVELS[lvl - 1].name + ' · daromad: ' + taxAmount(c) + '🪙 / soliq</small></div>' +
      '<button type="button" class="x12x" data-x12a="close">✕</button></div>';
    h += '<div class="x12res">🪙 Oltin: <b>' + gold() + '</b> · 🌾 Oziq: <b>' + food() + '</b> · 📦 Mol: <b>' + totalGoods() + '</b></div>';
    h += '<div class="x12row"><div class="x12info"><b>' + CITY_LEVELS[lvl - 1].icon + ' Daraja: ' + lvl + ' — ' + CITY_LEVELS[lvl - 1].name + '</b>' +
      '<small>' + (up ? 'Keyingi daraja: ' + CITY_LEVELS[lvl].name + ' (soliq daromadi ortadi) · Narxi: ' + costTxt(up) : 'Eng yuqori darajaga yetgan!') + '</small></div>' +
      (up ? '<button type="button" class="x12btn p" data-x12a="cityup"' + (canPay(up) ? '' : ' disabled') + '>⬆️ Oshirish</button>' : '') +
      '</div>';
    var defs = ['bozor', 'karvonsaroy', 'qala'];
    for (var i = 0; i < defs.length; i++) {
      var key = defs[i], b = BUILDINGS[key], built = !!c.buildings[key];
      h += '<div class="x12row"><div class="x12info"><b>' + b.icon + ' ' + b.name + (built ? ' <span class="x12ok">Qurilgan</span>' : '') + '</b>' +
        '<small>' + b.desc + (built ? '' : ' · Narxi: ' + costTxt(b.cost)) + '</small></div>' +
        (built ? '<span class="x12ok">✅</span>' : '<button type="button" class="x12btn p" data-x12a="citybuild" data-b="' + key + '"' + (canPay(b.cost) ? '' : ' disabled') + '>🔨 Qurish</button>') +
        '</div>';
    }
    h += '<div class="x12btns" style="margin-top:7px"><button type="button" class="x12btn" data-x12a="close">⬅️ Orqaga</button></div>';
    showModal(h);
  }

  /* ---------- SULTON TOPSHIRIQLARI ---------- */
  function hashStr(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }
  function rivalRealms(realmId) {
    var x3 = X3();
    if (!x3 || !x3.realms) return [];
    return x3.realms.filter(function (R) { return R.id !== realmId && R.id !== 'temur'; });
  }
  function makeQuest(realmId) {
    var x3 = X3(), st = x3 ? x3.state : null;
    var hsh = hashStr(realmId + '_' + (Object.keys(ST.quests).length + 1));
    var rivals = rivalRealms(realmId).filter(function (R) { return !(st && st.conquered && st.conquered[R.id]); });
    if (rivals.length && (hsh % 3 !== 0)) {
      var target = rivals[hsh % rivals.length];
      var pct = 15 + (hsh % 2) * 5;
      return {
        id: realmId + '_' + (Date.now() % 100000),
        type: 'weaken', target: target.id, pct: pct,
        baseStr: target.str || 1000,
        rewardGold: 280 + (hsh % 140), rewardRel: 25,
        rewarded: false
      };
    }
    var needType = (hsh % 2) ? 'food' : 'gold';
    var needQty = needType === 'food' ? 80 : 150;
    return {
      id: realmId + '_' + (Date.now() % 100000),
      type: 'deliver', needType: needType, needQty: needQty,
      rewardGold: needType === 'food' ? 320 : 260, rewardRel: 28,
      rewarded: false
    };
  }
  function getQuest(realmId) {
    var q = ST.quests[realmId];
    if (!q || typeof q !== 'object') {
      q = makeQuest(realmId);
      ST.quests[realmId] = q;
      saveST();
    }
    return q;
  }
  function questDone(q) {
    if (!q || q.rewarded) return !!q;
    if (q.type === 'weaken') {
      var x3 = X3(), st = x3 ? x3.state : null;
      if (st && st.conquered && st.conquered[q.target]) return true;
      var R = realmById(q.target);
      if (!R) return true;
      var threshold = Math.max(200, Math.round(q.baseStr * (1 - q.pct / 100)));
      return (R.str || 0) <= threshold + 1;
    }
    if (q.type === 'deliver') {
      return q.needType === 'food' ? food() >= q.needQty : gold() >= q.needQty;
    }
    return false;
  }
  function renderQuest() {
    if (!view || view.type !== 'quest') return;
    var id = view.realm;
    var q = getQuest(id);
    var R = realmById(id);
    var ruler = rulerName(id);
    var h = '<div class="x12head"><div><b>👑 Sulton topshirig\'i</b><small>' + esc(ruler) + ' · ' + esc(realmCityName(id)) + ' saroyi</small></div>' +
      '<button type="button" class="x12x" data-x12a="close">✕</button></div>';
    if (q.rewarded) {
      h += '<div class="x12note">✅ Bu topshiriq bajarilgan. Yangi topshiriq so\'rab, sulton bilan munosabatni yanada mustahkamlashingiz mumkin.</div>' +
        '<div class="x12btns"><button type="button" class="x12btn p" data-x12a="questnew">📜 Yangi topshiriq so\'rash</button>' +
        '<button type="button" class="x12btn" data-x12a="close">⬅️ Orqaga</button></div>';
      showModal(h);
      return;
    }
    h += '<div class="x12res">🤝 Munosabat: <b>' + (relation(id) >= 0 ? '+' : '') + relation(id) + '</b> · 🪙 Oltin: <b>' + gold() + '</b> · 🌾 Oziq: <b>' + food() + '</b></div>';
    if (q.type === 'weaken') {
      var T = realmById(q.target);
      var threshold = Math.max(200, Math.round(q.baseStr * (1 - q.pct / 100)));
      var curStr = T ? (T.str || 0) : 0;
      var done = questDone(q);
      h += '<div class="x12note"><b>⚔️ Topshiriq:</b> ' + esc(T ? T.name : q.target) + ' davlati kuchini kamida ' + q.pct + '% ga tushiring.<br>' +
        'Boshlang\'ich kuch: <b>' + q.baseStr + '</b> → maqsad: <b>≤ ' + threshold + '</b> · hozir: <b>' + curStr + '</b> ' + (done ? '✅' : '⏳') +
        '<br><small>Sultonning ittifoqchi qo\'shinini hujumga yuborish yoki o\'zingiz yurish qilish orqali bajariladi.</small></div>';
      h += '<div class="x12btns">' +
        '<button type="button" class="x12btn" data-x12a="questcheck">🔄 Holatni tekshirish</button>' +
        (done ? '<button type="button" class="x12btn p" data-x12a="questclaim">🏆 Mukofotni olish (+' + q.rewardGold + '🪙)</button>' : '<span class="x12tag">Hali bajarilmadi</span>') +
        '</div>';
    } else {
      var isFood = q.needType === 'food';
      var done2 = questDone(q);
      h += '<div class="x12note"><b>📦 Topshiriq:</b> Sultonga <b>' + q.needQty + ' ' + (isFood ? '🌾 oziq' : '🪙 oltin') + '</b> yetkazib bering.<br>' +
        'Sizda: <b>' + (isFood ? food() + ' 🌾' : gold() + '🪙') + '</b> ' + (done2 ? '✅' : '⏳') +
        '<br><small>Mukofot: ' + q.rewardGold + '🪙 va munosabat +' + q.rewardRel + '.</small></div>';
      h += '<div class="x12btns">' +
        '<button type="button" class="x12btn p" data-x12a="questclaim"' + (done2 ? '' : ' disabled') + '>📦 Yetkazib berish va mukofot olish</button>' +
        '<button type="button" class="x12btn" data-x12a="questcheck">🔄 Holatni tekshirish</button>' +
        '</div>';
    }
    h += '<div class="x12btns" style="margin-top:6px"><button type="button" class="x12btn" data-x12a="close">⬅️ Orqaga</button></div>';
    showModal(h);
  }
  function claimQuest() {
    if (!view || view.type !== 'quest') return;
    var q = getQuest(view.realm);
    if (q.rewarded) return;
    if (!questDone(q)) { toast('⏳ Topshiriq hali bajarilmagan.', 2200); renderQuest(); return; }
    if (q.type === 'deliver') {
      if (q.needType === 'food') {
        var K = K4();
        if (!K || !K.state || (K.state.food || 0) < q.needQty) { toast('⚠️ Oziq yetarli emas.', 2200); renderQuest(); return; }
        K.state.food -= q.needQty;
      } else {
        if (gold() < q.needQty) { toast('⚠️ Oltin yetarli emas.', 2200); renderQuest(); return; }
        GameState.gold -= q.needQty;
      }
    }
    q.rewarded = true;
    GameState.gold += q.rewardGold || 0;
    var rel = addRelation(view.realm, q.rewardRel || 25);
    saveST(); saveEconomy();
    toast('🏆 Topshiriq bajarildi! Mukofot: +' + (q.rewardGold || 0) + '🪙 · Munosabat +' + (q.rewardRel || 25) + ' (' + rel + ').', 3600);
    renderQuest();
    refreshX11();
  }

  /* ---------- NPC SUHBATLARI ---------- */
  var NPC_DEFS = [
    { id: 'bozor', name: 'Bozor sotuvchisi', icon: '🧑\u200d🌾' },
    { id: 'qoriqchi', name: "Qo'riqchi", icon: '🛡️' },
    { id: 'donishmand', name: 'Donishmand', icon: '🧙' }
  ];
  function renderNpc() {
    if (!view || view.type !== 'npc') return;
    var pr = view.prov;
    var h = '<div class="x12head"><div><b>💬 ' + esc(pr.name) + ' ahboblari</b><small>Kim bilan gaplashmoqchisiz?</small></div>' +
      '<button type="button" class="x12x" data-x12a="close">✕</button></div>';
    if (view.text) h += '<div class="x12note">' + esc(view.text) + '</div>';
    h += '<div class="x12btns" style="flex-direction:column">';
    for (var i = 0; i < NPC_DEFS.length; i++) {
      var n = NPC_DEFS[i];
      h += '<button type="button" class="x12btn x12npc' + (view.npc === n.id ? ' on' : '') + '" data-x12a="npctalk" data-npc="' + n.id + '">' + n.icon + ' ' + n.name + '</button>';
    }
    h += '</div><div class="x12btns" style="margin-top:6px"><button type="button" class="x12btn" data-x12a="close">⬅️ Orqaga</button></div>';
    showModal(h);
  }
  function talkNpc(npc) {
    if (!view || view.type !== 'npc') return;
    var pr = view.prov;
    var c = cityState(pr);
    var key = npc;
    var now = Date.now();
    var last = c.npcT[key] || 0;
    var canGift = (now - last) > 90000;
    var text = '';
    if (npc === 'bozor') {
      text = pick([
        '"Sohibqiron, bozorda bugun savdo jonlandi! Molingizni shu shaharda sotsangiz, foydali bo\'ladi."',
        '"Bozor binosi bo\'lsa, savdo narxlari yanada yaxshi bo\'ladi, deb eshitdim."',
        '"Buyuk karvonlar har hafta kelib turadi. Molingiz ko\'paysa, oltin ham ko\'payadi."'
      ]);
      if (canGift) {
        GameState.gold += 8;
        c.npcT[key] = now;
        saveST(); saveEconomy();
        text += ' Sotuvchi sizga 8🪙 sovg\'a qildi.';
      }
    } else if (npc === 'qoriqchi') {
      var x3 = X3(), weakest = null;
      if (x3 && x3.realms) {
        for (var i = 0; i < x3.realms.length; i++) {
          var R = x3.realms[i];
          if (R.id === 'temur' || R.id === pr.realm) continue;
          if (!weakest || (R.str || 0) < (weakest.str || 0)) weakest = R;
        }
      }
      text = weakest
        ? '"Atrofni kuzatyapman. Hozir eng kuchsiz davlat — ' + weakest.name + ' (kuchi ~' + weakest.str + '). Ehtiyot bo\'ling."'
        : '"Atrof tinch, Sohibqiron. Shahar qo\'riqchilari joyida."';
      if (canGift) {
        c.npcT[key] = now; saveST();
        text += ' Qo\'riqchi sizga yo\'l ko\'rsatdi.';
      }
    } else {
      text = pick([
        '"Sulton bilan munosabatni sovg\'a va topshiriqlar orqali yaxshilash mumkin. Ittifoq uchun +20 munosabat kerak."',
        '"Tun va yomg\'irli havoda yo\'l uzoqroq tuyuladi — otda yurish tezroq."',
        '"Shaharni rivojlantirsangiz, soliq daromadi oshadi. Bozor binosi savdoni jonlantiradi."'
      ]);
      if (canGift) {
        c.npcT[key] = now; saveST();
        var found = rndInt(5, 12);
        var K = K4();
        if (K && K.state) { K.state.food = (K.state.food || 0) + found; saveEconomy(); text += ' Donishmand sizga ' + found + '🌾 oziq sovg\'a qildi.'; }
      }
    }
    view.npc = npc;
    view.text = text;
    renderNpc();
  }

  /* ---------- MARCH (ITTIFOQCHI QO'SHINI) ---------- */
  var marches = [];
  function realmCapitalPos(id) {
    var x7 = X7(), x10 = X10();
    var ms = (x10 && x10.MS) || 0.2727;
    if (x7 && x7.provinces) {
      var p = null;
      for (var i = 0; i < x7.provinces.length; i++) {
        var pr = x7.provinces[i];
        if (pr.realm === id && pr.city) { p = pr; break; }
        if (pr.realm === id && !p) p = pr;
      }
      if (p) return { x: p.x * ms, z: p.z * ms };
    }
    var R = realmById(id);
    if (R && x10 && x10.geoMap) {
      var g = x10.geoMap(R.lon, R.lat);
      return { x: g.x, z: g.z };
    }
    return { x: 0, z: 0 };
  }
  function makeBox(w, h, d, color, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: color }));
    m.position.set(x || 0, y || 0, z || 0);
    return m;
  }
  function makeMarchVisual(fromId, targetId) {
    var g = new THREE.Group();
    var A = realmById(fromId);
    var col = (A && A.col) || 0x1e8449;
    // ot va chavandoz
    g.add(makeBox(0.55, 0.5, 1.15, 0x3a2a1c, 0, 1.15, 0));
    g.add(makeBox(0.28, 0.8, 0.28, 0x3a2a1c, 0, 0.6, 0.42));
    g.add(makeBox(0.28, 0.8, 0.28, 0x3a2a1c, 0, 0.6, -0.42));
    g.add(makeBox(0.32, 0.7, 0.36, col, 0, 2.05, 0));
    g.add(makeBox(0.3, 0.3, 0.3, 0xe0b48a, 0, 2.58, 0));
    g.add(makeBox(0.34, 0.16, 0.34, 0xd4a347, 0, 2.82, 0));
    // bayroq
    g.add(makeBox(0.07, 2.5, 0.07, 0x5b4026, 0.45, 2.5, 0.3));
    var flag = makeBox(0.95, 0.62, 0.05, col, 0.95, 3.35, 0.3);
    g.add(flag);
    g.add(makeBox(1.05, 0.08, 0.09, 0xd4a347, 0.95, 3.67, 0.3));
    // yorliq
    try {
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
      var c2 = cv.getContext('2d');
      c2.fillStyle = 'rgba(15,10,5,.78)'; c2.fillRect(0, 0, 256, 64);
      c2.strokeStyle = '#d4a347'; c2.lineWidth = 4; c2.strokeRect(2, 2, 252, 60);
      c2.font = 'bold 23px sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillStyle = '#ffe08a';
      var lbl = (A ? A.short || A.name : fromId) + ' → ' + (realmById(targetId) ? realmById(targetId).short || realmById(targetId).name : targetId);
      c2.fillText(lbl.slice(0, 20), 128, 34);
      var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
      sp.position.set(0, 5.1, 0); sp.scale.set(10.6, 2.65, 1); sp.renderOrder = 26;
      g.add(sp);
    } catch (e) {}
    return g;
  }
  function startMarch(fromId, targetId) {
    if (!fromId || !targetId || fromId === targetId) return;
    var sc = (typeof scene !== 'undefined') ? scene : (X3() && X3().scene);
    if (!sc) return;
    var a = realmCapitalPos(fromId), b = realmCapitalPos(targetId);
    var g = makeMarchVisual(fromId, targetId);
    g.name = 'x12_march';
    g.position.set(a.x, heightAt(a.x, a.z) + 0.2, a.z);
    sc.add(g);
    marches.push({
      from: fromId, target: targetId, group: g, t: 0, dur: 34,
      sx: a.x, sz: a.z, ex: b.x, ez: b.z, resolved: false
    });
    toast('🐎 ' + (realmById(fromId) ? realmById(fromId).name : fromId) + ' qo\'shini ' +
      (realmById(targetId) ? realmById(targetId).name : targetId) + ' tomon yo\'lga chiqdi!', 3200);
  }
  function removeMarch(m) {
    if (m.group && m.group.parent) m.group.parent.remove(m.group);
    m.group.traverse(function (o) {
      if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
      if (o.material) {
        if (o.material.map) { try { o.material.map.dispose(); } catch (e) {} }
        try { o.material.dispose(); } catch (e) {}
      }
    });
  }
  function resolveMarch(m) {
    var A = realmById(m.from), D = realmById(m.target);
    if (!A || !D) { removeMarch(m); return; }
    var ratio = (A.str || 1000) / Math.max(1, D.str || 1000);
    var chance = clamp(0.34 + (ratio - 0.75) * 0.38, 0.18, 0.86);
    var win = Math.random() < chance;
    if (win) {
      var oldD = D.str || 0;
      D.str = Math.max(220, Math.round(oldD * 0.82));
      A.str = Math.max(200, Math.round((A.str || 1000) * 0.94));
      addRelation(m.from, 6);
      toast('⚔️ ' + A.name + ' qo\'shini g\'alaba qozondi! ' + D.name + ' kuchi: ' + oldD + ' → ' + D.str, 4200);
    } else {
      var oldA = A.str || 0;
      A.str = Math.max(200, Math.round(oldA * 0.9));
      D.str = Math.max(220, Math.round((D.str || 1000) * 0.95));
      toast('🏳️ ' + A.name + ' qo\'shini ' + D.name + ' mudofaasida mag\'lub bo\'ldi. Kuch: ' + oldA + ' → ' + A.str, 4200);
    }
    removeMarch(m);
    refreshX11();
    if (view && (view.type === 'quest' || view.type === 'market')) renderView();
  }
  function tickMarches(dt) {
    var sc = (typeof scene !== 'undefined') ? scene : (X3() && X3().scene);
    var show = mapIn() && !interiorActive();
    for (var i = marches.length - 1; i >= 0; i--) {
      var m = marches[i];
      if (m.group) m.group.visible = show;
      m.t += dt / m.dur;
      if (m.t >= 1) { resolveMarch(m); marches.splice(i, 1); continue; }
      var t = m.t;
      var x = m.sx + (m.ex - m.sx) * t, z = m.sz + (m.ez - m.sz) * t;
      var y = heightAt(x, z) + 0.15;
      if (m.group) {
        m.group.position.set(x, y, z);
        m.group.rotation.y = Math.atan2(m.ex - m.sx, m.ez - m.sz);
      }
    }
  }

  /* ---------- OB-HAVO VA TUN / KUN ---------- */
  var PHASES = [
    { id: 'tong', name: 'Tong', icon: '🌅', speed: 1.0, tint: 'rgba(255,170,80,0.08)' },
    { id: 'kun', name: 'Kunduz', icon: '☀️', speed: 1.0, tint: 'rgba(255,240,190,0.02)' },
    { id: 'kech', name: 'Kech', icon: '🌇', speed: 0.98, tint: 'rgba(130,55,20,0.13)' },
    { id: 'tun', name: 'Tun', icon: '🌙', speed: 0.94, tint: 'rgba(8,16,48,0.36)' }
  ];
  var WEATHERS = [
    { id: 'clear', name: 'Ochiq', icon: '🌤️', speed: 1.0, css: '' },
    { id: 'rain', name: "Yomg'ir", icon: '🌧️', speed: 0.88, css: 'wx-rain', bg: 'repeating-linear-gradient(105deg, rgba(190,220,255,.22) 0px, rgba(190,220,255,.22) 1px, transparent 2px, transparent 10px)' },
    { id: 'fog', name: 'Tuman', icon: '🌫️', speed: 0.92, css: 'wx-fog', bg: 'linear-gradient(180deg, rgba(220,228,224,.22), rgba(220,228,224,.08))' },
    { id: 'wind', name: 'Shamol', icon: '💨', speed: 0.95, css: 'wx-wind', bg: 'linear-gradient(100deg, rgba(230,200,140,.10), transparent 55%)' }
  ];
  var WX = {
    phase: Math.floor(Date.now() / 75000) % PHASES.length,
    weather: Math.floor(Math.random() * WEATHERS.length),
    phaseT: 0, weatherT: 0, hudT: 0
  };
  function weatherSpeed() {
    var p = PHASES[WX.phase], w = WEATHERS[WX.weather];
    return (p ? p.speed : 1) * (w ? w.speed : 1);
  }
  function applyWeatherVisual() {
    if (!wxEl || !wxBadge) return;
    var p = PHASES[WX.phase], w = WEATHERS[WX.weather];
    var showWx = mapIn() && !interiorActive();
    wxEl.className = 'x12ov' + (showWx ? ' on' : '') + (showWx && w.css ? ' ' + w.css : '');
    if (showWx) {
      wxEl.style.backgroundImage = w.bg || '';
      wxEl.style.backgroundColor = p.tint;
    }
    wxBadge.className = (GameState.started && showWx) ? 'on' : '';
    wxBadge.innerHTML = p.icon + ' ' + p.name + ' · ' + w.icon + ' ' + w.name +
      (weatherSpeed() < 0.999 ? ' <small>yurish ×' + weatherSpeed().toFixed(2) + '</small>' : '');
  }
  function tickWeather(dt) {
    WX.phaseT += dt;
    WX.weatherT += dt;
    if (WX.phaseT >= 75) {
      WX.phaseT = 0;
      WX.phase = (WX.phase + 1) % PHASES.length;
      if (GameState.started && mapIn() && !interiorActive()) {
        var p = PHASES[WX.phase];
        toast(p.icon + ' ' + p.name + ' boshlandi.' + (p.id === 'tun' ? " Ko'rinish pasaydi, yurish sekinlashdi." : ''), 2200);
      }
      applyWeatherVisual();
    }
    if (WX.weatherT >= 55) {
      WX.weatherT = 0;
      var oldW = WX.weather;
      var tries = 0;
      while (WX.weather === oldW && tries++ < 4) WX.weather = Math.floor(Math.random() * WEATHERS.length);
      if (GameState.started && mapIn() && !interiorActive()) {
        var w = WEATHERS[WX.weather];
        toast(w.icon + ' Havo: ' + w.name + (w.speed < 1 ? ' — yurish sekinlashadi.' : '.'), 2200);
      }
      applyWeatherVisual();
    }
    WX.hudT += dt;
    if (WX.hudT > 0.35) { WX.hudT = 0; applyWeatherVisual(); }
  }

  /* ---------- ASOSIY SIKLGA ULANISH ---------- */
  var _upp12 = typeof updateProjectilesAndParticles === 'function' ? updateProjectilesAndParticles : null;
  updateProjectilesAndParticles = function (dt) {
    if (_upp12) _upp12(dt);
    try { tick12(dt || 0); } catch (e) {
      if (!tick12.err) { tick12.err = 1; console.error('extras12 tick:', e); }
    }
  };
  function tick12(dt) {
    tickMarches(dt);
    tickWeather(dt);
  }

  /* ---------- MODAL HARAKATLARI ---------- */
  function onModalAction(act, el) {
    if (act === 'close') { closeModal(); return; }
    if (!view) return;
    if (view.type === 'market') {
      var pr = view.prov;
      var qty = view.qty || 1;
      var g = ensureGoodsObj();
      if (!g) { toast('⚠️ Savdo tizimi yuklanmagan.', 2200); return; }
      if (act === 'mqty') { view.qty = parseInt(el.getAttribute('data-q'), 10) || 1; renderMarket(); return; }
      if (act === 'buy') {
        var gid = el.getAttribute('data-id'), base = parseInt(el.getAttribute('data-base'), 10) || 10;
        var bp = buyPriceFor(pr, gid, base) * qty;
        if (gold() < bp) { toast('⚠️ Oltin yetarli emas: ' + bp + '🪙 kerak.', 2200); return; }
        GameState.gold -= bp;
        g[gid] = (g[gid] || 0) + qty;
        saveEconomy();
        toast('🛒 +' + qty + ' ' + (goodsDefs().filter(function (x) { return x.id === gid; })[0] || {}).name + ' sotib olindi.', 1800);
        renderMarket();
      } else if (act === 'sell') {
        var sid = el.getAttribute('data-id'), sbase = parseInt(el.getAttribute('data-base'), 10) || 10;
        if ((g[sid] || 0) < qty) { toast('⚠️ Omborda yetarli mol yo\'q.', 2000); return; }
        var sp = sellPriceFor(pr, sid, sbase) * qty;
        g[sid] -= qty;
        GameState.gold += sp;
        saveEconomy();
        toast('💰 +' + sp + '🪙 ga sotildi.', 1800);
        renderMarket();
      } else if (act === 'foodbuy') {
        if (gold() < 18) { toast('⚠️ 18🪙 kerak.', 2000); return; }
        GameState.gold -= 18;
        var K = K4(); if (K && K.state) K.state.food = (K.state.food || 0) + 20;
        saveEconomy(); toast('🌾 +20 oziq sotib olindi.', 1800); renderMarket();
      } else if (act === 'foodsell') {
        if (food() < 20) { toast('⚠️ 20🌾 oziq yo\'q.', 2000); return; }
        var K2 = K4(); if (K2 && K2.state) K2.state.food = Math.max(0, (K2.state.food || 0) - 20);
        GameState.gold += 12;
        saveEconomy(); toast('💰 +12🪙 ga 20🌾 sotildi.', 1800); renderMarket();
      }
    } else if (view.type === 'build') {
      var pr2 = view.prov;
      var c = cityState(pr2);
      if (act === 'cityup') {
        var lvl = cityLevel(c);
        var up = CITY_UP_COST[lvl];
        if (!up) return;
        if (!pay(up)) { toast('⚠️ Resurs yetarli emas: ' + costTxt(up), 2200); return; }
        c.lvl = lvl + 1;
        saveST(); saveEconomy();
        toast('🏗️ ' + pr2.name + ': yangi daraja — ' + CITY_LEVELS[c.lvl - 1].name + '!', 2800);
        renderBuild(); refreshX11();
      } else if (act === 'citybuild') {
        var key = el.getAttribute('data-b');
        var b = BUILDINGS[key];
        if (!b || c.buildings[key]) return;
        if (!pay(b.cost)) { toast('⚠️ Resurs yetarli emas: ' + costTxt(b.cost), 2200); return; }
        c.buildings[key] = true;
        saveST(); saveEconomy();
        toast(b.icon + ' ' + b.name + ' qurildi! ' + b.desc, 3000);
        renderBuild(); refreshX11();
      }
    } else if (view.type === 'quest') {
      if (act === 'questnew') {
        var realmId = view.realm;
        var old = ST.quests[realmId];
        if (old && old.rewarded) {
          var q = makeQuest(realmId);
          q.id = realmId + '_' + (Date.now() % 100000);
          ST.quests[realmId] = q;
          saveST();
          toast('📜 Yangi topshiriq olindi.', 2200);
        }
        renderQuest();
      } else if (act === 'questcheck') {
        renderQuest();
      } else if (act === 'questclaim') {
        claimQuest();
      }
    } else if (view.type === 'npc') {
      if (act === 'npctalk') {
        talkNpc(el.getAttribute('data-npc'));
      }
    }
  }

  /* ---------- TASHQI HODISALAR ---------- */
  window.addEventListener('x11:attack', function (e) {
    var d = e && e.detail ? e.detail : null;
    if (!d || !d.attacker || !d.target) return;
    if (isAllied(d.attacker)) addRelation(d.attacker, 10);
    startMarch(d.attacker, d.target);
    if (view && (view.type === 'quest' || view.type === 'market')) renderView();
  });

  function blockWorldMap() {
    if (modal && modal.classList.contains('on')) return true;
    var m11 = document.getElementById('x11m');
    if (m11 && m11.classList.contains('on')) return true;
    return false;
  }

  /* ---------- ISHGA TUSHIRISH ---------- */
  injectUI();
  applyWeatherVisual();

  window.__X12 = {
    renderHook: renderHook,
    blockWorldMap: blockWorldMap,
    onBack: function () {
      if (modal && modal.classList.contains('on')) { closeModal(); return true; }
      return false;
    },
    weatherSpeed: weatherSpeed,
    state: ST,
    relation: relation,
    addRelation: addRelation,
    openMarket: function (pr) { view = { type: 'market', prov: pr, qty: 1 }; renderMarket(); },
    closeModal: closeModal,
    marches: function () { return marches; }
  };
})();
