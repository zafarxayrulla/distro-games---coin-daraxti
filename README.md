# Coin daraxti — o'yinni qayta qurish uchun paket

"Coin daraxti" — do'konchilar ilovasidagi mini o'yin: o'tinchi daraxtni chap yoki o'ngdan kesadi, shoxlardan qochadi,
tangali shoxlardan coin yig'adi. Bu repoda o'yinni boshqa joyda qayta qurish uchun kerak bo'lgan narsalar bor:
rasmlar, qoida, ishlab turgan ilovaning namuna kodi va tekshirish misollari.

Holat: 2026-12-10. O'yin brauzerda sinov nusxasida tekshirilgan; telefonda va Telegram ichida hali ko'rilmagan.

## Papkalar

| Nima | Qayerda |
| --- | --- |
| To'liq qoida, qarorlar tarixi, ochiq savollar | [QOIDA.md](QOIDA.md) |
| O'yinda ishlatiladigan tayyor rasmlar (11 ta) | [rasmlar/](rasmlar) |
| Asl, qirqilmagan rasmlar (o'tinchi kadrlari va belgi) | [rasmlar/asl/](rasmlar/asl) |
| Qoida kodi: daraxt, coin hisobi, bosqichlar | [kod/packages/shared/src/treeGame.ts](kod/packages/shared/src/treeGame.ts) |
| O'yin ekrani (React + TypeScript + Tailwind) | [kod/apps/tma/src/screens/games/play/TreeGame.tsx](kod/apps/tma/src/screens/games/play/TreeGame.tsx) |
| Animatsiyalar (`tree-…` va `jack-…` qoidalari) | [kod/apps/tma/src/screens/games/play/play.css](kod/apps/tma/src/screens/games/play/play.css) |
| Ro'yxatdagi karta, matnlar, raundni boshlash / tugatish | [kod/apps/tma/src/screens/games/](kod/apps/tma/src/screens/games) |
| O'tinchi rasmlarining oq fonini tozalaydigan skript | [kod/scripts/tree-jack-sprites.py](kod/scripts/tree-jack-sprites.py) |
| Qoidani boshqa tilga ko'chirganda tekshirish misollari | [tekshirish-misollari.json](tekshirish-misollari.json) |

`kod/` ichidagi fayllar — namuna: ular asl loyihadan olingan va uning boshqa qismlariga (`lib/api`, `lib/telegram`,
boshqa o'yinlar) bog'langan, shuning uchun alohida yig'ilmaydi. Server kodi bu repoda yo'q — server nima qilishi kerakligi
pastda yozilgan.

## O'yin qanday o'tadi

1. "Boshlash" bosiladi → server bitta jon oladi va raund ochadi (urug' — `seed` — va coin qiymatlarini beradi).
2. Qisqa kirish ekrani (belgi, "Coin Daraxti!", ko'rsatma), keyin sahna ochiladi.
3. Ekranning chap yarmi yoki chap tugma — chapdan, o'ng yarmi yoki o'ng tugma — o'ngdan kesish. O'tinchi o'sha tomonga
   o'tadi, eng pastki bo'g'in kesiladi, daraxt bir bo'g'in pastga tushadi.
4. Raund tugaydi:
   - o'tinchi shox turgan tomonga o'tsa (bu bosish kesish hisoblanmaydi);
   - kesgandan keyin pastga tushgan shox o'tinchi turgan tomonda bo'lsa (bu kesish hisoblanadi, kesilgan bo'g'indagi
     tangalar ham olinadi);
   - vaqt chizig'i tugasa.
5. Raund tugagach 0,8 soniya "Shoxga urildingiz!" yoki "Vaqt tugadi!" yozuvi turadi, keyin natija serverga yuboriladi va
   natija ekrani ochiladi. Yig'ilgan coin saqlanadi.
6. ✕ bilan chiqib ketilsa serverga hech narsa yuborilmaydi: coin berilmaydi, jon qaytmaydi.

## Coin

| Nima | Coin |
| --- | --- |
| Har bir kesish | +2 |
| Coinli shox kesilganda | shoxdagi tangalar soni: +2, +3, +4 yoki +5 (har tanga 1 coin) |
| Bitta raundga chegara | yo'q — daraxt cheksiz |

- Har 4 bo'g'inda aniq bitta coinli shox bor; joyi va tangalar soni urug'dan chiqadi.
- Tangalar soni: 2 ta — 40%, 3 ta — 30%, 4 ta — 20%, 5 ta — 10%.
- Tangasiz oddiy shoxlar ham bor — ular faqat to'siq. Coinli shox ham to'siq: unga urilsa raund tugaydi, coini berilmaydi.
- Birinchi 3 bo'g'inda shox yo'q; birinchi coinli shox har doim 4-bo'g'inda.
- Ketma-ket ikki bo'g'inda shox bo'lmaydi — har doim qochish imkoni bor.
- O'rtacha: 100 kesish ≈ 275 coin, 200 kesish ≈ 550 coin.

Bu qiymatlar (`chopCoins`, `branchEvery`, `branchCoinsMin`, `branchCoinsMax`) serverdagi sozlamadan keladi — ilovada
qotirib yozilmaydi.

## Qiyinlik va vaqt chizig'i

| Bosqich | Kesishlar | Bo'sh joyga tangasiz shox tushish ehtimoli | Shox oldingisining qarshi tomoniga tushish ehtimoli | Soniyasiga kerakli kesish |
| --- | --- | --- | --- | --- |
| Oson | 0–59 | 0,4 | 0,4 | 1,5 |
| O'rta | 60–129 | 0,85 | 0,5 | 2,2 |
| Qiyin | 130–199 | 0,9 | 0,65 | 3 |
| Juda qiyin | 200 dan | 0,9 | 0,65 | 3,25 dan boshlab, har 25 kesishda +0,25, ko'pi bilan 4,5 |

- Vaqt chizig'i 0 dan 1 gacha; raund boshida to'la. Birinchi kesishgacha kamaymaydi.
- Har kesish chiziqqa 0,08 qo'shadi (1 dan oshmaydi).
- Chiziq har soniyada `kerakli kesish × 0,08` ga kamayadi (oson bosqichda bosilmasa ~8 soniyada tugaydi).
- Aniq hisob — `treeGame.ts`: `TREE_STAGES`, `TREE_SPEEDUP`, `treePace`, `treeDrain`, `createTree`.

Bu raqamlarning hammasi taxmin — o'yin telefonda o'ynab ko'rilgach sozlanadi.

## Rasmlar

| Fayl | O'lcham | Nima |
| --- | --- | --- |
| `tree-bg.jpg` | 1023 × 1914 | Sahna foni; daraxt tanasi shu rasmning o'zida |
| `tree-branch.png` | 266 × 122 | Shox, o'ng tomon uchun; chapdagisi — ko'zgudagi aksi |
| `tree-log.png` | 221 × 170 | Kesilganda yon tomonga uchib ketadigan bo'lak |
| `tree-btn-left.png` | 230 × 230 | Chap tugma |
| `tree-btn-right.png` | 216 × 214 | O'ng tugma |
| `tree-jack-idle.png` | 334 × 507 | O'tinchi: tayyor turibdi (bolta ko'tarilgan) |
| `tree-jack-chop.png` | 334 × 507 | O'tinchi: kesdi |
| `tree-jack-boost.png` | 334 × 507 | O'tinchi: coin oldi |
| `tree-jack-hit.png` | 334 × 507 | O'tinchi: urildi (raund tugadi) |
| `game-tree.jpg` | 256 × 256 | O'yinlar ro'yxatidagi va kirish ekranidagi belgi |
| `coin-gold.png` | 384 × 384 | Tanga (shoxda, hisoblagichda, uchayotganda) |

O'tinchining to'rt kadri bitta umumiy ramkada — ustma-ust qo'yilsa oyoqlari bir joyga tushadi. Rasmda u chapga qaragan:
o'ng tomonda rasmning o'zi, chap tomonda ko'zgudagi aksi chiziladi, shunda har doim daraxtga qaraydi.

`rasmlar/asl/` — o'tinchining asl rasmlari (oq fonli, 1728 × 2304) va belgi (2048 × 2048). Beshinchi rasm
(`…umy6lmumy6lmumy6.jpeg`, yonma-yon ikki kadr) o'yinda ishlatilmagan.

## Sahna o'lchamlari

Hamma joylashuv fon rasmining piksellarida (1023 × 1914) berilgan va ekranga foizda o'tkaziladi — rasm qanday o'lchamda
chiqsa ham mos tushadi. Sonlar `TreeGame.tsx` boshida.

| Nima | Qiymat |
| --- | --- |
| Daraxt tanasi | x = 400 … 621 |
| Ko'zgu (chap tomon uchun) | x → 1020 − x |
| Bo'g'in balandligi | 170 |
| Eng pastki bo'g'in shoxining tanaga ulangan joyi | y = 1322 (shox rasmida ulanish nuqtasi yuqoridan 81 px) |
| O'tinchi (o'ng tomonda) | x = 578, y = 1131, eni 280, bo'yi 425 |
| Kesilgan bo'lak | y = 1312, 221 × 170 |
| Chap tugma | x = 249, y = 1657 |
| O'ng tugma | x = 549, y = 1665 |
| Albatta ko'rinishi kerak bo'lgan qism | rasm balandligining 30% dan 99,5% gacha (`useStageFit`, `common.tsx`) |
| Tanga diametri, tangalar orasi | 56 va 46 |

Yuqorida, sahna ustida: vaqt chizig'i va to'q hisoblagich (tanga rasmi + son).

## O'tinchi va tangalar harakati

- **Kesish:** "kesdi" kadri ~0,12 soniya ko'rinadi, keyin "tayyor"ga qaytadi; o'tinchi daraxt tomonga sal egiladi.
- **Coinli shox kesilganda:** "kesdi" → "coin oldi" (~0,4 soniya, sal sakraydi) → "tayyor".
- **Raund tugaganda:** "urildi" kadri; o'tinchi shox oldida chiziladi (yuzi shox va tangalar ortida qolmasin).
- **Tangalar shoxda:** shoxning tepa qirrasi bo'ylab, shox o'rtasiga teriladi; joyi tangalar sonidan hisoblanadi
  (`coinSpots`). Shox uzunligidan tashqariga chiqmaydi.
- **Tangalar yig'ilishi:** shox kesilganda tangalar birin-ketin, har biri oldingisidan 50 ms kech hisoblagichga uchadi
  (uchish 0,46 soniya). Hisoblagich kesish coinini (+2) darhol, shoxdagi coinni tanga-tanga qo'shadi; yonida "+N" chiqadi.
  Bu faqat ko'rinish — raund coini baribir kesishlar sonidan hisoblanadi.
- Telefonda "harakatni kamaytirish" yoqilgan bo'lsa animatsiyalar o'chadi yoki juda qisqaradi, tangalar uchishini kutmasdan hisob qo'shiladi.

Vaqtlar taxmin, `play.css` va `TreeGame.tsx` da.

## Server bilan kelishuv

Coinni **server** hisoblaydi. Ilova faqat necha marta kesilganini yuboradi.

**Raundni boshlash** — `POST /api/games/tree/start`. Javob:

```json
{
  "attemptId": 123,
  "game": "tree",
  "seed": 1234567890,
  "startedAt": "…",
  "expiresAt": "…",
  "roundSeconds": null,
  "livesLeft": 9,
  "dailyLives": 10,
  "products": [],
  "tree": { "chopCoins": 2, "branchEvery": 4, "branchCoinsMin": 2, "branchCoinsMax": 5 }
}
```

Javobda boshqa mini o'yinlar uchun `points` maydoni ham keladi — bu o'yinga kerak emas.

**Raundni tugatish** — `POST /api/games/tree/finish`. So'rov:

```json
{ "attemptId": 123, "chops": 48, "score": 137, "pickedCoins": 41 }
```

`chops` majburiy (yo'q bo'lsa 422). `score` — ilova ko'rsatgan son, `pickedCoins` (ixtiyoriy) — shoxlardan olingan coin;
server ikkalasiga ham qaramaydi, faqat statistika uchun yozib qo'yadi. Javob:

```json
{
  "game": "tree",
  "score": 137,
  "coins": 137,
  "capped": false,
  "rejected": false,
  "livesLeft": 9,
  "dailyLives": 10,
  "coinsToday": 137,
  "dailyCoinLimit": 6000,
  "balance": 137,
  "resetsAt": "…"
}
```

Server nima qiladi:

- **Boshlashda:** bitta jon oladi (kuniga 10 ta, hamma mini o'yinlarga umumiy), tasodifiy urug' bilan raund ochadi.
- **Tugatishda:** raund shu do'konniki va shu o'yinniki ekanini tekshiradi; coin = `treeCoins(seed, qoida, chops)`.
- **Tezlik chegarasi:** kesishlar soni `(o'tgan soniya + 5) × 10` dan ko'p bo'lsa natija rad etiladi
  (`rejected: true`, 0 coin, jon sarflangan).
- **Kunlik limit:** hamma mini o'yinlar birgalikda kuniga ko'pi bilan 6 000 coin beradi. Limitdan oshgan qismi kesiladi
  (`capped: true`); limit to'lgach ham o'ynash mumkin, lekin coin berilmaydi.
- **Muddat:** natija raund boshlangandan keyin 600 soniya ichida kelishi kerak, aks holda coin berilmaydi.
- **Takror so'rov:** bitta raund uchun natija qayta yuborilsa coin ikkinchi marta yozilmaydi.
- Jonlar va kunlik limit har kuni 00:00 da (Toshkent vaqti) yangilanadi.
- Xatolar shakli: `{ "error": { "code": "…", "message": "…", "meta": {} } }`; `message` — o'zbekcha, foydalanuvchiga
  ko'rsatiladi.

## Adashmaslik kerak bo'lgan joylar

- **Daraxt ilovada va serverda aynan bir xil bo'lishi shart.** Daraxt urug'dan chiqadi; server coinni shu daraxt bo'yicha
  hisoblaydi. Ilovadagi daraxt boshqacha chiqsa, ekrandagi coin server yozganidan farq qiladi.
- **Boshqa tilga ko'chirganda:** `treeGame.ts` 32 bitli butun sonlar bilan ishlaydi (`Math.imul`, `>>> 0`, `>>>`).
  Ko'paytirish 32 bitda "aylanishi", siljitish ishorasiz bo'lishi kerak; tasodifiy sonlar manbai — `seededRandom`
  (mulberry32) va `hash01`. Natijani `tekshirish-misollari.json` bilan solishtiring.
- **Coinni ilova o'zi sanamaydi.** O'yin ichidagi hisoblagich ham `treeCoins` dan olinadi.
- **Coinli shox joyi va tangalar soni** tasodifiy sonlar ketma-ketligidan emas, bo'g'in raqamidan hisoblanadi
  (`isTreeCoinSegment`, `treeSegmentCoins`) — shuning uchun server daraxtni boshidan "o'stirmasdan" ham coinni biladi.

## Tekshirish misollari

[tekshirish-misollari.json](tekshirish-misollari.json) — oltita urug' uchun daraxtning birinchi 60 bo'g'ini va
0, 1, 3, 4, 5, 10, 25, 50, 100, 200, 400 marta kesilgandagi coin; vaqt chizig'i tezligi va tezlik chegarasi misollari.
Fayl `treeGame.ts` ning o'zidan chiqarilgan.

Masalan, urug' 1: `- - - R2 - L3 - L - R3 …` — 4-bo'g'inda o'ngda 2 tangali shox, 6-bo'g'inda chapda 3 tangali,
8-bo'g'inda chapda tangasiz shox. 4 marta kesilsa: 4 × 2 + 2 = 10 coin.

## Ekrandagi matnlar

| Qayerda | Matn |
| --- | --- |
| O'yin nomi | Coin daraxti |
| Ro'yxatdagi karta | Kes, coin yig‘, shoxlardan qoch |
| Kirish ekrani | Coin Daraxti! · Chap yoki o‘ngni bosing. Shoxga urilmang! |
| Sahnada, birinchi kesishgacha | Chap yoki o‘ngni bosing |
| Raund tugaganda | Shoxga urildingiz! / Vaqt tugadi! |

Interfeys o'zbek tilida (lotin), valyuta — "coin".

## Hali hal bo'lmagan narsalar

To'liq ro'yxat — [QOIDA.md](QOIDA.md) oxirida. Asosiylari:

- Zo'r o'yin 600 o'rniga ~550 coin chiqishi ma'qulmi (tangalar ko'pi 2–3 ta bo'lgach shunday bo'ldi).
- Tangalar ulushi (40 / 30 / 20 / 10%), qiyinlik bosqichlari, tezlik chegarasi, animatsiya vaqtlari — taxmin.
- "Coin oldi" kadri coinli shox kesilganda chiqadi — bu ham taxmin; alohida "combo" qoidasi yo'q.
- O'yin tezligi, qiyinligi va animatsiyalar ravonligi telefonda va Telegram ichida hali baholanmagan.
