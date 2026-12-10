# Coin daraxti — qoida

> Bu matn asl loyihaning ichki hujjatidan (`docs/flows/10-mini-oyinlar.md`) so'zma-so'z olingan. "PM" — mahsulot egasi.
> Fayl yo'llari asl loyihadagi joyni ko'rsatadi; bu repoda kod `kod/` ichida (yo'llari saqlangan), rasmlar `rasmlar/` da,
> asl (qirqilmagan) rasmlar `rasmlar/asl/` da. "**Taxmin**" deb belgilangan joylar hali tasdiqlanmagan.

## O'yin (2026-12-09, oxirgi o'zgarish 2026-12-10)

**Asos:** PM so'rovi 2026-12-09 — artefakt "Coin daraxti — o'yin ichidagi o'zgarishlar" (uch chizma: o'yin sahnasi, tangalar yig'ilishi, ro'yxatdagi karta) va talab: "o'rtacha o'yinda user 200–300 coin yutishi kerak, zo'r o'ynasa 600 coin". Logika avval tasdiqlandi, keyin kod yozildi.

### O'yin qanday o'tadi

- O'tinchi daraxtning chap yoki o'ng tomonida turadi. **Chap / o'ng** bosilganda (ekranning shu yarmi yoki yog'och tugma; brauzerda ← → ham) o'sha tomonga o'tadi va daraxtning eng pastki bo'g'inini kesadi; daraxt bir bo'g'in pastga tushadi.
- Shox o'tinchi turgan tomonga tushsa yoki o'tinchi shox bor tomonga o'tsa — **raund tugaydi** ("Shoxga urildingiz!"). Shungacha yig'ilgan coin saqlanadi.
- Yuqorida **vaqt chizig'i**: to'xtovsiz kamayadi, har kesish uni biroz to'ldiradi. Tugasa — raund tugaydi ("Vaqt tugadi!"), yig'ilgan coin saqlanadi. Birinchi kesishgacha chiziq kamaymaydi.
- ✕ bilan chiqib ketilsa — raund yutqazilgan, coin berilmaydi, jon qaytmaydi (boshqa o'yinlardagidek).

### Coin

| Nima | Coin | Manba |
| --- | --- | --- |
| Har bir kesish | **+2** | **Qaror** (PM 2026-12-09) |
| Coinli shox kesilganda (shoxda **2, 3, 4 yoki 5 ta tanga**; har tanga = 1 coin) | **+2 … +5** (o'rtacha +3) | **Qaror** (PM 2026-12-10; 2026-12-09 da har doim 5 ta tanga, +5 edi) |
| Bitta raundga chegara | **Yo'q** — daraxt cheksiz; faqat kunlik 6 000 limit to'xtatadi ("xohlasa 6000+ coin ishlasin, lekin 6000 dan keyin coin berilmaydi") | **Qaror** (PM 2026-12-09) |

- Har 4 bo'g'inda **aniq bitta** coinli shox bor (joyi tasodifiy; 2026-12-09 da har 5 bo'g'inda edi). Shoxdagi tangalar soni raund urug'idan chiqadi: **2 ta — 40%, 3 ta — 30%, 4 ta — 20%, 5 ta — 10%** (o'rtacha 3). Coinli shox bo'sh yoki 1 tangali bo'lmaydi. Demak o'rtacha **har 4 kesish = 11 coin** (2,75 coin / kesish; avvalgi ikki qoidada 3 edi).
- Oddiy (tangasiz) shoxlar ham qoladi — ular faqat to'siq.
- Coinli shox ham xavfli: unga urilsa raund tugaydi va uning coini berilmaydi. Coin shoxdan qochib, o'sha bo'g'in kesilganda olinadi — tangalar hisoblagichga birin-ketin uchadi, har biri yetib borganda hisob 1 ga oshadi; hisoblagich sariq yonadi, yonida "+N" chiqadi (N — shoxdagi tangalar soni).
- Birinchi 3 bo'g'inda shox yo'q; birinchi coinli shox — 4-bo'g'inda.

Tangalar soni tasodifiy bo'lgani uchun bir xil kesishda coin raunddan raundga biroz farq qiladi (4 000 ta daraxtda hisoblangan):

| Necha marta kesdi | 25 | 50 | 68 | 100 | 150 | 200 | 400 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Coin, o'rtacha | 68 | 137 | 187 | 275 | 413 | **550** | 1 100 |
| Eng kam – eng ko'p | 62–78 | 126–152 | 173–202 | 257–293 | 392–436 | 525–578 | 1 067–1 140 |

600 coinga yetish uchun endi o'rtacha **~219 marta** kesish kerak (avval 200).

**Qaror tarixi (PM 2026-12-10):**
1. Avval uch variant ko'rsatildi: (a) coinli shox har 4 bo'g'inda, 4–5 ta tanga ko'proq (o'rtacha 4) — 200 kesish ≈ 600 saqlanadi; (b) har 5 bo'g'inda, 2–5 teng — ≈ 540; (v) hamma shoxda tanga — ≈ 676. PM (a) ni tanladi.
2. O'ynab ko'rgach: "5 ta coin bo'lgan shoxlar ko'p, asosan 2–3 ta coin bo'lgani ko'proq bo'lishi kerak". Ulushlar teskari qilindi (2 ta — 40% … 5 ta — 10%). Aniq foizlar — **Taxmin** (PM faqat yo'nalishni aytdi).
3. Oqibati: bir kesishga o'rtacha coin 3 → 2,75, raund coini ~8% kamaydi (100 kesish ≈ 275, 200 kesish ≈ 550). "Zo'r o'yin 600 coin" maqsadiga endi ~219 kesishda yetiladi — 21-savol.

Oson bosqichda shoxlarning ko'pi tangali (birinchi 60 bo'g'indagi ~20 shoxdan 15 tasi); keyingi bosqichlarda — taxminan 30 tadan 17–18 tasi.

### Qiyinlik — **Taxmin** (PM o'ynab ko'rgach sozlanadi)

| Bosqich | Kesishlar | Shoxlar | Vaqt chizig'i talabi | Shu bosqich oxirida coin |
| --- | --- | --- | --- | --- |
| Oson | 1–60 | taxminan har 3 bo'g'inda bitta | soniyasiga ~1,5 marta kesish yetadi (bosmasa ~8 soniyada tugaydi) | ~165 |
| O'rta | 61–130 | taxminan har 2 bo'g'inda bitta | ~2,2 marta (~5,7 soniya) | ~358 |
| Qiyin | 131–200 | har 2 bo'g'inda, tomon tez-tez almashadi | ~3 marta (~4 soniya) | ~550 |
| Juda qiyin | 200 dan keyin | shunday | har 25 kesishda tezlashadi, ~4,5 martagacha | chegarasiz |

Ketma-ket ikki bo'g'inda shox bo'lmaydi — har doim qochish imkoni bor.

**Kutilgan natija (taxminiy o'yinchi modelida, 30 000 o'yin):** o'rtacha o'yinchi — o'rtacha 289 coin (yarmi 197–398 oralig'ida), ~30–40 soniya; zo'r o'yinchi — ~604; yangi o'yinchi — ~152. Kunlik hisob: o'rtacha o'yinchi 10 jonda ~2 500 coin; zo'r o'yinchi kunlik limitga yetadi. **Bu haqiqiy o'lchov emas:** natija o'yinchilar mahoratiga bog'liq. Har raund `game_attempts` ga yoziladi (`claimed_score` — ilova ko'rsatgan son, `score` — server hisoblagan coin, `picked_coins` — shoxlardan olingani) — birinchi kunlardagi haqiqiy natijalar shundan ko'rinadi. 2026-12-10 dagi o'zgarishdan (tangalar 2–5 ta, ko'pi 2–3 ta) keyin model qayta ishlatilmadi. Shoxlar zichligi deyarli o'zgarmadi (birinchi 60 bo'g'inda 19,2 → 19,9 ta shox, keyingi bosqichlarda 29,6 → 29,2 va 30,1 → 29,8), lekin bir kesishga o'rtacha coin 3 → 2,75 bo'ldi — shuning uchun yuqoridagi sonlar taxminan 8% kamayadi (o'rtacha o'yinchi ~265, zo'r o'yinchi ~555, yangi o'yinchi ~140; bu modelni qayta ishlatish emas, ko'paytirish).

### Coinni kim hisoblaydi

Daraxt raund urug'idan (`seed`) chiqadi, shuning uchun server ham, ilova ham bir xil daraxtni ko'radi. Ilova serverga faqat **necha marta kesilganini** yuboradi (`chops`); coinni **server** hisoblaydi: 2 × kesish + kesib o'tilgan coinli shoxlardagi tangalar (har shoxdagi son ham urug'dan chiqadi — `treeSegmentCoins`). Ilova yuborgan ochko hisobga olinmaydi; o'yin ichidagi hisoblagich ham shu funksiyadan olinadi. Qoida bitta faylda: `packages/shared/src/treeGame.ts` (daraxt, bosqichlar, `treeCoins`).

Soxta natijaga qarshi: soniyasiga 10 martadan tez kesish qabul qilinmaydi (+5 soniya zaxira). Boshqa o'yinlardagi kabi, texnik bilimli odam vaqt kutib katta son yuborishi mumkin — zarar kunlik limit bilan chegaralangan.

### Ko'rinishi va artefaktdan farqlar

- Sahna, shox va yog'och tugmalar **artefaktdagi rasmlardan** olingan (PM: "artefaktdan olaver"). Sahna rasmi yaxlit bo'lgani uchun shox, tugmalar va kesilgan bo'lak undan qirqib olingan; fonda ularning va artefaktdagi o'tinchining o'rni to'ldirilgan (o'tinchi to'sib turgan chap ildiz o'ng ildizning ko'zgusi bilan tiklangan). Tanga — ilovadagi umumiy tanga rasmi. Rasmlar: `apps/tma/src/assets/games/tree-*`.
- **Ro'yxatdagi belgi — PM bergan rasm (2026-12-10):** `assets/icon.jpeg` (2048 × 2048, o'sha o'tinchi daraxt yonida) → `apps/tma/src/assets/games/game-tree.jpg` (256 × 256, butun rasm, qirqilmagan; burchaklari ilovada yumaloqlanadi). Shu belgi o'yin oldidagi ekranda ham chiqadi. Artefaktdagi eski belgi (`game-tree.png`) olib tashlandi.
- **O'tinchi — PM bergan rasmlar (2026-12-10).** PM repo ildizidagi `assets/` papkasiga beshta rasm qo'ydi (oq fonli JPEG, nomlari o'zgartirilmagan). To'rttasi ishlatildi — ular bir xil joylashgan, oyoqlari ustma-ust tushadi:

  | Holat | Asl fayl (`assets/`) | Ilovadagi fayl (`apps/tma/src/assets/games/`) | Qachon ko'rinadi |
  | --- | --- | --- | --- |
  | Tayyor (bolta ko'tarilgan) | `Gemini_Generated_Image_j5cz5uj5cz5uj5cz.jpeg` | `tree-jack-idle.png` | bosilmagan paytda |
  | Kesdi (bolta pastda, iz va payraha) | `Gemini_Generated_Image_d3647md3647md364.jpeg` | `tree-jack-chop.png` | har kesishda 0,12 soniya, keyin yana "tayyor" |
  | Urildi (boshi aylangan) | `Gemini_Generated_Image_x5suc9x5suc9x5su.jpeg` | `tree-jack-hit.png` | raund tugaganda (shox yoki vaqt) |
  | Coin oldi (boltasi yaltiraydi, kuladi) | `Gemini_Generated_Image_hu6y66hu6y66hu6y.jpeg` | `tree-jack-boost.png` | coinli shox kesilganda, 0,5 soniya — **Taxmin** (18-savol) |

  - Beshinchi rasm (`…umy6lmumy6lmumy6.jpeg`, yonma-yon ikki kadr) ishlatilmadi: undagi ikki holat yuqoridagi "tayyor" va "kesdi" bilan bir xil, lekin boshqa o'lchamda chizilgan — aralashtirilsa personaj kadr almashganda sakraydi.
  - **Oq fon** oldindan, skript bilan tozalanadi (`scripts/tree-jack-sprites.py`; numpy va macOS `sips` kerak) — o'yin paytida hech narsa hisoblanmaydi. Skript fonni chetdan "to'kadi", shuning uchun ko'z, tish va boltadagi oq joylar saqlanadi; sariq yog'du yarim shaffof bo'ladi; kadrlar bitta umumiy ramkaga (334 × 507) qirqiladi va 256 rangli PNG bo'ladi (har biri ~40 KB; asl fayllar 1,2 MB dan). Asl rasmlar git'ga qo'shilmagan.
  - **Yuzlanish:** rasmda o'tinchi chapga qaragan — o'ng tomonda rasmning o'zi, chap tomonda ko'zgudagi aksi; har doim daraxtga qaraydi.
  - **Urilganda** o'tinchi shox oldiga chiqadi (yuzi shox va tangalar ortida qolmasin) va sal orqaga chayqaladi; kulrang bo'lmaydi.
  - 2026-12-09 dagi kodda chizilgan o'tinchi (SVG bo'laklar) olib tashlandi.
  - Kadr vaqtlari — **Taxmin**; PM telefonda ko'rgach sozlanadi (`play.css`: `--jack-chop`, `--jack-boost`).
- Artefaktda coinli shoxda 3 ta tanga va "+3" — ilovada **2–5 ta tanga va "+N"** (PM qarori 2026-12-10; 2026-12-09 da 5 ta tanga va "+5" edi).
- **Tangalar shoxda (2026-12-10):** tangalar shoxning tepa qirrasi bo'ylab, shox o'rtasiga teriladi; joyi tangalar sonidan avtomatik hisoblanadi (`TreeGame.tsx`: `coinSpots`). 5 tagacha tanga odatiy o'lchamda sig'adi; sozlamada ko'proq qo'yilsa (ko'pi bilan 8) orasi ham, o'lchami ham kichrayadi — shox uzunligidan tashqariga chiqmaydi. Brauzerda o'lchandi: 2 ta tanga shox kengligining 33–71%, 4 ta — 12–85%, 5 ta — 3–93% oralig'ida (3 ta tanga alohida o'lchanmagan — 2 va 4 orasida).
- **Tangalar yig'ilishi (2026-12-10):** coinli shox kesilganda tangalar birdaniga yo'qolmaydi — birin-ketin, har biri oldingisidan 50 ms kech hisoblagichga uchadi (uchish 0,46 soniya). Hisoblagich kesish coinini (+2) darhol, shoxdagi coinni esa tanga-tanga qo'shadi: har tanga yetib borganda +1. Bu faqat ko'rinish — raund coini baribir serverda kesishlar sonidan hisoblanadi; raund shu payt tugasa ham natija to'liq yoziladi. "Harakatni kamaytirish" yoqilgan telefonda tangalar uchmaydi, hisob darhol qo'shiladi. Vaqtlar — **Taxmin** (`TreeGame.tsx`: `COIN_STAGGER_MS`, `COIN_FLY_MS`).
- Yuqorida boshqa o'yinlardagi oq "Coin / Vaqt" paneli o'rnida — vaqt chizig'i va to'q hisoblagich (tanga + son), artefaktdagidek.
- Ro'yxatdagi karta: sariq hoshiya va belgi burchagida tanga (artefaktdagi 3-chizma); izoh ikki qatorgacha.
- Raund oxirida o'tinchining "urildi" kadri va yozuv chiqadi ("Shoxga urildingiz!" / "Vaqt tugadi!") — artefaktda chizilmagan, **Taxmin**.

## Ochiq savollar (mahsulot egasi javobini kutmoqda yoki yaqinda javob berilgan)

Raqamlar asl hujjatdagi tartib bo'yicha.

13. ~~Coin daraxti: coin qiymatlari, bitta raundga chegara, ro'yxatdagi o'rni, rasmlar~~ — **Javob (PM 2026-12-09):** kesish +2, coinli shox +5; chegara yo'q (faqat kunlik 6 000); 4-o'yin bo'lib qo'shiladi, Urib yut qoladi; rasmlar artefaktdan. **Yangilandi (PM 2026-12-10):** coinli shoxda 2–5 ta tanga (har tanga 1 coin), coinli shox har 4 bo'g'inda; shu kuni ikkinchi qaror — "asosan 2–3 ta coin bo'lgani ko'proq bo'lishi kerak": 2 ta — 40%, 3 ta — 30%, 4 ta — 20%, 5 ta — 10% → 100 kesish ≈ 275, 200 kesish ≈ 550 coin.
14. **Coin daraxti: qiyinlik raqamlari** (bosqich chegaralari 60 / 130 / 200, shox zichligi, vaqt chizig'i tezligi) — taxmin. PM telefonda o'ynab ko'rgach: o'rtacha o'yin haqiqatan 200–300 coin chiqyaptimi, 600 ga yetish qanchalik qiyin?
16. **Coin daraxti tezlik chegarasi** (soniyasiga 10 kesish) — taxmin: juda tez o'ynaydigan haqiqiy o'yinchi rad etilmasligi kerak, lekin skript uchun past bo'lsin. Haqiqiy natijalar ko'ringach qayta ko'riladi.
17. ~~Coin daraxti belgisi yangi personaj bilan almashtirilsinmi?~~ — **Javob (PM 2026-12-10):** ha; PM `assets/icon.jpeg` rasmini berdi, ro'yxatdagi karta va o'yin oldidagi ekranga qo'yildi (`game-tree.jpg`).
18. **"Coin oldi" kadri (2026-12-10):** PM rasmlaridagi to'rtinchi holat "Boost / Fever / Combo" deb berilgan, lekin o'yinda bunday rejim yo'q. Hozircha u coinli shox kesilgan paytda chiqadi (faqat ko'rinish, coin hisobiga ta'sir qilmaydi). Shunday qolsinmi, yoki alohida "combo" qoidasi kerakmi (masalan, ketma-ket N ta tez kesish)? Combo coin bersa — bu yangi biznes qoida, PM qarori kerak.
19. **Shoxdagi tangalar soni o'yin darajasiga bog'lansinmi? (2026-12-10)** PM yuborgan topshiriqda "tasodifiy 2..5 oralig'ida **yoki** o'yin/combo darajasiga qarab" deyilgan. Hozir — tasodifiy (2 ta — 40% … 5 ta — 10%), butun raund davomida bir xil. Masalan, qiyin bosqichda ko'proq tanga chiqishi kerak bo'lsa — bu raund coinini o'zgartiradi, PM qarori kerak.
20. **Tangalar uchish tezligi (2026-12-10)** — har tanga 50 ms kech, uchish 0,46 soniya: taxmin. PM telefonda ko'rgach sozlanadi (juda tez kesilganda hisoblagich tangalarni "quvib" boradi — bu xohlangan ko'rinishmi?).
21. **Zo'r o'yin 600 o'rniga ~550 coin (2026-12-10).** Tangalar ko'pi 2–3 ta bo'lgach 200 kesish ≈ 550 coin beradi; 600 ga ~219 kesishda yetiladi. O'rtacha o'yin (68–100 kesish) 187–275 coin — 200–300 maqsadining pastki chegarasida. Shunday qolsinmi? 600 ni qaytarish yo'llari: (a) qiyin bosqichlarda tangalar ko'proq chiqsin (19-savol) — boshida 2–3 ta, 130 kesishdan keyin 4–5 ta; (b) kesish +2 o'rniga ko'proq — PM qarorini o'zgartiradi. Coinli shoxni har 3 bo'g'inga qo'yish yaramaydi: unda oson bosqichda hamma shox tangali va bir xil oraliqda bo'lib qoladi. Aniq ulushlar (40 / 30 / 20 / 10%) ham taxmin.
