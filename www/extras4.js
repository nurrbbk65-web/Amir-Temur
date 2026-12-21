/* ============================================================
   extras4.js — Qirollik: qasr, qishloq rivoji, savdo-sotiq, yurishlar
   Asosiy o'yin kodini buzmasdan ustidan qo'shiladi (extras3 dan keyin).
   ============================================================ */
(function () {
  'use strict';

  var SAVE_KEY = 'k4_saltanat_v1';

  /* ---------- MA'LUMOTLAR ---------- */
  var VILLAGES = [
    { name: 'Kichik qishloq', icon: '🏘️', pop: 80, income: 6, desc: "Bir necha uy, kichik bozor va soliq yig'uvchi." },
    { name: 'Katta qishloq', icon: '🏡', pop: 180, income: 12, desc: "Hunarmandlar ko'paydi, savdo karvonlari kela boshladi." },
    { name: 'Shaharcha', icon: '🏘️', pop: 400, income: 22, desc: "Devor bilan o'ralgan shaharcha, bozor kengaydi." },
    { name: 'Shahar', icon: '🏙️', pop: 800, income: 40, desc: "Yirik savdo markazi, qasr qurishga tayyor." },
    { name: 'Poytaxt', icon: '🌆', pop: 1500, income: 70, desc: "Sohibqiron saltanatining ulug' poytaxti!" }
  ];
  var VILLAGE_COST = {
    1: { gold: 120, food: 30 },
    2: { gold: 280, food: 80, goods: 12 },
    3: { gold: 560, food: 170, goods: 28 },
    4: { gold: 1100, food: 320, goods: 55 }
  };
  var PALACES = [
    { name: 'Chodir', icon: '⛺', desc: "Oddiy chodir." },
    { name: "Kichik Qal'a", icon: '🏰', desc: "Tosh devorli qal'a, taxt zali va maslahatchilar." },
    { name: 'Qasr', icon: '🏯', desc: "Oltin bezakli qasr, keng taxt zali va savdo devoni." },
    { name: "Ulug' Saroy", icon: '👑', desc: "Sohibqironning ulug' saroyi — saltanat markazi!" }
  ];
  var PALACE_COST = {
    1: { gold: 350, goods: 20, reqVillage: 2 },
    2: { gold: 950, goods: 55, reqVillage: 4 }
  };
  var GOODS = [
    { id: 'grain', name: "Bug'doy", icon: '🌾', base: 6 },
    { id: 'silk', name: 'Ipak', icon: '🧵', base: 18 },
    { id: 'spice', name: 'Ziravor', icon: '🌶️', base: 14 },
    { id: 'horse', name: 'Ot', icon: '🐎', base: 42 },
    { id: 'iron', name: 'Temir', icon: '⚒️', base: 12 },
    { id: 'jewel', name: 'Zeb-ziynat', icon: '💎', base: 58 }
  ];
  var STATES = [
    { id: 'xorazm', name: 'Xorazm', city: 'Urganch', col: 0x16a085, special: 'silk', mods: { grain: 1.1, silk: 0.65, spice: 0.9, horse: 1.15, iron: 1.05, jewel: 1.2 } },
    { id: 'moguliston', name: "Mo'g'uliston", city: 'Olmaliq', col: 0x2e86c1, special: 'horse', mods: { grain: 1.15, silk: 1.1, spice: 1.1, horse: 0.65, iron: 0.9, jewel: 1.15 } },
    { id: 'eron', name: 'Eron', city: 'Isfahon', col: 0x1e8449, special: 'jewel', mods: { grain: 1.1, silk: 0.9, spice: 0.8, horse: 1.1, iron: 1.0, jewel: 0.68 } },
    { id: 'oltinorda', name: "Oltin O'rda", city: 'Saroy', col: 0xd4ac0d, special: 'grain', mods: { grain: 0.7, silk: 1.15, spice: 1.2, horse: 0.95, iron: 0.75, jewel: 1.2 } },
    { id: 'gruziya', name: 'Gruziya', city: 'Tiflis', col: 0x7d3c98, special: 'iron', mods: { grain: 1.15, silk: 1.1, spice: 1.1, horse: 0.9, iron: 0.8, jewel: 0.95 } },
    { id: 'hindiston', name: 'Hindiston', city: 'Dehli', col: 0xe67e22, special: 'spice', mods: { grain: 1.2, silk: 0.8, spice: 0.65, horse: 1.2, iron: 1.15, jewel: 0.85 } },
    { id: 'misr', name: 'Misr (Mamluklar)', city: 'Dimashq', col: 0x2c3e50, special: 'grain', mods: { grain: 0.72, silk: 0.95, spice: 0.9, horse: 1.1, iron: 1.05, jewel: 1.05 } },
    { id: 'usmonli', name: 'Usmonlilar', city: 'Ankara', col: 0x922b21, special: 'iron', mods: { grain: 1.1, silk: 1.05, spice: 1.0, horse: 0.85, iron: 0.7, jewel: 0.95 } }
  ];

  /* ---------- HOLAT ---------- */
  var K = {
    villageLevel: 1,
    palaceLevel: 1,
    food: 60,
    population: 80,
    goods: { grain: 15, silk: 5, spice: 0, horse: 0, iron: 0, jewel: 0 },
    tradeDeals: {},
    taxT: 0,
    tradeT: 0,
    saveT: 0,
    _tab: 'village',
    _tradeState: 'xorazm',
    _tradeQty: 1
  };

  function loadK() {
    try {
      var j = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (j.villageLevel) K.villageLevel = Math.max(1, Math.min(5, j.villageLevel | 0));
        if (j.palaceLevel) K.palaceLevel = Math.max(1, Math.min(3, j.palaceLevel | 0));
        if (typeof j.food === 'number') K.food = j.food;
        if (typeof j.population === 'number') K.population = j.population;
        if (j.goods && typeof j.goods === 'object') {
          GOODS.forEach(function (g) {
            if (typeof j.goods[g.id] === 'number') K.goods[g.id] = j.goods[g.id];
          });
        }
        if (j.tradeDeals && typeof j.tradeDeals === 'object') K.tradeDeals = j.tradeDeals;
        if (typeof j.gold === 'number') GameState.gold = j.gold;
      }
    } catch (e) {}
  }
  function saveK() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        villageLevel: K.villageLevel,
        palaceLevel: K.palaceLevel,
        food: K.food,
        population: K.population,
        goods: K.goods,
        tradeDeals: K.tradeDeals,
        gold: GameState.gold
      }));
    } catch (e) {}
  }

  /* ---------- YORDAMCHILAR ---------- */
  function clampV(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function vLevel() { return clampV(K.villageLevel | 0 || 1, 1, 5); }
  function pLevel() { return clampV(K.palaceLevel | 0 || 1, 1, 3); }
  function vInfo() { return VILLAGES[vLevel() - 1]; }
  function pInfo() { return PALACES[pLevel()]; }
  function totalGoods() {
    var s = 0;
    for (var i = 0; i < GOODS.length; i++) s += K.goods[GOODS[i].id] || 0;
    return s;
  }
  function goodById(id) {
    for (var i = 0; i < GOODS.length; i++) if (GOODS[i].id === id) return GOODS[i];
    return null;
  }
  function stateById(id) {
    for (var i = 0; i < STATES.length; i++) if (STATES[i].id === id) return STATES[i];
    return STATES[0];
  }
  function priceAt(st, gid, sell) {
    var g = goodById(gid);
    if (!g) return 1;
    var p = Math.round(g.base * (st.mods[gid] || 1));
    return sell ? Math.max(1, Math.round(p * 0.92)) : p;
  }
  function canPay(c) {
    if (!c) return false;
    if (GameState.gold < (c.gold || 0)) return false;
    if ((c.food || 0) > Math.floor(K.food)) return false;
    if ((c.goods || 0) > totalGoods()) return false;
    return true;
  }
  function pay(c) {
    GameState.gold -= (c.gold || 0);
    K.food = Math.max(0, K.food - (c.food || 0));
    var need = c.goods || 0;
    if (need > 0) {
      for (var i = GOODS.length - 1; i >= 0 && need > 0; i--) {
        var id = GOODS[i].id, have = K.goods[id] || 0;
        var take = Math.min(have, need);
        K.goods[id] = have - take; need -= take;
      }
    }
  }
  function costText(c) {
    if (!c) return '';
    var parts = [];
    if (c.gold) parts.push('🪙 ' + c.gold);
    if (c.food) parts.push('🌾 ' + c.food);
    if (c.goods) parts.push('📦 ' + c.goods);
    return parts.join(' · ');
  }

  /* ---------- QISHLOQ VA QASR RIVOJI ---------- */
  function upgradeVillage() {
    var lv = vLevel();
    if (lv >= 5) { showToast("🏘️ Qishloq allaqachon poytaxt darajasida!"); return; }
    var c = VILLAGE_COST[lv];
    if (!canPay(c)) { showToast('⚠️ Yetarli resurs yo\'q! Kerak: ' + costText(c)); return; }
    pay(c);
    K.villageLevel = lv + 1;
    K.population = Math.max(K.population, VILLAGES[lv].pop);
    saveK(); AudioSys.coin();
    showToast('🏘️ Qishloq rivojlandi: ' + VILLAGES[lv].name + '!');
    if (GameState.sceneMode === 'steppe') {
      var px = playerGroup.position.x, pz = playerGroup.position.z;
      loadSteppeScene();
      playerGroup.position.set(px, 0, pz);
    }
    openKingdomPanel('village');
  }

  function upgradePalace() {
    var lv = pLevel();
    if (lv >= 3) { showToast("👑 Bu allaqachon Ulug' Saroy!"); return; }
    var c = PALACE_COST[lv];
    if (!c) return;
    if (vLevel() < c.reqVillage) {
      showToast('⚠️ Avval qishloqni rivojlantiring: kamida Lv.' + c.reqVillage + ' kerak.');
      return;
    }
    if (!canPay(c)) { showToast('⚠️ Yetarli resurs yo\'q! Kerak: ' + costText(c)); return; }
    pay(c);
    K.palaceLevel = lv + 1;
    saveK(); AudioSys.coin();
    showToast('🏯 ' + PALACES[K.palaceLevel].name + ' qurildi!');
    if (GameState.sceneMode === 'palace') {
      loadRoyalScene();
    } else if (GameState.sceneMode === 'steppe') {
      var px = playerGroup.position.x, pz = playerGroup.position.z;
      loadSteppeScene();
      playerGroup.position.set(px, 0, pz);
    }
    openKingdomPanel('palace');
  }

  /* ---------- SAVDO-SOTIQ ---------- */
  function buyGood(stId, gid, qty) {
    qty = Math.max(1, qty | 0);
    var st = stateById(stId), g = goodById(gid);
    if (!st || !g) return;
    var cost = priceAt(st, gid, false) * qty;
    if (GameState.gold < cost) { showToast('⚠️ Oltin yetarli emas! Kerak: ' + cost + '🪙'); return; }
    GameState.gold -= cost;
    K.goods[gid] = (K.goods[gid] || 0) + qty;
    saveK(); AudioSys.coin();
    showToast(g.icon + ' ' + qty + ' ' + g.name + ' sotib olindi (−' + cost + '🪙)');
    refreshKingdomPanel();
  }
  function sellGood(stId, gid, qty) {
    qty = Math.max(1, qty | 0);
    var st = stateById(stId), g = goodById(gid);
    if (!st || !g) return;
    if ((K.goods[gid] || 0) < qty) { showToast('⚠️ Omborda yetarli ' + g.name + ' yo\'q!'); return; }
    var gain = priceAt(st, gid, true) * qty;
    K.goods[gid] = (K.goods[gid] || 0) - qty;
    GameState.gold += gain;
    saveK(); AudioSys.coin();
    showToast('💰 ' + qty + ' ' + g.name + ' sotildi (+' + gain + '🪙)');
    refreshKingdomPanel();
  }
  function makeDeal(stId) {
    var st = stateById(stId);
    if (K.tradeDeals[stId]) { showToast('🤝 ' + st.name + ' bilan bitim allaqachon bor.'); return; }
    var cost = 150;
    if (GameState.gold < cost) { showToast('⚠️ Savdo bitimi uchun 150🪙 kerak!'); return; }
    GameState.gold -= cost;
    K.tradeDeals[stId] = true;
    saveK(); AudioSys.coin();
    showToast('🤝 ' + st.name + ' bilan savdo bitimi tuzildi! Har 30 soniyada karvon foyda keltiradi.');
    refreshKingdomPanel();
  }

  /* ---------- DAVRIY O'SISH VA DAROMAD ---------- */
  function kingdomTick(dt) {
    if (!GameState.started) return;
    if (window.__X3 && GameState.sceneMode === 'palace') {
      if (window.__X3.root) window.__X3.root.visible = false;
      if (window.__X3.state) window.__X3.state.orderSnooze = 1e15;
    }
    var info = vInfo();
    var maxPop = info.pop * 1.5 + pLevel() * 120;
    if (K.population < maxPop) K.population = Math.min(maxPop, K.population + dt * (0.2 + vLevel() * 0.06));
    K.food += dt * (0.09 + vLevel() * 0.025);

    K.taxT += dt;
    if (K.taxT >= 20) {
      K.taxT = 0;
      var inc = Math.round(info.income + K.population * 0.015 + pLevel() * 2);
      GameState.gold += inc;
      showToast('💰 Soliq yig\'ildi: +' + inc + ' oltin');
      updateHUD(); saveK();
    }
    K.tradeT += dt;
    if (K.tradeT >= 30) {
      K.tradeT = 0;
      var deals = 0;
      for (var k in K.tradeDeals) if (K.tradeDeals[k]) deals++;
      if (deals > 0) {
        var profit = deals * (8 + vLevel() * 2);
        GameState.gold += profit;
        showToast('🐪 Savdo karvonlari foydasi: +' + profit + ' oltin');
        updateHUD(); saveK();
      }
    }
    K.saveT += dt;
    if (K.saveT >= 5) { K.saveT = 0; saveK(); }
  }

  /* ---------- UI ---------- */
  var modal = null, kbox = null, hud = null;

  function injectKingdomUI() {
    var css =
      '#k4m{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.62);z-index:9400;touch-action:none}' +
      '#k4m .box{background:#241808;border:2px solid #c9a227;border-radius:14px;color:#f3e3b5;font:13px/1.45 sans-serif;width:min(94vw,660px);max-height:86vh;overflow:auto;padding:10px;touch-action:pan-y;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;box-shadow:0 8px 30px rgba(0,0,0,.7)}' +
      '#k4m .k4head{position:sticky;top:-10px;margin:-10px -10px 6px;padding:7px 9px;background:#241808;display:flex;justify-content:space-between;align-items:center;gap:8px;z-index:3;border-bottom:1px solid rgba(201,162,39,.4)}' +
      '#k4m .k4head b{color:#ffe08a;font-size:15px}' +
      '#k4m .k4res{font-size:12px;color:#ffe9b0;background:rgba(122,90,20,.35);border:1px solid rgba(201,162,39,.4);border-radius:8px;padding:4px 8px;margin-bottom:6px;line-height:1.6}' +
      '#k4m .k4tabs{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:7px}' +
      '#k4m .k4btn{background:#7a5a14;border:1px solid #e0b93c;color:#fff3c9;border-radius:8px;padding:5px 9px;margin:2px;font-size:12px;touch-action:manipulation;cursor:pointer}' +
      '#k4m .k4btn.g{background:#1e6b3a}#k4m .k4btn.r{background:#8b2a22}#k4m .k4btn.b{background:#1f4e78}' +
      '#k4m .k4btn.on{background:#9c6a25;border-color:#ffe082;box-shadow:0 0 8px rgba(255,213,115,.45)}' +
      '#k4m .k4btn[disabled]{opacity:.4}' +
      '#k4m .k4row{display:flex;gap:6px;align-items:center;justify-content:space-between;border-bottom:1px solid rgba(201,162,39,.22);padding:5px 0;flex-wrap:wrap}' +
      '#k4m .k4card{background:rgba(12,23,38,.65);border:1px solid rgba(201,162,39,.35);border-radius:10px;padding:7px 9px;margin:6px 0}' +
      '#k4m small{color:#c9b58e}' +
      '#k4hud{position:fixed;left:8px;top:86px;z-index:11;pointer-events:none;display:none;background:rgba(16,30,48,.82);border:1px solid rgba(212,163,71,.7);border-radius:6px;padding:3px 8px;font-size:11px;font-weight:700;color:#f3e5cb;line-height:1.55;max-width:48vw}' +
      '#k4hud b{color:#ffd573}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    modal = document.createElement('div'); modal.id = 'k4m';
    modal.innerHTML = '<div class="box" id="k4box"></div>';
    document.body.appendChild(modal);
    kbox = modal.querySelector('#k4box');

    hud = document.createElement('div'); hud.id = 'k4hud';
    document.body.appendChild(hud);

    modal.addEventListener('click', function (e) {
      var el = e.target.closest ? e.target.closest('[data-k4]') : null;
      if (!el) { if (e.target === modal) closeKingdomPanel(); return; }
      var act = el.getAttribute('data-k4');
      if (act === 'close') closeKingdomPanel();
      else if (act === 'tab') openKingdomPanel(el.getAttribute('data-tab'));
      else if (act === 'villageUp') upgradeVillage();
      else if (act === 'palaceUp') upgradePalace();
      else if (act === 'state') { K._tradeState = el.getAttribute('data-id'); openKingdomPanel('trade'); }
      else if (act === 'qty') { K._tradeQty = +el.getAttribute('data-q') || 1; openKingdomPanel('trade'); }
      else if (act === 'buy') buyGood(K._tradeState, el.getAttribute('data-g'), K._tradeQty);
      else if (act === 'sell') sellGood(K._tradeState, el.getAttribute('data-g'), K._tradeQty);
      else if (act === 'deal') makeDeal(K._tradeState);
      else if (act === 'campaign') {
        var id = el.getAttribute('data-id');
        closeKingdomPanel();
        var openCamp = function () {
          if (window.__X3 && window.__X3.openSetup) window.__X3.openSetup(id);
          else showToast('⚠️ Yurish tizimi hali tayyor emas');
        };
        if (GameState.sceneMode !== 'steppe') { loadSteppeScene(); setTimeout(openCamp, 140); }
        else openCamp();
      } else if (act === 'travel') {
        var R = findRealm(el.getAttribute('data-id'));
        closeKingdomPanel();
        if (R) {
          if (GameState.sceneMode !== 'steppe') loadSteppeScene();
          setTimeout(function () { if (window.__X3 && window.__X3.teleport) window.__X3.teleport(R.gx, R.gz); }, 100);
        }
      } else if (act === 'x3panel') {
        closeKingdomPanel();
        var openFull = function () {
          if (window.__X3 && window.__X3.openPanel) window.__X3.openPanel('temur');
          else showToast('⚠️ Yurish tizimi hali tayyor emas');
        };
        if (GameState.sceneMode !== 'steppe') { loadSteppeScene(); setTimeout(openFull, 140); }
        else openFull();
      }
    });
    modal.addEventListener('input', function () {});
    ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'click'].forEach(function (ev) {
      modal.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
  }

  function findRealm(id) {
    if (window.__X3 && window.__X3.realms) {
      for (var i = 0; i < window.__X3.realms.length; i++) if (window.__X3.realms[i].id === id) return window.__X3.realms[i];
    }
    return null;
  }

  function k4btn(act, text, attrs, cls) {
    return '<button class="k4btn ' + (cls || '') + '" data-k4="' + act + '" ' + (attrs || '') + '>' + text + '</button>';
  }

  function renderKingdomPanel() {
    var tab = K._tab || 'village';
    var res = '🪙 <b>' + Math.floor(GameState.gold) + '</b> &nbsp; 🌾 <b>' + Math.floor(K.food) + '</b> &nbsp; 📦 <b>' + totalGoods() + '</b> &nbsp; 👥 <b>' + Math.floor(K.population) + '</b> &nbsp; ' + pInfo().icon + ' <b>' + pInfo().name + '</b> · 🏘️ <b>' + vInfo().name + '</b>';
    var h = '<div class="k4head"><b>👑 Saltanat Boshqaruvi</b>' + k4btn('close', '✕ Yopish') + '</div>' +
      '<div class="k4res">' + res + '</div>' +
      '<div class="k4tabs">' +
      k4btn('tab', '🏘️ Qishloq', 'data-tab="village"', tab === 'village' ? 'on' : '') +
      k4btn('tab', '🏯 Qasr', 'data-tab="palace"', tab === 'palace' ? 'on' : '') +
      k4btn('tab', '🧺 Savdo', 'data-tab="trade"', tab === 'trade' ? 'on' : '') +
      k4btn('tab', '⚔️ Yurishlar', 'data-tab="war"', tab === 'war' ? 'on' : '') +
      '</div>';

    if (tab === 'village') {
      var lv = vLevel(), info = vInfo(), nextCost = VILLAGE_COST[lv];
      h += '<div class="k4card"><div style="font-size:15px;color:#ffe08a"><b>' + info.icon + ' ' + info.name + ' (Lv.' + lv + ')</b></div>' +
        '<div>' + info.desc + '</div>' +
        '<div style="margin-top:4px">👥 Aholi: <b>' + Math.floor(K.population) + '</b> / ' + Math.round(info.pop * 1.5 + pLevel() * 120) + '</div>' +
        '<div>💰 Soliq daromadi: har 20 soniyada ~<b>' + Math.round(info.income + K.population * 0.015 + pLevel() * 2) + '🪙</b></div>' +
        '<div>🌾 Oziq-ovqat ishlab chiqarish: +' + (0.09 + lv * 0.025).toFixed(2) + ' / sek</div></div>';
      if (nextCost) {
        h += '<div class="k4card"><b>Keyingi daraja:</b> ' + VILLAGES[lv].icon + ' ' + VILLAGES[lv].name +
          '<div>Kerak: ' + costText(nextCost) + '</div>' +
          '<div style="margin-top:5px">' + k4btn('villageUp', '🏘️ Qishloqni rivojlantirish', '', canPay(nextCost) ? 'g' : '') + '</div></div>';
      } else {
        h += '<div class="k4card"><b>🏆 Qishloq eng yuqori darajada — Poytaxt!</b></div>';
      }
    } else if (tab === 'palace') {
      var pl = pLevel(), pinfo = pInfo(), pcost = PALACE_COST[pl];
      h += '<div class="k4card"><div style="font-size:15px;color:#ffe08a"><b>' + pinfo.icon + ' ' + pinfo.name + ' (Lv.' + pl + ')</b></div>' +
        '<div>' + pinfo.desc + '</div>' +
        '<div style="margin-top:4px">Qasr darajasi taxt zali kengligi, maslahatchilar va savdo imkoniyatlarini oshiradi.</div></div>';
      if (pcost) {
        var reqOk = vLevel() >= pcost.reqVillage;
        h += '<div class="k4card"><b>Keyingi qurilish:</b> ' + PALACES[pl + 1].icon + ' ' + PALACES[pl + 1].name +
          '<div>Kerak: ' + costText(pcost) + ' · 🏘️ Qishloq Lv.' + pcost.reqVillage + (reqOk ? ' ✅' : ' ❌ (hozir Lv.' + vLevel() + ')') + '</div>' +
          '<div style="margin-top:5px">' + k4btn('palaceUp', '🏯 ' + (pl === 1 ? 'Qasr qurish' : "Ulug' Saroy qurish"), '', (reqOk && canPay(pcost)) ? 'g' : '') + '</div></div>';
      } else {
        h += '<div class="k4card"><b>🏆 Ulug\' Saroy qurilgan — saltanat cho\'qqisi!</b></div>';
      }
      h += '<div class="k4card"><small>Qasrga kirish: Dashtda qasr binosiga yaqinlashib "Qasrga kirish" tugmasini bosing. Ichida vazir, savdogar va sarkarda bilan gaplashish mumkin.</small></div>';
    } else if (tab === 'trade') {
      var st = stateById(K._tradeState);
      h += '<div class="k4card"><b>🧺 Savdo-sotiq</b> — davlat tanlang:<div style="margin-top:4px">';
      STATES.forEach(function (s) {
        h += k4btn('state', s.name, 'data-id="' + s.id + '"', s.id === st.id ? 'on' : '');
      });
      h += '</div></div>';
      h += '<div class="k4card"><b>' + st.name + '</b> (' + st.city + ') — maxsus mollari: ' + goodById(st.special).icon + ' ' + goodById(st.special).name +
        '<div style="margin-top:4px">Miqdor: ' + [1, 5, 10].map(function (q) { return k4btn('qty', '×' + q, 'data-q="' + q + '"', K._tradeQty === q ? 'on' : ''); }).join('') + '</div></div>';
      h += '<div class="k4card">';
      GOODS.forEach(function (g) {
        var buyP = priceAt(st, g.id, false), sellP = priceAt(st, g.id, true);
        var have = K.goods[g.id] || 0;
        h += '<div class="k4row"><div>' + g.icon + ' <b>' + g.name + '</b> <small>(ombor: ' + have + ')</small></div>' +
          '<div>' + k4btn('buy', '🛒 ' + buyP + '🪙', 'data-g="' + g.id + '"', 'g') +
          k4btn('sell', '💰 ' + sellP + '🪙', 'data-g="' + g.id + '"', 'b') + '</div></div>';
      });
      h += '</div>';
      var hasDeal = !!K.tradeDeals[st.id];
      h += '<div class="k4card">' + (hasDeal ? '✅ <b>' + st.name + '</b> bilan savdo bitimi faol — karvonlar har 30 soniyada foyda keltiradi.' :
        'Savdo bitimi tuzsangiz, karvonlar doimiy foyda keltiradi.<div style="margin-top:4px">' + k4btn('deal', '🤝 Savdo bitimi (150🪙)', '', 'g') + '</div>') + '</div>';
      h += '<div class="k4card"><small>Maslahat: arzon davlatdan sotib olib, qimmat davlatda soting (masalan, Xorazmda ipak arzon, Oltin O\'rdada qimmat).</small></div>';
    } else if (tab === 'war') {
      var X = window.__X3;
      h += '<div class="k4card"><b>⚔️ Yurishlar va fathlar</b><div>Sarkarda buyrug\'ingizni kutmoqda. Davlatni tanlab yurish boshlang.</div>';
      if (X && X.state) {
        h += '<div style="margin-top:4px">🛡️ Piyoda: <b>' + X.state.army.inf + '</b> · 🐎 Otliq: <b>' + X.state.army.cav + '</b> · 🏕️ Lagerlar: <b>' + X.state.camps.length + '</b></div>';
      }
      h += '<div style="margin-top:5px">' + k4btn('x3panel', '👑 To\'liq buyruq panelini ochish', '', 'b') + '</div></div>';
      if (X && X.realms) {
        X.realms.forEach(function (R) {
          var conq = !!(X.state && X.state.conquered && X.state.conquered[R.id]);
          h += '<div class="k4row"><div>' + (conq ? '✅ ' : '🏰 ') + '<b>' + R.name + '</b> <small>(' + R.city + ') · kuch: ' + R.str + '</small></div><div>' +
            k4btn('travel', '📍 Borish', 'data-id="' + R.id + '"') +
            (conq ? '' : k4btn('campaign', '⚔️ Yurish', 'data-id="' + R.id + '"', 'g')) + '</div></div>';
        });
      } else {
        h += '<div class="k4card"><small>Yurish tizimi o\'yin sahnalari yuklangach faollashadi. Hozircha 👑 panel orqali ham yurish qilish mumkin.</small></div>';
      }
    }
    kbox.innerHTML = h;
  }

  function openKingdomPanel(tab) {
    if (tab) K._tab = tab;
    if (window.__X3 && window.__X3.closePanel) window.__X3.closePanel();
    if (window.__X3 && window.__X3.state) window.__X3.state.panel = 'k4';
    renderKingdomPanel();
    modal.style.display = 'flex';
  }
  function closeKingdomPanel() {
    if (modal) modal.style.display = 'none';
    if (window.__X3 && window.__X3.state && window.__X3.state.panel === 'k4') window.__X3.state.panel = null;
  }
  function refreshKingdomPanel() {
    if (modal && modal.style.display === 'flex') renderKingdomPanel();
  }

  function updateKingdomHud() {
    if (!hud) return;
    hud.style.display = GameState.started ? 'block' : 'none';
    hud.innerHTML = '👑 <b>' + pInfo().name + '</b> · 🏘️ ' + vInfo().name + ' (Lv.' + vLevel() + ')<br>' +
      '🌾 ' + Math.floor(K.food) + ' · 📦 ' + totalGoods() + ' · 👥 ' + Math.floor(K.population) + ' · 🤝 ' + Object.keys(K.tradeDeals).filter(function (k) { return K.tradeDeals[k]; }).length;
  }

  /* ---------- SAHNA: QASR ICHI ---------- */
  var palaceBounds = { hw: 10, hd: 13, h: 7 };

  function makeMat(c) { return new THREE.MeshLambertMaterial({ color: c }); }

  function royalRest() {
    if (GameState.sleeping) return;
    GameState.sleeping = true;
    try { sleepOv.style.opacity = 1; } catch (e) {}
    setTimeout(function () {
      if (GameState.hour >= 12) GameState.day++;
      GameState.hour = 7; GameState.energy = 100; GameState.hp = GameState.maxHp;
      GameState.hunger = Math.max(10, GameState.hunger - 15);
      updateHUD(); saveK();
    }, 1600);
    setTimeout(function () { try { sleepOv.style.opacity = 0; } catch (e) {} }, 3000);
    setTimeout(function () {
      GameState.sleeping = false;
      showToast('☀️ Yangi kun! Kun ' + GameState.day + '. Qasrda yaxshi dam oldingiz.');
    }, 3800);
  }

  function loadRoyalScene() {
    clearWorld();
    GameState.sceneMode = 'palace';
    GameState.isMounted = false;
    updatePlayerMountVisuals();
    if (window.__X3 && window.__X3.root) window.__X3.root.visible = false;
    if (window.__X3 && window.__X3.state) window.__X3.state.orderSnooze = 1e15;

    var lv = pLevel();
    var dims = lv === 1 ? { w: 38, d: 44, h: 8 } : lv === 2 ? { w: 48, d: 52, h: 10 } : { w: 60, d: 60, h: 12 };
    var hw = dims.w / 2, hd = dims.d / 2, H = dims.h;
    palaceBounds = { hw: hw, hd: hd, h: H };

    if (lv === 1) {
      scene.background = new THREE.Color(0x1a1f2b);
      scene.fog = new THREE.FogExp2(0x1a1f2b, 0.016);
      ambientLight.color.setHex(0xd8c8a8); ambientLight.intensity = 0.82;
      dirLight.color.setHex(0xffe4b5); dirLight.intensity = 0.55;
    } else if (lv === 2) {
      scene.background = new THREE.Color(0x2a1e12);
      scene.fog = new THREE.FogExp2(0x2a1e12, 0.012);
      ambientLight.color.setHex(0xffe1b0); ambientLight.intensity = 0.9;
      dirLight.color.setHex(0xffe4b5); dirLight.intensity = 0.65;
    } else {
      scene.background = new THREE.Color(0x241a0e);
      scene.fog = new THREE.FogExp2(0x241a0e, 0.01);
      ambientLight.color.setHex(0xffe9c0); ambientLight.intensity = 1.0;
      dirLight.color.setHex(0xffe4b5); dirLight.intensity = 0.75;
    }

    var floorC = lv === 1 ? 0x6d6252 : lv === 2 ? 0xc9b48a : 0xdcc998;
    var wallC = lv === 1 ? 0x5d5346 : lv === 2 ? 0x8a7454 : 0x9c845c;
    var trimC = lv === 1 ? 0x8d7f68 : 0xd4a347;
    var carpetC = lv === 1 ? 0x154360 : lv === 2 ? 0x8c231c : 0x1f4e78;

    // Pol
    var floor = new THREE.Mesh(new THREE.BoxGeometry(dims.w, 0.3, dims.d), makeMat(floorC));
    floor.position.y = -0.15; floor.receiveShadow = true; worldGroup.add(floor);

    // Gilamlar
    function addCarpet(w, d, c, x, z, y) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), makeMat(c));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y || 0.02, z); worldGroup.add(m);
    }
    addCarpet(dims.w - 6, dims.d - 8, carpetC, 0, 0, 0.02);
    addCarpet(dims.w - 10, dims.d - 14, 0xd4a347, 0, 0, 0.03);
    addCarpet(dims.w - 13, dims.d - 18, carpetC, 0, 0, 0.04);

    // Devorlar (ichkariga qaragan)
    function addWall(w, h, x, y, z, ry, c) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), makeMat(c || wallC));
      m.position.set(x, y, z); m.rotation.y = ry; worldGroup.add(m);
    }
    addWall(dims.w, H, 0, H / 2, -hd, 0);
    addWall(dims.w, H, 0, H / 2, hd, Math.PI);
    addWall(dims.d, H, -hw, H / 2, 0, Math.PI / 2);
    addWall(dims.d, H, hw, H / 2, 0, -Math.PI / 2);

    // Shift
    var ceil = new THREE.Mesh(new THREE.PlaneGeometry(dims.w, dims.d), makeMat(lv === 1 ? 0x2f2a22 : 0x3a2c1a));
    ceil.rotation.x = Math.PI / 2; ceil.position.y = H; worldGroup.add(ceil);

    // Devor hoshiyalari
    function trim(w, x, z, ry) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, 0.22), makeMat(trimC));
      m.position.set(x, 1.25, z); m.rotation.y = ry || 0; worldGroup.add(m);
      var m2 = m.clone(); m2.position.y = H - 1.1; worldGroup.add(m2);
    }
    trim(dims.w, 0, -hd + 0.15, 0); trim(dims.w, 0, hd - 0.15, 0);
    trim(dims.d, -hw + 0.15, 0, Math.PI / 2); trim(dims.d, hw - 0.15, 0, Math.PI / 2);

    // Ustunlar
    var colGeo = new THREE.CylinderGeometry(0.42, 0.5, H - 0.6, 10);
    var colMat = makeMat(lv === 1 ? 0x9e8f78 : 0xd9c9a0);
    for (var ci = 0; ci < 2; ci++) {
      var sx = ci === 0 ? -1 : 1;
      for (var cz = -hd + 5; cz <= hd - 5; cz += 5.2) {
        var col = new THREE.Mesh(colGeo, colMat);
        col.position.set(sx * (hw - 2.4), (H - 0.6) / 2, cz); worldGroup.add(col);
        var cap = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.3, 1.15), makeMat(trimC));
        cap.position.set(sx * (hw - 2.4), H - 0.45, cz); worldGroup.add(cap);
      }
    }

    // Taxt va podium
    var dais = new THREE.Mesh(new THREE.BoxGeometry(7, 0.45, 3.4), makeMat(lv === 1 ? 0x4a4035 : 0x6b4a1f));
    dais.position.set(0, 0.22, -hd + 5); worldGroup.add(dais);
    var throne = new THREE.Group();
    throne.position.set(0, 0.45, -hd + 4.8);
    var seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 1.4), makeMat(0x154360)); seat.position.y = 0.55; throne.add(seat);
    var back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.35), makeMat(0x154360)); back.position.set(0, 1.8, -0.65); throne.add(back);
    var trim1 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.25, 0.5), makeMat(0xd4a347)); trim1.position.set(0, 3.05, -0.65); throne.add(trim1);
    [-1.25, 1.25].forEach(function (ax) {
      var arm = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.3, 1.35), makeMat(0xd4a347));
      arm.position.set(ax, 0.85, 0); throne.add(arm);
    });
    worldGroup.add(throne);

    var emblem = createTimuridEmblem(lv === 1 ? 2.4 : 3.0);
    emblem.position.set(0, H * 0.58, -hd + 0.35); worldGroup.add(emblem);
    [-4.2, 4.2].forEach(function (bx) {
      var bn = createBanner(0x154360, true);
      bn.scale.setScalar(1.1); bn.position.set(bx, 0, -hd + 2.2); worldGroup.add(bn);
    });

    // Yorug'lik (qandillar)
    function chandelier(z) {
      var g = new THREE.Group();
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 6), makeMat(0x4a3a1a));
      rod.position.y = 0.8; g.add(rod);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.1, 6, 16), makeMat(0xd4a347));
      ring.rotation.x = Math.PI / 2; g.add(ring);
      for (var i = 0; i < 6; i++) {
        var a = i / 6 * Math.PI * 2;
        var fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
        fl.position.set(Math.cos(a) * 1.25, 0.08, Math.sin(a) * 1.25); g.add(fl);
      }
      g.position.set(0, H - 2.0, z); worldGroup.add(g);
      var pl = new THREE.PointLight(0xffd28a, lv === 1 ? 0.8 : 1.0, 32);
      pl.position.set(0, H - 2.6, z); worldGroup.add(pl);
    }
    chandelier(-hd / 2); chandelier(hd / 2);

    // NPC lar
    function addNpc(mesh, x, z, label, action, range, ry) {
      mesh.position.set(x, 0, z);
      if (ry !== undefined) mesh.rotation.y = ry;
      worldGroup.add(mesh);
      interactables.push({ mesh: mesh, range: range || 4.2, label: label, action: action });
    }

    var vazir = createWarriorMesh({ tunicColor: 0x8c231c, hatColor: 0xd4a347, hasSword: false, hasShield: false, scale: 1.05 });
    addNpc(vazir, -3.6, -hd + 7.4, '👑 Vazir Joku Barlos: saltanatni boshqarish', function () { GameState.questStage = 1; openKingdomPanel('village'); }, 4.4, 0.4);

    var savdogar = createWarriorMesh({ tunicColor: 0xb9770e, hatColor: 0x5d4037, hasSword: false, hasShield: false, scale: 1.02 });
    addNpc(savdogar, 3.6, -hd + 7.4, '🧺 Savdogar: davlatlar bilan savdo-sotiq', function () { openKingdomPanel('trade'); }, 4.4, -0.4);

    // Savdo stoli
    var tradeTable = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.85, 1.4), makeMat(0x5c3818));
    tradeTable.position.set(4.8, 0.42, -hd + 9.4); worldGroup.add(tradeTable);
    for (var ti = 0; ti < 3; ti++) {
      var parcel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.45), makeMat(ti === 0 ? 0xc0392b : ti === 1 ? 0xd4a347 : 0x1f618d));
      parcel.position.set(4.0 + ti * 0.75, 1.05, -hd + 9.4); worldGroup.add(parcel);
    }

    // Sarkarda va urush stoli
    var warTable = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 1.8), makeMat(0x5c3818));
    warTable.position.set(-hw + 5.2, 0.42, -hd + 11); worldGroup.add(warTable);
    var mapPaper = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.05, 1.3), makeMat(0xf5e6c4));
    mapPaper.position.set(-hw + 5.2, 0.9, -hd + 11); worldGroup.add(mapPaper);
    var sarkarda = createWarriorMesh({ tunicColor: 0x1f618d, hatColor: 0xd4a347, hasSword: true, hasShield: false, scale: 1.06 });
    addNpc(sarkarda, -hw + 5.2, -hd + 13.2, '⚔️ Sarkarda: yurishlar va fathlar', function () { openKingdomPanel('war'); }, 4.6, 0);

    // Qo'riqchilar
    var guardPos = [[-3.4, hd - 3.2], [3.4, hd - 3.2], [-5.2, -hd + 4.2], [5.2, -hd + 4.2]];
    guardPos.forEach(function (gp, i) {
      var g = createWarriorMesh({ tunicColor: 0x154360, hatColor: 0xd4a347, hasSword: true, hasShield: true, scale: 1.04 });
      g.position.set(gp[0], 0, gp[1]);
      g.rotation.y = i < 2 ? Math.PI : 0;
      worldGroup.add(g);
    });

    // Shoh yotoqxonasi (dam olish)
    var bedX = -hw + 4.2, bedZ = hd - 6.6;
    var bed = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.5, 4.2), makeMat(0x5c3818));
    bed.position.set(bedX, 0.25, bedZ); worldGroup.add(bed);
    var mattress = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 4.0), makeMat(0x8c231c));
    mattress.position.set(bedX, 0.65, bedZ); worldGroup.add(mattress);
    var pillow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.25, 0.8), makeMat(0xf5e6c4));
    pillow.position.set(bedX, 0.9, bedZ - 1.4); worldGroup.add(pillow);
    interactables.push({
      mesh: bed, range: 4.3, label: '🛏️ Shoh yotoqxonasi: dam olish (energiya tiklanadi)',
      action: royalRest
    });

    // Xazina sandig'i
    var chest = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.0, 1.1), makeMat(0x7a5a14));
    chest.position.set(hw - 4.2, 0.5, hd - 5.2); worldGroup.add(chest);
    var chestTrim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 1.2), makeMat(0xffd54f));
    chestTrim.position.set(hw - 4.2, 0.95, hd - 5.2); worldGroup.add(chestTrim);
    interactables.push({
      mesh: chest, range: 3.8, label: '💰 Xazina: boylik va resurslarni ko\'rish',
      action: function () { showToast('💰 Xazina: ' + Math.floor(GameState.gold) + '🪙 · 🌾 ' + Math.floor(K.food) + ' · 📦 ' + totalGoods() + ' · 👥 ' + Math.floor(K.population)); }
    });

    // Eshik
    var door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.2, 0.5), makeMat(lv === 1 ? 0x8d7f68 : 0xd4a347));
    door.position.set(0, 2.1, hd - 0.4); worldGroup.add(door);
    var doorIn = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.3, 0.56), makeMat(0x3b2a18));
    doorIn.position.set(0, 1.75, hd - 0.45); worldGroup.add(doorIn);
    interactables.push({
      mesh: door, range: 4.4, label: '🚪 Qasrdan chiqish (Dashtga)',
      action: function () { loadSteppeScene(); }
    });

    playerGroup.position.set(0, 0, hd - 7);
    playerGroup.rotation.y = Math.PI;
    camera.position.set(0, Math.min(H - 1.3, 6.2 + pLevel() * 0.5), Math.min((hd - 7) + 8.2, hd - 1.4));
    camera.lookAt(0, 1.7, (hd - 7) - 5);

    if (window.__X6 && window.__X6.onPalaceLoaded) {
      try {
        window.__X6.onPalaceLoaded({ lv: lv, dims: dims, hw: hw, hd: hd, H: H, wallColor: wallC, floorColor: floorC, trimColor: trimC, carpetColor: carpetC });
      } catch (e) { console.error('extras6 palace:', e); }
    }

    updateHUD();
    showToast(pInfo().icon + ' ' + pInfo().name + ' taxt zali. Ekranni surib kamerani aylantiring! O\'ng tomonda — xotinlar xonalari, kelinlar xonasi va hovuz.');
  }

  /* ---------- SAHNA: DASHTDAGI QASR VA QISHLOQ ---------- */
  function makeRoyalSeatExterior(lv) {
    var g = new THREE.Group();
    g.position.set(0, 0, 26);
    var stone = lv === 1 ? 0x9e8f78 : lv === 2 ? 0xb8a37a : 0xc9b48a;
    var dark = 0x6d5a42;
    var W = lv === 1 ? 26 : lv === 2 ? 34 : 42;
    var D = lv === 1 ? 16 : lv === 2 ? 19 : 22;
    var H = lv === 1 ? 8 : lv === 2 ? 11 : 14;

    g.add(box(W + 4, 0.5, D + 4, 0x8d7f68, 0, 0.25, 0));
    g.add(box(W, H, D, stone, 0, H / 2, 0));

    // Tishli devorlar
    for (var i = -W / 2 + 1; i <= W / 2 - 1; i += 2.2) {
      g.add(box(1.1, 1.1, 0.8, stone, i, H + 0.55, -D / 2 + 0.4));
      g.add(box(1.1, 1.1, 0.8, stone, i, H + 0.55, D / 2 - 0.4));
    }
    for (var j = -D / 2 + 1; j <= D / 2 - 1; j += 2.2) {
      g.add(box(0.8, 1.1, 1.1, stone, -W / 2 + 0.4, H + 0.55, j));
      g.add(box(0.8, 1.1, 1.1, stone, W / 2 - 0.4, H + 0.55, j));
    }

    // Burchak minoralari
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
      var tw = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, H + 4, 8), makeMat(stone));
      tw.position.set(p[0] * W / 2, (H + 4) / 2, p[1] * D / 2);
      g.add(tw);
      var cap = new THREE.Mesh(new THREE.ConeGeometry(2.7, 2.2, 8), makeMat(lv === 1 ? dark : 0x1abc9c));
      cap.position.set(p[0] * W / 2, H + 4 + 1.1, p[1] * D / 2);
      g.add(cap);
    });

    // Darvoza (old tomoni -z, o'yinchi tomonga)
    g.add(box(6.2, 5.0, 1.0, dark, 0, 2.5, -D / 2 - 0.2));
    g.add(box(4.2, 3.6, 0.4, 0x2b1d0c, 0, 1.8, -D / 2 - 0.75));
    g.add(box(7.2, 0.6, 1.2, 0xd4a347, 0, 5.2, -D / 2 - 0.2));

    // Derazalar
    for (var wx = -W / 2 + 4; wx <= W / 2 - 4; wx += 4.5) {
      g.add(box(1.0, 1.6, 0.25, 0x2b1d0c, wx, H * 0.6, -D / 2 - 0.13));
    }

    // Gumbaz / minoralar (yuqori darajalar)
    if (lv >= 2) {
      var dome = new THREE.Mesh(new THREE.SphereGeometry(W * 0.22, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0x1abc9c));
      dome.position.set(0, H + 0.3, 0); g.add(dome);
      g.add(box(1.0, 2.2, 1.0, 0xd4a347, 0, H + W * 0.22 + 1.3, 0));
    }
    if (lv >= 3) {
      [-W / 3, W / 3].forEach(function (dx) {
        var min = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, H + 8, 8), makeMat(0xd9c9a0));
        min.position.set(dx, (H + 8) / 2, D / 2 - 1.5); g.add(min);
        var tip = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.2, 8), makeMat(0xd4a347));
        tip.position.set(dx, H + 9.1, D / 2 - 1.5); g.add(tip);
      });
    }

    // Bayroqlar
    [-W / 2 + 2.5, W / 2 - 2.5].forEach(function (fx) {
      var bn = createBanner(0x154360, true);
      bn.position.set(fx, 0, -D / 2 - 1.2); bn.scale.setScalar(1.0);
      g.add(bn);
    });

    // Yozuv lavhasi
    var sign = new THREE.Mesh(new THREE.BoxGeometry(8, 1.4, 0.2), makeMat(0x154360));
    sign.position.set(0, H + 2.6, -D / 2 - 0.4); g.add(sign);
    var signTrim = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.2, 0.26), makeMat(0xd4a347));
    signTrim.position.set(0, H + 3.35, -D / 2 - 0.4); g.add(signTrim);

    return g;
  }

  function makeHouse(x, z, w, h, d, wallC, roofC, ry) {
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    if (ry) g.rotation.y = ry;
    g.add(box(w, h, d, wallC, 0, h / 2, 0));
    var roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, h * 0.7, 4), makeMat(roofC));
    roof.position.y = h + h * 0.35; roof.rotation.y = Math.PI / 4; g.add(roof);
    g.add(box(0.9, 1.5, 0.14, 0x3b2a18, 0, 0.75, d / 2 + 0.04));
    g.add(box(0.8, 0.8, 0.14, 0x2b1d0c, -w * 0.25, h * 0.62, d / 2 + 0.05));
    return g;
  }

  function makeVillageExpansion(level) {
    var g = new THREE.Group();
    var spots = [
      [-26, 18], [-30, 28], [-24, 38], [26, 18], [30, 28], [24, 38],
      [-14, 46], [14, 46], [-34, 44], [34, 44], [0, 50],
      [-8, 54], [8, 54], [-22, 52], [22, 52]
    ];
    var wallCols = [0xc9b48a, 0xb8a37a, 0xd2b48c, 0xa1887f, 0xd9c9a0];
    var roofCols = [0x8e5a3a, 0x6d4c41, 0x9a6a3a, 0x7d3c98, 0xb03a2e];
    var count = Math.min(spots.length, level * 3);
    for (var i = 0; i < count; i++) {
      var s = spots[i];
      g.add(makeHouse(s[0], s[1], 4.6, 3.0, 4.4, wallCols[i % wallCols.length], roofCols[i % roofCols.length], (i % 4) * 0.25));
    }
    // Quduq
    if (level >= 2) {
      var well = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 1.0, 10), makeMat(0x8d8d8d));
      well.position.set(0, 0.5, 43); g.add(well);
      var wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.1, 8), makeMat(0x6d4c41));
      wellRoof.position.set(0, 2.3, 43); g.add(wellRoof);
    }
    // Qo'riq minoralari (yuqori darajalarda)
    if (level >= 3) {
      [[-34, 32], [34, 32]].forEach(function (p) {
        var tw = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.2, 7, 8), makeMat(0x9e8f78));
        tw.position.set(p[0], 3.5, p[1]); g.add(tw);
        var tc = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.0, 8), makeMat(0x1abc9c));
        tc.position.set(p[0], 8.0, p[1]); g.add(tc);
      });
    }
    return g;
  }

  function removeInteractableType(type) {
    for (var i = interactables.length - 1; i >= 0; i--) {
      if (interactables[i].type === type) {
        var m = interactables[i].mesh;
        if (m && m.parent) m.parent.remove(m);
        interactables.splice(i, 1);
      }
    }
  }

  var _loadSteppe4 = loadSteppeScene;
  loadSteppeScene = function () {
    _loadSteppe4();

    // Eski chodirlarni olib tashlash
    removeInteractableType('home');
    removeInteractableType('enter_yurt');
    // Asosiy o'rdagoh chodirining tomi ham qolib ketmasin
    worldGroup.children
      .filter(function (c) {
        return c.position && Math.abs(c.position.x) < 0.01 && Math.abs(c.position.z - 24) < 0.01 &&
          Math.abs(c.position.y - 3.5) < 0.01;
      })
      .forEach(function (c) { worldGroup.remove(c); });

    // extras.js dagi oddiy yurtslarni ham olib tashlab, rivojlanadigan qishloq qo'yamiz
    worldGroup.children
      .filter(function (c) {
        return c.isGroup && c.children.length === 3 && c.position.y === 0 &&
          c.children[0] && c.children[0].geometry && c.children[0].geometry.type === 'CylinderGeometry' &&
          c.children[1] && c.children[1].geometry && c.children[1].geometry.type === 'ConeGeometry';
      })
      .forEach(function (c) { worldGroup.remove(c); });

    var lv = pLevel();
    var seat = makeRoyalSeatExterior(lv);
    worldGroup.add(seat);

    var village = makeVillageExpansion(vLevel());
    worldGroup.add(village);

    // Qishloq oqsoqoli
    var elder = createWarriorMesh({ tunicColor: 0x6d4c41, hatColor: 0xd4a347, hasSword: false, hasShield: false, scale: 1.02 });
    elder.position.set(-5, 0, 12); elder.rotation.y = Math.PI;
    worldGroup.add(elder);
    interactables.push({
      mesh: elder, range: 4.6, type: 'elder',
      label: '🏘️ Qishloq oqsoqoli: qishloqni rivojlantirish',
      action: function () { GameState.questStage = 1; openKingdomPanel('village'); }
    });

    // Savdogar
    var merchant = createWarriorMesh({ tunicColor: 0xb9770e, hatColor: 0x5d4037, hasSword: false, hasShield: false, scale: 1.0 });
    merchant.position.set(5, 0, 12); merchant.rotation.y = Math.PI;
    worldGroup.add(merchant);
    interactables.push({
      mesh: merchant, range: 4.6, type: 'merchant',
      label: '🧺 Savdogar: davlatlar bilan savdo-sotiq',
      action: function () { openKingdomPanel('trade'); }
    });

    // Yurish sarkardasi (tashqarida ham)
    var cap = createWarriorMesh({ tunicColor: 0x1f618d, hatColor: 0xd4a347, hasSword: true, hasShield: false, scale: 1.05 });
    cap.position.set(-12, 0, 10); cap.rotation.y = Math.PI / 2;
    worldGroup.add(cap);
    interactables.push({
      mesh: cap, range: 4.6, type: 'captain',
      label: '⚔️ Sarkarda: yurishlar va fathlar',
      action: function () { openKingdomPanel('war'); }
    });

    var seatRange = lv === 1 ? 10 : lv === 2 ? 12 : 14;
    interactables.push({
      mesh: seat, type: 'royal_seat', range: seatRange,
      label: '🚪 ' + pInfo().name + 'ga kirish',
      action: function () { loadRoyalScene(); }
    });

    // Qasr oldida turish va ko'rinish
    camYaw = Math.PI;
    playerGroup.position.set(0, 0, 8.5);
    playerGroup.rotation.y = 0;
    if (window.__X3 && window.__X3.root) window.__X3.root.visible = true;
    if (window.__X3 && window.__X3.state) window.__X3.state.orderSnooze = 0;

    showToast('🏘️ Qishloq va ' + pInfo().name + ' oldidasiz! Oldinda qasr, oqsoqol, savdogar va sarkarda.');
    updateHUD();
  };

  /* ---------- YURT O'RNIGA QASR ---------- */
  var _loadYurt4 = loadYurtScene;
  loadYurtScene = function () {
    if (pLevel() >= 1) { loadRoyalScene(); return; }
    _loadYurt4();
    if (window.__X3 && window.__X3.root) window.__X3.root.visible = false;
  };

  /* ---------- HARAKAT, KAMERA, HUD, TICK HOOKLARI ---------- */
  var _upm4 = updatePlayerMovement;
  updatePlayerMovement = function (dt, el) {
    _upm4(dt, el);
    if (GameState.sceneMode === 'palace') {
      var b = palaceBounds, p = playerGroup.position;
      p.x = clampV(p.x, -b.hw + 2.2, b.hw - 2.2);
      p.z = clampV(p.z, -b.hd + 3.2, b.hd - 2.6);
    }
  };

  var _uc4 = updateCamera;
  updateCamera = function (dt) {
    if (GameState.sceneMode === 'palace') {
      var b = palaceBounds, p = playerGroup.position;
      var tp = new THREE.Vector3(
        clampV(p.x * 0.55, -b.hw + 2.5, b.hw - 2.5),
        Math.min(b.h - 1.3, 6.2 + pLevel() * 0.5),
        Math.min(p.z + 8.2, b.hd - 1.4)
      );
      var look = new THREE.Vector3(p.x * 0.45, 1.7, p.z - 5);
      camera.position.lerp(tp, Math.min(1, dt * 6.5));
      camera.lookAt(look);
    } else {
      _uc4(dt);
    }
  };

  var _uh4 = updateHUD;
  updateHUD = function () {
    _uh4();
    updateKingdomHud();
    var navLabel = document.querySelector('#nav-yurt span:last-child');
    if (navLabel) navLabel.textContent = pLevel() === 1 ? "Qal'a" : pLevel() === 2 ? 'Qasr' : 'Saroy';
    var navIcon = document.querySelector('#nav-yurt span:first-child');
    if (navIcon) navIcon.textContent = pInfo().icon;
    if (GameState.sceneMode === 'palace') {
      document.getElementById('hud-location-icon').textContent = pInfo().icon;
      document.getElementById('hud-location').textContent = pInfo().name + ' • Taxt zali';
      document.getElementById('btn-mount').classList.add('hidden');
    }
  };

  var _upp4 = updateProjectilesAndParticles;
  updateProjectilesAndParticles = function (dt) {
    _upp4(dt);
    kingdomTick(dt);
  };

  /* ---------- ISHGA TUSHIRISH ---------- */
  loadK();
  injectKingdomUI();
  updateKingdomHud();

  window.__K4 = {
    state: K, openPanel: openKingdomPanel, closePanel: closeKingdomPanel,
    loadPalace: loadRoyalScene, upgradeVillage: upgradeVillage, upgradePalace: upgradePalace,
    states: STATES, goods: GOODS, villages: VILLAGES, palaces: PALACES,
    save: saveK,
    setPalaceBounds: function (b) { if (b) palaceBounds = b; },
    getPalaceBounds: function () { return palaceBounds; }
  };
})();
