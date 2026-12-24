/* ============================================================
   extras7.js — Katta xarita: viloyatlar va qishloqlar
   - Xaritani 64 ta viloyatga bo'ladi (Voronoy hududlari, chegaralar)
   - 9 ta davlat hududiga bo'yaladi, zabt etilganda rang o'zgaradi
   - 50+ yangi shahar-qal'a va 100+ yangi qishloq quradi (3D)
   - 3D yerda viloyat chegaralari, rangli hududlar va nomlar
   - 2D dunyo xaritasida viloyatlar, qishloqlar va davlat nomlari
   - Xaritadagi viloyat/qishloqqa bosib tez safar qilish mumkin
   Asosiy o'yin kodini buzmasdan, extras6 dan keyin ishlaydi.
   ============================================================ */
(function () {
  'use strict';
  if (window.__X7_LOADED) return;
  window.__X7_LOADED = true;

  var GEO = { lon0: 66.96, lat0: 39.65, sx: 115.65, sz: 150.28 };
  var MAPR = 4400, PAD = 22, VOFF = [[150, 60], [-140, -90]];

  function geoW(lon, lat) {
    return { x: (lon - GEO.lon0) * GEO.sx, z: -(lat - GEO.lat0) * GEO.sz };
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function hexCol(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function rgbaCol(n, a) { return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function lighten(n, k) {
    var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r + (255 - r) * k); g = Math.round(g + (255 - g) * k); b = Math.round(b + (255 - b) * k);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function darkenHex(n, k) {
    var c = new THREE.Color(n).multiplyScalar(k);
    return c.getHex();
  }

  /* ---------- DAVLATLAR MA'LUMOTI ---------- */
  var RINFO = {
    temur: { col: 0x2e7d32, name: 'TEMURIYLAR SALTANATI', lon: 63.8, lat: 33.6 },
    xorazm: { col: 0x16a085, name: 'XORAZM', lon: 59.5, lat: 44.0 },
    moguliston: { col: 0x2e86c1, name: "MO'G'ULISTON", lon: 88.8, lat: 47.2 },
    eron: { col: 0x1e8449, name: 'ERON DAVLATI', lon: 56.4, lat: 31.0 },
    oltinorda: { col: 0xd4ac0d, name: "OLTIN O'RDA", lon: 52.0, lat: 53.5 },
    gruziya: { col: 0x7d3c98, name: 'GRUZIYA', lon: 43.8, lat: 45.0 },
    hindiston: { col: 0xe67e22, name: 'HINDISTON SULTANLIGI', lon: 80.2, lat: 23.0 },
    misr: { col: 0x2c3e50, name: 'MISR MAMLUKLARI', lon: 41.2, lat: 27.0 },
    usmonli: { col: 0x922b21, name: 'USMONLILAR', lon: 36.2, lat: 37.4 }
  };
  /* Asosiy o'yindagi davlat markazlari (eski qishloqlar bilan moslash uchun) */
  var REALM_GEO = {
    xorazm: { lon: 60.63, lat: 41.55, city: 'Urganch', vill: ['Hazorasp', 'Kat'] },
    moguliston: { lon: 80.5, lat: 43.9, city: 'Olmaliq', vill: ['Kuchar', 'Turfon'] },
    eron: { lon: 51.67, lat: 32.65, city: 'Isfahon', vill: ['Kashon', 'Yazd'] },
    oltinorda: { lon: 47.5, lat: 47.2, city: 'Saroy', vill: ["Astraxon", "Bulg'or"] },
    gruziya: { lon: 44.8, lat: 41.7, city: 'Tiflis', vill: ['Gori', 'Kutaisi'] },
    hindiston: { lon: 77.21, lat: 28.61, city: 'Dehli', vill: ['Multon', 'Lohur'] },
    misr: { lon: 36.29, lat: 33.51, city: 'Dimashq', vill: ['Halab', 'Hamo'] },
    usmonli: { lon: 32.85, lat: 39.93, city: 'Anqara', vill: ['Sivas', 'Bursa'] }
  };

  /* ---------- VILOYATLAR (64 ta) ----------
     city:true — bu yerda asosiy shahar allaqachon qurilgan (Samarqand yoki davlat poytaxti) */
  var PROV_DEFS = [
    /* Temuriylar saltanati — 11 viloyat */
    { id: 'samarqand', name: 'Samarqand', realm: 'temur', lon: 66.96, lat: 39.65, city: true, v: ['Kesh', 'Qarshi', 'Panjakent'] },
    { id: 'buxoro', name: 'Buxoro', realm: 'temur', lon: 64.42, lat: 39.77, v: ['Vobkent', 'Romitan'] },
    { id: 'termiz', name: 'Termiz', realm: 'temur', lon: 67.28, lat: 37.22, v: ['Sherobod', 'Boysun'] },
    { id: 'fargona', name: "Farg'ona", realm: 'temur', lon: 71.5, lat: 40.6, v: ["Qo'qon", 'Andijon'] },
    { id: 'toshkent', name: 'Toshkent', realm: 'temur', lon: 69.24, lat: 41.31, v: ['Chimkent', 'Isfijob'] },
    { id: 'balx', name: 'Balx', realm: 'temur', lon: 66.9, lat: 36.75, v: ['Kunduz', 'Xulm'] },
    { id: 'hirot', name: 'Hirot', realm: 'temur', lon: 62.2, lat: 34.35, v: ["G'ur", 'Zamindavor'] },
    { id: 'marv', name: 'Marv', realm: 'temur', lon: 61.83, lat: 37.6, v: ['Saraxs', 'Bayramali'] },
    { id: 'nishopur', name: 'Nishopur', realm: 'temur', lon: 58.8, lat: 36.2, v: ['Tus', 'Sabzavor'] },
    { id: 'gozna', name: "G'azna", realm: 'temur', lon: 68.4, lat: 33.55, v: ['Qandahor', 'Bust'] },
    { id: 'hisor', name: 'Hisor', realm: 'temur', lon: 68.8, lat: 38.5, v: ['Regar', 'Qulob'] },

    /* Xorazm — 2 viloyat */
    { id: 'urganch', name: 'Urganch', realm: 'xorazm', lon: 60.63, lat: 41.55, city: true, v: ['Hazorasp', 'Kat', 'Darganata'] },
    { id: 'qongirot', name: "Qo'ng'irot", realm: 'xorazm', lon: 59.0, lat: 43.2, v: ["Mang'it", 'Chimboy'] },

    /* Mo'g'uliston — 10 viloyat */
    { id: 'olmaliq', name: 'Olmaliq', realm: 'moguliston', lon: 80.5, lat: 43.9, city: true, v: ['Kuchar', 'Turfon', 'Gulja'] },
    { id: 'qashqar', name: 'Qashqar', realm: 'moguliston', lon: 75.99, lat: 39.47, v: ['Yopchak', 'Artush'] },
    { id: 'yarkand', name: 'Yarkand', realm: 'moguliston', lon: 77.24, lat: 38.42, v: ["Karg'alik", 'Poshchim'] },
    { id: 'xotan', name: "Xo'tan", realm: 'moguliston', lon: 79.92, lat: 37.1, v: ['Qarqan', 'Keriya'] },
    { id: 'qarashahr', name: 'Qarashahr', realm: 'moguliston', lon: 86.5, lat: 42.5, v: ['Korla', "Bug'ur"] },
    { id: 'beshbalik', name: 'Beshbalik', realm: 'moguliston', lon: 87.6, lat: 44.2, v: ['Urumchi', 'Manas'] },
    { id: 'dunhuang', name: 'Dunhuang', realm: 'moguliston', lon: 94.66, lat: 40.14, v: ['Suzshou', 'Xami'] },
    { id: 'qorakorum', name: 'Qorakorum', realm: 'moguliston', lon: 102.5, lat: 47.2, v: ['Uliyasutay', 'Xovd'] },
    { id: 'tibet', name: 'Tibet', realm: 'moguliston', lon: 88.5, lat: 32.5, v: ['Lhasa', 'Shigatse'] },
    { id: 'yunnan', name: 'Yunnan', realm: 'moguliston', lon: 101.5, lat: 25.0, v: ['Dali', 'Kunming'] },

    /* Eron — 9 viloyat */
    { id: 'isfahon', name: 'Isfahon', realm: 'eron', lon: 51.67, lat: 32.65, city: true, v: ['Kashon', 'Yazd', 'Shahrizo'] },
    { id: 'sheroz', name: 'Sheroz', realm: 'eron', lon: 52.53, lat: 29.6, v: ['Kazerun', 'Bushehr'] },
    { id: 'tabriz', name: 'Tabriz', realm: 'eron', lon: 46.3, lat: 38.08, v: ['Ardabil', "Marog'a"] },
    { id: 'ray', name: 'Ray', realm: 'eron', lon: 51.4, lat: 35.6, v: ['Qazvin', 'Qum'] },
    { id: 'kerman', name: 'Kerman', realm: 'eron', lon: 57.0, lat: 30.3, v: ['Bam', 'Jiroft'] },
    { id: 'hamadon', name: 'Hamadon', realm: 'eron', lon: 48.5, lat: 34.8, v: ['Kermonshoh', 'Dezful'] },
    { id: 'ozarbayjon', name: 'Ozarbayjon', realm: 'eron', lon: 48.0, lat: 40.5, v: ['Boku', 'Shamaxi'] },
    { id: 'sistan', name: 'Sistan', realm: 'eron', lon: 61.5, lat: 30.8, v: ['Zaranj', 'Bost'] },
    { id: 'kish', name: 'Kish', realm: 'eron', lon: 55.2, lat: 27.4, v: ['Hurmuz', 'Qeshm'] },

    /* Oltin O'rda — 7 viloyat */
    { id: 'saroy', name: 'Saroy', realm: 'oltinorda', lon: 47.5, lat: 47.2, city: true, v: ["Astraxon", "Bulg'or", 'Saraychiq'] },
    { id: 'qozon', name: 'Qozon', realm: 'oltinorda', lon: 49.8, lat: 55.5, v: ['Simbirsk', 'Vyatka'] },
    { id: 'otror', name: "O'tror", realm: 'oltinorda', lon: 68.3, lat: 42.85, v: ['Turkiston', 'Sauran'] },
    { id: 'dashtiqipchoq', name: 'Dashti Qipchoq', realm: 'oltinorda', lon: 62.0, lat: 50.0, v: ['Qipchoq', 'Yayiq'] },
    { id: 'sibir', name: 'Sibir', realm: 'oltinorda', lon: 70.0, lat: 58.0, v: ['Tobol', 'Irtish'] },
    { id: 'moskva', name: 'Moskva', realm: 'oltinorda', lon: 37.6, lat: 55.75, v: ['Ryazan', 'Tula'] },
    { id: 'kiyev', name: 'Kiyev', realm: 'oltinorda', lon: 31.0, lat: 50.5, v: ['Chernigov', 'Poltava'] },

    /* Gruziya — 2 viloyat */
    { id: 'tiflis', name: 'Tiflis', realm: 'gruziya', lon: 44.8, lat: 41.7, city: true, v: ['Gori', 'Kutaisi', 'Batumi'] },
    { id: 'armaniston', name: 'Armaniston', realm: 'gruziya', lon: 44.5, lat: 40.0, v: ['Yerevan', 'Van'] },

    /* Hindiston — 8 viloyat */
    { id: 'dehli', name: 'Dehli', realm: 'hindiston', lon: 77.21, lat: 28.61, city: true, v: ['Multon', 'Lohur', 'Panipat'] },
    { id: 'panjob', name: 'Panjob', realm: 'hindiston', lon: 74.3, lat: 31.2, v: ['Sialkot', 'Amritsar'] },
    { id: 'sind', name: 'Sind', realm: 'hindiston', lon: 68.8, lat: 26.0, v: ['Uch', 'Bahavalpur'] },
    { id: 'agra', name: 'Agra', realm: 'hindiston', lon: 78.0, lat: 27.18, v: ['Gvalior', 'Mathura'] },
    { id: 'bengal', name: 'Bengal', realm: 'hindiston', lon: 88.0, lat: 24.0, v: ['Gaur', 'Lakhnauti'] },
    { id: 'gujarat', name: 'Gujarat', realm: 'hindiston', lon: 72.0, lat: 22.5, v: ['Ahmadobod', 'Surat'] },
    { id: 'kashmir', name: 'Kashmir', realm: 'hindiston', lon: 74.8, lat: 34.1, v: ['Srinagar', 'Gilgit'] },
    { id: 'deccan', name: 'Deccan', realm: 'hindiston', lon: 77.5, lat: 16.5, v: ['Bidar', 'Gulbarga'] },

    /* Misr (Mamluklar) — 10 viloyat */
    { id: 'dimashq', name: 'Dimashq', realm: 'misr', lon: 36.29, lat: 33.51, city: true, v: ['Halab', 'Hamo', 'Baalbek'] },
    { id: 'suriya', name: 'Suriya', realm: 'misr', lon: 38.5, lat: 35.5, v: ['Antakya', 'Latakiya'] },
    { id: 'qohira', name: 'Qohira', realm: 'misr', lon: 31.24, lat: 30.04, v: ['Fustat', 'Giza'] },
    { id: 'iskandariya', name: 'Iskandariya', realm: 'misr', lon: 30.0, lat: 31.2, v: ['Damietta', 'Rashid'] },
    { id: 'quddus', name: 'Quddus', realm: 'misr', lon: 35.2, lat: 31.8, v: ['Yaffa', "G'azo"] },
    { id: 'makka', name: 'Makka', realm: 'misr', lon: 39.8, lat: 21.4, v: ['Jidda', 'Toif'] },
    { id: 'madina', name: 'Madina', realm: 'misr', lon: 39.6, lat: 24.5, v: ['Yanbu', 'Xaybar'] },
    { id: 'sana', name: "San'a", realm: 'misr', lon: 44.2, lat: 15.35, v: ['Zabid', 'Aden'] },
    { id: 'bagdod', name: "Bag'dod", realm: 'misr', lon: 44.36, lat: 33.31, v: ['Kufa', 'Basra'] },
    { id: 'najd', name: 'Najd', realm: 'misr', lon: 46.0, lat: 25.0, v: ['Riyod', 'Burayda'] },

    /* Usmonlilar — 5 viloyat */
    { id: 'anqara', name: 'Anqara', realm: 'usmonli', lon: 32.85, lat: 39.93, city: true, v: ['Sivas', 'Bursa', 'Eskishehir'] },
    { id: 'istanbul', name: 'Istanbul', realm: 'usmonli', lon: 29.2, lat: 41.0, v: ['Edirne', 'Iznik'] },
    { id: 'konya', name: 'Konya', realm: 'usmonli', lon: 32.5, lat: 37.9, v: ['Kayseri', 'Nigde'] },
    { id: 'trabzon', name: 'Trabzon', realm: 'usmonli', lon: 39.7, lat: 41.0, v: ['Samsun', 'Rize'] },
    { id: 'qrim', name: 'Qrim', realm: 'usmonli', lon: 34.1, lat: 45.3, v: ['Bahchisaroy', 'Kaffa'] }
  ];

  /* ---------- VORONOY HUDUDLARINI HISOBLASH ---------- */
  function clipCell(poly, a, b, c) {
    var out = [], n = poly.length;
    for (var i = 0; i < n; i++) {
      var p = poly[i], q = poly[(i + 1) % n];
      var fp = c - a * p[0] - b * p[1];
      var fq = c - a * q[0] - b * q[1];
      if (fp >= 0) out.push(p);
      if ((fp >= 0) !== (fq >= 0)) {
        var t = fp / (fp - fq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  }
  function buildCells(provinces) {
    var B = MAPR;
    for (var i = 0; i < provinces.length; i++) {
      var si = provinces[i], poly = [[-B, -B], [B, -B], [B, B], [-B, B]];
      for (var j = 0; j < provinces.length && poly.length; j++) {
        if (i === j) continue;
        var sj = provinces[j];
        var a = sj.x - si.x, b = sj.z - si.z;
        if (Math.abs(a) < 1e-6 && Math.abs(b) < 1e-6) continue;
        var c = (sj.x * sj.x + sj.z * sj.z - si.x * si.x - si.z * si.z) / 2;
        poly = clipCell(poly, a, b, c);
      }
      si.cell = poly;
      var cx = 0, cz = 0;
      for (var k = 0; k < poly.length; k++) { cx += poly[k][0]; cz += poly[k][1]; }
      if (poly.length) { cx /= poly.length; cz /= poly.length; }
      si.cx = cx; si.cz = cz;
    }
  }
  function pointInPoly(px, pz, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
      if (((zi > pz) !== (zj > pz)) && (px < (xj - xi) * (pz - zi) / (zj - zi) + xi)) inside = !inside;
    }
    return inside;
  }

  /* ---------- QISHLOQ JOYLARINI TAYYORLASH ---------- */
  var provinces = [], villages = [], towns = [];
  var usedPts = [];
  function canPlaceAt(x, z, r) {
    for (var i = 0; i < usedPts.length; i++) {
      var u = usedPts[i], dx = x - u.x, dz = z - u.z;
      if (dx * dx + dz * dz < (u.r + r + 10) * (u.r + r + 10)) return false;
    }
    return true;
  }
  function prepareData() {
    var i, j, id, R, w;
    /* eski shahar va qishloqlar */
    var existingVill = {};
    for (id in REALM_GEO) {
      R = REALM_GEO[id]; w = geoW(R.lon, R.lat);
      R.x = w.x; R.z = w.z;
      usedPts.push({ x: R.x, z: R.z, r: 44 });
      for (j = 0; j < R.vill.length; j++) {
        var ev = { x: R.x + VOFF[j][0], z: R.z + VOFF[j][1] };
        existingVill[R.vill[j]] = ev;
        usedPts.push({ x: ev.x, z: ev.z, r: 18 });
      }
    }
    usedPts.push({ x: 0, z: 0, r: 48 }); /* Samarqand poytaxti */

    /* viloyatlarni tayyorlash */
    for (i = 0; i < PROV_DEFS.length; i++) {
      var d = PROV_DEFS[i], w2 = geoW(d.lon, d.lat);
      var p = {
        id: d.id, name: d.name, realm: d.realm, lon: d.lon, lat: d.lat,
        city: !!d.city, x: w2.x, z: w2.z, villages: []
      };
      provinces.push(p);
      if (!p.city) {
        p.town = { name: p.name, x: p.x, z: p.z, prov: p };
        towns.push(p.town);
        usedPts.push({ x: p.x, z: p.z, r: 26 });
      }
    }
    buildCells(provinces);

    /* qishloqlar joylashuvi */
    var vi = 0;
    for (i = 0; i < provinces.length; i++) {
      var pr = provinces[i];
      for (j = 0; j < PROV_DEFS[i].v.length; j++) {
        var name = PROV_DEFS[i].v[j], vx, vz, existing = false;
        if (existingVill[name]) {
          vx = existingVill[name].x; vz = existingVill[name].z; existing = true;
        } else {
          var placed = false;
          for (var k = 0; k < 12 && !placed; k++) {
            var ang = vi * 2.39996 + k * 0.82 + i * 0.37;
            var rad = 95 + ((vi + k) % 3) * 28;
            vx = pr.x + Math.cos(ang) * rad;
            vz = pr.z + Math.sin(ang) * rad;
            if (Math.abs(vx) < MAPR - 40 && Math.abs(vz) < MAPR - 40 && canPlaceAt(vx, vz, 15)) placed = true;
          }
          if (!placed) {
            var a2 = vi * 2.39996;
            vx = pr.x + Math.cos(a2) * 130; vz = pr.z + Math.sin(a2) * 130;
          }
          usedPts.push({ x: vx, z: vz, r: 15 });
        }
        var v = { name: name, x: vx, z: vz, prov: pr, existing: existing };
        pr.villages.push(v); villages.push(v);
        vi++;
      }
    }
  }
  prepareData();

  /* ---------- 2D XARITA UCHUN DENGIZLAR (extras3 bilan bir xil) ---------- */
  var SEAS = [
    [[29, 36.8], [31, 37.2], [34, 36.8], [36.2, 36.2], [35.8, 34], [34.5, 32], [32, 31.2], [29.5, 31.5], [29, 33]],
    [[29, 41.2], [32, 42.2], [36, 42], [40, 41.5], [41.5, 42.5], [41, 44.5], [38, 45.5], [34, 46], [31, 45.8], [29, 44.5]],
    [[47.2, 47.2], [49.5, 47.3], [52, 46.6], [53.4, 44.5], [53.2, 41], [52, 38.2], [50.5, 36.8], [49, 37.8], [48.3, 40.5], [47.2, 43.2], [46.8, 45.5]],
    [[58.2, 46.4], [60, 46.8], [61.8, 46.3], [61.8, 44.8], [60.5, 43.6], [58.8, 44.2]],
    [[47.5, 30.5], [50, 29.5], [53, 27.5], [56.5, 26.5], [57, 25.5], [54.5, 25.8], [51.5, 27.8], [48.5, 29.6]],
    [[32.5, 30], [34.5, 28], [37, 24], [40, 19], [43, 12.8], [43.6, 12.2], [42, 13.5], [39.5, 18], [36.5, 23], [33.5, 28], [31.5, 30]],
    [[43.5, 11.5], [45, 12.8], [50, 14.5], [54, 17.5], [57.5, 22], [60.5, 24], [64, 24.8], [67.5, 24], [70.5, 21.5], [73.5, 16.5], [76.5, 10.2], [72, 10.2], [60, 10.2], [52, 10.2], [51, 11], [48, 11.8], [45, 11.5]],
    [[79.5, 10.2], [96, 10.2], [97, 15], [96, 19], [93.5, 21.5], [90.5, 22], [88, 20.5], [85, 19], [82, 16], [80, 13]]
  ];

  /* ---------- 2D XARITA CHIZISH (extras3 hooklari) ---------- */
  function mapXY(x, z, W) {
    var half = W / 2 - PAD, k = half / MAPR;
    return { x: W / 2 + clamp(x * k, -half, half), y: W / 2 + clamp(z * k, -half, half) };
  }
  function mapGeo(lon, lat, W) { var w = geoW(lon, lat); return mapXY(w.x, w.z, W); }
  function traceCell(g, p, W) {
    var poly = p.cell;
    if (!poly || !poly.length) return;
    for (var i = 0; i < poly.length; i++) {
      var q = mapXY(poly[i][0], poly[i][1], W);
      if (i === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y);
    }
    g.closePath();
  }
  function traceSeas(g, W) {
    for (var s = 0; s < SEAS.length; s++) {
      var pts = SEAS[s];
      for (var i = 0; i < pts.length; i++) {
        var q = mapGeo(pts[i][0], pts[i][1], W);
        if (i === 0) g.moveTo(q.x, q.y); else g.lineTo(q.x, q.y);
      }
      g.closePath();
    }
  }
  function isConq(realmId, ST) {
    return realmId !== 'temur' && !!(ST && ST.conquered && ST.conquered[realmId]);
  }
  function ownerCol(prov, ST) {
    if (isConq(prov.realm, ST)) return 0x27ae60;
    return RINFO[prov.realm] ? RINFO[prov.realm].col : 0x888888;
  }
  function reserve(occ, x, y, w, h) { occ.push({ x: x - w / 2, y: y - h / 2, w: w, h: h }); }
  function canPlace(occ, x, y, w, h) {
    var l = x - w / 2, t = y - h / 2, r = l + w, b = t + h;
    for (var i = 0; i < occ.length; i++) {
      var o = occ[i];
      if (l < o.x + o.w && r > o.x && t < o.y + o.h && b > o.y) return false;
    }
    return true;
  }
  function drawLabel(g, occ, text, x, y, font, fill, stroke, align) {
    g.font = font;
    var tw = g.measureText(text).width, th = parseInt(font, 10) || 9;
    var w = tw + 3, h = th + 1;
    if (!canPlace(occ, x, y, w, h)) return false;
    g.textAlign = align || 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = Math.max(2.2, th * 0.34);
    g.strokeStyle = stroke || 'rgba(250,243,220,.9)';
    g.strokeText(text, x, y);
    g.fillStyle = fill || '#3a2410';
    g.fillText(text, x, y);
    reserve(occ, x, y, w, h);
    return true;
  }

  function drawMapUnder(g, W, s, ST, terrainOnly) {
    var i, j;
    var fsSmall = Math.max(6.4, 7.2 * s), fsTown = Math.max(7, 8.4 * s);
    var occ = [];

    /* 1) Viloyat hududlari (dengizlardan tashqari) */
    if (!terrainOnly) {
      for (i = 0; i < provinces.length; i++) {
        var p = provinces[i], col = ownerCol(p, ST);
        if (!p.cell || !p.cell.length) continue;
        g.beginPath(); traceCell(g, p, W); traceSeas(g, W);
        g.fillStyle = rgbaCol(col, 0.40);
        g.fill('evenodd');
      }
    }
    /* 2) Viloyat chegaralari */
    if (!terrainOnly) {
      for (i = 0; i < provinces.length; i++) {
        var p2 = provinces[i], col2 = ownerCol(p2, ST);
        if (!p2.cell || !p2.cell.length) continue;
        g.save();
        g.beginPath(); traceCell(g, p2, W); traceSeas(g, W);
        g.clip('evenodd');
        g.beginPath(); traceCell(g, p2, W);
        g.strokeStyle = rgbaCol(darkenHex(col2, 0.45), 0.8);
        g.lineWidth = Math.max(0.9, 1.15 * s);
        g.stroke();
        g.restore();
      }
    }

    /* 3) Davlat poytaxtlari yorliqlari uchun joy band qilish */
    var X = window.__X3;
    if (X && X.realms) {
      X.realms.forEach(function (R) {
        var rp = mapXY(R.x, R.z, W), off = R.lab || [50, 14];
        var tw = (R.city.length + (R.short || R.name).length + 3) * 5.2 * s + 34 * s;
        reserve(occ, rp.x + off[0] * s, rp.y + off[1] * s, tw, 18 * s);
      });
    }
    var cp = mapXY(0, 0, W);
    reserve(occ, cp.x, cp.y + 24 * s, 112 * s, 18 * s);

    /* 4) Katta davlat nomlari (rasmdagi kabi) */
    if (!terrainOnly) for (var rid in RINFO) {
      var inf = RINFO[rid], has = false;
      for (i = 0; i < provinces.length; i++) if (provinces[i].realm === rid) { has = true; break; }
      if (!has) continue;
      var lp = mapGeo(inf.lon, inf.lat, W);
      var big = Math.max(9.5, 13.5 * s);
      var conq = isConq(rid, ST);
      var fcol = conq ? '#17692f' : lighten(inf.col, 0.35);
      var tcol = conq ? 'rgba(10,40,20,.85)' : 'rgba(42,28,10,.88)';
      g.font = '900 ' + big + 'px sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
      var bw = g.measureText(inf.name).width + 6, bh = big + 2;
      var bx = clamp(lp.x, bw / 2 + 8, W - bw / 2 - 8), by = clamp(lp.y, bh / 2 + 8, W - bh / 2 - 8);
      g.lineWidth = Math.max(2.6, big * 0.28);
      g.strokeStyle = 'rgba(250,243,220,.86)';
      g.strokeText(inf.name, bx, by);
      g.fillStyle = fcol;
      g.fillText(inf.name, bx, by);
      reserve(occ, bx, by, bw, bh);
    }

    /* 5) Viloyat nomlari / shaharlar */
    for (i = 0; i < provinces.length; i++) {
      var pv = provinces[i];
      if (pv.city) continue; /* poytaxt nomi alohida yoziladi */
      var tp = mapXY(pv.x, pv.z, W), tcol2 = ownerCol(pv, ST);
      var tr = Math.max(2.4, 3.1 * s);
      g.fillStyle = hexCol(tcol2); g.strokeStyle = '#2b1d0c'; g.lineWidth = Math.max(1, 1.2 * s);
      g.beginPath(); g.arc(tp.x, tp.y, tr, 0, 7); g.fill(); g.stroke();
      g.beginPath(); g.arc(tp.x, tp.y, tr * 0.38, 0, 7); g.fillStyle = '#fff3c9'; g.fill();
      var ok = drawLabel(g, occ, pv.name, tp.x, tp.y - 6.5 * s, 'bold ' + fsTown + 'px sans-serif', '#2b1d0c', 'rgba(252,246,226,.92)');
      if (!ok) drawLabel(g, occ, pv.name, tp.x, tp.y + 8.5 * s, 'bold ' + fsTown + 'px sans-serif', '#2b1d0c', 'rgba(252,246,226,.92)');
    }

    /* 6) Qishloqlar */
    for (i = 0; i < villages.length; i++) {
      var v = villages[i], vp = mapXY(v.x, v.z, W), vcol = ownerCol(v.prov, ST);
      var vr = Math.max(1.5, 1.9 * s);
      g.fillStyle = hexCol(vcol); g.strokeStyle = '#2b1d0c'; g.lineWidth = Math.max(0.8, 1.0 * s);
      g.beginPath(); g.arc(vp.x, vp.y, vr, 0, 7); g.fill(); g.stroke();
      drawLabel(g, occ, v.name, vp.x, vp.y - 5.2 * s, fsSmall + 'px sans-serif', '#3a2410', 'rgba(252,246,226,.88)');
    }
  }

  function mapClick(px, py, W) {
    var X = window.__X3;
    if (!X || !X.teleport) return false;
    var wx = (px - W / 2) * MAPR / (W / 2 - PAD);
    var wz = (py - W / 2) * MAPR / (W / 2 - PAD);
    /* dengizga bosilsa — o'tkazib yuboramiz */
    for (var si = 0; si < SEAS.length; si++) {
      var sp = [];
      for (var k = 0; k < SEAS[si].length; k++) { var q = geoW(SEAS[si][k][0], SEAS[si][k][1]); sp.push([q.x, q.z]); }
      if (pointInPoly(wx, wz, sp)) return false;
    }
    /* eng yaqin qishloq / shaharni topish */
    var best = null, bd = 1e9, i;
    for (i = 0; i < towns.length; i++) {
      var t = towns[i], tp = mapXY(t.x, t.z, W), d = Math.hypot(tp.x - px, tp.y - py);
      if (d < bd) { bd = d; best = { name: t.name, x: t.x, z: t.z, prov: t.prov }; }
    }
    for (i = 0; i < villages.length; i++) {
      var v = villages[i], vp = mapXY(v.x, v.z, W), dv = Math.hypot(vp.x - px, vp.y - py);
      if (dv < bd) { bd = dv; best = { name: v.name, x: v.x, z: v.z, prov: v.prov }; }
    }
    var nearPx = Math.max(9, 10 * W / 560);
    if (best && bd <= nearPx) {
      X.teleport(best.x, best.z);
      var cb = document.getElementById('x3map-close'); if (cb) cb.click();
      if (X.toast) X.toast('📍 ' + best.name + ' — ' + best.prov.name + ' viloyati', 3000);
      return true;
    }
    /* viloyat ichiga bosilsa — viloyat markaziga safar */
    for (i = 0; i < provinces.length; i++) {
      var p = provinces[i];
      if (p.cell && pointInPoly(wx, wz, p.cell)) {
        X.teleport(p.x, p.z);
        var cb2 = document.getElementById('x3map-close'); if (cb2) cb2.click();
        if (X.toast) X.toast('📍 ' + p.name + ' viloyati — ' + (RINFO[p.realm] ? RINFO[p.realm].name : ''), 3000);
        return true;
      }
    }
    return false;
  }

  /* ---------- 3D: VILOYAT HUDUDLARI VA QISHLOQLAR ---------- */
  var built = false, X3 = null, rootX = null, provinceMeshes = [], segProv = [];
  var borderGeom = null, lastConq = '';
  var fillMats = {}, conqMat = null;

  function label7(text, color, h) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 48;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(h * 5.33, h, 1);
    var g = c.getContext('2d');
    g.clearRect(0, 0, 256, 48);
    g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.88)'; g.strokeText(text, 128, 25);
    g.fillStyle = color || '#ffe08a'; g.fillText(text, 128, 25);
    return sp;
  }

  function buildProvinceGround() {
    fillMats = {};
    for (var rid in RINFO) {
      fillMats[rid] = new THREE.MeshBasicMaterial({
        color: RINFO[rid].col, transparent: true, opacity: 0.17,
        depthWrite: false, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
      });
    }
    conqMat = new THREE.MeshBasicMaterial({
      color: 0x27ae60, transparent: true, opacity: 0.17,
      depthWrite: false, side: THREE.DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    });

    var linePos = [], lineCol = [];
    for (var i = 0; i < provinces.length; i++) {
      var p = provinces[i], cell = p.cell;
      if (!cell || cell.length < 3) continue;
      var shape = new THREE.Shape();
      for (var k = 0; k < cell.length; k++) {
        var x = cell[k][0], z = cell[k][1];
        if (k === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z);
      }
      shape.closePath();
      var mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), fillMats[p.realm] || fillMats.temur);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.y = 0.03;
      mesh.frustumCulled = false;
      rootX.add(mesh);
      provinceMeshes.push({ mesh: mesh, prov: p });

      var bc = new THREE.Color(darkenHex(RINFO[p.realm].col, 0.45));
      for (var e = 0; e < cell.length; e++) {
        var a = cell[e], b = cell[(e + 1) % cell.length];
        linePos.push(a[0], 0.045, a[1], b[0], 0.045, b[1]);
        lineCol.push(bc.r, bc.g, bc.b, bc.r, bc.g, bc.b);
        segProv.push(p);
      }
    }
    borderGeom = new THREE.BufferGeometry();
    borderGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePos, 3));
    borderGeom.setAttribute('color', new THREE.Float32BufferAttribute(lineCol, 3));
    var line = new THREE.LineSegments(borderGeom, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.85
    }));
    line.frustumCulled = false;
    rootX.add(line);
  }

  function buildInstanced(geom, material, items) {
    if (!items.length) return null;
    var im = new THREE.InstancedMesh(geom, material, items.length);
    var dummy = new THREE.Object3D(), col = new THREE.Color();
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      dummy.position.set(it.x || 0, it.y || 0, it.z || 0);
      dummy.rotation.set(0, it.ry || 0, 0);
      dummy.scale.set(it.sx || 1, it.sy || 1, it.sz || 1);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      if (it.col != null) { col.setHex(it.col); im.setColorAt(i, col); }
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    rootX.add(im);
    return im;
  }

  function addVillageGeometry(x, z, seed, ownerCol, isTown) {
    var houses = isTown ? 5 : 3;
    var rad = isTown ? 10.5 : 6.2;
    var wallCols = [0xc9b48a, 0xb89e7a, 0xd1bd93];
    var roofCols = isTown ? [ownerCol, 0x8e5a3a, ownerCol] : [0x9a6a3a, 0x8a5c32, 0xa87442];
    for (var i = 0; i < houses; i++) {
      var a = (i / houses) * Math.PI * 2 + seed * 0.7;
      var hx = x + Math.cos(a) * rad, hz = z + Math.sin(a) * rad;
      var sc = (isTown ? 5.2 : 4.1) + ((seed + i) % 3) * 0.6;
      var ry = -a + (i % 2 ? 0.12 : -0.1);
      var wallC = wallCols[(seed + i) % wallCols.length];
      var roofC = roofCols[(seed + i) % roofCols.length];
      instWalls.push({ x: hx, y: sc * 0.36, z: hz, sx: sc, sy: sc * 0.72, sz: sc * 0.9, ry: ry, col: wallC });
      instRoofs.push({ x: hx, y: sc * 0.72 + sc * 0.275, z: hz, sx: sc * 1.12, sy: sc * 0.55, sz: sc * 1.12, ry: ry + Math.PI / 4, col: roofC });
    }
    var wx = x + (isTown ? 4.2 : 0), wz = z + (isTown ? 3.4 : 0);
    instWells.push({ x: wx, y: 0.55, z: wz, sx: isTown ? 1.5 : 1.15, sy: 1.1, sz: isTown ? 1.5 : 1.15, col: 0x9aa0a6 });
    if (isTown) {
      instPoles.push({ x: x, y: 4.2, z: z, sx: 1, sy: 8.4, sz: 1, col: 0x4a3a1a });
      instFlags.push({ x: x + 1.9, y: 7.3, z: z, sx: 3.4, sy: 2.0, sz: 0.16, ry: seed * 0.6, col: ownerCol });
    }
  }

  var instWalls = [], instRoofs = [], instWells = [], instPoles = [], instFlags = [];

  function buildSettlements() {
    instWalls = []; instRoofs = []; instWells = []; instPoles = []; instFlags = [];
    var i;
    for (i = 0; i < towns.length; i++) {
      var t = towns[i];
      addVillageGeometry(t.x, t.z, i + 3, RINFO[t.prov.realm] ? RINFO[t.prov.realm].col : 0x8e5a3a, true);
      var tl = label7(t.name, '#ffe08a', 2.5);
      tl.position.set(t.x, 15, t.z);
      rootX.add(tl);
    }
    for (i = 0; i < villages.length; i++) {
      var v = villages[i];
      if (v.existing) continue;
      addVillageGeometry(v.x, v.z, i + 11, 0x9a6a3a, false);
      var vl = label7(v.name, '#e8d8a8', 1.95);
      vl.position.set(v.x, 9.5, v.z);
      rootX.add(vl);
    }
    buildInstanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), instWalls);
    buildInstanced(new THREE.ConeGeometry(0.78, 1, 4), new THREE.MeshLambertMaterial({ color: 0xffffff }), instRoofs);
    buildInstanced(new THREE.CylinderGeometry(1, 1.15, 1, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }), instWells);
    buildInstanced(new THREE.CylinderGeometry(0.14, 0.18, 1, 5), new THREE.MeshLambertMaterial({ color: 0xffffff }), instPoles);
    buildInstanced(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), instFlags);
  }

  function addInteractables() {
    if (typeof interactables === 'undefined' || !window.THREE) return;
    /* eski extras7 yozuvlarini tozalash */
    for (var k = interactables.length - 1; k >= 0; k--) {
      if (interactables[k] && interactables[k].type === 'x7_site') interactables.splice(k, 1);
    }
    function makeSite(name, x, z, label, desc) {
      var obj = { position: new THREE.Vector3(x, 0, z) };
      interactables.push({
        mesh: obj, type: 'x7_site', label: label, range: 18,
        action: function () {
          if (X3 && X3.toast) X3.toast(desc, 3200);
        }
      });
    }
    var i;
    for (i = 0; i < towns.length; i++) {
      var t = towns[i], rn = RINFO[t.prov.realm] ? RINFO[t.prov.realm].name : '';
      makeSite(t.name, t.x, t.z,
        '🏘️ ' + t.name + ' shahri — ' + t.prov.name + ' viloyati',
        '🏘️ ' + t.name + ' — ' + t.prov.name + ' viloyati (' + rn + '). Aholi: ' + (2200 + (i * 137) % 3800));
    }
    for (i = 0; i < villages.length; i++) {
      var v = villages[i];
      if (v.existing) continue;
      makeSite(v.name, v.x, v.z,
        "🛖 " + v.name + " qishlog'i — " + v.prov.name + ' viloyati',
        "🛖 " + v.name + " qishlog'i, " + v.prov.name + ' viloyati. Dehqonlar soliq to\'lashga tayyor.');
    }
  }

  function applyConquestColors() {
    if (!X3) return;
    var ST = X3.state;
    for (var i = 0; i < provinceMeshes.length; i++) {
      var pm = provinceMeshes[i], conq = isConq(pm.prov.realm, ST);
      pm.mesh.material = conq ? conqMat : (fillMats[pm.prov.realm] || fillMats.temur);
    }
    if (borderGeom) {
      var attr = borderGeom.getAttribute('color');
      if (attr) {
        var c = new THREE.Color();
        for (var k = 0; k < segProv.length; k++) {
          var p = segProv[k], col = isConq(p.realm, ST) ? 0x27ae60 : (RINFO[p.realm] ? RINFO[p.realm].col : 0x888888);
          c.setHex(col).multiplyScalar(0.45);
          attr.setXYZ(k * 2, c.r, c.g, c.b);
          attr.setXYZ(k * 2 + 1, c.r, c.g, c.b);
        }
        attr.needsUpdate = true;
      }
    }
  }

  function tick7(dt) {
    if (!built || !X3) return;
    if (typeof GameState === 'undefined' || !GameState.started) return;
    tick7.t = (tick7.t || 0) + dt;
    if (tick7.t < 0.6) return;
    tick7.t = 0;
    var key = JSON.stringify(X3.state.conquered || {});
    if (key !== lastConq) { lastConq = key; applyConquestColors(); }
  }

  function build3D() {
    X3 = window.__X3;
    if (!X3 || !X3.root) return;
    rootX = X3.root;
    if (built) return;
    built = true;
    buildProvinceGround();
    buildSettlements();
    addInteractables();
    lastConq = JSON.stringify(X3.state.conquered || {});
    applyConquestColors();
  }

  function tryInit() {
    if (window.__X3 && window.__X3.root && window.__X3.state) { build3D(); return; }
    if (++tryInit.tries < 300) setTimeout(tryInit, 100);
  }
  tryInit.tries = 0;
  setTimeout(tryInit, 60);

  /* Eski sahnaga qaytganda interaktiv nuqtalar tozalanadi — qayta qo'shamiz */
  if (typeof loadSteppeScene === 'function') {
    var _ls7 = loadSteppeScene;
    loadSteppeScene = function () {
      _ls7();
      if (built) addInteractables();
    };
  }

  /* Asosiy siklga ulanish */
  if (typeof updateProjectilesAndParticles === 'function') {
    var _upp7 = updateProjectilesAndParticles;
    updateProjectilesAndParticles = function (dt) {
      _upp7(dt);
      try { tick7(dt); } catch (e) { if (!tick7.err) { tick7.err = 1; console.error('extras7 tick:', e); } }
    };
  }

  window.__X7 = {
    provinces: provinces,
    villages: villages,
    towns: towns,
    info: RINFO,
    drawMapUnder: drawMapUnder,
    mapClick: mapClick,
    build: build3D
  };
})();
