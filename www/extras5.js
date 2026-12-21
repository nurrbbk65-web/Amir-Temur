/* ============================================================
   extras5.js — Haqiqiy 3D jangchi (Amir Temur)
   - Batafsil, bo'g'imli qahramon modeli (zirh, dubulg'a, yopinchiq,
     qalqon, qilich, kamon o'qlari g'ilofi)
   - Jarayonli animatsiyalar: nafas olish, yurish, chopish, ot minish,
     3 xil qilich zarbasi, kamon otish, zarba olish
   - Qilich izi (slash trail), kamera silkinishi, ot galopi
   Asosiy o'yin mantiqiga tegmaydi; faqat ko'rinish va animatsiyani yaxshilaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X5_LOADED) return;
  window.__X5_LOADED = true;
  if (typeof THREE === 'undefined') return;
  if (typeof playerWarrior === 'undefined' || typeof playerGroup === 'undefined' || typeof playerHorse === 'undefined') return;

  var PI = Math.PI;
  var T = 0;
  var lastPos = new THREE.Vector3();
  var lastScene = '';
  var lastHp = 100;

  var st = {
    speed: 0,
    moveAmt: 0,
    phase: 0,
    atk: 0,
    combo: -1,
    bowT: 0,
    hitT: 0,
    shake: 0
  };

  /* ---------- MATERIALLAR ---------- */
  function phong(color, specular, shininess) {
    return new THREE.MeshPhongMaterial({ color: color, specular: specular || 0x333333, shininess: shininess || 30 });
  }
  function lam(color) {
    return new THREE.MeshLambertMaterial({ color: color });
  }
  function lam2(color) {
    return new THREE.MeshLambertMaterial({ color: color, side: THREE.DoubleSide });
  }

  var M = {
    steel: phong(0x9aa6b2, 0xffffff, 70),
    steelDark: phong(0x56616e, 0xcfd8dc, 45),
    gold: phong(0xd4a347, 0xfff3b0, 85),
    goldDark: phong(0x9c6f20, 0xffe082, 55),
    tunic: phong(0x154360, 0x6fb1d8, 22),
    tunicDouble: new THREE.MeshPhongMaterial({ color: 0x154360, specular: 0x6fb1d8, shininess: 22, side: THREE.DoubleSide }),
    tunic2: phong(0x1f618d, 0x7fb8e0, 22),
    crimson: lam2(0x8c231c),
    crimsonSolid: lam(0x8c231c),
    trouser: lam(0x1c1917),
    leather: lam(0x5c3818),
    darkLeather: lam(0x2f1d12),
    boot: lam(0x3a2418),
    skin: lam(0xe0a878),
    hair: lam(0x24160e),
    chain: lam2(0x6d7b8d),
    wood: lam(0x4e342e),
    horse: lam(0x2c1a0e),
    horseDark: lam(0x140d08),
    horseBlanket: lam(0x154360),
    cloth: lam(0xf5e6c4)
  };

  /* ---------- GEOMETRIYA YORDAMCHILARI ---------- */
  function add(parent, geo, mat, x, y, z, rx, ry, rz) {
    var m = new THREE.Mesh(geo, mat);
    m.position.set(x || 0, y || 0, z || 0);
    if (rx) m.rotation.x = rx;
    if (ry) m.rotation.y = ry;
    if (rz) m.rotation.z = rz;
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(rt, rb, h, seg) { return new THREE.CylinderGeometry(rt, rb, h, seg || 10); }
  function sph(r, ws, hs) { return new THREE.SphereGeometry(r, ws || 12, hs || 8); }
  function box(w, h, d) { return new THREE.BoxGeometry(w, h, d); }

  /* ============================================================
     1) QAHFRAMON MODELI
     ============================================================ */
  var rig, torso, head, capePivot, shieldGroup, swordPivot;
  var armL, armR, legL, legR;
  var trail, trailMat;

  function makeLeg(side) {
    var hip = new THREE.Group();
    hip.position.set(side * 0.17, 0.92, 0);
    rig.add(hip);

    // Son (chopon / shim)
    add(hip, cyl(0.135, 0.115, 0.42, 10), M.trouser, 0, -0.21, 0);
    // Sonning tashqi zirh plastinkasi
    add(hip, box(0.13, 0.30, 0.22), M.steelDark, side * 0.09, -0.19, 0.02, 0, 0, side * 0.06);
    add(hip, box(0.14, 0.05, 0.24), M.gold, side * 0.095, -0.05, 0.02, 0, 0, side * 0.06);

    var knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    // Tizza himoyasi
    var kneeCap = add(knee, sph(0.105, 10, 8), M.steel, 0, 0.0, 0.06);
    kneeCap.scale.set(1.0, 1.0, 0.75);
    add(knee, cyl(0.125, 0.115, 0.06, 10), M.gold, 0, 0.02, 0);

    // Boldir va etik
    add(knee, cyl(0.115, 0.095, 0.40, 10), M.boot, 0, -0.20, 0);
    add(knee, cyl(0.13, 0.125, 0.11, 10), M.leather, 0, -0.09, 0);
    add(knee, cyl(0.115, 0.10, 0.05, 10), M.gold, 0, -0.16, 0);

    // Oyoq
    add(knee, box(0.20, 0.13, 0.34), M.darkLeather, 0, -0.435, 0.07);
    var toe = add(knee, sph(0.10, 8, 6), M.leather, 0, -0.44, 0.21);
    toe.scale.set(1.0, 0.72, 1.0);

    return { hip: hip, knee: knee };
  }

  function makeArm(side) {
    var shoulder = new THREE.Group();
    shoulder.position.set(side * 0.41, 0.50, 0);
    torso.add(shoulder);

    // Yelka va yeng
    add(shoulder, cyl(0.105, 0.09, 0.32, 10), M.tunic, 0, -0.16, 0);
    add(shoulder, cyl(0.115, 0.10, 0.17, 10), M.steelDark, 0, -0.12, 0);
    add(shoulder, cyl(0.12, 0.115, 0.04, 10), M.gold, 0, -0.20, 0);

    var elbow = new THREE.Group();
    elbow.position.set(0, -0.32, 0);
    shoulder.add(elbow);

    add(elbow, sph(0.095, 8, 6), M.steel, 0, 0, 0);
    add(elbow, cyl(0.09, 0.078, 0.30, 10), M.leather, 0, -0.15, 0);
    add(elbow, cyl(0.096, 0.09, 0.055, 10), M.gold, 0, -0.25, 0);
    add(elbow, cyl(0.094, 0.088, 0.045, 10), M.gold, 0, -0.07, 0);

    var hand = new THREE.Group();
    hand.position.set(0, -0.33, 0);
    elbow.add(hand);
    var palm = add(hand, sph(0.085, 8, 6), M.darkLeather, 0, 0, 0);
    palm.scale.set(0.9, 1.1, 0.9);

    return { shoulder: shoulder, elbow: elbow, hand: hand };
  }

  function makeShield() {
    var g = new THREE.Group();
    // Asosiy disk (old tomoni +Z ga qaraydi)
    add(g, new THREE.CylinderGeometry(0.40, 0.40, 0.06, 20), M.tunic2, 0, 0, 0, PI / 2, 0, 0);
    add(g, new THREE.TorusGeometry(0.40, 0.035, 8, 24), M.gold, 0, 0, 0.01);
    add(g, new THREE.TorusGeometry(0.28, 0.018, 6, 20), M.goldDark, 0, 0, 0.035);
    var boss = add(g, sph(0.105, 10, 8), M.steel, 0, 0, 0.06);
    boss.scale.set(1, 1, 0.55);
    // Temuriylar uch halqasi
    if (typeof createTimuridEmblem === 'function') {
      var em = createTimuridEmblem(0.9);
      em.position.set(0, 0, 0.07);
      g.add(em);
    }
    return g;
  }

  function makeSword() {
    var g = new THREE.Group();
    // Dastasi (pommel +Y tomonda, tig' -Y tomonga qaraydi)
    add(g, cyl(0.035, 0.035, 0.24, 8), M.darkLeather, 0, 0, 0);
    add(g, sph(0.058, 8, 6), M.gold, 0, 0.14, 0);
    add(g, box(0.30, 0.05, 0.07), M.gold, 0, -0.13, 0);
    add(g, sph(0.035, 6, 5), M.gold, 0.15, -0.13, 0);
    add(g, sph(0.035, 6, 5), M.gold, -0.15, -0.13, 0);

    // Tig'
    var blade = add(g, box(0.08, 0.98, 0.022), M.steel, 0, -0.63, 0);
    blade.castShadow = true;
    // Qon oqimi (markaziy chiziq)
    add(g, box(0.018, 0.82, 0.028), M.steelDark, 0, -0.62, 0);
    // Uchi
    var tip = add(g, new THREE.ConeGeometry(0.055, 0.17, 4), M.steel, 0, -1.19, 0, PI, PI / 4, 0);
    tip.scale.set(1, 1, 0.45);
    return g;
  }

  function makeCapeGeo(w, h) {
    var geo = new THREE.PlaneGeometry(w, h, 4, 7);
    geo.translate(0, -h / 2, 0); // yuqori qirrasi 0 da
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var t = Math.min(1, Math.max(0, -y / h));
      var nx = x * (1 - 0.16 * t);
      var nz = 0.11 * Math.pow(x / (w / 2), 2) - 0.17 * Math.pow(t, 1.5);
      pos.setXYZ(i, nx, y, nz);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }

  function buildHero() {
    while (playerWarrior.children.length > 0) playerWarrior.remove(playerWarrior.children[0]);
    playerWarrior.position.set(0, 0, 0);
    playerWarrior.rotation.set(0, 0, 0);
    playerWarrior.scale.setScalar(1.08);

    rig = new THREE.Group();
    playerWarrior.add(rig);

    /* --- Oyoqlar --- */
    legL = makeLeg(-1);
    legR = makeLeg(1);

    /* --- Bel va yubka (tassets) --- */
    add(rig, cyl(0.33, 0.30, 0.24, 12), M.trouser, 0, 0.96, 0);
    add(rig, cyl(0.34, 0.43, 0.36, 12, 1, true), M.tunicDouble, 0, 0.86, 0);
    add(rig, new THREE.TorusGeometry(0.425, 0.026, 6, 20), M.gold, 0, 0.69, 0, PI / 2, 0, 0);
    add(rig, new THREE.TorusGeometry(0.345, 0.022, 6, 18), M.gold, 0, 1.03, 0, PI / 2, 0, 0);

    /* --- Tana --- */
    torso = new THREE.Group();
    torso.position.set(0, 1.0, 0);
    rig.add(torso);

    // Ko'krak qafasi (chopon)
    add(torso, cyl(0.36, 0.30, 0.54, 12), M.tunic, 0, 0.28, 0);
    // Ko'krak zirhi (old tomonga qaragan yarim silindr)
    add(torso, new THREE.CylinderGeometry(0.385, 0.335, 0.40, 14, 1, true, -PI * 0.45, PI * 0.9), M.steel, 0, 0.33, 0);
    // Zirh oltin hoshiyalari
    add(torso, new THREE.TorusGeometry(0.372, 0.022, 6, 22), M.gold, 0, 0.52, 0, PI / 2, 0, 0);
    add(torso, new THREE.TorusGeometry(0.345, 0.022, 6, 22), M.gold, 0, 0.14, 0, PI / 2, 0, 0);
    // Yelka kamarlari
    add(torso, box(0.09, 0.36, 0.05), M.leather, 0.20, 0.44, 0.30, 0, 0, 0.18);
    add(torso, box(0.09, 0.36, 0.05), M.leather, -0.20, 0.44, 0.30, 0, 0, -0.18);
    // Ko'krakdagi Temuriylar tamg'asi
    if (typeof createTimuridEmblem === 'function') {
      var emblem = createTimuridEmblem(0.62);
      emblem.position.set(0, 0.36, 0.382);
      torso.add(emblem);
    }

    // Kamar, to'qa va qirmizi belbog'
    add(torso, new THREE.TorusGeometry(0.325, 0.045, 8, 22), M.gold, 0, 0.03, 0, PI / 2, 0, 0);
    add(torso, box(0.14, 0.14, 0.07), M.gold, 0, 0.03, 0.32);
    var sash = add(torso, box(0.14, 0.44, 0.035), M.crimsonSolid, 0.10, -0.20, 0.31, 0, 0, -0.10);
    add(torso, box(0.15, 0.05, 0.04), M.gold, 0.12, -0.42, 0.315, 0, 0, -0.10);
    add(torso, box(0.11, 0.34, 0.035), M.crimsonSolid, -0.13, -0.16, 0.30, 0, 0, 0.12);

    // Yelka himoyalari (pauldrons)
    [-1, 1].forEach(function (s) {
      var p = new THREE.Group();
      p.position.set(s * 0.42, 0.50, 0);
      torso.add(p);
      var dome = add(p, new THREE.SphereGeometry(0.215, 12, 8, 0, PI * 2, 0, PI * 0.62), M.steel, 0, 0.02, 0);
      dome.scale.set(1.05, 0.85, 1.0);
      add(p, new THREE.TorusGeometry(0.195, 0.027, 6, 16), M.gold, 0, 0.0, 0, PI / 2, 0, 0);
      var d2 = add(p, new THREE.SphereGeometry(0.185, 10, 6, 0, PI * 2, 0, PI * 0.5), M.steelDark, s * 0.03, -0.08, 0);
      d2.scale.set(1.0, 0.7, 0.95);
    });

    // Bo'yin
    add(torso, cyl(0.105, 0.115, 0.14, 10), M.skin, 0, 0.60, 0);

    /* --- Bosh va dubulg'a --- */
    head = new THREE.Group();
    head.position.set(0, 0.74, 0);
    torso.add(head);

    var skull = add(head, sph(0.21, 14, 10), M.skin, 0, 0.02, 0);
    skull.scale.set(0.95, 1.08, 0.95);
    // Burun, ko'zlar, qoshlar, quloqlar
    add(head, new THREE.ConeGeometry(0.042, 0.12, 5), M.skin, 0, 0.01, 0.21, PI / 2, 0, 0);
    [-1, 1].forEach(function (s) {
      add(head, sph(0.024, 6, 4), M.hair, s * 0.075, 0.06, 0.19);
      add(head, box(0.09, 0.022, 0.02), M.hair, s * 0.075, 0.105, 0.20, 0, 0, -s * 0.16);
      add(head, sph(0.045, 6, 5), M.skin, s * 0.205, 0.02, 0.0);
      // Mo'ylov
      add(head, box(0.10, 0.028, 0.03), M.hair, s * 0.062, -0.055, 0.205, 0, 0, s * 0.22);
    });
    // Soqol
    var beard = add(head, sph(0.14, 8, 6), M.hair, 0, -0.15, 0.12);
    beard.scale.set(1.0, 1.15, 0.72);
    add(head, new THREE.ConeGeometry(0.085, 0.20, 6), M.hair, 0, -0.27, 0.13, PI, 0, 0);

    // Dubulg'a gumbazi
    var domeH = add(head, new THREE.SphereGeometry(0.245, 14, 10, 0, PI * 2, 0, PI * 0.58), M.steel, 0, 0.10, 0);
    domeH.scale.set(1.0, 1.06, 1.06);
    // Peshlik (brow band) va burun himoyasi
    add(head, new THREE.TorusGeometry(0.238, 0.032, 8, 20), M.gold, 0, 0.075, 0, PI / 2, 0, 0);
    add(head, box(0.045, 0.17, 0.04), M.gold, 0, 0.0, 0.238);
    // Tepa nayzasi
    add(head, cyl(0.055, 0.075, 0.08, 8), M.gold, 0, 0.35, 0);
    add(head, new THREE.ConeGeometry(0.06, 0.18, 8), M.gold, 0, 0.46, 0);
    // Qirmizi kokil (plume)
    add(head, new THREE.ConeGeometry(0.085, 0.34, 6), M.crimsonSolid, 0, 0.50, -0.09, -0.48, 0, 0);
    add(head, sph(0.05, 6, 5), M.gold, 0, 0.65, -0.17);
    // Zanjirli bo'yinbog' (aventail)
    add(head, new THREE.CylinderGeometry(0.235, 0.275, 0.24, 12, 1, true, PI * 0.55, PI * 0.9), M.chain, 0, -0.10, 0);
    // Dubulg'a ustidagi kichik tamg'a
    if (typeof createTimuridEmblem === 'function') {
      var hem = createTimuridEmblem(0.45);
      hem.position.set(0, 0.19, 0.225);
      head.add(hem);
    }

    /* --- Qo'llar --- */
    armL = makeArm(-1);
    armR = makeArm(1);

    // Qalqon chap qo'lda
    shieldGroup = makeShield();
    shieldGroup.position.set(0, -0.20, 0.14);
    shieldGroup.rotation.y = 0.12;
    armL.elbow.add(shieldGroup);

    // Qilich o'ng qo'lda
    swordPivot = new THREE.Group();
    swordPivot.position.set(0, -0.01, 0.02);
    armR.hand.add(swordPivot);
    var sword = makeSword();
    swordPivot.add(sword);

    /* --- Yopinchiq (plansh) --- */
    capePivot = new THREE.Group();
    capePivot.position.set(0, 0.54, -0.17);
    torso.add(capePivot);
    var capeGold = add(capePivot, makeCapeGeo(0.84, 1.08), M.gold, 0, 0, 0);
    var capeRed = add(capePivot, makeCapeGeo(0.76, 1.0), M.crimson, 0, 0, -0.012);
    capeGold.renderOrder = 0;
    capeRed.renderOrder = 1;
    // Yelka qisqichlari
    [-1, 1].forEach(function (s) {
      add(torso, sph(0.06, 8, 6), M.gold, s * 0.33, 0.55, -0.15);
    });

    /* --- Kamon o'qlari g'ilofi (quiver) --- */
    var quiver = new THREE.Group();
    quiver.position.set(0.17, 0.42, -0.27);
    quiver.rotation.z = -0.38;
    torso.add(quiver);
    add(quiver, cyl(0.065, 0.075, 0.52, 8), M.leather, 0, 0, 0);
    add(quiver, cyl(0.075, 0.075, 0.05, 8), M.gold, 0, 0.22, 0);
    add(quiver, cyl(0.075, 0.075, 0.05, 8), M.gold, 0, -0.20, 0);
    for (var q = 0; q < 3; q++) {
      var ax = (q - 1) * 0.035;
      var az = (q % 2) * 0.03 - 0.015;
      add(quiver, cyl(0.011, 0.011, 0.30, 5), M.wood, ax, 0.36, az);
      add(quiver, box(0.055, 0.09, 0.012), M.cloth, ax, 0.51, az);
    }

    /* --- Qilich izi (slash trail) --- */
    trailMat = new THREE.MeshBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    trail = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.055, 4, 22, PI * 1.0), trailMat);
    trail.position.set(0, 1.22, 0.42);
    trail.rotation.x = -0.15;
    trail.visible = false;
    trail.renderOrder = 6;
    rig.add(trail);

    // Eski kod uchun mos maydonlar
    playerWarrior.userData = {
      swordPivot: swordPivot,
      leftLeg: legL.hip,
      rightLeg: legR.hip,
      body: torso,
      x5: true
    };
  }

  /* ============================================================
     2) OT MODELI
     ============================================================ */
  function buildHorse() {
    while (playerHorse.children.length > 0) playerHorse.remove(playerHorse.children[0]);
    playerHorse.position.set(0, 0, 0);

    var g = new THREE.Group();
    playerHorse.add(g);

    // Tana
    var body = add(g, sph(0.52, 14, 10), M.horse, 0, 1.35, 0);
    body.scale.set(0.92, 0.98, 1.95);
    add(g, sph(0.46, 12, 8), M.horse, 0, 1.42, 0.62).scale.set(0.9, 1.0, 1.0);
    add(g, sph(0.46, 12, 8), M.horse, 0, 1.40, -0.66).scale.set(0.9, 1.0, 1.0);

    // Bo'yin
    var neck = new THREE.Group();
    neck.position.set(0, 1.55, 0.72);
    neck.rotation.x = 0.55;
    g.add(neck);
    add(neck, cyl(0.20, 0.32, 0.95, 10), M.horse, 0, 0.47, 0);

    // Bosh
    var hd = new THREE.Group();
    hd.position.set(0, 0.95, 0.06);
    neck.add(hd);
    var headM = add(hd, sph(0.235, 12, 8), M.horse, 0, 0.02, 0.16);
    headM.scale.set(0.72, 0.86, 1.45);
    var muzzle = add(hd, sph(0.16, 10, 7), M.horse, 0, -0.10, 0.48);
    muzzle.scale.set(0.85, 0.8, 1.2);
    add(hd, sph(0.04, 6, 5), M.horseDark, 0, -0.13, 0.65);
    [-1, 1].forEach(function (s) {
      add(hd, sph(0.035, 6, 5), M.horseDark, s * 0.145, 0.09, 0.22);
      add(hd, new THREE.ConeGeometry(0.055, 0.18, 5), M.horse, s * 0.11, 0.30, 0.0, -0.18, 0, s * 0.12);
    });
    // Yol (mane)
    for (var mi = 0; mi < 6; mi++) {
      var mt = mi / 5;
      add(neck, new THREE.ConeGeometry(0.085, 0.28, 4), M.horseDark, 0, 0.18 + mt * 0.72, -0.20 + mt * 0.02, -0.55, 0, 0);
    }
    add(hd, new THREE.ConeGeometry(0.07, 0.20, 4), M.horseDark, 0, 0.24, 0.26, 0.5, 0, 0);

    // Eg ar (saddle) va yopinchiq
    add(g, box(1.04, 0.10, 0.96), M.horseBlanket, 0, 1.82, -0.02);
    add(g, box(1.08, 0.04, 1.00), M.gold, 0, 1.76, -0.02);
    add(g, box(0.72, 0.16, 0.82), M.leather, 0, 1.88, -0.02);
    add(g, box(0.60, 0.28, 0.14), M.leather, 0, 1.97, 0.36, -0.20, 0, 0);
    add(g, box(0.60, 0.24, 0.14), M.leather, 0, 1.97, -0.42, 0.20, 0, 0);
    add(g, sph(0.07, 8, 6), M.gold, 0, 2.10, 0.40);
    // Uzangilar
    [-1, 1].forEach(function (s) {
      add(g, box(0.035, 0.48, 0.05), M.darkLeather, s * 0.50, 1.63, 0.02);
      add(g, new THREE.TorusGeometry(0.085, 0.022, 5, 10), M.steel, s * 0.50, 1.38, 0.02);
      add(g, box(0.07, 0.03, 0.10), M.steel, s * 0.50, 1.36, 0.06);
    });

    // Dum
    var tail = new THREE.Group();
    tail.position.set(0, 1.78, -1.02);
    g.add(tail);
    add(tail, new THREE.ConeGeometry(0.12, 0.95, 6), M.horseDark, 0, -0.45, -0.12, 0.35, 0, 0);
    add(tail, new THREE.ConeGeometry(0.09, 0.55, 5), M.horseDark, 0, -0.82, -0.28, 0.55, 0, 0);

    // Oyoqlar (4 ta, bo'g'imli)
    var legs = [];
    var legDefs = [
      { x: -0.32, z: 0.68, front: true, side: -1 },
      { x: 0.32, z: 0.68, front: true, side: 1 },
      { x: -0.34, z: -0.74, front: false, side: -1 },
      { x: 0.34, z: -0.74, front: false, side: 1 }
    ];
    legDefs.forEach(function (d) {
      var hip = new THREE.Group();
      hip.position.set(d.x, 1.08, d.z);
      g.add(hip);
      add(hip, cyl(0.115, 0.09, 0.52, 8), M.horse, 0, -0.26, 0);
      add(hip, sph(0.115, 8, 6), M.horse, 0, 0, 0);
      var knee = new THREE.Group();
      knee.position.set(0, -0.52, 0);
      hip.add(knee);
      add(knee, sph(0.085, 8, 6), M.horse, 0, 0, 0);
      add(knee, cyl(0.085, 0.07, 0.48, 8), M.horse, 0, -0.24, 0);
      add(knee, cyl(0.095, 0.10, 0.13, 8), M.horseDark, 0, -0.49, 0);
      legs.push({ hip: hip, knee: knee, front: d.front, side: d.side });
    });

    playerHorse.userData = { legs: legs, tail: tail, neck: neck, head: hd };
  }

  /* ============================================================
     3) POZA VA ANIMATSIYA
     ============================================================ */
  var BASE = {
    shRx: -0.35, shRy: 0, shRz: 0.20,
    elRx: -1.05, elRy: 0, elRz: 0,
    swRx: -0.75, swRy: 0, swRz: 0.10,
    shLx: -0.50, shLy: 0, shLz: -0.15,
    elLx: -1.15, elLy: 0, elLz: 0,
    torX: 0, torY: 0
  };

  var ATTACKS = [
    // 0: O'ngdan chapga diagonal
    {
      wind: { shRx: 0.15, shRy: -0.20, shRz: 0.75, elRx: -0.55, elRy: 0, elRz: 0, swRx: -1.35, swRy: 0, swRz: 0.30, shLx: -0.50, shLy: 0, shLz: -0.15, elLx: -1.15, elLy: 0, elLz: 0, torX: -0.08, torY: 0.38 },
      hit:  { shRx: -1.25, shRy: 0.15, shRz: -0.35, elRx: -0.30, elRy: 0, elRz: 0, swRx: -0.55, swRy: 0, swRz: -0.25, shLx: -0.42, shLy: 0, shLz: -0.20, elLx: -1.05, elLy: 0, elLz: 0, torX: 0.14, torY: -0.45 }
    },
    // 1: Chapdan o'ngga teskari zarba
    {
      wind: { shRx: -0.75, shRy: 0.40, shRz: -0.55, elRx: -1.45, elRy: 0, elRz: 0, swRx: -0.35, swRy: 0, swRz: -0.40, shLx: -0.55, shLy: 0, shLz: -0.10, elLx: -1.20, elLy: 0, elLz: 0, torX: -0.05, torY: -0.40 },
      hit:  { shRx: -1.15, shRy: -0.20, shRz: 0.75, elRx: -0.35, elRy: 0, elRz: 0, swRx: -0.85, swRy: 0, swRz: 0.35, shLx: -0.45, shLy: 0, shLz: -0.18, elLx: -1.10, elLy: 0, elLz: 0, torX: 0.12, torY: 0.45 }
    },
    // 2: Tepadan chopish
    {
      wind: { shRx: -2.35, shRy: 0, shRz: 0.35, elRx: -0.55, elRy: 0, elRz: 0, swRx: -0.35, swRy: 0, swRz: 0.05, shLx: -0.50, shLy: 0, shLz: -0.15, elLx: -1.15, elLy: 0, elLz: 0, torX: -0.15, torY: 0.05 },
      hit:  { shRx: -0.55, shRy: 0, shRz: 0.25, elRx: -0.10, elRy: 0, elRz: 0, swRx: -0.55, swRy: 0, swRz: 0.05, shLx: -0.45, shLy: 0, shLz: -0.15, elLx: -1.10, elLy: 0, elLz: 0, torX: 0.25, torY: 0.05 }
    }
  ];

  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function mix(a, b, t) {
    var o = {};
    for (var k in BASE) o[k] = a[k] + (b[k] - a[k]) * t;
    return o;
  }
  function cloneBase() {
    var o = {};
    for (var k in BASE) o[k] = BASE[k];
    return o;
  }

  function updateHeroAnim(dt) {
    // Harakat tezligini pozitsiya o'zgarishidan aniqlash
    var p = playerGroup.position;
    var mode = GameState.sceneMode;
    if (mode !== lastScene) {
      lastScene = mode;
      st.moveAmt = 0; st.speed = 0; st.atk = 0; st.bowT = 0;
      lastPos.copy(p);
    }
    if (GameState.sleeping) { lastPos.copy(p); return; }

    var dx = p.x - lastPos.x, dz = p.z - lastPos.z;
    var dist = Math.sqrt(dx * dx + dz * dz);
    if (dist > 4 || !isFinite(dist)) {
      st.speed = 0; st.moveAmt = 0;
    } else if (dt > 0.0001) {
      var spd = dist / dt;
      st.speed += (spd - st.speed) * Math.min(1, dt * 12);
      var maxSpd = GameState.isMounted ? 13.8 : 7.4;
      var targetAmt = Math.min(1.35, st.speed / maxSpd);
      st.moveAmt += (targetAmt - st.moveAmt) * Math.min(1, dt * 10);
    }
    lastPos.copy(p);

    // Zarba olish reaksiyasi
    if (typeof GameState.hp === 'number') {
      if (GameState.hp < lastHp - 0.5) st.hitT = 1;
      lastHp = GameState.hp;
    }
    if (st.hitT > 0) st.hitT = Math.max(0, st.hitT - dt / 0.35);
    if (st.atk > 0) st.atk = Math.max(0, st.atk - dt / 0.46);
    if (st.bowT > 0) st.bowT = Math.max(0, st.bowT - dt / 0.55);

    var mounted = !!GameState.isMounted;
    var amt = Math.min(1.25, st.moveAmt);
    var walking = !mounted && amt > 0.04;

    // Yurish fazasi
    if (walking) {
      st.phase += dt * (6.5 + amt * 6.5);
    } else if (mounted && amt > 0.04) {
      st.phase += dt * (8.0 + amt * 5.0);
    }

    // --- Poza ---
    var pose = cloneBase();
    if (st.atk > 0) {
      var prog = 1 - st.atk;
      var atk = ATTACKS[(st.combo + ATTACKS.length) % ATTACKS.length];
      if (prog < 0.24) pose = mix(BASE, atk.wind, ease(prog / 0.24));
      else if (prog < 0.58) pose = mix(atk.wind, atk.hit, ease((prog - 0.24) / 0.34));
      else pose = mix(atk.hit, BASE, ease((prog - 0.58) / 0.42));
    }
    if (st.bowT > 0) {
      var bp = 1 - st.bowT;
      var bt = bp < 0.3 ? ease(bp / 0.3) : bp > 0.7 ? ease((1 - bp) / 0.3) : 1;
      // Chap qo'l kamonni ushlab oldinga cho'ziladi, o'ng qo'l o'qni tortadi
      pose.shLx = pose.shLx + (-1.40 - pose.shLx) * bt;
      pose.shLz = pose.shLz + (-0.05 - pose.shLz) * bt;
      pose.elLx = pose.elLx + (-0.12 - pose.elLx) * bt;
      pose.shRx = pose.shRx + (-1.15 - pose.shRx) * bt;
      pose.shRz = pose.shRz + (0.32 - pose.shRz) * bt;
      pose.elRx = pose.elRx + (-1.85 - pose.elRx) * bt;
      pose.torY = pose.torY + (0.18 - pose.torY) * bt;
    }

    // Yurishdagi qo'l va tana tebranishi
    var s = Math.sin(st.phase);
    var breathe = Math.sin(T * 2.1);
    var sway = walking ? s * 0.10 * amt : 0;
    if (st.atk <= 0 && st.bowT <= 0) {
      pose.shLx += -s * 0.18 * amt;
      pose.shRx += s * 0.10 * amt;
      pose.elRx += Math.abs(s) * 0.05 * amt;
    }
    // Zarba olinganda orqaga engashish
    if (st.hitT > 0) {
      pose.torX -= Math.sin(st.hitT * PI) * 0.16;
    }

    // Tana
    torso.position.y = 1.0 + breathe * 0.006;
    torso.rotation.x = pose.torX + (walking ? 0.07 * amt : 0) + (mounted ? 0.05 : 0);
    torso.rotation.y = pose.torY + (walking ? s * 0.06 * amt : 0);
    torso.rotation.z = walking ? s * 0.025 * amt : 0;
    head.rotation.x = -torso.rotation.x * 0.6 + breathe * 0.015;
    head.rotation.y = -torso.rotation.y * 0.55;

    // Qo'llar
    armR.shoulder.rotation.set(pose.shRx, pose.shRy, pose.shRz + sway * 0.4);
    armR.elbow.rotation.set(pose.elRx, pose.elRy, pose.elRz);
    swordPivot.rotation.set(pose.swRx, pose.swRy, pose.swRz);

    armL.shoulder.rotation.set(pose.shLx, pose.shLy, pose.shLz);
    armL.elbow.rotation.set(pose.elLx, pose.elLy, pose.elLz);
    // Qalqon har doim old tomonga qaragan bo'lsin
    shieldGroup.rotation.x = -(armL.shoulder.rotation.x + armL.elbow.rotation.x) + 0.12;
    shieldGroup.rotation.y = 0.12;

    // Oyoqlar
    if (mounted) {
      // Ot ustida minish pozasi
      legL.hip.rotation.set(-0.88, 0, -0.68);
      legR.hip.rotation.set(-0.88, 0, 0.68);
      legL.knee.rotation.x = 1.28;
      legR.knee.rotation.x = 1.28;
    } else if (walking) {
      var swing = 0.68 * amt;
      legL.hip.rotation.x = -s * swing;
      legR.hip.rotation.x = s * swing;
      legL.hip.rotation.z = 0;
      legR.hip.rotation.z = 0;
      legL.knee.rotation.x = Math.max(0, s) * 1.15 * amt + 0.06;
      legR.knee.rotation.x = Math.max(0, -s) * 1.15 * amt + 0.06;
    } else {
      legL.hip.rotation.x += (0 - legL.hip.rotation.x) * Math.min(1, dt * 10);
      legR.hip.rotation.x += (0 - legR.hip.rotation.x) * Math.min(1, dt * 10);
      legL.hip.rotation.z += (0 - legL.hip.rotation.z) * Math.min(1, dt * 10);
      legR.hip.rotation.z += (0 - legR.hip.rotation.z) * Math.min(1, dt * 10);
      legL.knee.rotation.x += (0.05 - legL.knee.rotation.x) * Math.min(1, dt * 10);
      legR.knee.rotation.x += (0.05 - legR.knee.rotation.x) * Math.min(1, dt * 10);
    }

    // Yopinchiq
    capePivot.rotation.x = 0.10 + amt * 0.36 + breathe * 0.035;
    capePivot.rotation.z = walking ? Math.sin(st.phase * 0.5) * 0.05 * amt : breathe * 0.015;

    // Butun gavda tebranishi
    if (!mounted) {
      rig.position.y = walking ? Math.abs(s) * 0.045 * amt + breathe * 0.004 : breathe * 0.004;
    } else {
      rig.position.y = 0.01 * Math.sin(T * 2.6);
    }

    // --- Ot ---
    var horseY = 0;
    if (mounted) {
      var gallop = amt > 0.04;
      var bob = gallop ? Math.abs(Math.sin(st.phase * 1.4)) * 0.10 * Math.min(1, amt) : Math.sin(T * 2.6) * 0.012;
      horseY = bob;
      playerHorse.position.y = bob;
      playerWarrior.position.y = 0.92 + bob;
    } else {
      playerWarrior.position.y = 0;
      playerHorse.position.y = 0;
    }

    var hu = playerHorse.userData;
    if (hu && hu.legs) {
      for (var li = 0; li < hu.legs.length; li++) {
        var lg = hu.legs[li];
        if (mounted && amt > 0.04) {
          var off = lg.front ? (lg.side > 0 ? 0 : 0.45) : (lg.side > 0 ? 3.1 : 2.65);
          var hp = st.phase * 1.45 + off;
          lg.hip.rotation.x = Math.sin(hp) * 0.72 * Math.min(1, amt);
          lg.knee.rotation.x = Math.max(0, Math.cos(hp)) * 0.95 * Math.min(1, amt);
        } else {
          lg.hip.rotation.x += (0 - lg.hip.rotation.x) * Math.min(1, dt * 8);
          lg.knee.rotation.x += (0.06 - lg.knee.rotation.x) * Math.min(1, dt * 8);
        }
      }
      if (hu.tail) {
        hu.tail.rotation.x = 0.05 + Math.sin(T * 2.2) * 0.10 + amt * 0.25;
        hu.tail.rotation.z = Math.sin(T * 1.7) * 0.12;
      }
      if (hu.neck) {
        hu.neck.rotation.x = 0.55 + (mounted && amt > 0.04 ? Math.sin(st.phase * 1.45) * 0.045 : 0);
      }
    }

    // --- Qilich izi ---
    if (st.atk > 0) {
      var ap = 1 - st.atk;
      if (ap > 0.22 && ap < 0.62) {
        var q = (ap - 0.22) / 0.40;
        trail.visible = true;
        trailMat.opacity = Math.sin(q * PI) * 0.78;
        var combo = (st.combo + ATTACKS.length) % ATTACKS.length;
        var dir = combo === 1 ? -1 : 1;
        trail.rotation.z = -0.9 * dir + q * 1.8 * dir;
        trail.rotation.x = -0.15 + (combo === 2 ? -0.35 : 0) + q * (combo === 2 ? 0.7 : 0.2);
        trail.scale.setScalar(0.88 + q * 0.22);
      } else {
        trail.visible = false;
      }
    } else if (trail) {
      trail.visible = false;
    }
  }

  /* ============================================================
     4) HOOKLAR
     ============================================================ */
  // Har kadrda harakatdan keyin animatsiya
  var _upp5 = updateProjectilesAndParticles;
  updateProjectilesAndParticles = function (dt) {
    _upp5(dt);
    T += dt;
    try { updateHeroAnim(dt); } catch (e) { if (!updateHeroAnim.err) { updateHeroAnim.err = 1; console.error('extras5 anim:', e); } }
  };

  // Qilich zarbasi: kombo va silkinish
  var _sword5 = triggerSwordAttack;
  triggerSwordAttack = function () {
    var before = GameState.attackCooldown;
    _sword5();
    if (before <= 0 && GameState.attackCooldown > 0.3) {
      st.combo = (st.combo + 1) % 3;
      st.atk = 1;
      // Zarba kimga tegishini tekshirish (kamera silkinishi uchun)
      try {
        var fwd = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), playerGroup.rotation.y);
        var reach = GameState.isMounted ? 3.9 : 3.1;
        for (var i = 0; i < enemies.length; i++) {
          var toE = new THREE.Vector3().subVectors(enemies[i].mesh.position, playerGroup.position);
          var d = toE.length();
          if (d <= reach) {
            toE.normalize();
            if (fwd.dot(toE) > 0.15 || d < 1.6) { st.shake = Math.min(0.34, st.shake + 0.20); break; }
          }
        }
      } catch (e) {}
    }
  };

  // Kamon otish pozasi
  var _bow5 = triggerBowAttack;
  triggerBowAttack = function () {
    var before = GameState.arrows;
    _bow5();
    if (GameState.arrows < before) st.bowT = 1;
  };

  // Kamera silkinishi
  var _cam5 = updateCamera;
  updateCamera = function (dt) {
    _cam5(dt);
    if (st.shake > 0.001) {
      st.shake = Math.max(0, st.shake - dt * 1.9);
      var s = st.shake * 0.45;
      camera.position.x += (Math.random() - 0.5) * s;
      camera.position.y += (Math.random() - 0.5) * s;
      camera.position.z += (Math.random() - 0.5) * s;
    }
  };

  /* ---------- ISHGA TUSHIRISH ---------- */
  buildHero();
  buildHorse();
  lastPos.copy(playerGroup.position);
  lastHp = GameState.hp;

  window.__X5 = {
    state: st,
    rebuild: function () { buildHero(); buildHorse(); }
  };
})();
