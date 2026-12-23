# Amir Temur: Saltanat Yo'li (3D)

Amir Temur davri haqidagi brauzer/Android (Capacitor) o'yini: dasht va chodirda 3-shaxs
sayr, harbiy kengash, katta xarita, davlatlar, sarkardalar, harbiy lagerlar, resurslar,
savdo va endilikda **taktik jang maydoni**.

## Yangi imkoniyatlar (extras9.js)

### ⚔️ Taktik jang

- Ekrandagi **«⚔️ Jang»** tugmasini bosing → «Jang maydoni» bo'limida dushmanni tanlang:
  - **Dushman patruli** — oson, kichik qo'riq;
  - **Ko'chmanchi qo'shini** — o'rta;
  - **O'ljagar qo'shin** — og'ir, katta o'lja.
- Jang 3D maydonda guruhlar bilan ketadi:
  - Sizning guruhlaringiz: markaziy guruh, chap/o'ng qanot otliqlari, kamonchilar, qo'riqchilar;
  - Dushman guruhlari: piyodalar, ikki qanot otliqlari, kamonchilar, qo'riqchilar va **dushman qo'mondoni** (alohida HP bilan).
- Pastdagi panelda:
  - **Guruh kartasi** — guruhni tanlash; tanlangan guruhga buyruq:
    **⚔️ Hujum**, **👑 Qo'mondon**, **🛡️ Tur**, **↩️ Orqaga**;
  - **Umumiy taktikalar** (sovutish vaqti bilan):
    - ⚔️ **Markaz** — yaqin jangchilarga +12% hujum (8s);
    - 🐎 **To'lg'ama** — otliqlar qanotdan dushman kamonchilariga, piyoda dushmanni ushlab turadi;
    - 🎯 **Qo'mondon** — barcha jangchilar dushman sarkardasiga (+25% zarar). Erta bersangiz saf buziladi — dushman charchagach ishlating;
    - 🏹 **Yoy** — kamonchilar dushman qo'mondoniga o'q yog'diradi (+45% zarar);
    - 🚩 **Ruh** — bayroq ko'tariladi: ruh +25, hujum +6% (8s);
  - **⏩ 1x/2x** — jang tezligi, **🏳️ Chekinish** — jangdan chiqish (askarlarning 75% qaytadi).
- Qo'mondon halok bo'lsa dushman ruhi sindiriladi (uning guruhlari qochishga yuz tutadi); o'zingiz ham qilich va kamon bilan jangda qatnashing.

### 🛡️ Askarlar va resurslar

- **Askarlar** bo'limida oltin, oziq va mol evaziga askar yollash:
  piyoda, kamonchi, otliq, qo'riqchi.
- Jangda g'alaba qilsangiz o'lja tushadi: oltin, oziq va savdo mollari.
- **🧺 Savdoga o'tish** tugmasi resurs va savdo bozoriga olib boradi.
- Qo'shin sig'imi avvalgidek: 300 + har bir lager uchun 1000.

### 🚩 Bannerlar

- Banner rangi, tamg'asi va nomini tanlang (jonli ko'rinish bilan).
- Darajani oshiring: **Oddiy** → **Zarhal** (hujum +8%, ruh +8) → **Sohibqiron** (hujum +16%, ruh +14).
  Banner jangda ruh va zarb kuchini oshiradi.

### 🏰 Davlatlarga yurish

- Katta xaritadagi lagerlarda qo'shin to'plab, davlatga yurish qiling.
- Endi dushman shahriga yetganda jang avtomatik hisoblanmaydi — **aynan shu taktik maydonda** jang boshlanadi.
- G'alaba: davlat zabt etiladi, qo'shin qoldiqlari va yangi jangchilar bilan qaytadi.
- Mag'lubiyat yoki chekinish: omon qolganlar qaytadi, davlat zabt etilmaydi.
- Yurishdan oldin harbiy kengashdagi kuch taxmini (✅/⚠️/❌) endi taktik jang kuchiga mos hisoblanadi.

## Fayllar

- `www/index.html` — asosiy o'yin.
- `www/extras3.js` — katta xarita, davlatlar, lagerlar, yurishlar (taktik jang bilan bog'langan).
- `www/extras4.js` — resurslar va savdo.
- `www/extras9.js` — taktik jang, askar yollash, bannerlar, savdo integratsiyasi.

## Boshqaruv

- Harakat: joystik / WASD; qilich: ⚔️ yoki ekran; kamon: 🏹; jangda guruh kartasini bosib buyruq bering.
- Android APK `main` tarmog'iga push qilinganda GitHub Actions orqali avtomatik yig'iladi.
