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

## Yangilangan xarita va 3D yurish (extras10.js)

### 🗺️ 2D xarita oynasi

- **M** tugmasi yoki 🗺️ tugmasi orqali to'liq ekranli xarita ochiladi:
  - chapda davlatlar/hukmdorlar ro'yxati, qidiruv va hudud filtri (Barchasi, Osiyo, Yevropa, Afrika);
  - xaritani sichqoncha/barmoq bilan surish, ikki barmoq bilan kattalashtirish, `+`/`−` tugmalari va «◎ Siz» markazlashtirish;
  - **⏩ 4x/1x** vaqt tezligi, **Siyosiy xarita / Tabiiy xarita** qatlamini almashtirish;
  - davlat yoki shaharga bosib tez safar qilish.
- **«🐎 Xaritada yurish»** tugmasi (yoki o'ng paneldagi 🐎) 3D xarita rejimini ochadi.

### 🐎 3D katta xaritada yurish

- Katta xarita ustida tog'lar, o'rmonlar, sahrolar, daryolar, ko'llar, shaharlar va aholi soni yozilgan yorliqlar quriladi.
- Amir Temur eski boshqaruv bilan yuradi: joystik / WASD, **🐎 Otga minish**, kamera (🎥), qilich (⚔️) va kamon (🏹).
- HUD yuqorisida qaysi tabiiy zonada (dasht, o'rmon, sahro, tog'lar) va qaysi shahar yaqinida turganingiz ko'rsatiladi.
- **🚪 Chiqish** yoki **Esc** bilan oldingi sahnaga (chodir, dasht, qasr) qaytasiz; eski sahnalar va boshqaruv o'zgarishsiz qoladi.
- 3D xarita rejimida 2D xarita orqali bosib safar qilsangiz, xarita ustidagi joyingizga teleport qilinadi.

## Shaharlar, saroylar va sulton bilan muzokara (extras11.js)

### 🏰 Shaharga yaqinlashib bosish

- 3D katta xaritada biror shahar yorlig'i yoki binosi ustiga bosing (avval shaharga yaqinroq boring — ekranda «🏰 ... — ustiga bosing» ko'rsatkichi chiqadi).
- **Samarqand / Temuriylar shahri** menyusi:
  - **🏰 Shaharga kirish** — 3D shahar ichiga kirish (bozor, uylar, qal'a, saroy);
  - **🛡️ Qo'shin to'plash** — askar yollash paneli;
  - **⚔️ Qo'shin to'plab yurish qilish** — harbiy yurish tayyorgarligi.
- **Boshqa davlat shahri** menyusi:
  - **⚔️ Hujum qilish** — qo'shin bilan yurish;
  - **🚪 Ichiga kirish** — shahar ichini 3D ko'rish, saroyga o'tish;
  - **👑 Hukmdor bilan uchrashish** — hukmdor saroyiga kirish.

### 👑 Saroyda sulton bilan uchrashuv

- Saroyda taxtda o'tirgan sulton, qo'riqchilar, bayroqlar va mash'alalar bor.
- Pastdagi suhbat panelida:
  - **🤝 Ittifoq tuzish / buzish** — ittifoq holati saqlanadi;
  - **⚔️ Biron joyga hujum qilishini so'rash** — ittifoqchi sulton tanlangan davlatga hujum qiladi va dushman kuchini kamaytiradi;
  - **🛡️ Askar so'rash** — ittifoqchi sulton ko'proq askar beradi (20 soniyalik tanaffus bilan);
  - **🚪 Saroydan chiqish**.

## Diplomatiya, savdo, qurilish va yangi imkoniyatlar (extras12.js)

### 🤝 Diplomatik munosabat va sovg'alar

- Har bir hukmdor bilan alohida **munosabat** (-100 … +100) yuritiladi va saqlanadi.
- Saroyda **🎁 Sovg'a berish** (120🪙) munosabatni +12 ga oshiradi.
- **Ittifoq tuzish** uchun munosabat kamida **+20** bo'lishi kerak; ittifoq buzilsa munosabat pasayadi.
- Ittifoqchi sulton hujumga yuborilsa, munosabat yana ortadi.

### 👑 Sulton topshiriqlari

- Saroyda **👑 Sulton topshirig'i** bo'limi mavjud:
  - **⚔️ Kuchni pasaytirish** — dushman davlat kuchini belgilangan foizga tushirish;
  - **📦 Yetkazib berish** — sultonga oziq yoki oltin yetkazish.
- Topshiriq bajarilgach mukofot: oltin va munosabat (+25/+28). Keyin yangi topshiriq so'rash mumkin.

### 🐎 Ittifoqchi qo'shinining yurishi

- Sultonni hujumga yuborganda xarita ustida uning **otliq qo'shini** bayrog'i bilan jonlanib yuradi.
- Qo'shin manzilga yetganda jang natijasi hisoblanadi: g'alaba bo'lsa dushman kuchi yana kamayadi, mag'lubiyat bo'lsa ittifoqchi kuchi pasayadi va xabar chiqadi.
- Yurish 3D xaritada ko'rinadi; 2D xarita yoki boshqa sahnada yashiriladi.

### 🛒 Shahar bozori, soliq va qurilish

- **🛒 Savdo bozori** — har bir shaharda o'z narxlari bilan 6 xil mol va oziq-ovqat sotib olish/sotish (1 yoki 5 ta); bozor binosi sotish narxini oshiradi.
- **💰 Soliq yig'ish** — o'z shahringizda 45 soniyalik tanaffus bilan oltin beradi; shahar darajasi va binolar daromadni oshiradi.
- **🏗️ Shaharni rivojlantirish** — shahar darajasini 1 dan 5 gacha oshirish va binolar qurish:
  - 🧺 **Bozor** — savdoda +15% foyda;
  - 🏨 **Karvonsaroy** — soliq +25%;
  - 🏯 **Qal'a** — mudofaa +30%, soliq +10%.
- **💬 Aholi bilan suhbat** — bozor sotuvchisi, qo'riqchi va donishmand bilan gaplashish; foydali maslahat va kichik sovg'a olish mumkin.

### 🐘 Yangi askar turi

- **Jangovar fil** — qimmat (650🪙, 80🌾, 25📦) lekin juda chidamli va kuchli (jang kuchi ×3.4). Uni askarlar panelidan yoki o'z shahringizdan yollash mumkin; mustaqil janglarda alohida fil guruhi sifatida qatnashadi.

### 🌤️ Ob-havo va tun / kun

- Kun **tong → kunduz → kech → tun** bo'lib almashinadi, havo **ochiq / yomg'ir / tuman / shamol** bo'ladi.
- Ekranda tegishli yorug'lik va yomg'ir effekti, yuqori chap burchakda joriy vaqt va havo ko'rsatkichi chiqadi.
- Yomg'ir, tuman, shamol va tun xaritada yurish tezligini sekinlashtiradi.

### 🔧 Tuzatishlar

- Saroy yoki shahar ichida **M** (2D xarita) ochilmaydi; ochiq menyu paytida ham bloklanadi.
- Ochilgan qo'shimcha panellar **Escape / Backspace** bilan birinchi navbatda yopiladi.
- Askarga so'rash tanaffusi va diplomatik munosabatlar `localStorage`da saqlanadi.

## Fayllar

- `www/index.html` — asosiy o'yin.
- `www/extras3.js` — katta xarita, davlatlar, lagerlar, yurishlar (taktik jang bilan bog'langan).
- `www/extras4.js` — resurslar va savdo.
- `www/extras7.js` — viloyatlar, qishloqlar va 2D xarita qatlamlari.
- `www/extras9.js` — taktik jang, askar yollash, bannerlar, savdo integratsiyasi.
- `www/extras10.js` — 3D katta xarita ustida yurish rejimi.
- `www/extras11.js` — xaritada shaharlarni bosish, 3D shahar/saroy sahnalari va sulton bilan muzokara.
- `www/extras12.js` — diplomatik munosabat, topshiriqlar, ittifoqchi yurishi, savdo, qurilish, NPC, fil askari va ob-havo.

## Boshqaruv

- Harakat: joystik / WASD; qilich: ⚔️ yoki ekran; kamon: 🏹; jangda guruh kartasini bosib buyruq bering.
- Android APK `main` tarmog'iga push qilinganda GitHub Actions orqali avtomatik yig'iladi.
