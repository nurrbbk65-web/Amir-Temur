/* extras2.js — avtomatik gorizontal, xarita, uxlash/ovqat, bozor, shaxsiy chodir va xotin */

GameState.hunger = 80; GameState.energy = 100; GameState.hour = 8; GameState.day = 1; GameState.sleeping = false;
const HOME = { x: 0, z: 44 };
const W = { phase: 'idle', t: 0, pos: new THREE.Vector3(2, 0, 2), wp: null, pause: 1, cookedDay: 0, meal: false, failed: false, from: null };
const P = {
  doorIn: new THREE.Vector3(0, 0, 8), fire: new THREE.Vector3(1.8, 0, -3),
  doorOut: new THREE.Vector3(0, 0, 40), stand: new THREE.Vector3(-17, 0, 37)
};
const wifeMesh = createWarriorMesh({ tunicColor: 0xc0392b, hatColor: 0xf5e6c4, hasSword: false, hasShield: false, scale: 0.96 });
{
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 0.95, 10), M(0xc0392b));
  sk.position.y = 0.5;
  wifeMesh.add(sk);
}
let mealGroup = null;

// ---------- 1: Ekran avtomatik gorizontal (ogohlantirish oynasi chiqmaydi) ----------
checkOrientation = function () {
  const o = document.getElementById('orientation-overlay');
  o.classList.add('hidden'); o.classList.remove('flex');
};
checkOrientation();

// ---------- Interfeys: ehtiyojlar paneli, xarita tugmasi, uyqu pardasi ----------
const needs = document.createElement('div');
needs.className = 'beylik-panel';
needs.style.cssText = 'position:fixed;left:8px;top:44px;z-index:11;padding:3px 8px;font-size:11px;font-weight:700;pointer-events:none;display:none;line-height:1.5';
document.body.appendChild(needs);

const sleepOv = document.createElement('div');
sleepOv.style.cssText = 'position:fixed;inset:0;background:#000;color:#ffd573;z-index:60;opacity:0;pointer-events:none;transition:opacity 1.2s;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:700';
sleepOv.textContent = '💤 Uxlayapsiz...';
document.body.appendChild(sleepOv);

const mapBtn = document.createElement('button');
mapBtn.className = 'beylik-btn px-2 py-1 text-[11px] font-semibold';
mapBtn.textContent = '🗺️';
mapBtn.title = 'Xarita (M)';
document.getElementById('btn-cam-toggle').after(mapBtn);

const mapModal = document.createElement('div');
mapModal.className = 'fixed inset-0 hidden items-center justify-center bg-black/70';
mapModal.style.zIndex = 45;
mapModal.innerHTML = `<div class="beylik-panel p-3 flex gap-3 items-start">
  <canvas id="map-cv" width="198" height="242" style="border:2px solid #d4a347;border-radius:4px"></canvas>
  <div class="text-xs space-y-1 text-[#f3e5cb]" style="min-width:150px">
    <div class="font-bold text-[#ffd573]">🗺️ Movarounnahr xaritasi</div>
    <div>⛺ O'rdagoh</div><div>🏠 Shaxsiy chodir</div><div>🧺 Bozor</div><div>🐎 Otxona</div>
    <div>🏰 / 🛖 Shahar, qishloq</div>
    <div><span style="color:#ef5350">●</span> G'anim &nbsp;<span style="color:#42a5f5">●</span> Bizniki</div>
    <div>▲ Siz (shimol tepada)</div>
    <button id="map-close" class="beylik-btn px-3 py-1 text-xs mt-2">✕ Yopish</button>
  </div></div>`;
document.body.appendChild(mapModal);
const mapCv = mapModal.querySelector('#map-cv');
let mapTimer = null;

function drawMap() {
  const c = mapCv.getContext('2d');
  const X = x => (x + 90) * 1.1, Y = z => (z + 145) * 1.1;
  c.fillStyle = '#e6d3a3'; c.fillRect(0, 0, 198, 242);
  c.strokeStyle = '#a08040'; c.lineWidth = 3;
  TARGETS.forEach(t => {
    c.beginPath(); c.moveTo(X(0), Y(28)); c.lineTo(X(t.x), Y(t.z + (t.kind === 'village' ? 8 : 16))); c.stroke();
  });
  c.textAlign = 'center'; c.font = '13px sans-serif';
  const icon = (s, x, z) => c.fillText(s, X(x), Y(z) + 4);
  icon('⛺', 0, 24); icon('🏠', HOME.x, HOME.z); icon('🧺', -18, 34); icon('🐎', 20, 34);
  TARGETS.forEach(t => {
    c.fillStyle = GameState.conquered[t.id] ? '#42a5f5' : '#ef5350';
    c.beginPath(); c.arc(X(t.x), Y(t.z), 11, 0, 7); c.fill();
    c.fillStyle = '#000'; icon(t.kind === 'village' ? '🛖' : '🏰', t.x, t.z);
    c.font = '9px sans-serif'; c.fillStyle = '#3e2723';
    c.fillText(t.name.split(' ')[0], X(t.x), Y(t.z) + 22);
    c.font = '13px sans-serif';
  });
  const m = GameState.sceneMode, pp = playerGroup.position;
  const px = m === 'home' ? HOME.x : m === 'yurt' ? 0 : pp.x;
  const pz = m === 'home' ? HOME.z : m === 'yurt' ? 24 : pp.z;
  c.save();
  c.translate(Math.max(5, Math.min(193, X(px))), Math.max(5, Math.min(237, Y(pz))));
  c.rotate(Math.PI - playerGroup.rotation.y);
  c.fillStyle = '#ffd54f'; c.strokeStyle = '#000'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, -8); c.lineTo(6, 6); c.lineTo(-6, 6); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
function openMap() {
  mapModal.classList.remove('hidden'); mapModal.classList.add('flex');
  drawMap(); clearInterval(mapTimer); mapTimer = setInterval(drawMap, 250);
}
function closeMap() {
  mapModal.classList.add('hidden'); mapModal.classList.remove('flex'); clearInterval(mapTimer);
}
mapBtn.addEventListener('click', openMap);
mapModal.querySelector('#map-close').addEventListener('click', closeMap);
window.addEventListener('keydown', e => { if (e.code === 'KeyM' && GameState.started) (mapModal.classList.contains('hidden') ? openMap : closeMap)(); });

// ---------- Menyu yordamchisi (dialog oynasidan foydalanadi) ----------
function menu(avatar, who, role, text, btns) {
  document.getElementById('dialog-avatar').textContent = avatar;
  document.getElementById('dialog-speaker').textContent = who;
  document.getElementById('dialog-role').textContent = role;
  document.getElementById('dialog-body').textContent = text;
  const box2 = document.getElementById('dialog-actions');
  box2.innerHTML = '';
  btns.forEach(b => {
    const e = document.createElement('button');
    e.className = 'beylik-btn px-3 py-1.5 text-xs font-bold';
    e.textContent = b[0]; e.onclick = b[1];
    box2.appendChild(e);
  });
  document.getElementById('dialog-modal').classList.remove('hidden');
}

// ---------- 4: Bozor (meva, non, kabob, o'q) ----------
function buy(cost, food, msg) {
  if (GameState.gold < cost) { openMarket('⚠️ Oltin yetarli emas!'); return; }
  GameState.gold -= cost;
  GameState.hunger = Math.min(100, GameState.hunger + food);
  AudioSys.coin(); updateHUD(); openMarket(msg);
}
function openMarket(msg) {
  menu('🧺', 'Bozorchi', `Hamyon: ${GameState.gold} 🪙 • Qorin: ${Math.round(GameState.hunger)}%`,
    msg || '"Marhamat, Amirim! Shirin mevalar, issiq non, kabob..."', [
      ['🍎 Meva 5🪙 (+15)', () => buy(5, 15, '🍎 Shirin mevani yedingiz.')],
      ['🥖 Non 4🪙 (+25)', () => buy(4, 25, '🥖 Issiq non yedingiz.')],
      ['🍉 Qovun 8🪙 (+30)', () => buy(8, 30, '🍉 Qovun yedingiz.')],
      ['🍢 Kabob 15🪙 (+50)', () => buy(15, 50, '🍢 Kabob yedingiz, qorin to\'ydi.')],
      ["🏹 10 o'q 10🪙", () => {
        if (GameState.gold < 10) { openMarket('⚠️ Oltin yetarli emas!'); return; }
        GameState.gold -= 10; GameState.arrows += 10; AudioSys.coin(); updateHUD(); openMarket("🏹 10 ta o'q olindi.");
      }]
    ]);
}

// ---------- 5: Shaxsiy chodir va uning ichi ----------
function makeHomeTent() {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 2.8, 18), M(0x154360));
  w.position.y = 1.4; w.castShadow = true;
  const b = new THREE.Mesh(new THREE.CylinderGeometry(4.25, 4.25, 0.5, 18), M(0xd4a347));
  b.position.y = 2.0;
  const r = new THREE.Mesh(new THREE.ConeGeometry(4.6, 2.6, 18), M(0xf5e6c4));
  r.position.y = 4.1;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), M(0xffd54f));
  top.position.y = 5.6;
  g.add(w, b, r, top, box(1.4, 2, 0.2, 0x3e2723, 0, 1, 4.25));
  const bn = createBanner(0x154360, true);
  bn.scale.setScalar(0.6); bn.position.set(5.2, 0, 2);
  g.add(bn);
  g.position.set(HOME.x, 0, HOME.z);
  g.rotation.y = Math.PI;
  return g;
}

const _ls2 = loadSteppeScene;
loadSteppeScene = function () {
  _ls2();
  const old = interactables.find(i => i.type === 'bozor');
  interactables = interactables.filter(i => i.type !== 'bozor');
  if (old) interactables.push({ mesh: old.mesh, range: old.range, type: 'bozor2', label: "Bozor: meva, non, kabob, o'q", action: () => openMarket() });
  const tent = makeHomeTent();
  worldGroup.add(tent);
  interactables.push({ mesh: tent, range: 7.5, type: 'home', label: 'Shaxsiy chodirim (xotinim bilan)', action: loadHomeScene });
};

function loadHomeScene() {
  clearWorld();
  GameState.sceneMode = 'home';
  GameState.isMounted = false;
  updatePlayerMountVisuals();
  scene.background = new THREE.Color(0x1a1410);
  scene.fog = new THREE.FogExp2(0x1a1410, 0.01);
  ambientLight.color.setHex(0xffd9a0); ambientLight.intensity = 0.75; dirLight.intensity = 0.45;
  const add = m => { worldGroup.add(m); return m; };
  const flat = (rad, c, y) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(rad, 32), M(c));
    m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; return add(m);
  };
  const back = (rt, rb, h, c, y, open) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 32, 1, true), new THREE.MeshLambertMaterial({ color: c, side: THREE.BackSide }));
    m.position.y = y; return add(m);
  };
  flat(9, 0xc99e48, 0); flat(6.5, 0x8c231c, 0.02); flat(4.5, 0x154360, 0.03);
  back(9, 9, 4.4, 0xd8c39e, 2.2); back(8.95, 8.95, 0.7, 0xd4a347, 3.4);
  const dome = new THREE.Mesh(new THREE.ConeGeometry(9.2, 3.6, 32, 1, true), new THREE.MeshLambertMaterial({ color: 0xe6d38a, side: THREE.BackSide }));
  dome.position.y = 6.2; add(dome);

  // Yotoq
  const bed = add(box(3, 0.5, 4.2, 0x5c3818, -5, 0.25, -3));
  add(box(2.8, 0.3, 4, 0xc0392b, -5, 0.65, -3));
  add(box(2.8, 0.18, 1.4, 0x154360, -5, 0.85, -1.6));
  add(box(0.9, 0.25, 0.6, 0xf5f5f5, -5.7, 0.9, -4.4));
  add(box(0.9, 0.25, 0.6, 0xf5f5f5, -4.3, 0.9, -4.4));

  // O'choq va qozon
  const fire = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.3, 0.35), M(0x757575));
    s.position.set(Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9);
    fire.add(s);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1, 6), new THREE.MeshBasicMaterial({ color: 0xff7043 }));
  flame.position.y = 0.5;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.6, 10), M(0x2b2b2b));
  pot.position.y = 1.3;
  fire.add(flame, pot);
  fire.position.set(3, 0, -3);
  add(fire);
  const light = new THREE.PointLight(0xffa040, 1.3, 16);
  light.position.set(3, 1.6, -3);
  add(light);

  // Sandiq va dasturxon
  add(box(1.6, 0.9, 1, 0x5c3818, 6.2, 0.45, -0.5));
  const cloth = add(box(3.6, 0.08, 2.6, 0xf5e6c4, 3, 0.05, 3));
  [[0.7, 0.15, 3, 0x1f618d], [5.3, 0.15, 3, 0xc0392b], [3, 0.15, 1.2, 0xd4a347], [3, 0.15, 4.8, 0x27ae60]]
    .forEach(p => add(box(0.9, 0.25, 0.9, p[3], p[0], p[1], p[2])));
  mealGroup = new THREE.Group();
  [-0.7, 0.7].forEach(x => {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.3, 0.25, 10), M(0xe8e0d0));
    bowl.position.set(x, 0.22, 0);
    const rice = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 10), M(0xf1c27d));
    rice.position.set(x, 0.36, 0);
    mealGroup.add(bowl, rice);
  });
  const bread = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1, 10), M(0xc9a15a));
  bread.position.set(0, 0.2, 0.7);
  mealGroup.add(bread);
  mealGroup.position.set(3, 0.1, 3);
  add(mealGroup);

  // Eshik
  const door = add(box(2.4, 2.8, 0.3, 0xd4a347, 0, 1.4, 8.7));

  interactables.push(
    { mesh: door, range: 4, label: 'Chodirdan chiqish', action: exitHome },
    { mesh: bed, range: 4.5, label: 'Yotoq: uxlash (kechqurun)', action: trySleep },
    { mesh: cloth, range: 3.5, label: 'Dasturxon: ovqatlanish', action: eatAtHome },
    { mesh: wifeMesh, range: 3, label: 'Xotin bilan gaplashish', action: talkWife }
  );

  playerGroup.position.set(0, 0, 6);
  playerGroup.rotation.set(0, Math.PI, 0);
  updateHUD();
}

function exitHome() {
  loadSteppeScene();
  playerGroup.position.set(0, 0, 37);
  playerGroup.rotation.y = Math.PI;
  camYaw = 0;
}

function eatAtHome() {
  if (W.meal) {
    W.meal = false;
    GameState.hunger = Math.min(100, GameState.hunger + 80);
    AudioSys.coin(); renderNeeds();
    showToast('🍲 Xotin bilan palov yedingiz. Qorin to\'ydi (+80)!');
  } else {
    showToast('🍽️ Dasturxon bo\'sh. Xotiningiz 14:00–18:00 orasida kechki ovqat tayyorlaydi.');
  }
}

function talkWife() {
  const lines = [
    '"Amirim, bugun ham sog\' qaytganingizdan xursandman."',
    '"Kechqurun palov damlayman, bozordan hammasini olib kelaman."',
    '"Dashtda shamol sovuq, issiq kiyinib yuring."',
    '"Charchadingizmi? Kech bo\'lsa yotoqda dam oling."'
  ];
  showToast('👩 Xotin: ' + lines[Math.floor(Math.random() * lines.length)]);
}

function trySleep() {
  const h = GameState.hour;
  if (GameState.sleeping) return;
  if (!(h >= 20 || h < 5 || GameState.energy < 35)) {
    showToast('😌 Hali uyqu vaqti emas. Soat 20:00 dan keyin uxlang.');
    return;
  }
  GameState.sleeping = true;
  playerGroup.position.set(-5.8, 0.95, -2.4);
  playerGroup.rotation.set(-Math.PI / 2, 0, 0);
  sleepOv.style.opacity = 1;
  setTimeout(() => {
    if (GameState.hour >= 12) GameState.day++;
    GameState.hour = 7; GameState.energy = 100; GameState.hp = GameState.maxHp;
    GameState.hunger = Math.max(10, GameState.hunger - 15);
    if (W.phase !== 'sleep' && W.phase !== 'idle') { W.pos.set(1, 0, 1); setPhase('idle'); }
    updateHUD();
  }, 1600);
  setTimeout(() => { sleepOv.style.opacity = 0; }, 3000);
  setTimeout(() => {
    playerGroup.rotation.set(0, Math.PI, 0);
    playerGroup.position.set(-2, 0, -0.5);
    GameState.sleeping = false;
    showToast(`☀️ Yangi kun! Kun ${GameState.day}. Xotiningiz bilan yaxshi dam oldingiz.`);
  }, 4200);
}

// ---------- Xotin: bozorga borib, kelib ovqat pishiradi, kechqurun uxlaydi ----------
function setPhase(p) { W.phase = p; W.t = 0; if (p === 'leave') W.from = W.pos.clone(); }
function lerpPos(a, b, u) {
  wifeMesh.position.lerpVectors(a, b, Math.min(1, u));
  wifeMesh.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
}
function shopDone() {
  if (GameState.gold >= 16) {
    GameState.gold -= 16; W.failed = false; AudioSys.coin(); updateHUD();
    showToast("👩 Xotiningiz bozordan go'sht va non oldi (−16 🪙)");
  } else {
    W.failed = true; W.cookedDay = GameState.day;
    showToast("👩 Oltin yetmadi, xotiningiz bo'sh qaytdi.");
  }
}
function updateWife(dt) {
  const h = GameState.hour, night = (h >= 21 || h < 6), m = wifeMesh;
  W.t += dt;
  m.rotation.x = 0;
  let moving = false;
  switch (W.phase) {
    case 'idle':
      if (night) { setPhase('sleep'); break; }
      if (!W.meal && W.cookedDay !== GameState.day && h >= 14 && h < 18) { setPhase('leave'); break; }
      if (W.pause > 0) W.pause -= dt;
      else {
        if (!W.wp) {
          let q;
          do {
            const a = Math.random() * 6.28, r = Math.random() * 5.5;
            q = new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r * 0.9);
          } while ((q.x < -3 && q.z < 0.5) || q.distanceTo(new THREE.Vector3(3, 0, -3)) < 2);
          W.wp = q;
        }
        const dv = W.wp.clone().sub(W.pos), l = dv.length();
        if (l < 0.3) { W.wp = null; W.pause = 2 + Math.random() * 4; }
        else { dv.normalize(); W.pos.addScaledVector(dv, 1.3 * dt); m.rotation.y = Math.atan2(dv.x, dv.z); moving = true; }
      }
      m.position.copy(W.pos);
      break;
    case 'leave': lerpPos(W.from, P.doorIn, W.t / 3); moving = true; if (W.t >= 3) setPhase('out'); break;
    case 'out': lerpPos(P.doorOut, P.stand, W.t / 7); moving = true; if (W.t >= 7) setPhase('shop'); break;
    case 'shop': m.position.copy(P.stand); if (W.t >= 4) { shopDone(); setPhase('back'); } break;
    case 'back': lerpPos(P.stand, P.doorOut, W.t / 7); moving = true; if (W.t >= 7) setPhase('enter'); break;
    case 'enter':
      lerpPos(P.doorIn, P.fire, W.t / 3); moving = true;
      if (W.t >= 3) {
        W.pos.copy(P.fire);
        if (W.failed) { W.failed = false; setPhase('idle'); } else setPhase('cook');
      }
      break;
    case 'cook':
      m.position.copy(P.fire); m.rotation.y = Math.PI / 2;
      m.userData.body.rotation.z = Math.sin(W.t * 8) * 0.08;
      if (W.t >= 15) {
        m.userData.body.rotation.z = 0;
        W.meal = true; W.cookedDay = GameState.day; setPhase('idle');
        showToast('🍲 Xotiningiz palov tayyorladi! Dasturxonga keling.');
      }
      break;
    case 'sleep':
      if (!night) { setPhase('idle'); break; }
      m.position.set(-4.2, 0.95, -2.4); m.rotation.set(-Math.PI / 2, 0, 0);
      break;
  }
  const sw = moving ? Math.sin(performance.now() / 140) * 0.5 : 0;
  m.userData.leftLeg.rotation.x = sw;
  m.userData.rightLeg.rotation.x = -sw;

  const mode = GameState.sceneMode, ph = W.phase;
  const show = (mode === 'home' && ['idle', 'leave', 'enter', 'cook', 'sleep'].includes(ph)) ||
               (mode === 'steppe' && ['out', 'shop', 'back'].includes(ph));
  if (show) { if (m.parent !== worldGroup) worldGroup.add(m); }
  else if (m.parent) m.parent.remove(m);
  if (mealGroup) mealGroup.visible = W.meal;
}

// ---------- Vaqt, och qolish, charchash, kun va tun ----------
const NIGHT = new THREE.Color(0x0b1426), DAY = new THREE.Color(0x87ceeb);
const FOG_N = new THREE.Color(0x101a2c), FOG_D = new THREE.Color(0xe6d3a3);
function daylight() {
  const m = GameState.sceneMode;
  if (m === 'steppe') {
    const f = Math.max(0, Math.cos((GameState.hour - 13) * Math.PI / 12)), k = 0.25 + 0.75 * f;
    scene.background.lerpColors(NIGHT, DAY, f);
    scene.fog.color.lerpColors(FOG_N, FOG_D, f);
    dirLight.intensity = k;
    ambientLight.intensity = 0.28 + 0.45 * k;
  } else if (m === 'council' || m === 'battle') {
    dirLight.intensity = 0.95;
  }
}
function renderNeeds() {
  const h = Math.floor(GameState.hour), mi = Math.floor((GameState.hour % 1) * 60);
  needs.style.display = 'block';
  needs.innerHTML = `🕐 ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')} · Kun ${GameState.day}<br>🍖 ${Math.round(GameState.hunger)}% · 💤 ${Math.round(GameState.energy)}%`;
}
let hudAcc = 0, warnHunger = false, warnEnergy = false;
function tick(dt) {
  if (!GameState.started) return;
  const mode = GameState.sceneMode;
  const active = mode !== 'battle' && mode !== 'council' && !GameState.sleeping;
  if (active) {
    GameState.hour += dt * 0.05;
    if (GameState.hour >= 24) { GameState.hour -= 24; GameState.day++; }
    GameState.hunger = Math.max(0, GameState.hunger - dt * 0.17);
    GameState.energy = Math.max(0, GameState.energy - dt * 0.1);
    if (GameState.hunger <= 0) GameState.hp = Math.max(10, GameState.hp - dt * 0.8);
    else if (GameState.hunger > 60 && GameState.hp < GameState.maxHp) GameState.hp = Math.min(GameState.maxHp, GameState.hp + dt * 0.4);
    updateWife(dt);
  }
  daylight();
  if (GameState.hunger < 25 && !warnHunger) { warnHunger = true; showToast("🍖 Qorningiz och! Bozordan ovqat oling."); }
  if (GameState.hunger > 40) warnHunger = false;
  if (GameState.energy < 25 && !warnEnergy) { warnEnergy = true; showToast('💤 Charchadingiz. Qasrdagi yotoqxonada uxlab dam oling.'); }
  if (GameState.energy > 50) warnEnergy = false;
  hudAcc += dt;
  if (hudAcc > 0.25) { hudAcc = 0; renderNeeds(); updateHUD(); }
}
const _upp = updateProjectilesAndParticles;
updateProjectilesAndParticles = function (dt) { _upp(dt); tick(dt); };

// ---------- Uy ichidagi harakat, kamera va HUD ----------
const _upm2 = updatePlayerMovement;
updatePlayerMovement = function (dt, el) {
  if (GameState.sleeping) return;
  _upm2(dt, el);
  if (GameState.sceneMode === 'home') {
    const p = playerGroup.position, r = Math.hypot(p.x, p.z);
    if (r > 7.6) { p.x *= 7.6 / r; p.z *= 7.6 / r; }
  }
};

const _uc2 = updateCamera;
updateCamera = function (dt) {
  if (GameState.sceneMode === 'home') {
    const p = playerGroup.position;
    camera.position.lerp(new THREE.Vector3(p.x * 0.6, 7, p.z + 6), Math.min(1, dt * 6));
    camera.lookAt(p.x * 0.6, 0.8, p.z - 2);
  } else {
    _uc2(dt);
  }
};

const _uh2 = updateHUD;
updateHUD = function () {
  _uh2();
  if (GameState.sceneMode === 'home') {
    document.getElementById('hud-location-icon').textContent = '🏠';
    document.getElementById('hud-location').textContent = 'Shaxsiy chodir';
    document.getElementById('btn-mount').classList.add('hidden');
  }
};
