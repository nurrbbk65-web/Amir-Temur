/* ============================================================
   extras10.js — Katta xaritada 3D yurish (Steel & Flesh uslubida)
   - Katta xarita ustida tog'lar, o'rmonlar, sahrolar, daryolar,
     ko'llar va shaharlar quriladi.
   - Eski 3D odam (Amir Temur) o'sha-o'sha boshqaruv bilan xarita
     ustida yuradi: joystik / WASD, otga minish, kamera, qilich/kamon.
   - Eski chodir, dasht, saroy va jang sahnalari o'zgarishsiz qoladi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X10_LOADED) return;
  window.__X10_LOADED = true;
  if (typeof THREE === 'undefined') return;

  /* ---------- KOORDINATALAR ---------- */
  var GEO = { lon0: 66.96, lat0: 39.65, sx: 115.65, sz: 150.28 };
  var OLD_R = 4400;
  var MAP_SIZE = 2400, HALF = 1200, MS = MAP_SIZE / (OLD_R * 2); // eski dunyo -> 3D xarita

  function geoOld(lon, lat) { return { x: (lon - GEO.lon0) * GEO.sx, z: -(lat - GEO.lat0) * GEO.sz }; }
  function geoMap(lon, lat) { var o = geoOld(lon, lat); return { x: o.x * MS, z: o.z * MS }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hash(x, z) {
    return Math.sin(x * 0.031 + z * 0.017) * 0.5 + Math.sin(x * 0.011 - z * 0.027) * 0.3 + Math.cos(x * 0.071 + z * 0.053) * 0.2;
  }
  function lcg(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  /* ---------- TABIIY ZONALAR (lon, lat) ---------- */
  var RANGES = [
    { pts: [[45, 37], [47, 35], [49, 32.5], [51, 30], [53, 28]], h: 15, w: 44 },          // Zagros / Taurus
    { pts: [[39, 43.5], [42, 43.2], [45, 42.5], [48, 41.8]], h: 13, w: 28 },              // Kavkaz
    { pts: [[48, 36.2], [50.5, 36.5], [53, 36.6], [55.5, 36.8]], h: 12, w: 38 },          // Elburs
    { pts: [[55, 38], [57, 37.8], [59, 37.2], [61, 36.5]], h: 11, w: 36 },                // Kopetdog'
    { pts: [[64, 35], [66, 35.3], [68, 35.4], [70, 36.3], [72, 37.2]], h: 16, w: 30 },    // Hindu Kush
    { pts: [[70, 39], [72, 39.5], [74, 40.5], [76, 41.5], [78, 42], [80, 42.5], [84, 42.2], [88, 42.6], [92, 43.2]], h: 20, w: 48 }, // Tyanshan
    { pts: [[73, 34], [76, 32.5], [79, 30.5], [82, 29.5], [85, 28.5], [88, 28], [92, 28]], h: 24, w: 44 }, // Himolay
    { pts: [[57, 54], [58.5, 57], [59.5, 60], [60, 63]], h: 10, w: 40 },                  // Ural
    { pts: [[37, 38.5], [39.5, 39], [42, 39.2], [44, 39]], h: 11, w: 34 },                // Anadolu
    { pts: [[78, 35.6], [81, 35.4], [84, 35.2], [87, 35.0]], h: 16, w: 32 },                // Kunlun
    { pts: [[69.8, 41.8], [71, 42.1], [72, 42]], h: 9, w: 24 }                            // Chatkal
  ];
  var DESERTS = [
    [59.5, 39.2, 2.6, 1.8], [63.5, 42.2, 2.4, 1.5], [54.5, 33.5, 2.8, 1.7], [58, 31.5, 1.5, 1.3],
    [48.5, 20.5, 4, 2], [71, 26, 1.8, 2], [97, 43, 5, 2], [80, 38, 2.2, 1.1], [88, 38, 3.2, 1.4]
  ];
  var FORESTS = [
    [43, 55, 5, 3], [34, 52, 4, 3], [58, 57, 5, 3], [72, 57, 5, 3], [88, 51, 5, 2.4],
    [41, 45, 2.8, 1.8], [80, 21, 4, 2], [87, 19, 3, 1.8], [75, 13, 3, 1.8], [92, 25, 5, 1.6], [68, 45.5, 3, 1.8]
  ];
  var LAKES = [
    { lon: 50.4, lat: 41.8, rx: 4.0, ry: 2.4 }, // Kaspiy
    { lon: 59.4, lat: 45.0, rx: 1.8, ry: 1.2 }, // Orol
    { lon: 75.0, lat: 46.4, rx: 2.6, ry: 0.8 }, // Balxash
    { lon: 77.3, lat: 42.4, rx: 0.9, ry: 0.35 } // Issiqko'l
  ];
  var RIVERS_DEF = [
    [[72.8, 37.6], [71, 37.6], [69.5, 37.3], [67.5, 37.2], [65.5, 37.8], [63.5, 39.2], [62, 40.8], [60.8, 42.2], [59.8, 43.8], [59.4, 44.4]],
    [[72.5, 40.8], [70.5, 40.4], [68.5, 40.2], [66, 40.9], [64, 42], [62.2, 43.5], [61, 45], [60.5, 45.8]],
    [[40, 58], [43, 54], [45.5, 50.5], [47, 47.5], [47.8, 46.3]],
    [[40, 38.5], [42, 36.5], [44, 34], [46, 31.5], [48, 30.2]],
    [[74, 36], [72.5, 33.5], [71, 30.5], [69.5, 28], [68, 25.5], [67.3, 24.2]],
    [[78.5, 30.5], [80.5, 28], [83, 25.8], [86, 24.5], [88.5, 23]],
    [[31, 31.2], [31.5, 27], [32.5, 22], [33.5, 17], [33, 12]]
  ];

  // Oldindan hisoblab olinadigan segmentlar
  var RANGE_SEGS = [], DESERT_C = [], FOREST_C = [], LAKE_C = [];
  (function prepare() {
    var i, j;
    for (i = 0; i < RANGES.length; i++) {
      var r = RANGES[i];
      for (j = 0; j < r.pts.length - 1; j++) {
        var a = geoMap(r.pts[j][0], r.pts[j][1]), b = geoMap(r.pts[j + 1][0], r.pts[j + 1][1]);
        RANGE_SEGS.push({ x1: a.x, z1: a.z, x2: b.x, z2: b.z, amp: r.h, sig: r.w });
      }
    }
    for (i = 0; i < DESERTS.length; i++) {
      var d = DESERTS[i], c = geoMap(d[0], d[1]);
      DESERT_C.push({ x: c.x, z: c.z, rx: d[2] * GEO.sx * MS, rz: d[3] * GEO.sz * MS });
    }
    for (i = 0; i < FORESTS.length; i++) {
      var f = FORESTS[i], fc = geoMap(f[0], f[1]);
      FOREST_C.push({ x: fc.x, z: fc.z, rx: f[2] * GEO.sx * MS, rz: f[3] * GEO.sz * MS });
    }
    for (i = 0; i < LAKES.length; i++) {
      var l = LAKES[i], lc = geoMap(l.lon, l.lat);
      LAKE_C.push({ x: lc.x, z: lc.z, rx: l.rx * GEO.sx * MS, rz: l.ry * GEO.sz * MS });
    }
  })();

  function desertAt(x, z) {
    var m = 0;
    for (var i = 0; i < DESERT_C.length; i++) {
      var d = DESERT_C[i], dx = (x - d.x) / d.rx, dz = (z - d.z) / d.rz;
      var q = Math.sqrt(dx * dx + dz * dz);
      if (q < 1) m = Math.max(m, 1 - q * 0.72);
    }
    return m;
  }
  function forestAt(x, z) {
    if (desertAt(x, z) > 0.15) return 0;
    var lat = GEO.lat0 - z / (GEO.sz * MS);
    var n = 0.5 + 0.5 * hash(x * 0.011 + 3, z * 0.013 - 8);
    var bias = 0;
    if (lat > 46) bias += 0.16;
    if (lat > 28 && lat < 38 && x > 250) bias += 0.10;
    if (lat < 30 && x > 220) bias += 0.14;
    if (x < -280 && lat > 40) bias += 0.12;
    var bonus = 0;
    for (var i = 0; i < FOREST_C.length; i++) {
      var f = FOREST_C[i], dx = (x - f.x) / f.rx, dz = (z - f.z) / f.rz;
      var q = Math.sqrt(dx * dx + dz * dz);
      if (q < 1.4) bonus += (1.4 - q) * 0.55;
    }
    return n * 0.55 + bias + bonus;
  }
  function lakeInside(x, z) {
    for (var i = 0; i < LAKE_C.length; i++) {
      var l = LAKE_C[i], dx = (x - l.x) / l.rx, dz = (z - l.z) / l.rz;
      if (dx * dx + dz * dz < 1) return true;
    }
    return false;
  }
  function heightAt(x, z) {
    if (lakeInside(x, z)) return 0.35;
    var de = desertAt(x, z);
    var h = 1.0 + hash(x * 0.7, z * 0.7) * 0.65;
    h *= (1 - 0.62 * de);
    for (var i = 0; i < RANGE_SEGS.length; i++) {
      var s = RANGE_SEGS[i], vx = s.x2 - s.x1, vz = s.z2 - s.z1;
      var wx = x - s.x1, wz = z - s.z1;
      var len2 = vx * vx + vz * vz || 1;
      var t = clamp((wx * vx + wz * vz) / len2, 0, 1);
      var cx = s.x1 + vx * t, cz = s.z1 + vz * t;
      var dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
      var lim = s.sig * 2.7;
      if (d2 < lim * lim) {
        var f = Math.exp(-d2 / (s.sig * s.sig));
        h += s.amp * f * (0.74 + 0.26 * hash(x * 2.3 + 11, z * 2.3 - 7));
      }
    }
    if (h > 5) h += hash(x * 3.1, z * 3.7) * Math.min(2.0, (h - 5) * 0.16);
    return Math.max(0.32, h);
  }
  function biomeAt(x, z) {
    if (lakeInside(x, z)) return "Ko'l / dengiz";
    var h = heightAt(x, z);
    if (h > 9.5) return "Tog'lar";
    if (desertAt(x, z) > 0.22) return 'Sahro';
    if (forestAt(x, z) > 0.42 && h < 8) return "O'rmon";
    if (h > 4.5) return "Tog' etaklari";
    return 'Dasht';
  }
  function terrainColor(x, z, h) {
    var de = desertAt(x, z), fo = forestAt(x, z), lat = GEO.lat0 - z / (GEO.sz * MS);
    var r, g, b;
    if (h > 16.5) { r = 238; g = 240; b = 234; }
    else if (h > 10.5) { r = 168; g = 156; b = 136; }
    else if (h > 6.2) {
      var t = (h - 6.2) / 4.3;
      r = 128 + (168 - 128) * t; g = 142 + (156 - 142) * t; b = 92 + (136 - 92) * t;
    } else {
      // dasht / o'rmon / sahro
      r = 142; g = 158; b = 88;
      if (lat > 47) { r = 118; g = 146; b = 86; }
      if (lat < 30 && x > 220) { r = 128; g = 154; b = 78; }
      if (fo > 0.24) {
        var ft = clamp((fo - 0.24) * 1.6, 0, 1);
        r = r + (44 - r) * ft; g = g + (96 - g) * ft; b = b + (50 - b) * ft;
      }
      if (de > 0.08) {
        var dt = clamp((de - 0.08) * 1.4, 0, 1);
        r = r + (216 - r) * dt; g = g + (190 - g) * dt; b = b + (118 - b) * dt;
      }
    }
    var n = hash(x * 1.9 + 5, z * 1.9 - 3) * 10;
    return [clamp(r + n, 0, 255) / 255, clamp(g + n, 0, 255) / 255, clamp(b + n * 0.6, 0, 255) / 255];
  }

  /* ---------- HOLAT ---------- */
  var inMap = false, mapBuilt = false, saved = null, camSnap = false;
  var mapGroup = null, sitePoints = [], hudT = 0;
  var X7 = window.__X7 || null;

  function makeSpriteLabel(text, colorCss, big) {
    var c = document.createElement('canvas'); c.width = 512; c.height = 96;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 512, 96);
    g.font = 'bold ' + (big ? 34 : 29) + 'px sans-serif';
    var tw = Math.min(478, g.measureText(text).width);
    var w = tw + 34, h = big ? 58 : 50, x = (512 - w) / 2, y = (96 - h) / 2, r = 12;
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
    g.fillStyle = 'rgba(14,20,12,.82)'; g.fill();
    g.strokeStyle = colorCss || '#d4a347'; g.lineWidth = 3; g.stroke();
    g.font = 'bold ' + (big ? 32 : 27) + 'px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(text, 256, 49);
    g.fillStyle = big ? '#ffe9a6' : '#f1e6bf'; g.fillText(text, 256, 49);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
    sp.scale.set(big ? 30 : 23, big ? 5.6 : 4.3, 1);
    sp.renderOrder = 20;
    return sp;
  }

  function buildMapWorld() {
    if (mapBuilt) return;
    mapBuilt = true;
    mapGroup = new THREE.Group();
    mapGroup.name = 'x10_world_map';
    mapGroup.visible = false;
    scene.add(mapGroup);
    sitePoints = [];

    /* 1) Balandlik xaritasi (tog'lar, dasht, sahro) */
    var SEG = 128;
    var geo = new THREE.PlaneGeometry(MAP_SIZE, MAP_SIZE, SEG, SEG);
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    var colors = new Float32Array(pos.count * 3);
    var i, j;
    for (i = 0; i < pos.count; i++) {
      var x = pos.getX(i), z = pos.getZ(i);
      var h = heightAt(x, z);
      pos.setY(i, h);
      var col = terrainColor(x, z, h);
      colors[i * 3] = col[0]; colors[i * 3 + 1] = col[1]; colors[i * 3 + 2] = col[2];
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    var ground = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
    ground.receiveShadow = false;
    mapGroup.add(ground);

    /* 2) Ko'llar */
    LAKE_C.forEach(function (l) {
      var lg = new THREE.CircleGeometry(1, 28);
      lg.rotateX(-Math.PI / 2);
      var lm = new THREE.Mesh(lg, new THREE.MeshLambertMaterial({ color: 0x2f7fa6, emissive: 0x0a2c3d, transparent: true, opacity: 0.92 }));
      lm.position.set(l.x, 0.86, l.z);
      lm.scale.set(l.rx, 1, l.rz);
      mapGroup.add(lm);
    });

    /* 3) Daryolar */
    RIVERS_DEF.forEach(function (def, ri) {
      var pts = [];
      for (var k = 0; k < def.length - 1; k++) {
        var a = geoMap(def[k][0], def[k][1]), b = geoMap(def[k + 1][0], def[k + 1][1]);
        var len = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.round(len / 9));
        for (var t = 0; t < n; t++) pts.push({ x: a.x + (b.x - a.x) * t / n, z: a.z + (b.z - a.z) * t / n });
      }
      pts.push(geoMap(def[def.length - 1][0], def[def.length - 1][1]));
      var vp = [], idx = [], hw = 1.35;
      for (var p = 0; p < pts.length; p++) {
        var prev = pts[Math.max(0, p - 1)], next = pts[Math.min(pts.length - 1, p + 1)];
        var tx = next.x - prev.x, tz = next.z - prev.z, tl = Math.hypot(tx, tz) || 1;
        var nx = -tz / tl, nz = tx / tl;
        var y1 = heightAt(pts[p].x + nx * hw, pts[p].z + nz * hw) + 0.28;
        var y2 = heightAt(pts[p].x - nx * hw, pts[p].z - nz * hw) + 0.28;
        vp.push(pts[p].x + nx * hw, y1, pts[p].z + nz * hw);
        vp.push(pts[p].x - nx * hw, y2, pts[p].z - nz * hw);
        if (p < pts.length - 1) { var o = p * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
      }
      var rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(vp, 3));
      rg.setIndex(idx);
      rg.computeVertexNormals();
      var rm = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0x2d7f9f, emissive: 0x0a2836, transparent: true, opacity: 0.9, side: THREE.DoubleSide }));
      mapGroup.add(rm);
    });

    /* 4) Shahar va qishloqlar (viloyatlar bo'yicha) */
    var provinces = (X7 && X7.provinces) ? X7.provinces : [];
    var info = (X7 && X7.info) ? X7.info : {};
    var houses = [], roofs = [], towers = [], tRoofs = [], labels = [];
    var wallCols = [0xd0bd97, 0xbfa984, 0xd9c6a2], roofCols = [0xa8683c, 0x95603a, 0xb57a47];
    var hRng = lcg(7031);
    function popFor(p, idx) {
      var nm = p.name || '', hsh = 0;
      for (var q = 0; q < nm.length; q++) hsh = (hsh * 31 + nm.charCodeAt(q)) >>> 0;
      return p.city ? (3200 + hsh % 4200) : (900 + hsh % 1900);
    }
    for (i = 0; i < provinces.length; i++) {
      var pr = provinces[i];
      var mx = pr.x * MS, mz = pr.z * MS;
      if (Math.abs(mx) > HALF - 25 || Math.abs(mz) > HALF - 25) continue;
      var my = heightAt(mx, mz);
      var isCap = !!pr.city;
      sitePoints.push({ x: mx, z: mz, r: isCap ? 24 : 15 });
      var realmInfo = info[pr.realm] || { col: 0x9a6a3a, name: '' };
      var housesN = isCap ? 6 : 3;
      var rad = isCap ? 11.5 : 6.6;
      for (j = 0; j < housesN; j++) {
        var a = (j / housesN) * Math.PI * 2 + i * 0.7;
        var hx = mx + Math.cos(a) * rad, hz = mz + Math.sin(a) * rad;
        var hy = heightAt(hx, hz);
        var sc = (isCap ? 6.4 : 4.6) + hRng() * 1.8;
        if (lakeInside(hx, hz)) continue;
        houses.push({ x: hx, y: hy + sc * 0.36, z: hz, sx: sc, sy: sc * 0.72, sz: sc * 0.92, ry: hRng() * 1.4, col: wallCols[(i + j) % 3] });
        roofs.push({ x: hx, y: hy + sc * 0.72 + sc * 0.28, z: hz, sx: sc * 1.14, sy: sc * 0.56, sz: sc * 1.14, ry: Math.PI / 4 + hRng() * 0.2, col: isCap ? realmInfo.col : roofCols[(i + j) % 3] });
      }
      if (isCap) {
        var tw = mx - 2, tzh = mz + 1, ty = heightAt(tw, tzh);
        towers.push({ x: tw, y: ty + 6.2, z: tzh, sx: 2.4, sy: 12.4, sz: 2.4, ry: 0, col: 0xcbb68e });
        tRoofs.push({ x: tw, y: ty + 12.4 + 2.0, z: tzh, sx: 3.6, sy: 4.0, sz: 3.6, ry: Math.PI / 4, col: realmInfo.col });
      }
      // yorliq: nom · aholi (Steel & Flesh uslubida)
      var conq = pr.realm !== 'temur' && __X3state.conquered && __X3state.conquered[pr.realm];
      var colCss = conq ? '#58d67c' : ('#' + ('000000' + (realmInfo.col || 0xd4a347).toString(16)).slice(-6));
      var txt = pr.name + ' · ' + popFor(pr, i);
      var lab = makeSpriteLabel(txt, colCss, isCap);
      lab.position.set(mx, my + (isCap ? 10 : 7), mz);
      labels.push(lab);
      mapGroup.add(lab);
    }

    // Instanced binolar
    function inst(geom, mat, items) {
      if (!items.length) return;
      var im = new THREE.InstancedMesh(geom, mat, items.length);
      var dummy = new THREE.Object3D(), c = new THREE.Color();
      for (var q = 0; q < items.length; q++) {
        var it = items[q];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, it.ry || 0, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(q, dummy.matrix);
        if (it.col != null) { c.setHex(it.col); im.setColorAt(q, c); }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      mapGroup.add(im);
    }
    var whiteLam = new THREE.MeshLambertMaterial({ color: 0xffffff });
    inst(new THREE.BoxGeometry(1, 1, 1), whiteLam, houses);
    inst(new THREE.ConeGeometry(0.74, 1, 4), whiteLam, roofs);
    inst(new THREE.CylinderGeometry(0.88, 1, 1, 8), whiteLam, towers);
    inst(new THREE.ConeGeometry(0.82, 1, 8), whiteLam, tRoofs);

    /* 5) O'rmonlar (daraxtlar) */
    var tRng = lcg(99173);
    var trunkItems = [], coneItems = [];
    var tries = 0;
    while (coneItems.length < 1750 && tries++ < 28000) {
      var tx = (tRng() * 2 - 1) * (HALF - 30), tz = (tRng() * 2 - 1) * (HALF - 30);
      if (lakeInside(tx, tz)) continue;
      var th = heightAt(tx, tz);
      if (th > 8.4 || th < 0.6) continue;
      if (desertAt(tx, tz) > 0.16) continue;
      if (forestAt(tx, tz) < 0.40) continue;
      var near = false;
      for (j = 0; j < sitePoints.length; j++) {
        var sp = sitePoints[j], dx = tx - sp.x, dz = tz - sp.z;
        if (dx * dx + dz * dz < sp.r * sp.r + 64) { near = true; break; }
      }
      if (near) continue;
      var sc = 5.2 + tRng() * 5.6;
      var trunkH = sc * 0.36, coneH = sc * 0.86, coneR = sc * 0.30;
      trunkItems.push({ x: tx, y: th + trunkH / 2, z: tz, sx: 0.34 + sc * 0.025, sy: trunkH, sz: 0.34 + sc * 0.025, col: 0x5f4127 });
      var gcol = tRng() < 0.5 ? 0x2e6b3a : 0x3c7b44;
      coneItems.push({ x: tx, y: th + trunkH * 0.72 + coneH / 2, z: tz, sx: coneR, sy: coneH, sz: coneR, col: gcol });
    }
    inst(new THREE.CylinderGeometry(1, 1, 1, 5), whiteLam, trunkItems);
    inst(new THREE.ConeGeometry(1, 1, 6), whiteLam, coneItems);

    /* 6) Tog' toshlari */
    var rRng = lcg(5151);
    var rockItems = [];
    for (i = 0; i < 900 && rockItems.length < 260; i++) {
      var rx2 = (rRng() * 2 - 1) * (HALF - 40), rz2 = (rRng() * 2 - 1) * (HALF - 40);
      if (lakeInside(rx2, rz2)) continue;
      var rh = heightAt(rx2, rz2);
      if (rh < 8) continue;
      var rs = 1.6 + rRng() * 4.2;
      rockItems.push({ x: rx2, y: rh + rs * 0.25, z: rz2, sx: rs, sy: rs * (0.55 + rRng() * 0.5), sz: rs, ry: rRng() * 3, col: rRng() < 0.35 ? 0xb9b3aa : 0x8a8175 });
    }
    inst(new THREE.DodecahedronGeometry(1, 0), whiteLam, rockItems);
  }

  /* ---------- HUD ---------- */
  function injectUI() {
    var css = document.createElement('style'); css.id = 'x10-style';
    css.textContent =
      'body.x10-map #x3b, body.x10-map #x3h, body.x10-map #x9b, body.x10-map #x9hud, body.x10-map #btn-interact{display:none!important}' +
      '#x10bar{position:fixed;left:50%;top:4px;transform:translateX(-50%);display:none;align-items:center;gap:7px;background:linear-gradient(180deg,rgba(22,36,20,.94),rgba(9,18,12,.96));border:1.5px solid #c9a227;border-radius:9px;padding:3px 6px 3px 9px;color:#ffe9b0;font:700 11px/1.25 sans-serif;z-index:8998;box-shadow:0 4px 16px rgba(0,0,0,.65);max-width:86vw;white-space:nowrap}' +
      'body.x10-map #x10bar{display:flex}' +
      '#x10bar #x10hint{font-weight:500;font-size:9px;color:#c8bd93;overflow:hidden;text-overflow:ellipsis}' +
      '#x10bar button{background:linear-gradient(180deg,#7a231c,#4b120d);border:1px solid #ffb199;color:#fff1e6;border-radius:6px;padding:3px 8px;font:700 10px sans-serif;cursor:pointer;touch-action:manipulation}' +
      '@media (max-width:620px){#x10bar #x10hint{display:none}}';
    document.head.appendChild(css);
    var bar = document.createElement('div');
    bar.id = 'x10bar';
    bar.innerHTML = '<span id="x10loc">🗺️ Katta xarita</span><span id="x10hint">Joystik / WASD — yurish · M — 2D xarita</span><button id="x10map2d">🗺️ 2D xarita</button><button id="x10exit">🚪 Chiqish</button>';
    document.body.appendChild(bar);
    bar.addEventListener('click', function (e) { e.stopPropagation(); });
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend'].forEach(function (ev) {
      bar.addEventListener(ev, function (e) { e.stopPropagation(); }, false);
    });
    bar.querySelector('#x10exit').addEventListener('click', function (e) { e.preventDefault(); if (window.__X11 && window.__X11.onExitBtn && window.__X11.onExitBtn()) return; exitMap(false); });
    bar.querySelector('#x10map2d').addEventListener('click', function (e) {
      e.preventDefault();
      if (window.__X11 && window.__X11.isInterior && window.__X11.isInterior()) return;
      if (window.__X3 && window.__X3.openWorldMap) window.__X3.openWorldMap();
    });

    // #x3b paneliga "Xaritada yurish" tugmasi (extras3 birinchi renderda yaratadi)
    var btnTries = 0;
    (function ensureWalkBtn() {
      if (document.getElementById('x10btn')) return;
      var xb = document.getElementById('x3b');
      if (xb) {
        var btn = document.createElement('button');
        btn.id = 'x10btn'; btn.title = 'Xaritada yurish (3D)'; btn.textContent = '🐎';
        btn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); enterMap(); });
        xb.appendChild(btn);
        return;
      }
      if (++btnTries < 80) setTimeout(ensureWalkBtn, 150);
    })();
    // Otga minish tugmasi xarita rejimida ham ishlashi uchun
    window.addEventListener('click', function (e) {
      if (!inMap) return;
      var t = e.target;
      var mountBtn = t && t.closest ? t.closest('#btn-mount') : null;
      if (!mountBtn) return;
      e.preventDefault(); e.stopPropagation();
      GameState.isMounted = !GameState.isMounted;
      updatePlayerMountVisuals();
      if (window.__X3 && window.__X3.toast) window.__X3.toast(GameState.isMounted ? "🐎 Tulporingizga mindingiz!" : "🥾 Otdan tushdingiz.", 2000);
    }, true);
    window.addEventListener('keydown', function (e) {
      if (!inMap || (e.code !== 'Escape' && e.code !== 'Backspace')) return;
      var m2 = document.getElementById('x3map');
      if (m2 && m2.style.display && m2.style.display !== 'none') {
        e.preventDefault(); e.stopImmediatePropagation();
        var cb = document.getElementById('x3map-close'); if (cb) cb.click();
        return;
      }
      e.preventDefault(); e.stopImmediatePropagation();
      if (window.__X11 && window.__X11.onBack && window.__X11.onBack()) return;
      exitMap(false);
    }, true);
  }

  function updateMapHUD() {
    var p = playerGroup ? playerGroup.position : { x: 0, z: 0 };
    var bio = biomeAt(p.x, p.z);
    var place = '';
    var provinces = (window.__X7 && window.__X7.provinces) ? window.__X7.provinces : [];
    var bd = 1e9, best = null;
    var px = p.x / MS, pz = p.z / MS;
    for (var i = 0; i < provinces.length; i++) {
      var pr = provinces[i], dx = pr.x - px, dz = pr.z - pz, d = dx * dx + dz * dz;
      if (d < bd) { bd = d; best = pr; }
    }
    if (best && bd < 95 * 95) place = ' · ' + best.name;
    var loc = document.getElementById('hud-location');
    var ic = document.getElementById('hud-location-icon');
    if (ic) ic.textContent = '🗺️';
    if (loc) loc.textContent = 'Katta xarita • ' + bio + place;
    var tag = document.getElementById('hud-mode-tag');
    if (tag) tag.textContent = GameState.isMounted ? 'Otda' : 'Piyoda';
    var mt = document.getElementById('btn-mount');
    if (mt) mt.classList.remove('hidden');
    var ml = document.getElementById('mount-label');
    if (ml) ml.textContent = GameState.isMounted ? 'Tushish' : 'Otga minish';
    var barLoc = document.getElementById('x10loc');
    if (barLoc) barLoc.textContent = '🗺️ ' + bio + place + ' · ' + Math.round(p.y * 10) / 10 + ' balandlik';
  }

  var __X3state = { conquered: {} };
  function refreshState() {
    if (window.__X3 && window.__X3.state) __X3state = window.__X3.state;
  }

  /* ---------- XARITAGA KIRISH / CHIQISH ---------- */
  function enterMap() {
    if (inMap) return true;
    if (!GameState.started) { if (window.__X3 && window.__X3.toast) window.__X3.toast("⚠️ Avval o'yinni boshlang!", 2000); return false; }
    if (GameState.sceneMode === 'battle' || GameState.sceneMode === 'council' || GameState.sceneMode === 'tactical' ||
        (window.__X9 && window.__X9.battle && window.__X9.battle().active)) {
      if (window.__X3 && window.__X3.toast) window.__X3.toast("⚔️ Jang paytida xaritaga chiqib bo'lmaydi!", 2500);
      return false;
    }
    refreshState();
    var X = window.__X3;
    if (!mapBuilt && X7) {
      try { buildMapWorld(); } catch (e) {
        console.error('x10 build:', e);
        mapBuilt = false;
        if (mapGroup) { try { scene.remove(mapGroup); } catch (er) {} mapGroup = null; }
        if (X) X.toast('Xarita qurishda xato: ' + e.message, 4000);
        return false;
      }
    }
    if (!mapGroup) return false;

    saved = {
      x: playerGroup.position.x, y: playerGroup.position.y, z: playerGroup.position.z,
      rotY: playerGroup.rotation.y, mounted: GameState.isMounted, mode: GameState.sceneMode,
      bg: scene.background, fog: scene.fog,
      ambC: ambientLight.color.getHex(), ambI: ambientLight.intensity, dirI: dirLight.intensity,
      worldVis: worldGroup.visible, rootVis: X && X.root ? X.root.visible : true,
      camMode: GameState.cameraMode
    };
    if (X && X.root) X.root.visible = false;
    worldGroup.visible = false;
    mapGroup.visible = true;

    scene.background = new THREE.Color(0x9fc8df);
    scene.fog = new THREE.FogExp2(0xd3ddc4, 0.00012);
    ambientLight.color.setHex(0xfff3d9); ambientLight.intensity = 0.92;
    dirLight.intensity = 0.98;

    var sx = clamp(saved.x * MS, -HALF + 30, HALF - 30);
    var sz = clamp(saved.z * MS, -HALF + 30, HALF - 30);
    if (lakeInside(sx, sz)) { sx = 0; sz = 0; }
    playerGroup.position.set(sx, heightAt(sx, sz), sz);
    /* Eski odam aynan saqlanadi — uning o'z boshqaruvi xarita ustida ishlaydi */
    GameState.sceneMode = 'worldmap';
    inMap = true;
    camSnap = true;
    document.body.classList.add('x10-map');
    updatePlayerMountVisuals();
    updateHUD();
    hudT = 0;
    if (window.__X3 && window.__X3.toast) window.__X3.toast("🐎 Katta xarita: tog'lar, o'rmonlar va sahrolar ustida yuring!", 3500);
    return true;
  }

  function exitMap(silent) {
    if (!inMap) return;
    inMap = false;
    document.body.classList.remove('x10-map');
    if (mapGroup) mapGroup.visible = false;
    if (saved) {
      if (window.__X3 && window.__X3.root) window.__X3.root.visible = saved.rootVis;
      worldGroup.visible = saved.worldVis;
      playerGroup.position.set(saved.x, saved.y, saved.z);
      playerGroup.rotation.y = saved.rotY;
      GameState.sceneMode = saved.mode === 'worldmap' ? 'yurt' : saved.mode;
      GameState.isMounted = saved.mounted;
      GameState.cameraMode = saved.camMode;
      scene.background = saved.bg || new THREE.Color(0x87ceeb);
      scene.fog = saved.fog || new THREE.FogExp2(0xd8c39e, 0.008);
      ambientLight.color.setHex(saved.ambC); ambientLight.intensity = saved.ambI;
      dirLight.intensity = saved.dirI;
      updatePlayerMountVisuals();
      updateHUD();
    }
    if (!silent && window.__X3 && window.__X3.toast) window.__X3.toast("🏕️ Oldingi sahna va boshqaruvga qaytdingiz.", 2500);
  }

  /* ---------- XARITA USTIDA HARAKAT VA KAMERA ---------- */
  function mapMove(dt, elapsed) {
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
    var mv = new THREE.Vector3(moveRight, 0, -moveForward);
    if (mv.lengthSq() > 0.01) {
      mv.normalize();
      var speed = (GameState.isMounted ? 32 : 18) * (window.__X12 && window.__X12.weatherSpeed ? window.__X12.weatherSpeed() : 1);
      var p = playerGroup.position;
      var nx = p.x + mv.x * speed * dt, nz = p.z + mv.z * speed * dt;
      nx = clamp(nx, -HALF + 22, HALF - 22); nz = clamp(nz, -HALF + 22, HALF - 22);
      if (!lakeInside(nx, nz)) { p.x = nx; p.z = nz; }
      else {
        if (!lakeInside(nx, p.z)) p.x = nx;
        if (!lakeInside(p.x, nz)) p.z = nz;
      }
      var nh = heightAt(p.x, p.z);
      p.y += (nh - p.y) * Math.min(1, dt * 11);
      playerGroup.rotation.y = Math.atan2(mv.x, mv.z);
    } else {
      var cur = heightAt(playerGroup.position.x, playerGroup.position.z);
      playerGroup.position.y += (cur - playerGroup.position.y) * Math.min(1, dt * 8);
    }
    hudT += dt;
    if (hudT > 0.25) { hudT = 0; updateMapHUD(); }
  }

  function mapCamera(dt) {
    var p = playerGroup.position;
    var high = GameState.cameraMode === 1;
    var dist = high ? 46 : 30, hgt = high ? 52 : 32;
    var cx = clamp(p.x, -HALF + 20, HALF - 20), cz = clamp(p.z + dist, -HALF + 20, HALF - 20);
    var minCamY = heightAt(cx, cz) + 7;
    var tp = new THREE.Vector3(p.x, Math.max(p.y + hgt, minCamY), p.z + dist);
    var look = new THREE.Vector3(p.x, p.y + 2.2, p.z - 4);
    if (camSnap) { camera.position.copy(tp); camSnap = false; }
    else camera.position.lerp(tp, Math.min(1, dt * 4.2));
    camera.lookAt(look);
  }

  /* ---------- ASOSIY HOOKLAR ---------- */
  var _upm = updatePlayerMovement;
  updatePlayerMovement = function (dt, elapsed) {
    if (inMap) { mapMove(dt, elapsed); return; }
    return _upm(dt, elapsed);
  };
  var _uae = updateAlliesAndEnemies;
  updateAlliesAndEnemies = function (dt, elapsed) {
    if (inMap) return;
    return _uae(dt, elapsed);
  };
  var _cip = checkInteractables;
  checkInteractables = function () {
    if (inMap) {
      var b = document.getElementById('btn-interact');
      if (b) b.classList.add('hidden');
      return;
    }
    return _cip();
  };
  var _uc = updateCamera;
  updateCamera = function (dt) {
    if (inMap) { mapCamera(dt); return; }
    return _uc(dt);
  };
  var _uh = updateHUD;
  updateHUD = function () {
    _uh();
    if (inMap) updateMapHUD();
  };

  var _ly = loadYurtScene;
  loadYurtScene = function () { if (inMap) exitMap(true); return _ly.apply(this, arguments); };
  var _ls = loadSteppeScene;
  loadSteppeScene = function () { if (inMap) exitMap(true); return _ls.apply(this, arguments); };
  var _ow = openWarCouncil;
  openWarCouncil = function () { if (inMap) exitMap(true); return _ow.apply(this, arguments); };

  /* Eski 2D xarita orqali tez safar xarita rejimida ham ishlasin */
  function patchTeleport() {
    var X = window.__X3;
    if (!X) { setTimeout(patchTeleport, 150); return; }
    if (X.__x10patched) return;
    var orig = X.teleport;
    X.teleport = function (x, z) {
      if (inMap && playerGroup) {
        var mx = clamp(x * MS, -HALF + 25, HALF - 25), mz = clamp(z * MS, -HALF + 25, HALF - 25);
        if (lakeInside(mx, mz)) { mx = clamp(mx + 40, -HALF + 25, HALF - 25); }
        playerGroup.position.set(mx, heightAt(mx, mz), mz);
        camSnap = true;
        updateMapHUD();
        return true;
      }
      return orig ? orig.apply(this, arguments) : false;
    };
    X.__x10patched = true;
  }
  setTimeout(patchTeleport, 200);

  injectUI();
  refreshState();

  window.__X10 = {
    enter: enterMap,
    exit: exitMap,
    isMap: function () { return inMap; },
    biomeAt: biomeAt,
    heightAt: heightAt,
    MAP_SIZE: MAP_SIZE,
    MS: MS,
    geoMap: geoMap
  };
})();
