/* extras.js — Amir Temur: qamal maqsadlari, o'rdagoh, yo'l odamlari, erkin kamera */

const TARGETS = [
  { id: 'qishloq', name: "Qora-tepa qishlog'i", kind: 'village', x: -60, z: -30, enemies: 6, reward: 70 },
  { id: 'termiz', name: 'Termiz shahri', kind: 'city', x: 70, z: -45, enemies: 10, reward: 120 },
  { id: 'balx', name: "Balx Qal'asi", kind: 'city', x: 0, z: -75, enemies: 14, reward: 180 },
  { id: 'hirot', name: 'Hirot shahri', kind: 'city', x: -60, z: -125, enemies: 20, reward: 300 }
];
GameState.conquered = {};
GameState.currentTarget = null;
let walkers = [];
let camYaw = 0, camPitch = 0.45;

// ---------- Yordamchilar ----------
const M = (c) => new THREE.MeshLambertMaterial({ color: c });
function box(w, h, dp, c, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dp), M(c));
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}
function road(ax, az, bx, bz, w) {
  const dx = bx - ax, dz = bz - az;
  const r = box(w, 0.04, Math.hypot(dx, dz), 0xc4ad5a, (ax + bx) / 2, 0.03, (az + bz) / 2);
  r.rotation.y = Math.atan2(dx, dz);
  r.castShadow = false;
  r.receiveShadow = true;
  worldGroup.add(r);
}
function makeYurt(x, z, color, s) {
  const g = new THREE.Group();
  const w = new THREE.Mesh(new THREE.CylinderGeometry(3 * s, 3 * s, 2 * s, 14), M(color));
  w.position.y = s;
  w.castShadow = true;
  const r = new THREE.Mesh(new THREE.ConeGeometry(3.2 * s, 1.6 * s, 14), M(0xe6d38a));
  r.position.y = 2.8 * s;
  g.add(w, r, box(1, 1.4, 0.2, 0x3e2723, 0, 0.7, 3 * s));
  g.position.set(x, 0, z);
  g.rotation.y = Math.atan2(-x, 28 - z);
  return g;
}
function makeMarket(x, z) {
  const g = new THREE.Group();
  const cols = [0xc0392b, 0x1f618d, 0xd4a347, 0x27ae60, 0x8e44ad];
  for (let i = 0; i < 5; i++) {
    const s = new THREE.Group();
    s.add(box(3.2, 0.9, 1.4, 0x5c3818, 0, 0.45, 0));
    [-1.5, 1.5].forEach(px => s.add(box(0.14, 2.4, 0.14, 0x3e2723, px, 1.2, -0.6)));
    s.add(box(3.8, 0.12, 2.2, cols[i], 0, 2.45, 0));
    s.add(box(0.5, 0.3, 0.5, cols[(i + 2) % 5], -0.8, 1.05, 0));
    s.add(box(0.5, 0.3, 0.5, cols[(i + 3) % 5], 0.2, 1.05, 0));
    s.add(box(0.5, 0.3, 0.5, 0xffd54f, 1.0, 1.05, 0));
    s.position.set((i - 2) * 4.2, 0, 0);
    g.add(s);
  }
  g.position.set(x, 0, z);
  return g;
}
function makeStable(x, z) {
  const g = new THREE.Group();
  g.add(box(10, 0.3, 5, 0x6d4c41, 0, 3.2, 0));
  [[-4.8, -2.3], [4.8, -2.3], [-4.8, 2.3], [4.8, 2.3]].forEach(p => g.add(box(0.25, 3.2, 0.25, 0x3e2723, p[0], 1.6, p[1])));
  g.add(box(10, 3, 0.3, 0x8d6e63, 0, 1.5, -2.4));
  g.add(box(10, 0.8, 0.15, 0x5c3818, 0, 0.6, 2.6));
  [0x3b2310, 0x6e4726, 0x1c1917, 0x8d6e63].forEach((c, i) => {
    const h = createHorseMesh(c);
    h.scale.setScalar(0.9);
    h.position.set(-3.6 + i * 2.4, 0, -0.3);
    g.add(h);
  });
  g.position.set(x, 0, z);
  return g;
}
function makeSettlement(t) {
  const g = new THREE.Group();
  g.position.set(t.x, 0, t.z);
  const conq = !!GameState.conquered[t.id];
  let bz = 5;
  if (t.kind === 'village') {
    [[-6, -4], [0, -7], [6, -3], [-5, 4], [5, 5]].forEach(p => {
      g.add(box(3.2, 2, 3.2, 0x8d6e63, p[0], 1, p[1]));
      const r = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.7, 4), M(0x6d4c41));
      r.position.set(p[0], 2.85, p[1]);
      r.rotation.y = Math.PI / 4;
      g.add(r);
    });
  } else {
    const R = t.id === 'hirot' ? 16 : 12, w = 0xa1887f;
    bz = R + 2;
    g.add(box(2 * R, 4, 1, w, 0, 2, -R), box(1, 4, 2 * R, w, -R, 2, 0), box(1, 4, 2 * R, w, R, 2, 0));
    g.add(box(R - 2, 4, 1, w, -(R / 2 + 1), 2, R), box(R - 2, 4, 1, w, R / 2 + 1, 2, R));
    [[-R, -R], [R, -R], [-R, R], [R, R]].forEach(p => {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 7, 8), M(0x8d6e63));
      tw.position.set(p[0], 3.5, p[1]);
      tw.castShadow = true;
      g.add(tw);
    });
    g.add(box(5, 3.5, 5, 0xbcaaa4, -3, 1.75, -3), box(4, 3, 4, 0xbcaaa4, 5, 1.5, 2));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0x1abc9c));
    dome.position.set(-3, 3.5, -3);
    g.add(dome);
  }
  const b = createBanner(conq ? 0x154360 : 0x7b241c, conq);
  b.position.set(0, 0, bz);
  g.add(b);
  return g;
}

// ---------- 3 + 2 + 4: Dasht, o'rdagoh, qamal maqsadlari, yo'l odamlari ----------
const _loadSteppe = loadSteppeScene;
loadSteppeScene = function () {
  _loadSteppe();
  camYaw = 0;

  const oldBalx = interactables.find(i => i.type === 'balx_raid');
  const balxMesh = oldBalx && oldBalx.mesh;
  interactables = interactables.filter(i => i.type !== 'balx_raid');

  // O'rdagoh atrofidagi daraxtlarni olib tashlash
  worldGroup.children
    .filter(c => c.isGroup && c.children.length === 4 && c.position.z > 12 && c.position.y === 0)
    .forEach(c => worldGroup.remove(c));

  // Yo'llar
  const routes = [[-20, 26, 20, 26]];
  TARGETS.forEach(t => {
    const ez = t.z + (t.kind === 'village' ? 8 : 16);
    road(0, 28, t.x, ez, 5);
    routes.push([0, 28, t.x, ez]);
  });

  // Ko'p chodirlar
  const yc = [0x154360, 0x1f618d, 0x8c231c, 0xb7950b, 0x5d6d7e];
  [[-30, 22], [-36, 40], [-22, 52], [-8, 54], [10, 54], [26, 52], [38, 40], [34, 22], [-44, 30], [46, 30], [-26, 64], [22, 64]]
    .forEach((p, i) => worldGroup.add(makeYurt(p[0], p[1], yc[i % 5], 0.9 + (i % 3) * 0.1)));

  // Bozor
  const mk = makeMarket(-18, 34);
  worldGroup.add(mk);
  interactables.push({
    mesh: mk, range: 11, type: 'bozor', label: "Bozor: 10 ta o'q (10 oltin)",
    action: () => {
      if (GameState.gold >= 10) {
        GameState.gold -= 10; GameState.arrows += 10; AudioSys.coin(); updateHUD();
        showToast("🏹 Bozordan 10 ta o'q olindi!");
      } else showToast('⚠️ Oltin yetarli emas!');
    }
  });

  // Otxona
  const st = makeStable(20, 34);
  worldGroup.add(st);
  interactables.push({
    mesh: st, range: 9, type: 'otxona', label: 'Otxona: otga minish / tushish',
    action: () => {
      GameState.isMounted = !GameState.isMounted;
      updatePlayerMountVisuals();
      showToast(GameState.isMounted ? '🐎 Otxonadan tulpor oldingiz!' : '🥾 Otdan tushdingiz.');
    }
  });

  // Qamal maqsadlari
  TARGETS.forEach(t => {
    let mesh;
    if (t.id === 'balx' && balxMesh) {
      mesh = balxMesh;
      if (GameState.conquered.balx) {
        const b = createBanner(0x154360, true);
        b.position.set(0, 0, 8);
        balxMesh.add(b);
      }
    } else {
      mesh = makeSettlement(t);
      worldGroup.add(mesh);
    }
    interactables.push({
      mesh, type: 'siege', target: t, range: t.kind === 'village' ? 14 : 22,
      label: GameState.conquered[t.id] ? `${t.name} (Temuriylar qo'lida)` : `${t.name} qamali (${t.enemies} g'anim)`
    });
  });

  // Yo'ldagi xalq va soqchilar
  walkers = [];
  const civ = [0x8d6e63, 0x6d4c41, 0xa1887f, 0x558b2f, 0xb7950b, 0x7f8c8d];
  for (let i = 0; i < 15; i++) {
    const guard = i >= 10;
    const mesh = guard
      ? createWarriorMesh({ tunicColor: 0x154360, hatColor: 0xd4a347, scale: 1.03 })
      : createWarriorMesh({ tunicColor: civ[i % civ.length], hatColor: civ[(i + 2) % civ.length], hasSword: false, hasShield: false, scale: 0.95 });
    worldGroup.add(mesh);
    walkers.push({
      mesh, route: routes[Math.floor(Math.random() * routes.length)],
      p: Math.random(), dir: Math.random() < 0.5 ? 1 : -1,
      speed: guard ? 2.6 : 1.5 + Math.random() * 1.0,
      off: (Math.random() - 0.5) * 3.2, ph: Math.random() * 6
    });
  }

  showToast("🐎 Dasht: o'rdagoh, qishloq va shaharlar bor. Ekranni surib kamerani buring!");
};

function updateWalkers(dt, el) {
  walkers.forEach(w => {
    const r = w.route, dx = r[2] - r[0], dz = r[3] - r[1], len = Math.hypot(dx, dz);
    w.p += (w.dir * w.speed * dt) / len;
    if (w.p > 1) { w.p = 1; w.dir = -1; }
    if (w.p < 0) { w.p = 0; w.dir = 1; }
    w.mesh.position.set(r[0] + dx * w.p - (dz / len) * w.off, 0, r[1] + dz * w.p + (dx / len) * w.off);
    w.mesh.rotation.y = Math.atan2(dx * w.dir, dz * w.dir);
    const sw = Math.sin(el * 7 + w.ph) * 0.5;
    w.mesh.userData.leftLeg.rotation.x = sw;
    w.mesh.userData.rightLeg.rotation.x = -sw;
  });
}
const _uae = updateAlliesAndEnemies;
updateAlliesAndEnemies = function (dt, el) {
  _uae(dt, el);
  if (GameState.sceneMode === 'steppe') updateWalkers(dt, el);
};

// ---------- 2: Qamal tizimi ----------
const _owc = openWarCouncil;
openWarCouncil = function (t) {
  if (!t || !t.id) t = TARGETS.find(x => !GameState.conquered[x.id]);
  if (!t) { showToast("✅ Barcha yerlar Temuriylar saltanatida!"); return; }
  if (GameState.conquered[t.id]) { showToast(`✅ ${t.name} allaqachon bizniki!`); return; }
  GameState.currentTarget = t;
  camYaw = 0;
  const saved = GameState.balxConquered;
  GameState.balxConquered = false;
  _owc();
  GameState.balxConquered = saved;
  GameState.enemyCountInBattle = t.enemies;
  document.getElementById('council-enemy-count').textContent = t.enemies;
  const bold = document.querySelectorAll('#war-council-modal .font-bold');
  bold[0].lastElementChild.textContent = `Urush rejasi — ${t.name}`;
  bold[1].textContent = `🎯 ${t.name} • Tayanch nuqta`;
};

const _eb = endBattle;
endBattle = function (v) {
  const t = GameState.currentTarget;
  _eb(v);
  if (v && t) {
    GameState.conquered[t.id] = true;
    GameState.balxConquered = !!GameState.conquered.balx;
    GameState.gold += t.reward - 180;
    document.getElementById('result-gold').textContent = `+${t.reward} 🪙`;
    document.getElementById('result-desc').textContent = `${t.name} endi uch halqali tug' ostida!`;
    updateHUD();
  }
};

document.getElementById('btn-start-battle').addEventListener('click', () => {
  const t = GameState.currentTarget;
  if (!t || GameState.selectedTactic !== 'volley') return;
  const want = Math.max(2, t.enemies - 4);
  while (enemies.length > want) { worldGroup.remove(enemies.pop().mesh); }
  updateHUD();
});

const _uh = updateHUD;
updateHUD = function () {
  _uh();
  const n = Object.keys(GameState.conquered).length;
  const q = document.getElementById('quest-text');
  if (n === TARGETS.length) q.textContent = '🏆 Barcha yerlar fath etildi!';
  else if (n > 0 || GameState.alpsCount >= 15) q.textContent = `Qishloq va shaharlarni qamal qiling (${n}/${TARGETS.length}).`;
};
document.querySelector('#nav-march span:last-child').textContent = 'Qamal';

// ---------- Interaksiya (yangi turlar bilan) ----------
checkInteractables = function () {
  const btn = document.getElementById('btn-interact');
  const label = document.getElementById('interact-label');
  let found = null;
  for (const it of interactables) {
    if (playerGroup.position.distanceTo(it.mesh.position) <= it.range) { found = it; break; }
  }
  if (found && GameState.sceneMode !== 'council' && GameState.sceneMode !== 'battle') {
    label.textContent = found.label;
    btn.classList.remove('hidden');
    btn.onclick = () => {
      if (found.action) found.action();
      else if (found.type === 'siege') openWarCouncil(found.target);
      else if (found.type === 'joku' || found.type === 'bahodir') openDialog(found.type);
      else if (found.type === 'exit_steppe') loadSteppeScene();
      else if (found.type === 'enter_yurt') loadYurtScene();
    };
  } else {
    btn.classList.add('hidden');
  }
};

// ---------- 5: Erkin kamera (barmoq bilan burish) ----------
const cv = renderer.domElement;
const drags = new Map();
cv.addEventListener('pointerdown', e => {
  drags.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  const s = drags.get(e.pointerId);
  if (!s) return;
  camYaw -= (e.clientX - s.x) * 0.006;
  camPitch = Math.min(1.25, Math.max(0.12, camPitch + (e.clientY - s.y) * 0.005));
  s.x = e.clientX; s.y = e.clientY;
});
['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => drags.delete(e.pointerId)));

// Harakat kameraga nisbatan bo'lsin
const _upm = updatePlayerMovement;
updatePlayerMovement = function (dt, el) {
  if (GameState.sceneMode === 'steppe' || GameState.sceneMode === 'battle' || GameState.sceneMode === 'palace') {
    const k = Input.keys;
    let f = Input.forward, r = Input.right;
    if (k.KeyW || k.ArrowUp) f += 1;
    if (k.KeyS || k.ArrowDown) f -= 1;
    if (k.KeyD || k.ArrowRight) r += 1;
    if (k.KeyA || k.ArrowLeft) r -= 1;
    const s = Math.sin(camYaw), c = Math.cos(camYaw);
    const sf = Input.forward, sr = Input.right;
    Input.forward = f * c + r * s;
    Input.right = -f * s + r * c;
    Input.keys = {};
    _upm(dt, el);
    Input.forward = sf; Input.right = sr; Input.keys = k;
  } else {
    _upm(dt, el);
  }
};

const _uc = updateCamera;
updateCamera = function (dt) {
  const m = GameState.sceneMode;
  if (m === 'steppe' || m === 'battle') {
    const far = GameState.cameraMode === 1;
    const dist = far ? 22 : (GameState.isMounted ? 7.2 : 5.8);
    const pitch = far ? Math.max(camPitch, 0.8) : camPitch;
    const cp = Math.cos(pitch), p = playerGroup.position;
    const tp = new THREE.Vector3(
      p.x + Math.sin(camYaw) * cp * dist,
      Math.sin(pitch) * dist + (far ? 0 : 1.2),
      p.z + Math.cos(camYaw) * cp * dist
    );
    camera.position.lerp(tp, Math.min(1, dt * 8));
    camera.lookAt(p.x, 1.8, p.z);
  } else {
    _uc(dt);
  }
};
