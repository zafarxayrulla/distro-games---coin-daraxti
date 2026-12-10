/**
 * "COIN DARAXTI" o'yini qoidasi (docs/flows/10-mini-oyinlar.md, "Coin daraxti"; PM qarori 2026-12-09).
 *
 * O'tinchi daraxtni chap yoki o'ngdan kesadi. Har kesish — coin; ba'zi shoxlarda tangalar o'sadi: shoxdan qochib,
 * o'sha bo'g'in kesilganda tangalar ham olinadi. Shox o'tinchi ustiga tushsa yoki vaqt chizig'i tugasa — raund tugaydi.
 * Daraxt cheksiz: bitta raundga chegara yo'q, faqat kunlik limit bor.
 *
 * Daraxt raund urug'idan (seed) chiqadi, shuning uchun server ham, ilova ham bir xil daraxtni ko'radi:
 * ilova serverga faqat NECHA MARTA KESILGANINI yuboradi, coinni server `treeCoins` bilan o'zi hisoblaydi.
 */

export type TreeSide = 'left' | 'right';

/** Coin qiymatlari — sozlamada (`settings.games.tree`); bu yerdagilar boshlang'ich qiymatlar. */
export interface TreeRule {
  /** Har bir kesish uchun coin */
  chopCoins: number;
  /** Har nechta bo'g'inda bitta coinli shox bor (aniq bitta; joyi urug'dan) */
  branchEvery: number;
  /**
   * Coinli shoxdagi tangalar soni — eng kami va eng ko'pi (har tanga = 1 coin). Aniq soni urug'dan chiqadi;
   * kam tangali shox ko'proq uchraydi (`treeSegmentCoins`).
   */
  branchCoinsMin: number;
  branchCoinsMax: number;
}

/**
 * Kesish +2; har 4 bo'g'inda bitta coinli shox, unda 2–5 ta tanga: 2 ta — 40%, 3 ta — 30%, 4 ta — 20%, 5 ta — 10%
 * (o'rtacha 3). O'rtacha har 4 kesish = 11 coin: 100 kesish ≈ 275, 200 kesish ≈ 550 coin.
 * PM 2026-12-10: "asosan 2–3 ta coin bo'lgani ko'proq bo'lishi kerak" (shu kuni avval 5 ta — 40% edi, o'rtacha 4;
 * 2026-12-09 da har 5 bo'g'inda aniq 5 tangali shox edi — ikkalasida ham 200 kesish ≈ 600 coin).
 */
export const DEFAULT_TREE_RULE: TreeRule = { chopCoins: 2, branchEvery: 4, branchCoinsMin: 2, branchCoinsMax: 5 };

/** Bitta shoxga chiziladigan eng ko'p tanga (sozlama chegarasi). */
export const TREE_BRANCH_COINS_LIMIT = 8;

/** Coinli shoxlar yonma-yon tushmasligi uchun guruh kamida shuncha bo'g'in bo'ladi. */
export const TREE_BRANCH_EVERY_MIN = 3;

export interface TreeSegment {
  /** Nechanchi bo'g'in (pastdan, 1 dan). Shu bo'g'in `index`-kesishda kesiladi. */
  index: number;
  /** Shox qaysi tomonda (yo'q bo'lsa `null`) */
  branch: TreeSide | null;
  /** Shoxdagi tangalar (oddiy shox yoki shoxsiz bo'g'inda 0) */
  coins: number;
}

/** Qiyinlik bosqichi: nechta kesishdan keyin boshlanadi va nima o'zgaradi. */
export interface TreeStage {
  /** Shuncha marta kesilgandan keyin boshlanadi */
  from: number;
  /** Bo'sh joyga oddiy (coinsiz) shox tushish ehtimoli — shox zichligi shundan chiqadi */
  plainChance: number;
  /** Shox oldingi shoxning qarama-qarshi tomoniga tushish ehtimoli (ko'p almashsa — qiyinroq) */
  flip: number;
  /** Vaqt chizig'i kamaymasligi uchun soniyasiga kamida shuncha marta kesish kerak */
  pace: number;
}

/**
 * Bosqichlar (taxmin — PM telefonda o'ynab ko'rgach sozlanadi):
 * oson (taxminan har 3 bo'g'inda shox) → o'rta (har 2 bo'g'inda) → qiyin (tomon tez-tez almashadi).
 * O'rtacha o'yinchi o'rta bosqichda urilishi kutiladi (68–100 kesish = 200–300 coin), zo'r o'yinchi ~200 gacha boradi.
 */
export const TREE_STAGES: readonly TreeStage[] = [
  { from: 0, plainChance: 0.4, flip: 0.4, pace: 1.5 },
  { from: 60, plainChance: 0.85, flip: 0.5, pace: 2.2 },
  { from: 130, plainChance: 0.9, flip: 0.65, pace: 3 },
];

/** Oxirgi bosqichdan keyin vaqt chizig'i yana tezlashadi: `from` dan boshlab har `every` kesishda `step`, `max` gacha. */
export const TREE_SPEEDUP = { from: 200, every: 25, step: 0.25, max: 4.5 } as const;

/** Boshida shuncha bo'g'inda oddiy shox yo'q — o'yinchi boshqaruvni tushunib oladi. */
export const TREE_FREE_START = 3;

/** Har kesish vaqt chizig'ini shuncha to'ldiradi (to'liq chiziq = 1). */
export const TREE_CHOP_REFILL = 0.08;

/** Soxta natijaga qarshi: soniyasiga bundan ko'p kesib bo'lmaydi (server tekshiradi, +5 soniya zaxira bilan). */
export const TREE_MAX_CHOPS_PER_SECOND = 10;
const TREE_CHOPS_GRACE_SECONDS = 5;
/** Bitta raundda yuborilishi mumkin bo'lgan eng katta kesishlar soni (so'rov tekshiruvi uchun). */
export const TREE_MAX_CHOPS = 100_000;

/** `chops` marta kesilgandan keyingi bosqich. */
export function treeStage(chops: number): TreeStage {
  let stage = TREE_STAGES[0]!;
  for (const s of TREE_STAGES) if (chops >= s.from) stage = s;
  return stage;
}

/** Hozirgi sur'at talabi: soniyasiga necha marta kesish kerak. */
export function treePace(chops: number): number {
  const base = treeStage(chops).pace;
  if (chops < TREE_SPEEDUP.from) return base;
  const steps = 1 + Math.floor((chops - TREE_SPEEDUP.from) / TREE_SPEEDUP.every);
  return Math.min(TREE_SPEEDUP.max, base + steps * TREE_SPEEDUP.step);
}

/** Vaqt chizig'i bir soniyada qancha kamayadi (to'liq chiziq = 1). */
export const treeDrain = (chops: number): number => treePace(chops) * TREE_CHOP_REFILL;

const groupSize = (rule: TreeRule) => Math.max(TREE_BRANCH_EVERY_MIN, Math.floor(rule.branchEvery));

/** Urug' va tartib raqamidan 0..1 oralig'idagi son (har doim bir xil) — coinli shox joyi shundan olinadi. */
function hash01(seed: number, n: number): number {
  let t = (seed ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
  t = Math.imul(t ^ (t >>> 16), 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}

/**
 * Guruh ichida coinli shox nechanchi o'rinda (0 dan). Guruhning birinchi va oxirgi o'rniga tushmaydi —
 * shunda qo'shni guruhlarning coinli shoxlari hech qachon yonma-yon kelmaydi. Birinchi guruhda joyi aniq:
 * boshidagi `TREE_FREE_START` bo'g'indan keyingi bo'g'in (guruh qisqa bo'lsa — oxirgi o'rni; keyingi guruh
 * birinchi o'rnini ishlatmagani uchun bu ham yonma-yon tushmaydi).
 */
function coinOffset(seed: number, size: number, group: number): number {
  if (group === 0) return Math.min(size - 1, TREE_FREE_START);
  return 1 + Math.floor(hash01(seed, group) * (size - 2));
}

/**
 * Guruhdagi coinli shoxda nechta tanga: `branchCoinsMin`…`branchCoinsMax`. Og'irliklar n, n − 1, …, 1 —
 * tangasi kam shox ko'proq chiqadi (2–5 uchun: 40 / 30 / 20 / 10%, o'rtacha 3).
 */
function coinCount(seed: number, rule: TreeRule, group: number): number {
  const min = Math.max(0, Math.floor(rule.branchCoinsMin));
  const n = Math.max(1, Math.floor(rule.branchCoinsMax) - min + 1);
  let r = hash01(seed ^ 0x2f6b1c53, group) * ((n * (n + 1)) / 2);
  for (let k = 0; k < n - 1; k++) {
    if (r < n - k) return min + k;
    r -= n - k;
  }
  return min + n - 1;
}

/** Shu bo'g'inda coinli shox bormi. */
export function isTreeCoinSegment(seed: number, rule: TreeRule, index: number): boolean {
  if (index < 1) return false;
  const size = groupSize(rule);
  const group = Math.floor((index - 1) / size);
  return (index - 1) % size === coinOffset(seed, size, group);
}

/** Shu bo'g'indagi shoxda nechta tanga (coinli shox bo'lmasa 0). Bir xil urug' — har doim bir xil son. */
export function treeSegmentCoins(seed: number, rule: TreeRule, index: number): number {
  if (!isTreeCoinSegment(seed, rule, index)) return 0;
  return coinCount(seed, rule, Math.floor((index - 1) / groupSize(rule)));
}

/** `chops` marta kesilganda nechta coinli shox kesib o'tilgan. */
export function treeCoinBranches(seed: number, rule: TreeRule, chops: number): number {
  const n = Math.max(0, Math.floor(chops));
  const size = groupSize(rule);
  const full = Math.floor(n / size);
  const rest = n % size;
  return full + (coinOffset(seed, size, full) < rest ? 1 : 0);
}

/** Shoxlardan yig'ilgan coin: kesib o'tilgan har bir coinli shoxdagi tangalar yig'indisi. */
export function treeBranchCoins(seed: number, rule: TreeRule, chops: number): number {
  const n = Math.max(0, Math.floor(chops));
  const size = groupSize(rule);
  const full = Math.floor(n / size);
  let sum = 0;
  for (let g = 0; g < full; g++) sum += coinCount(seed, rule, g);
  if (coinOffset(seed, size, full) < n % size) sum += coinCount(seed, rule, full);
  return sum;
}

/**
 * RAUND COINI — yagona hisob: kesishlar × `chopCoins` + kesib o'tilgan coinli shoxlardagi tangalar.
 * Server natijani shu bilan hisoblaydi; ilova o'yin ichidagi hisoblagichni shu bilan ko'rsatadi.
 */
export function treeCoins(seed: number, rule: TreeRule, chops: number): number {
  const n = Math.max(0, Math.floor(chops));
  return n * rule.chopCoins + treeBranchCoins(seed, rule, n);
}

/** Server natijani imkonsiz deb topadimi: shu vaqt ichida shuncha marta kesib bo'lmaydi. */
export function isImpossibleChops(chops: number, elapsedSeconds: number): boolean {
  return chops > (Math.max(0, elapsedSeconds) + TREE_CHOPS_GRACE_SECONDS) * TREE_MAX_CHOPS_PER_SECOND;
}

/** Urug'dan chiqadigan tasodifiy sonlar (mulberry32): bir xil urug' — bir xil daraxt. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Daraxt bo'g'inlarini pastdan yuqoriga birma-bir beradi (cheksiz). Qoidalar:
 * - har guruhda (`branchEvery` bo'g'in) aniq bitta coinli shox — `treeCoins` bilan bir xil joyda va bir xil tanga bilan;
 * - ketma-ket ikki bo'g'inda shox bo'lmaydi: o'yinchi har doim qochib ulguradi;
 * - boshidagi `TREE_FREE_START` bo'g'inda oddiy shox yo'q;
 * - oddiy shoxlar zichligi va tomon almashishi bosqichga bog'liq (`TREE_STAGES`).
 */
export function createTree(seed: number, rule: TreeRule): () => TreeSegment {
  const rnd = seededRandom(seed);
  let index = 0;
  let prevBranch = false;
  let lastSide: TreeSide = rnd() < 0.5 ? 'left' : 'right';

  return () => {
    index += 1;
    // Bo'g'in pastga yetib kelganda o'yinchi (index − 1) marta kesgan bo'ladi — qiyinlik shunga qarab olinadi
    const stage = treeStage(index - 1);
    const coin = isTreeCoinSegment(seed, rule, index);
    // Tasodifiy sonlar har bo'g'inda bir xil miqdorda olinadi — daraxt qoidadagi raqamlarga bog'liq bo'lmay, barqaror chiqadi
    const plainRoll = rnd();
    const sideRoll = rnd();

    const plain = !coin && index > TREE_FREE_START && !prevBranch && !isTreeCoinSegment(seed, rule, index + 1) && plainRoll < stage.plainChance;
    if (!coin && !plain) {
      prevBranch = false;
      return { index, branch: null, coins: 0 };
    }
    const side: TreeSide = sideRoll < stage.flip ? (lastSide === 'left' ? 'right' : 'left') : lastSide;
    lastSide = side;
    prevBranch = true;
    return { index, branch: side, coins: coin ? treeSegmentCoins(seed, rule, index) : 0 };
  };
}
