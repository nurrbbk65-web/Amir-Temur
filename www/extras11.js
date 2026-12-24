/* ============================================================
   extras11.js — Xarita ustida shaharlar bilan aloqa va saroylar
   - 3D katta xaritada shahar ustiga bosilganda amallar menyusi:
     • Samarqand (Temuriylar): shaharga kirish, qo'shin to'plash,
       qo'shin to'plab yurish qilish va h.k.
     • Boshqa davlat shahri: hujum qilish, ichiga kirish,
       hukmdor bilan uchrashish.
   - Hukmdor bilan uchrashilsa — o'sha davlat saroyiga kiriladi:
     taxtda o'tirgan sulton va ittifoq tuzish, biror joyga hujum
     qilishini so'rash, askar so'rash amallari.
   - "Ichiga kirish" — shahar ichidagi 3D ko'rinish.
   Asosiy o'yin va extras10 xarita rejimini buzmaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X11_LOADED) return;
  window.__X11_LOADED = true;
  if (typeof THREE === 'undefined') return;

  /* ---------- YORDAMCHILAR ---------- */
  function X10() { return window.__X10 || null; }
  function X7() { return window.__X7 || null; }
  function X3() { return window.__X3 || null; }
  function X9() { return window.__X9 || null; }

  var MAP_SIZE = (X10() && X10().MAP_SIZE) || 2400;
  var HALF = MAP_SIZE / 2;
  var MS = (X10() && X10().MS) || (MAP_SIZE / 8800);

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg, ms) {
    var x3 = X3();
    if (x3 && x3.toast) x3.toast(msg, ms || 3200);
    else if (typeof showToast === 'function') showToast(msg);
  }
  function mapIn() {
    var x10 = X10();
    return !!(x10 && x10.isMap && x10.isMap());
  }
  function heightAt(x, z) {
    var x10 = X10();
    if (x10 && x10.heightAt) return x10.heightAt(x, z);
    return 1;
  }
  function realmOf(id) {
    var x3 = X3();
    if (!x3 || !x3.realms) return null;
    for (var i = 0; i < x3.realms.length; i++) if (x3.realms[i].id === id) return x3.realms[i];
    return null;
  }
  function realmInfoFor(pr) {
    var R = realmOf(pr.realm);
    var h = window.__X7 && window.__X7.info ? window.__X7.info[pr.realm] : null;
    return {
      id: pr.realm,
      name: (R && R.name) || (h && h.name) || pr.realm,
      city: (R && R.city) || pr.name,
      short: (R && R.short) || pr.realm,
      col: (R && R.col) || (h && h.col) || 0xd4a347,
      str: (R && R.str) || 1000
    };
  }
  function strTxt(s) {
    return s < 1000 ? 'zaif' : s < 2500 ? "o'rtacha" : s < 4200 ? 'kuchli' : 'juda kuchli';
  }
  function shadeHex(hex, k) {
    var c = new THREE.Color(hex).multiplyScalar(k);
    return c.getHex();
  }

  /* ---------- HUKMDORLAR ---------- */
  var RULERS = {
    temur: { name: 'Amir Temur', title: 'Sohibqiron, Samarqand hukmdori' },
    xorazm: { name: 'Sulaymon Sufi', title: 'Xorazmshoh' },
    moguliston: { name: 'Xizr Xoja', title: "Mo'g'ul xoni" },
    eron: { name: 'Mirzo Iskandar', title: 'Eron shohi' },
    oltinorda: { name: "To'xtamish", title: "Oltin O'rda xoni" },
    gruziya: { name: 'Giorgi VII', title: 'Gruziya podshosi' },
    hindiston: { name: 'Sulton Mahmud', title: 'Dehli sultoni' },
    misr: { name: 'Sulton Barquq', title: 'Misr sultoni' },
    usmonli: { name: 'Boyazid I', title: 'Usmonli sultoni' }
  };
  function rulerOf(id) {
    if (RULERS[id]) return RULERS[id];
    var R = realmOf(id);
    return { name: (R && R.name) || id, title: 'Hukmdor' };
  }

  /* ---------- DIPLOMATIYA HOLATI ---------- */
  var DIPLO_KEY = 'x11_diplo_v1';
  var DIPLO = { alliances: {}, attacks: {}, troopCd: {}, relations: {} };
  function loadDiplo() {
    try {
      var j = JSON.parse(localStorage.getItem(DIPLO_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (j.alliances && typeof j.alliances === 'object') DIPLO.alliances = j.alliances;
        if (j.attacks && typeof j.attacks === 'object') DIPLO.attacks = j.attacks;
        if (j.troopCd && typeof j.troopCd === 'object') DIPLO.troopCd = j.troopCd;
        if (j.relations && typeof j.relations === 'object') DIPLO.relations = j.relations;
      }
    } catch (e) {}
  }
  function saveDiplo() {
    try {
      localStorage.setItem(DIPLO_KEY, JSON.stringify({
        alliances: DIPLO.alliances, attacks: DIPLO.attacks,
        troopCd: DIPLO.troopCd, relations: DIPLO.relations
      }));
    } catch (e) {}
  }
  loadDiplo();

  /* ---------- SAROY / SHAHAR ICHKI SAHNASIGA ALOQADOR HOLAT ---------- */
  var interior = {
    active: false, kind: null, prov: null, cityName: '', realmId: '', realmInfo: null,
    own: false, ruler: null, sultan: null, sultanBaseY: 0, flames: [], saved: null, snapCam: false
  };
  var currentCity = null;
  var dlgMode = 'main';
  var audienceLine = '';

  var interiorGroup = new THREE.Group();
  interiorGroup.name = 'x11_interior';
  interiorGroup.visible = false;
  scene.add(interiorGroup);

  /* ---------- DOM UI ---------- */
  var modal = null, box = null, dlg = null, nearEl = null;

  function injectUI() {
    if (document.getElementById('x11m')) return;
    var st = document.createElement('style');
    st.id = 'x11-style';
    st.textContent =
      '#x11near{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:8997;display:none;background:rgba(20,14,6,.88);color:#ffe9b0;border:1px solid #c9a227;border-radius:20px;padding:5px 14px;font:700 12px/1.3 sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 3px 12px rgba(0,0,0,.5)}' +
      '#x11m{position:fixed;inset:0;display:none;align-items:center;justify-content:center;background:rgba(4,8,4,.58);z-index:9700;padding:12px;box-sizing:border-box;touch-action:none}' +
      '#x11m.on{display:flex}' +
      '#x11m .x11box{background:linear-gradient(180deg,#2b1e0d,#171008);border:2px solid #c9a227;border-radius:16px;color:#f3e3b5;font:13px/1.45 sans-serif;width:min(94vw,560px);max-height:88vh;overflow:auto;padding:12px 13px;box-shadow:0 10px 34px rgba(0,0,0,.75);touch-action:pan-y}' +
      '.x11head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:7px}' +
      '.x11head b{display:block;color:#ffe08a;font-size:17px;line-height:1.2}' +
      '.x11head small{display:block;color:#cdb98a;font-size:11px;margin-top:2px}' +
      '.x11x{background:#5a1e18;border:1px solid #ffb199;color:#fff1e6;border-radius:8px;width:30px;height:30px;font:700 13px sans-serif;flex:0 0 auto;cursor:pointer}' +
      '.x11note{background:rgba(122,90,20,.26);border:1px solid rgba(201,162,39,.4);border-radius:10px;padding:7px 9px;margin-bottom:9px;font-size:12px;color:#f0dfb6}' +
      '.x11tag{display:inline-block;background:rgba(90,70,30,.65);border:1px solid rgba(201,162,39,.5);border-radius:12px;padding:1px 8px;font-size:10.5px;color:#ffe3a3;margin-left:4px}' +
      '.x11tag.ok{background:rgba(30,107,58,.65);border-color:#7ddc9a;color:#c6ffd8}' +
      '.x11btns{display:flex;flex-direction:column;gap:6px}' +
      '.x11dlg-btns{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}' +
      '.x11btn{background:linear-gradient(180deg,#7a5a14,#4a350a);border:1px solid #e0b93c;color:#fff3c9;border-radius:9px;padding:9px 11px;font:700 12.5px/1.25 sans-serif;text-align:left;cursor:pointer;touch-action:manipulation;transition:transform .08s}' +
      '.x11btn:active{transform:scale(.97)}' +
      '.x11btn.p{background:linear-gradient(180deg,#1d6b45,#10422b);border-color:#7ddc9a}' +
      '.x11btn.d{background:linear-gradient(180deg,#8b2a22,#521510);border-color:#ffb199}' +
      '.x11btn small{font-weight:400;color:#e5d7ad;font-size:10.5px}' +
      '#x11dlg{position:fixed;left:50%;bottom:8px;transform:translateX(-50%);z-index:9050;display:none;width:min(94vw,700px);max-height:50vh;overflow:auto;background:linear-gradient(180deg,rgba(38,26,12,.96),rgba(16,11,5,.97));border:2px solid #c9a227;border-radius:14px;padding:9px 12px;color:#f3e3b5;font:12.5px/1.45 sans-serif;box-shadow:0 8px 28px rgba(0,0,0,.75);box-sizing:border-box;touch-action:manipulation}' +
      '#x11dlg.on{display:block}' +
      '.x11dlg-head{display:flex;align-items:center;gap:8px;margin-bottom:3px}' +
      '.x11portrait{font-size:24px;line-height:1;flex:0 0 auto;filter:drop-shadow(0 2px 4px rgba(0,0,0,.7))}' +
      '.x11dlg-head b{display:block;color:#ffe08a;font-size:14px;line-height:1.2}' +
      '.x11dlg-head small{display:block;color:#cdb98a;font-size:10.5px}' +
      '.x11badge{margin-left:auto;font-size:10.5px;border:1px solid rgba(201,162,39,.55);border-radius:12px;padding:2px 8px;background:rgba(70,45,16,.75);color:#ffe3a3;white-space:nowrap}' +
      '.x11badge.allied{background:rgba(25,105,61,.75);border-color:#7ddc9a;color:#c6ffd8}' +
      '.x11dlg-text{background:rgba(0,0,0,.28);border-left:3px solid #c9a227;border-radius:0 8px 8px 0;padding:5px 9px;margin:4px 0 2px;font-style:italic;color:#f8ecc9;font-size:12px}' +
      '.x11muted{color:#c9b58e;font-size:11px;padding:4px 2px}' +
      '@media (max-width:620px){#x11m .x11box{padding:10px 11px}.x11btn{padding:8px 9px;font-size:11.5px}#x11dlg{padding:7px 9px;max-height:46vh}.x11badge{font-size:9.5px;padding:1px 6px}}';
    document.head.appendChild(st);

    nearEl = document.createElement('div');
    nearEl.id = 'x11near';
    document.body.appendChild(nearEl);

    modal = document.createElement('div');
    modal.id = 'x11m';
    box = document.createElement('div');
    box.className = 'x11box';
    modal.appendChild(box);
    document.body.appendChild(modal);

    dlg = document.createElement('div');
    dlg.id = 'x11dlg';
    document.body.appendChild(dlg);

    function bind(el) {
      el.addEventListener('click', function (e) {
        if (el === modal && e.target === modal) { closeCityModal(); return; }
        var b = e.target && e.target.closest ? e.target.closest('[data-x11]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        onAction(b.getAttribute('data-x11'), b);
      });
      ['touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'mousedown', 'mouseup', 'wheel'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
      });
    }
    bind(modal);
    bind(dlg);
  }

  /* ---------- TUGMA YASASH ---------- */
  function mbtn(act, text, cls, extra) {
    return '<button type="button" class="x11btn ' + (cls || '') + '" data-x11="' + act + '" ' + (extra || '') + '>' + text + '</button>';
  }

  /* ---------- SHAHAR MENYUSI (3D xarita ustida) ---------- */
  function isOwnCity(pr) {
    var st = X3() ? X3().state : null;
    return pr.realm === 'temur' || !!(st && st.conquered && st.conquered[pr.realm]);
  }

  function openCityMenu(pr) {
    if (!modal) return;
    currentCity = pr;
    var info = realmInfoFor(pr);
    var own = isOwnCity(pr);
    var html = '<div class="x11head"><div><b>🏰 ' + esc(pr.name) + '</b><small>' + esc(info.name) + (pr.city ? ' · poytaxt' : ' · shahar') + '</small></div>' +
      '<button type="button" class="x11x" data-x11="close">✕</button></div>';
    if (own) {
      html += '<div class="x11note">' + (pr.realm === 'temur'
        ? '👑 Siz — Samarqand hukmdori, Sohibqiron Amir Temur. Bu sizning poytaxtingiz.'
        : '✅ Bu shahar Temuriylar saltanati tarkibida.') + '</div>';
      html += '<div class="x11btns">' +
        mbtn('enter-city', '🏰 Shaharga kirish', 'p') +
        mbtn('army', "🛡️ Qo'shin to'plash") +
        mbtn('campaign', "⚔️ Qo'shin to'plab yurish qilish") +
        mbtn('close', '✖️ Yopish') +
        '</div>';
    } else {
      var ruler = rulerOf(pr.realm);
      var allied = !!DIPLO.alliances[pr.realm];
      html += '<div class="x11note">👑 Hukmdor: <b>' + esc(ruler.title + ' ' + ruler.name) + '</b>' +
        (allied ? '<span class="x11tag ok">🤝 Ittifoqchi</span>' : '<span class="x11tag">Mustaqil davlat</span>') + '</div>';
      html += '<div class="x11btns">' +
        mbtn('attack', '⚔️ Hujum qilish', 'd') +
        mbtn('enter-city', '🚪 Ichiga kirish', 'p') +
        mbtn('meet', '👑 Hukmdor bilan uchrashish', 'p') +
        mbtn('close', '✖️ Yopish') +
        '</div>';
    }
    box.innerHTML = html;
    modal.classList.add('on');
    if (nearEl) nearEl.style.display = 'none';
  }
  function closeCityModal() {
    if (modal) modal.classList.remove('on');
    currentCity = null;
  }

  /* ---------- HARAKATLAR ---------- */
  function doAttack(pr) {
    var x3 = X3();
    if (!x3 || !x3.state) { toast("⚠️ Saltanat tizimi hali yuklanmadi, biroz kuting."); return; }
    var st = x3.state;
    if (st.deployed) { toast("🐎 Qo'shin allaqachon yurishda — avval o'sha yurishni yakunlang!", 3500); return; }
    var total = (st.army.inf || 0) + (st.army.cav || 0);
    if (total < 30) { toast("⚔️ Hujum uchun kamida 30 jangchi kerak! Avval qo'shin to'plang.", 3600); return; }
    if (DIPLO.alliances[pr.realm]) {
      delete DIPLO.alliances[pr.realm];
      saveDiplo();
      toast("💔 " + pr.realm + " bilan ittifoq buzildi — hujumga tayyorgarlik!", 3000);
    }
    if (x3.openSetup) x3.openSetup(pr.realm);
    else if (x3.openPanel) x3.openPanel('temur');
    else toast("⚔️ Hujum paneli topilmadi.", 2500);
  }

  function doAlliance() {
    if (!interior.active || interior.kind !== 'palace') return;
    var id = interior.realmId;
    var ruler = interior.ruler;
    if (DIPLO.alliances[id]) {
      delete DIPLO.alliances[id];
      DIPLO.relations[id] = Math.max(-100, (DIPLO.relations[id] || 0) - 25);
      audienceLine = '"Afsus... Ittifoqimiz buzildi. Endi har kim o\'z yo\'lida."';
      toast("💔 " + ruler.name + " bilan ittifoq buzildi.", 3000);
    } else {
      var rel = DIPLO.relations[id] || 0;
      if (rel < 20) {
        audienceLine = '"Ittifoq tuzish uchun avval ishonch kerak, Sohibqiron. Menga sovg\'a keltiring yoki topshirig\'imni bajaring."';
        toast("🤝 Ittifoq uchun munosabat kamida +20 bo'lishi kerak (hozir " + (rel >= 0 ? '+' : '') + rel + ").", 3600);
        dlgMode = 'main'; renderInteriorPanel(); return;
      }
      DIPLO.alliances[id] = true;
      DIPLO.relations[id] = Math.min(100, rel + 25);
      audienceLine = '"Ittifoq tuzildi! Sohibqiron, sizning dushmaningiz mening dushmanimdir. Buyuringiz!"';
      toast("🤝 " + ruler.title + " " + ruler.name + " bilan ittifoq tuzildi!", 3600);
    }
    saveDiplo();
    renderInteriorPanel();
  }

  function doAskAttack(targetId) {
    if (!interior.active || interior.kind !== 'palace') return;
    var cur = interior.realmId;
    var self = realmOf(cur);
    var target = realmOf(targetId);
    if (!self || !target) return;
    if (!DIPLO.alliances[cur]) {
      audienceLine = '"Avval ittifoq tuzaylik, Sohibqiron. Shundan keyin siz uchun jang qilaman."';
      toast("🤝 Avval ittifoq tuzish kerak.", 3000);
      dlgMode = 'main';
      renderInteriorPanel();
      return;
    }
    if (targetId === 'temur' || targetId === cur) {
      audienceLine = '"O\'zimizga qarshi yurish qilolmayman, Sohibqiron."';
      dlgMode = 'main'; renderInteriorPanel(); return;
    }
    var ratio = target.str / Math.max(1, self.str);
    if (ratio > 1.55) {
      audienceLine = '"Yaxshi taklif, ammo ' + target.name + ' bizdan ancha kuchli. Hozir chiqolmaymiz — avval kuch to\'playlik."';
      toast("⚠️ " + self.name + " hozir " + target.name + " ga hujum qilishga jur'at etmadi.", 3600);
      dlgMode = 'main'; renderInteriorPanel(); return;
    }
    var old = target.str;
    var dmg = ratio <= 0.8 ? 0.30 : ratio <= 1.15 ? 0.22 : 0.15;
    target.str = Math.max(200, Math.round(target.str * (1 - dmg)));
    DIPLO.attacks[cur] = targetId;
    saveDiplo();
    try {
      window.dispatchEvent(new CustomEvent('x11:attack', {
        detail: { attacker: cur, target: targetId, oldStr: old, newStr: target.str }
      }));
    } catch (e) {}
    audienceLine = '"Xo\'p, ittifoqchilik hurmati! Qo\'shinim ' + target.name + ' (' + target.city + ') tomon otlandi. Dushman kuchi ' + old + ' dan ' + target.str + ' ga tushdi."';
    toast("⚔️ " + self.name + " qo'shini " + target.name + " ga yurish qildi! Kuch: " + old + " → " + target.str, 4500);
    dlgMode = 'main';
    renderInteriorPanel();
  }

  function doAskTroops() {
    if (!interior.active || interior.kind !== 'palace') return;
    var id = interior.realmId;
    var now = Date.now();
    var cd = DIPLO.troopCd[id] || 0;
    if (now - cd < 20000) {
      var rem = Math.ceil((20000 - (now - cd)) / 1000);
      audienceLine = '"Askarlar hozir safda, Sohibqiron. Yana ' + rem + ' soniyadan keyin so\'rang."';
      renderInteriorPanel();
      return;
    }
    var x3 = X3();
    if (!x3 || !x3.state) { toast("⚠️ Saltanat tizimi hali yuklanmadi."); return; }
    var st = x3.state;
    var camps = st.camps ? st.camps.length : 0;
    var cap = 300 + camps * 1000;
    var dep = st.deployed ? ((st.deployed.inf || 0) + (st.deployed.cav || 0)) : 0;
    var total = (st.army.inf || 0) + (st.army.cav || 0) + dep;
    var room = cap - total;
    if (room < 10) {
      audienceLine = '"Qo\'shiningiz to\'lib ketgan, Sohibqiron. Katta xaritada yangi lager quring."';
      toast("⚠️ Qo'shin sig'imi to'lgan (" + total + "/" + cap + ").", 3200);
      renderInteriorPanel();
      return;
    }
    var allied = !!DIPLO.alliances[id];
    var giveInf = allied ? 80 : 35;
    var giveCav = allied ? 30 : 12;
    var sum = giveInf + giveCav;
    if (sum > room) {
      var k = room / sum;
      giveInf = Math.max(0, Math.floor(giveInf * k));
      giveCav = Math.max(0, Math.floor(giveCav * k));
    }
    if (giveInf + giveCav <= 0) {
      audienceLine = '"Sig\'imda joy qolmadi, Sohibqiron."';
      renderInteriorPanel();
      return;
    }
    st.army.inf = (st.army.inf || 0) + giveInf;
    st.army.cav = (st.army.cav || 0) + giveCav;
    DIPLO.troopCd[id] = now;
    if (x3.save) { try { x3.save(); } catch (e) {} }
    audienceLine = '"Mana, Sohibqiron: ' + giveInf + ' piyoda va ' + giveCav + ' otliq. Sizga xizmat qilishsin!"' + (allied ? '' : ' (Ittifoq bo\'lsa, ko\'proq yordam berardim.)');
    toast("🛡️ +" + giveInf + " piyoda, +" + giveCav + " otliq qo'shildi!", 3400);
    renderInteriorPanel();
  }

  function onAction(act, el) {
    var pr;
    switch (act) {
      case 'close': closeCityModal(); break;
      case 'enter-city':
        pr = currentCity; closeCityModal();
        if (pr) enterInterior('city', pr, realmInfoFor(pr), isOwnCity(pr));
        break;
      case 'attack':
        pr = currentCity; closeCityModal();
        if (pr) doAttack(pr);
        break;
      case 'meet':
        pr = currentCity; closeCityModal();
        if (pr) enterInterior('palace', pr, realmInfoFor(pr), false);
        break;
      case 'army':
        closeCityModal();
        if (X9() && X9().openPanel) X9().openPanel('army');
        break;
      case 'campaign':
        closeCityModal();
        if (X3() && X3().openPanel) X3().openPanel('temur');
        break;
      case 'go-palace':
        if (interior.active) {
          pr = interior.prov;
          var info = interior.realmInfo;
          leaveInterior(true);
          if (pr) enterInterior('palace', pr, info, false);
        }
        break;
      case 'leave-interior':
      case 'leave-palace':
        leaveInterior(false);
        break;
      case 'alliance': doAlliance(); break;
      case 'ask-attack':
        dlgMode = 'targets';
        if (interior.active) {
          audienceLine = '"Qaysi davlatga hujum qilishimni buyurasiz, Sohibqiron?"';
          renderInteriorPanel();
        }
        break;
      case 'ask-attack-target': doAskAttack(el.getAttribute('data-target')); break;
      case 'ask-troops': doAskTroops(); break;
      case 'dialog-back':
        dlgMode = 'main';
        if (interior.active) {
          audienceLine = '"Yana nima buyruq berasiz, Sohibqiron?"';
          renderInteriorPanel();
        }
        break;
    }
  }

  /* ---------- 3D YASASH YORDAMCHILARI ---------- */
  function clearInteriorGroup() {
    interior.sultan = null;
    interior.flames = [];
    while (interiorGroup.children.length) {
      var c = interiorGroup.children.pop();
      c.traverse(function (o) {
        if (o.geometry) o.geometry.dispose();
        if (o.material) {
          var mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach(function (m) {
            if (m.map) { try { m.map.dispose(); } catch (e) {} }
            try { m.dispose(); } catch (e) {}
          });
        }
      });
    }
  }

  function lam(c) { return new THREE.MeshLambertMaterial({ color: c }); }
  function basic(c) { return new THREE.MeshBasicMaterial({ color: c }); }

  function addBox(g, w, h, d, c, x, y, z, ry, rz) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lam(c));
    m.position.set(x || 0, y || 0, z || 0);
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    g.add(m); return m;
  }
  function addCyl(g, rt, rb, h, c, x, y, z, seg, ry) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), lam(c));
    m.position.set(x || 0, y || 0, z || 0);
    if (ry) m.rotation.y = ry;
    g.add(m); return m;
  }
  function addCone(g, r, h, c, x, y, z, seg, ry) {
    var m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg || 8), lam(c));
    m.position.set(x || 0, y || 0, z || 0);
    if (ry) m.rotation.y = ry;
    g.add(m); return m;
  }
  function addSphere(g, r, c, x, y, z, ws, hs) {
    var m = new THREE.Mesh(new THREE.SphereGeometry(r, ws || 10, hs || 8), lam(c));
    m.position.set(x || 0, y || 0, z || 0);
    g.add(m); return m;
  }
  function addPlane(g, w, d, c, x, y, z) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x || 0, y || 0, z || 0);
    g.add(m); return m;
  }
  function addTextSprite(text, css, height) {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 96;
    var g = cv.getContext('2d');
    g.clearRect(0, 0, 512, 96);
    g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 8; g.strokeStyle = 'rgba(0,0,0,.82)'; g.strokeText(text, 256, 48);
    g.fillStyle = css || '#ffe9a6'; g.fillText(text, 256, 48);
    var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
    sp.scale.set(height * 5.3, height, 1);
    sp.renderOrder = 25;
    return sp;
  }

  function addStandingPerson(g, x, y, z, col, hat, scale, spear) {
    var p = new THREE.Group();
    addBox(p, 0.34, 0.85, 0.36, 0x2f241a, -0.22, 0.42, 0);
    addBox(p, 0.34, 0.85, 0.36, 0x2f241a, 0.22, 0.42, 0);
    addBox(p, 0.82, 1.05, 0.46, col, 0, 1.32, 0);
    addBox(p, 0.74, 0.16, 0.5, 0xd4a347, 0, 1.02, 0);
    addBox(p, 0.3, 0.85, 0.34, shadeHex(col, 0.8), -0.56, 1.3, 0.05);
    addBox(p, 0.3, 0.85, 0.34, shadeHex(col, 0.8), 0.56, 1.3, 0.05);
    addSphere(p, 0.28, 0xe0b48a, 0, 2.02, 0.02, 10, 8);
    addCyl(p, 0.22, 0.36, 0.4, hat || 0x8f969c, 0, 2.38, 0, 8);
    addCone(p, 0.14, 0.24, 0xd4a347, 0, 2.7, 0, 7);
    if (spear) {
      addCyl(p, 0.05, 0.06, 3.6, 0x5b4026, 0.86, 1.85, 0.15, 6);
      addCone(p, 0.15, 0.48, 0xd4a347, 0.86, 3.9, 0.15, 6);
    }
    p.position.set(x || 0, y || 0, z || 0);
    p.scale.setScalar(scale || 1);
    g.add(p);
    return p;
  }

  function makeSeatedSultan(col) {
    var g = new THREE.Group();
    var dark = shadeHex(col, 0.72);
    var skin = 0xe0b48a;
    // etak / tizza
    addBox(g, 1.85, 0.55, 1.55, dark, 0, 0.28, 0.45);
    addBox(g, 0.45, 0.68, 0.45, 0x3a2a1c, -0.45, -0.26, 1.05);
    addBox(g, 0.45, 0.68, 0.45, 0x3a2a1c, 0.45, -0.26, 1.05);
    addBox(g, 0.56, 0.27, 0.86, 0x2b1d10, -0.45, -0.61, 1.25);
    addBox(g, 0.56, 0.27, 0.86, 0x2b1d10, 0.45, -0.61, 1.25);
    // qomat / chopon
    addBox(g, 1.5, 1.55, 0.92, col, 0, 1.02, -0.05);
    addBox(g, 1.56, 0.16, 0.96, 0xd4a347, 0, 0.58, -0.05);
    addBox(g, 1.56, 0.13, 0.96, 0xd4a347, 0, 1.38, -0.05);
    // yenglar va qo'llar
    addBox(g, 0.44, 1.15, 0.56, dark, -1.02, 1.04, 0.02);
    addBox(g, 0.44, 1.15, 0.56, dark, 1.02, 1.04, 0.02);
    addBox(g, 0.42, 0.38, 0.96, dark, -0.92, 0.62, 0.48);
    addBox(g, 0.42, 0.38, 0.96, dark, 0.92, 0.62, 0.48);
    addSphere(g, 0.21, skin, -0.86, 0.62, 0.98, 8, 6);
    addSphere(g, 0.21, skin, 0.86, 0.62, 0.98, 8, 6);
    // bosh, soqol, ko'zlar
    addSphere(g, 0.46, skin, 0, 2.05, 0.03, 12, 10);
    addBox(g, 0.5, 0.5, 0.18, 0x2b1b10, 0, 1.74, 0.39);
    addBox(g, 0.1, 0.075, 0.07, 0x1b120a, -0.17, 2.12, 0.43);
    addBox(g, 0.1, 0.075, 0.07, 0x1b120a, 0.17, 2.12, 0.43);
    // salla va toj bezagi
    addCyl(g, 0.58, 0.62, 0.48, 0xf0e6d2, 0, 2.62, 0, 12);
    addCyl(g, 0.61, 0.61, 0.14, 0xd4a347, 0, 2.42, 0, 12);
    addSphere(g, 0.34, 0xf0e6d2, 0, 2.88, 0, 10, 8);
    addSphere(g, 0.13, col, 0, 2.56, 0.57, 8, 6);
    addCone(g, 0.22, 0.45, 0xd4a347, 0, 3.15, 0, 8);
    // hassas
    addCyl(g, 0.055, 0.06, 2.0, 0xd4a347, 1.22, 1.55, 0.55, 6);
    addSphere(g, 0.16, 0xd4a347, 1.22, 2.6, 0.55, 8, 6);
    return g;
  }

  /* ---------- SAROY ICHKI SAHNASI ---------- */
  function buildPalace(realmId, cityName, info, col) {
    var g = interiorGroup;
    // pol, devorlar
    addBox(g, 40, 0.4, 46, 0x7a654d, 0, -0.2, 1);
    addBox(g, 40, 13, 1, 0x5c4a36, 0, 6.5, -20.5);
    addBox(g, 1, 13, 46, 0x4f3f2e, -19.5, 6.5, 1);
    addBox(g, 1, 13, 46, 0x4f3f2e, 19.5, 6.5, 1);
    // gilamlar
    addPlane(g, 17, 38, 0xc9a227, 0, 0.012, -2);
    addPlane(g, 15.4, 36.4, 0x7a1d1d, 0, 0.018, -2);
    addPlane(g, 6, 14, 0x1f4e78, 0, 0.022, 2);
    // taxt supasi (poydevor)
    addBox(g, 20, 0.5, 11, 0x9c8156, 0, 0.25, -10.5);
    addBox(g, 16, 0.5, 9, 0xa88b5c, 0, 0.75, -11.5);
    addBox(g, 12, 0.5, 7, 0xb49662, 0, 1.25, -12.5);
    addBox(g, 12.2, 0.12, 0.25, 0xd4a347, 0, 1.56, -9.05);
    // Taxt
    addBox(g, 4.8, 0.8, 3.4, 0x7c5a1e, 0, 1.9, -14.4);
    addBox(g, 4.2, 0.3, 2.9, col, 0, 2.4, -14.3);
    addBox(g, 4.6, 5.9, 0.5, 0x7c5a1e, 0, 5.45, -15.55);
    addBox(g, 3.4, 4.2, 0.16, col, 0, 5.3, -15.25);
    addBox(g, 5.2, 0.45, 0.7, 0xd4a347, 0, 8.55, -15.55);
    addCone(g, 0.34, 0.9, 0xd4a347, -2.2, 9.1, -15.55, 7);
    addCone(g, 0.34, 0.9, 0xd4a347, 2.2, 9.1, -15.55, 7);
    // suyanchiqlar
    addBox(g, 0.46, 0.78, 3.0, 0x7c5a1e, -2.2, 2.65, -14.2);
    addBox(g, 0.46, 0.78, 3.0, 0x7c5a1e, 2.2, 2.65, -14.2);
    addSphere(g, 0.24, 0xd4a347, -2.2, 3.16, -12.75, 8, 6);
    addSphere(g, 0.24, 0xd4a347, 2.2, 3.16, -12.75, 8, 6);
    // Taxtda o'tirgan sulton
    var sultan = makeSeatedSultan(col);
    sultan.position.set(0, 2.55, -14.15);
    g.add(sultan);
    interior.sultan = sultan;
    interior.sultanBaseY = 2.55;
    var lab = addTextSprite('Sulton ' + rulerOf(realmId).name, '#ffe08a', 2.1);
    lab.position.set(0, 9.25, -14.3);
    g.add(lab);

    // Saroy devoridagi bayroqlar
    [-12.5, 12.5].forEach(function (bx) {
      addBox(g, 4.4, 7.2, 0.14, col, bx, 6.4, -19.85);
      addBox(g, 5.1, 0.28, 0.22, 0xd4a347, bx, 10.18, -19.8);
      addBox(g, 5.1, 0.28, 0.22, 0xd4a347, bx, 2.62, -19.8);
      var emb = addBox(g, 1.25, 1.25, 0.18, 0xd4a347, bx, 6.4, -19.72);
      emb.rotation.z = Math.PI / 4;
    });

    // Ustunlar, mash'alalar, chiroqlar
    var pz = [-7, 1, 9];
    [-1, 1].forEach(function (sgn) {
      for (var i = 0; i < pz.length; i++) {
        var x = sgn * 10.8, z = pz[i];
        addCyl(g, 1.0, 1.18, 11, 0xcdb88f, x, 5.5, z, 10);
        addBox(g, 2.6, 0.5, 2.6, 0xd4a347, x, 0.25, z);
        addBox(g, 2.6, 0.5, 2.6, 0xd4a347, x, 10.85, z);
        // mash'ala
        var fx = x - sgn * 1.45;
        addBox(g, 0.55, 0.16, 0.55, 0x3b2a18, fx, 6.05, z);
        addCyl(g, 0.18, 0.25, 0.5, 0x8a6420, fx, 6.35, z, 6);
        var flame = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 7), basic(0xffb347));
        flame.position.set(fx, 7.0, z);
        g.add(flame);
        interior.flames.push({ mesh: flame, sx: 1, sy: 1, sz: 1, phase: i + (sgn > 0 ? 1.7 : 0) });
      }
    });
    var l1 = new THREE.PointLight(0xffb36b, 0.75, 30);
    l1.position.set(-7, 6.5, -2); g.add(l1);
    var l2 = new THREE.PointLight(0xffb36b, 0.75, 30);
    l2.position.set(7, 6.5, 5); g.add(l2);

    // Qo'riqchilar
    addStandingPerson(g, -7.4, 0.5, -7.2, 0x1e5e4a, 0x9aa0a6, 1.25, true);
    addStandingPerson(g, 7.4, 0.5, -7.2, 0x1e5e4a, 0x9aa0a6, 1.25, true);
    addStandingPerson(g, -4.0, 0, 6.5, 0x1e5e4a, 0x9aa0a6, 1.1, false);
    addStandingPerson(g, 4.0, 0, 6.5, 0x1e5e4a, 0x9aa0a6, 1.1, false);

    // Saroy nomi yozuvi
    var cityLab = addTextSprite(cityName + ' saroyi', '#f5e6c0', 1.55);
    cityLab.position.set(0, 12.1, -19.3);
    g.add(cityLab);
  }

  /* ---------- SHAHAR ICHKI SAHNASI ---------- */
  function makeHouse(g, x, z, w, h, d, wallC, roofC, ry) {
    var grp = new THREE.Group();
    grp.position.set(x, 0, z);
    if (ry) grp.rotation.y = ry;
    addBox(grp, w, h, d, wallC, 0, h / 2, 0);
    var roof = addCone(grp, Math.max(w, d) * 0.76, h * 0.62, roofC, 0, h + h * 0.31, 0, 4);
    roof.rotation.y = Math.PI / 4;
    addBox(grp, 0.9, 1.5, 0.14, 0x3b2a18, 0, 0.75, d / 2 + 0.06);
    addBox(grp, 0.72, 0.72, 0.14, 0x2b1d0c, -w * 0.28, h * 0.62, d / 2 + 0.06);
    g.add(grp);
  }

  function makeStall(g, x, z, col, ry) {
    var s = new THREE.Group();
    s.position.set(x, 0, z);
    if (ry) s.rotation.y = ry;
    addBox(s, 0.22, 2.6, 0.22, 0x5b4026, -1.7, 1.3, -1.1);
    addBox(s, 0.22, 2.6, 0.22, 0x5b4026, 1.7, 1.3, -1.1);
    addBox(s, 0.22, 2.3, 0.22, 0x5b4026, -1.7, 1.15, 1.1);
    addBox(s, 0.22, 2.3, 0.22, 0x5b4026, 1.7, 1.15, 1.1);
    var aw = addBox(s, 4.2, 0.22, 3.0, col, 0, 2.75, 0);
    aw.rotation.x = 0.12;
    addBox(s, 3.4, 0.3, 1.4, 0x9a7b52, 0, 1.1, 0.2);
    addBox(s, 0.5, 0.45, 0.5, 0xc0392b, -1.0, 1.48, 0.15);
    addBox(s, 0.5, 0.4, 0.5, 0xe67e22, -0.3, 1.45, 0.15);
    addBox(s, 0.5, 0.42, 0.5, 0x27ae60, 0.4, 1.46, 0.15);
    addBox(s, 0.5, 0.38, 0.5, 0xd4ac0d, 1.1, 1.44, 0.15);
    g.add(s);
  }

  function buildCity(pr, info, col, own) {
    var g = interiorGroup;
    // yer va yo'llar
    addBox(g, 64, 0.4, 70, 0xcbb78c, 0, -0.2, 0);
    addPlane(g, 9, 68, 0xb89e73, 0, 0.012, 0);
    addPlane(g, 58, 7, 0xb89e73, 0, 0.014, 2);
    // shahar devorlari
    addBox(g, 1.6, 7.5, 62, 0x9c8f78, -23, 3.75, 0);
    addBox(g, 1.6, 7.5, 62, 0x9c8f78, 23, 3.75, 0);
    addBox(g, 47.6, 7.5, 1.6, 0x9c8f78, 0, 3.75, -30.5);
    for (var c = -20; c <= 20; c += 5) {
      addBox(g, 2.2, 1.2, 2.2, 0x8e816c, c, 8.1, -30.5);
      addBox(g, 2.2, 1.2, 2.2, 0x8e816c, -23, 8.1, c);
      addBox(g, 2.2, 1.2, 2.2, 0x8e816c, 23, 8.1, c);
    }
    // Saroy binosi (oldinda, orqada)
    addBox(g, 21, 9, 9, 0xcdb98a, 0, 4.5, -21);
    addBox(g, 23, 0.7, 10, 0x8a6a3a, 0, 9.25, -21);
    addBox(g, 17, 2.0, 8, col, 0, 10.4, -21);
    addBox(g, 11, 1.6, 6, shadeHex(col, 0.8), 0, 12.0, -21);
    addCone(g, 1.1, 1.8, 0xd4a347, 0, 13.6, -21, 8);
    addBox(g, 4.2, 5.2, 0.35, 0x3b2a18, 0, 2.6, -16.35);
    addBox(g, 5.6, 0.4, 0.4, 0xd4a347, 0, 5.35, -16.3);
    addBox(g, 1.8, 2.8, 0.25, col, 0, 7.2, -16.32);
    addBox(g, 2.2, 0.22, 0.3, 0xd4a347, 0, 8.75, -16.32);
    [-10.5, 10.5].forEach(function (tx) {
      addBox(g, 4.2, 14, 4.2, 0xb8a37a, tx, 7, -22.5);
      addCyl(g, 0.2, 3.4, 3.6, col, tx, 15.8, -22.5, 4, Math.PI / 4);
      addBox(g, 2.0, 0.3, 0.3, 0x2b1d0c, tx, 11, -20.35);
    });
    var palaceLab = addTextSprite('Saroy', '#ffe08a', 1.8);
    palaceLab.position.set(0, 15.9, -21);
    g.add(palaceLab);

    // Uylar
    var hsp = [
      [-17, -13, 5.6, 3.4, 5.4], [-18, -4, 5.2, 4.0, 5.6], [-17, 6, 5.8, 3.2, 5.2], [-17.5, 16, 5.4, 3.8, 5.4],
      [17, -13, 5.8, 3.8, 5.4], [18, -4, 5.2, 3.2, 5.6], [17, 6, 5.4, 4.0, 5.2], [17.5, 16, 5.8, 3.4, 5.4],
      [-12.5, -18, 4.8, 3.0, 4.8], [12.5, -18, 4.8, 3.4, 4.8], [0, 25, 7.0, 3.6, 5.0]
    ];
    var roofCols = [0x8e5a3a, 0x9a6a3a, 0x7d5a3a, 0xa8653c, shadeHex(col, 0.8)];
    for (var i = 0; i < hsp.length; i++) {
      var h = hsp[i];
      makeHouse(g, h[0], h[1], h[2], h[3], h[4], i % 2 ? 0xd2b48c : 0xc9b48a, roofCols[i % roofCols.length], 0);
    }
    // Bozor rastalari
    makeStall(g, -11.5, 4.0, col, Math.PI / 2);
    makeStall(g, 11.5, 4.0, 0x9a6a3a, -Math.PI / 2);
    makeStall(g, -11.5, 10.0, 0x2e86c1, Math.PI / 2);
    makeStall(g, 11.5, 10.0, 0x27ae60, -Math.PI / 2);

    // Quduq / favvora
    addCyl(g, 2.2, 2.5, 0.9, 0x9a8f7d, -4.8, 0.45, -3.0, 12);
    addCyl(g, 1.75, 1.75, 0.25, 0x2f7fa6, -4.8, 0.9, -3.0, 12);
    addCyl(g, 0.25, 0.32, 2.6, 0x6b4d2e, -6.1, 1.3, -4.2, 6);
    addCyl(g, 0.25, 0.32, 2.6, 0x6b4d2e, -3.5, 1.3, -4.2, 6);
    addBox(g, 3.2, 0.22, 0.32, 0x6b4d2e, -4.8, 2.55, -4.2);

    // Aholi (NPC)
    var npcCols = [0x1e5e4a, 0x7d3c98, 0xb03a2e, 0x2471a3, 0x8e5a3a, 0x2874a6, 0x9a7d0a];
    var nps = [[-8.5, 1.5], [8.2, 1], [-6, 9], [6.5, 10.5], [9.5, 15], [-9.2, 15.5], [-12.5, -8], [12.5, -9]];
    for (var n = 0; n < nps.length; n++) {
      addStandingPerson(g, nps[n][0], 0, nps[n][1], npcCols[n % npcCols.length], 0x8f969c, 0.86 + (n % 3) * 0.06, false);
    }
    // Qo'riqchilar darvoza yonida
    addStandingPerson(g, -4.5, 0, 17, own ? 0x154360 : 0x1e5e4a, 0x9aa0a6, 1.08, true);
    addStandingPerson(g, 4.5, 0, 17, own ? 0x154360 : 0x1e5e4a, 0x9aa0a6, 1.08, true);
  }

  /* ---------- SAROY / SHAHAR PANELI ---------- */
  function renderInteriorPanel() {
    if (!dlg) return;
    if (!interior.active) { dlg.classList.remove('on'); dlg.innerHTML = ''; return; }
    var html = '';
    if (interior.kind === 'palace') {
      var r = interior.ruler || rulerOf(interior.realmId);
      var allied = !!DIPLO.alliances[interior.realmId];
      html += '<div class="x11dlg-head"><span class="x11portrait">👑</span><div><b>Sulton ' + esc(r.name) + '</b><small>' + esc(r.title) + ' · ' + esc(interior.cityName) + ' saroyi</small></div>' +
        '<span class="x11badge' + (allied ? ' allied' : '') + '">' + (allied ? '🤝 Ittifoqchi' : '⚔️ Mustaqil') + '</span></div>';
      html += '<div class="x11dlg-text">' + esc(audienceLine) + '</div>';
      if (dlgMode === 'targets') {
        var x3 = X3(), st = x3 ? x3.state : null, opts = '';
        if (x3 && x3.realms) {
          for (var i = 0; i < x3.realms.length; i++) {
            var R = x3.realms[i];
            if (R.id === interior.realmId || R.id === 'temur') continue;
            if (st && st.conquered && st.conquered[R.id]) continue;
            opts += mbtn('ask-attack-target', '⚔️ ' + esc(R.name) + ' <small>(' + esc(R.city) + ' · kuch: ' + strTxt(R.str) + ')</small>', '', 'data-target="' + R.id + '"');
          }
        }
        if (!opts) opts = '<div class="x11muted">Hozir hujum qilish uchun boshqa mustaqil davlat yo\'q.</div>';
        html += '<div class="x11dlg-btns">' + opts + mbtn('dialog-back', '⬅️ Orqaga') + '</div>';
      } else {
        html += '<div class="x11dlg-btns">' +
          mbtn('alliance', allied ? '💔 Ittifoqni buzish' : '🤝 Ittifoq tuzish', allied ? '' : 'p') +
          mbtn('ask-attack', "⚔️ Biron joyga hujum qilishini so'rash") +
          mbtn('ask-troops', "🛡️ Askar so'rash") +
          mbtn('leave-palace', '🚪 Saroydan chiqish') +
          '</div>';
      }
    } else {
      var info = interior.realmInfo || { name: '' };
      html += '<div class="x11dlg-head"><span class="x11portrait">' + (interior.own ? '👑' : '🏘️') + '</span><div><b>' + esc(interior.cityName) + ' shahri</b>' +
        '<small>' + esc(info.name) + (interior.own ? ' · Temuriylar saltanati' : ' · Hukmdor: ' + esc((interior.ruler || {}).name || '')) + '</small></div></div>';
      html += '<div class="x11dlg-text">' + (interior.own
        ? "Siz o'z shahringizdasiz. Bozorlar, qal'a va saroy sizni kutmoqda."
        : "Shahar darvozasidan ichkariga kirdingiz. Ko'chalar, bozor va hukmdor saroyi ko'rinib turibdi.") + '</div>';
      html += '<div class="x11dlg-btns">';
      if (interior.own) {
        html += mbtn('army', "🛡️ Qo'shin to'plash") + mbtn('campaign', "⚔️ Qo'shin to'plab yurish qilish");
      } else {
        html += mbtn('go-palace', '👑 Hukmdor saroyiga borish', 'p');
      }
      html += mbtn('leave-interior', '🚪 Shahardan chiqish') + '</div>';
    }
    dlg.innerHTML = html;
    if (window.__X12 && typeof window.__X12.renderHook === 'function') {
      try {
        window.__X12.renderHook(dlg, {
          kind: interior.kind, realmId: interior.realmId, cityName: interior.cityName,
          own: interior.own, prov: interior.prov, info: interior.realmInfo
        });
      } catch (e) { if (!renderInteriorPanel.err) { renderInteriorPanel.err = 1; console.error('x12 render hook:', e); } }
    }
    dlg.classList.add('on');
  }

  function setBarInterior(on) {
    var b2 = document.getElementById('x10map2d');
    var ex = document.getElementById('x10exit');
    var hint = document.getElementById('x10hint');
    if (on) {
      if (b2) b2.style.display = 'none';
      if (ex) ex.textContent = '🚪 Orqaga';
      if (hint) hint.textContent = interior.kind === 'palace' ? 'Sulton bilan suhbatlashing' : 'Shahar ichida yuring';
    } else {
      if (b2) b2.style.display = '';
      if (ex) ex.textContent = '🚪 Chiqish';
      if (hint) hint.textContent = 'Joystik / WASD — yurish · M — 2D xarita';
    }
  }

  function setInteriorHud() {
    if (!interior.active) return;
    var loc = document.getElementById('hud-location');
    var ic = document.getElementById('hud-location-icon');
    var mt = document.getElementById('btn-mount');
    var xl = document.getElementById('x10loc');
    var hint = document.getElementById('x10hint');
    if (interior.kind === 'palace') {
      if (ic) ic.textContent = '🏛️';
      if (loc) loc.textContent = interior.cityName + ' saroyi • Sulton ' + (interior.ruler ? interior.ruler.name : '');
      if (xl) xl.textContent = '🏛️ ' + interior.cityName + ' saroyi';
      if (hint) hint.textContent = 'Sulton bilan suhbatlashing';
    } else {
      if (ic) ic.textContent = '🏘️';
      if (loc) loc.textContent = interior.cityName + ' shahri ichida';
      if (xl) xl.textContent = '🏘️ ' + interior.cityName + ' shahri';
      if (hint) hint.textContent = 'Shahar ichida yuring';
    }
    if (mt) mt.classList.add('hidden');
  }

  /* ---------- SAROY / SHAHARGA KIRISH VA CHIQISH ---------- */
  function enterInterior(kind, pr, info, own) {
    if (!mapIn() || !pr) return false;
    if (interior.active) leaveInterior(true);
    if (!info) info = realmInfoFor(pr);
    var col = info.col || 0x1e8449;
    interior.saved = {
      bg: scene.background, fog: scene.fog,
      ambColor: ambientLight.color.getHex(), ambI: ambientLight.intensity,
      dirColor: dirLight.color.getHex(), dirI: dirLight.intensity,
      px: playerGroup.position.x, py: playerGroup.position.y, pz: playerGroup.position.z,
      rotY: playerGroup.rotation.y, mounted: GameState.isMounted
    };
    interior.active = true;
    interior.kind = kind;
    interior.prov = pr;
    interior.cityName = pr.name;
    interior.realmId = pr.realm;
    interior.realmInfo = info;
    interior.own = !!own;
    interior.ruler = rulerOf(pr.realm);
    dlgMode = 'main';

    var mg = scene.getObjectByName('x10_world_map');
    if (mg) mg.visible = false;
    clearInteriorGroup();

    if (kind === 'palace') {
      buildPalace(pr.realm, pr.name, info, col);
      scene.background = new THREE.Color(0x17110b);
      scene.fog = new THREE.FogExp2(0x1a130c, 0.008);
      ambientLight.color.setHex(0xffe0b0); ambientLight.intensity = 0.92;
      dirLight.color.setHex(0xffe4b5); dirLight.intensity = 0.85;
      playerGroup.position.set(0, 0, 10.5);
      var allied = !!DIPLO.alliances[pr.realm];
      audienceLine = allied
        ? '"Xush kelibsiz, buyuk Sohibqiron! Ittifoqimiz mustahkam. Buyuringiz — bajo keltiraman."'
        : '"Xush kelibsiz, Samarqand hukmdori. Saroyimga qanday niyat bilan keldingiz?"';
      toast('🏛️ ' + pr.name + ' saroyiga kirdingiz — Sulton ' + interior.ruler.name + ' taxtda o\'tiribdi.', 3600);
    } else {
      buildCity(pr, info, col, !!own);
      scene.background = new THREE.Color(0x9fc8df);
      scene.fog = new THREE.FogExp2(0xd3ddc4, 0.0035);
      ambientLight.color.setHex(0xfff3d9); ambientLight.intensity = 0.92;
      dirLight.color.setHex(0xffffff); dirLight.intensity = 0.95;
      playerGroup.position.set(0, 0, 13);
      toast('🏘️ ' + pr.name + ' shahri ichiga kirdingiz.', 3200);
    }
    playerGroup.rotation.y = Math.PI;
    GameState.isMounted = false;
    if (typeof updatePlayerMountVisuals === 'function') updatePlayerMountVisuals();
    GameState.sceneMode = 'worldmap';
    interiorGroup.visible = true;
    interior.snapCam = true;
    setBarInterior(true);
    renderInteriorPanel();
    updateHUD();
    if (nearEl) nearEl.style.display = 'none';
    return true;
  }

  function forceCleanupInterior() {
    interior.active = false;
    interior.kind = null;
    interiorGroup.visible = false;
    clearInteriorGroup();
    if (dlg) { dlg.classList.remove('on'); dlg.innerHTML = ''; }
    if (modal) modal.classList.remove('on');
    if (nearEl) nearEl.style.display = 'none';
    setBarInterior(false);
  }

  function leaveInterior(silent) {
    if (!interior.active) return false;
    var snap = interior.saved;
    interiorGroup.visible = false;
    clearInteriorGroup();
    if (dlg) { dlg.classList.remove('on'); dlg.innerHTML = ''; }
    if (modal) modal.classList.remove('on');
    interior.active = false;
    interior.kind = null;
    interior.saved = null;
    dlgMode = 'main';
    if (snap) {
      scene.background = snap.bg;
      scene.fog = snap.fog;
      ambientLight.color.setHex(snap.ambColor); ambientLight.intensity = snap.ambI;
      dirLight.color.setHex(snap.dirColor); dirLight.intensity = snap.dirI;
      playerGroup.position.set(snap.px, snap.py, snap.pz);
      playerGroup.rotation.y = snap.rotY;
      GameState.isMounted = snap.mounted;
      if (typeof updatePlayerMountVisuals === 'function') updatePlayerMountVisuals();
    }
    var mg = scene.getObjectByName('x10_world_map');
    if (mg) mg.visible = true;
    setBarInterior(false);
    if (!silent) {
      // xarita kamerasini joyiga yaqinlashtirib qo'yamiz
      var high = GameState.cameraMode === 1;
      var dist = high ? 46 : 30, hgt = high ? 52 : 32;
      camera.position.set(playerGroup.position.x, Math.max(playerGroup.position.y + hgt, heightAt(playerGroup.position.x, playerGroup.position.z) + 7), playerGroup.position.z + dist);
      toast('🚪 Xaritaga qaytdingiz.', 2200);
    }
    updateHUD();
    return true;
  }

  /* ---------- 3D XARITADA SHAHARNI BOSISH ---------- */
  function findTappedProvince(cx, cy) {
    var x7 = X7();
    if (!x7 || !x7.provinces) return null;
    var provs = x7.provinces;
    var v = new THREE.Vector3();
    var best = null, bestScore = 1e9;
    var w = window.innerWidth || 1, h = window.innerHeight || 1;
    for (var i = 0; i < provs.length; i++) {
      var pr = provs[i];
      var mx = pr.x * MS, mz = pr.z * MS;
      if (Math.abs(mx) > HALF - 25 || Math.abs(mz) > HALF - 25) continue;
      var y = heightAt(mx, mz);
      var lim = pr.city ? 70 : 50;
      var ok = false, dist = 1e9;
      // markaz va yorliq nuqtasini proyeksiya qilamiz
      var ys = [y + 2, y + (pr.city ? 10 : 7)];
      for (var k = 0; k < 2; k++) {
        v.set(mx, ys[k], mz).project(camera);
        if (v.z < -1 || v.z > 1) continue;
        var sx = (v.x * 0.5 + 0.5) * w;
        var sy = (-v.y * 0.5 + 0.5) * h;
        var d = Math.hypot(sx - cx, sy - cy);
        if (d <= lim && d < dist) { dist = d; ok = true; }
      }
      if (ok && dist < bestScore) { bestScore = dist; best = pr; }
    }
    return best;
  }

  function handleMapTap(cx, cy) {
    var pr = findTappedProvince(cx, cy);
    if (!pr) return false;
    var mx = pr.x * MS, mz = pr.z * MS;
    var p = playerGroup.position;
    var d = Math.hypot(p.x - mx, p.z - mz);
    var lim = pr.city ? 58 : 48;
    if (d > lim) {
      toast('🏇 ' + pr.name + ' shahriga yaqinroq boring — yana ' + Math.ceil(d - lim) + ' qadam qoldi.', 2600);
      return false;
    }
    openCityMenu(pr);
    return true;
  }

  var tapState = { id: null, x: 0, y: 0, t: 0, moved: false };
  function hookCanvasTap() {
    var cv = renderer.domElement;
    cv.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      if (!mapIn() || interior.active) return;
      tapState.id = e.pointerId; tapState.x = e.clientX; tapState.y = e.clientY;
      tapState.t = Date.now(); tapState.moved = false;
    });
    cv.addEventListener('pointermove', function (e) {
      if (tapState.id === e.pointerId && Math.hypot(e.clientX - tapState.x, e.clientY - tapState.y) > 14) tapState.moved = true;
    });
    function endTap(e) {
      if (tapState.id !== e.pointerId) return;
      var moved = tapState.moved || Math.hypot(e.clientX - tapState.x, e.clientY - tapState.y) > 14;
      var dt = Date.now() - tapState.t;
      tapState.id = null;
      if (moved || dt > 850) return;
      if (!mapIn() || interior.active) return;
      if (modal && modal.classList.contains('on')) return;
      handleMapTap(e.clientX, e.clientY);
    }
    cv.addEventListener('pointerup', endTap);
    cv.addEventListener('pointercancel', function (e) { if (tapState.id === e.pointerId) tapState.id = null; });
  }

  /* ---------- YAQIN SHAHAR KO'RSATKICHI ---------- */
  var nearT = 0;
  function nearestProvince() {
    var x7 = X7();
    if (!x7 || !x7.provinces || !playerGroup) return null;
    var p = playerGroup.position, best = null, bd = 1e18;
    for (var i = 0; i < x7.provinces.length; i++) {
      var pr = x7.provinces[i];
      var mx = pr.x * MS, mz = pr.z * MS;
      if (Math.abs(mx) > HALF - 25 || Math.abs(mz) > HALF - 25) continue;
      var dx = p.x - mx, dz = p.z - mz, d2 = dx * dx + dz * dz;
      if (d2 < bd) { bd = d2; best = pr; }
    }
    if (!best) return null;
    return { pr: best, d: Math.sqrt(bd), lim: best.city ? 58 : 48 };
  }
  function updateNearBadge() {
    if (!nearEl) return;
    if (!mapIn() || interior.active || (modal && modal.classList.contains('on'))) {
      nearEl.style.display = 'none';
      return;
    }
    var n = nearestProvince();
    if (n && n.d <= n.lim) {
      nearEl.textContent = '🏰 ' + n.pr.name + ' — ustiga bosing';
      nearEl.style.display = 'block';
    } else {
      nearEl.style.display = 'none';
    }
  }

  /* ---------- HARAKAT VA KAMERA (SAROY / SHAHAR ICHIDA) ---------- */
  function interiorMove(dt, elapsed) {
    if (GameState.attackCooldown > 0) GameState.attackCooldown -= dt;
    if (GameState.bowCooldown > 0) GameState.bowCooldown -= dt;
    if (GameState.playerSwingAnim > 0) {
      GameState.playerSwingAnim -= dt * 3.5;
      if (playerWarrior && playerWarrior.userData && playerWarrior.userData.swordPivot)
        playerWarrior.userData.swordPivot.rotation.x = Math.sin(GameState.playerSwingAnim * Math.PI) * 1.6;
    } else if (playerWarrior && playerWarrior.userData && playerWarrior.userData.swordPivot) {
      playerWarrior.userData.swordPivot.rotation.x = 0;
    }

    var moveForward = Input.forward, moveRight = Input.right;
    if (Input.keys['KeyW'] || Input.keys['ArrowUp']) moveForward += 1;
    if (Input.keys['KeyS'] || Input.keys['ArrowDown']) moveForward -= 1;
    if (Input.keys['KeyD'] || Input.keys['ArrowRight']) moveRight += 1;
    if (Input.keys['KeyA'] || Input.keys['ArrowLeft']) moveRight -= 1;
    if (Math.abs(moveForward) < 0.06) moveForward = 0;
    if (Math.abs(moveRight) < 0.06) moveRight = 0;

    var p = playerGroup.position;
    var mv = new THREE.Vector3(moveRight, 0, -moveForward);
    if (mv.lengthSq() > 0.01) {
      mv.normalize();
      var speed = interior.kind === 'palace' ? 9.5 : 12.5;
      var nx = p.x + mv.x * speed * dt, nz = p.z + mv.z * speed * dt;
      if (interior.kind === 'palace') {
        nx = clamp(nx, -9, 9);
        nz = clamp(nz, -3.6, 17);
      } else {
        nx = clamp(nx, -13, 13);
        nz = clamp(nz, -12, 16);
      }
      p.x = nx; p.z = nz;
      p.y += (0 - p.y) * Math.min(1, dt * 10);
      playerGroup.rotation.y = Math.atan2(mv.x, mv.z);
    } else {
      p.y += (0 - p.y) * Math.min(1, dt * 8);
    }
  }

  function interiorCamera(dt) {
    var p = playerGroup.position;
    var tp, look;
    if (interior.kind === 'palace') {
      tp = new THREE.Vector3(clamp(p.x * 0.35, -4.5, 4.5), 5.6, clamp(p.z + 9.5, 4.5, 20.5));
      look = new THREE.Vector3(clamp(p.x * 0.22, -2.5, 2.5), 2.9, -9.5);
    } else {
      tp = new THREE.Vector3(clamp(p.x * 0.45, -8, 8), 8.6, clamp(p.z + 13.5, 18, 27.5));
      look = new THREE.Vector3(clamp(p.x * 0.3, -5, 5), 2.2, p.z - 13);
    }
    if (interior.snapCam) { camera.position.copy(tp); interior.snapCam = false; }
    else camera.position.lerp(tp, Math.min(1, dt * 5.0));
    camera.lookAt(look);
  }

  /* ---------- ASOSIY SIKLGA ULANISH ---------- */
  var _upm11 = typeof updatePlayerMovement === 'function' ? updatePlayerMovement : null;
  updatePlayerMovement = function (dt, elapsed) {
    if (interior.active) { interiorMove(dt, elapsed); return; }
    if (_upm11) return _upm11(dt, elapsed);
  };

  var _uc11 = typeof updateCamera === 'function' ? updateCamera : null;
  updateCamera = function (dt) {
    if (interior.active) { interiorCamera(dt); return; }
    if (_uc11) return _uc11(dt);
  };

  var _uh11 = typeof updateHUD === 'function' ? updateHUD : null;
  updateHUD = function () {
    if (_uh11) _uh11();
    if (interior.active) setInteriorHud();
  };

  var _upp11 = typeof updateProjectilesAndParticles === 'function' ? updateProjectilesAndParticles : null;
  updateProjectilesAndParticles = function (dt) {
    if (_upp11) _upp11(dt);
    try { tick11(dt || 0); } catch (e) { if (!tick11.err) { tick11.err = 1; console.error('extras11 tick:', e); } }
  };

  var t11 = 0, hudT11 = 0;
  function tick11(dt) {
    t11 += dt;
    if (!mapIn() && interior.active) { forceCleanupInterior(); return; }
    if (interior.active) {
      if (interior.sultan) {
        interior.sultan.rotation.y = Math.sin(t11 * 0.6) * 0.055;
        interior.sultan.position.y = interior.sultanBaseY + Math.sin(t11 * 1.4) * 0.018;
      }
      if (interior.flames) {
        for (var i = 0; i < interior.flames.length; i++) {
          var f = interior.flames[i];
          var s1 = 1 + Math.sin(t11 * 9 + f.phase) * 0.16;
          var s2 = 0.92 + Math.sin(t11 * 12 + f.phase * 2) * 0.12;
          f.mesh.scale.set(s1, s2, s1);
        }
      }
      hudT11 += dt;
      if (hudT11 > 0.45) { hudT11 = 0; setInteriorHud(); }
    } else {
      nearT += dt;
      if (nearT > 0.18) { nearT = 0; updateNearBadge(); }
    }
  }

  /* ---------- XARITADAN CHIQISH / ORQAGA TUGMALARI UCHUN HOOK ---------- */
  function onExitBtn() {
    if (window.__X12 && window.__X12.onBack && window.__X12.onBack()) return true;
    if (interior.active) { leaveInterior(false); return true; }
    return false;
  }
  function onBack() {
    if (window.__X12 && window.__X12.onBack && window.__X12.onBack()) return true;
    if (interior.active) { leaveInterior(false); return true; }
    if (modal && modal.classList.contains('on')) { closeCityModal(); return true; }
    return false;
  }

  /* ---------- ISHGA TUSHIRISH ---------- */
  injectUI();
  hookCanvasTap();

  window.__X11 = {
    openCityMenu: openCityMenu,
    closeCityMenu: closeCityModal,
    enterInterior: enterInterior,
    leaveInterior: leaveInterior,
    isInterior: function () { return interior.active; },
    onExitBtn: onExitBtn,
    onBack: onBack,
    state: DIPLO,
    rulerOf: rulerOf,
    getInterior: function () { return interior; },
    refresh: renderInteriorPanel,
    setAudience: function (line) { audienceLine = line; renderInteriorPanel(); },
    saveDiplo: saveDiplo
  };
})();
