import { useEffect, useReducer, useRef, useState, type CSSProperties } from 'react';
import {
  DEFAULT_TREE_RULE,
  TREE_CHOP_REFILL,
  createTree,
  treeBranchCoins,
  treeCoins,
  treeDrain,
  type TreeSegment,
  type TreeSide,
} from '@distro/shared';
import sceneBg from '../../../assets/games/tree-bg.jpg';
import branchImg from '../../../assets/games/tree-branch.png';
import btnLeftImg from '../../../assets/games/tree-btn-left.png';
import btnRightImg from '../../../assets/games/tree-btn-right.png';
import jackBoost from '../../../assets/games/tree-jack-boost.png';
import jackChop from '../../../assets/games/tree-jack-chop.png';
import jackHit from '../../../assets/games/tree-jack-hit.png';
import jackIdle from '../../../assets/games/tree-jack-idle.png';
import logImg from '../../../assets/games/tree-log.png';
import coinGold from '../../../assets/ui/coin-gold.png';
import { haptic } from '../../../lib/telegram';
import { useStageFit, type GameProps } from './common';

/*
 * Sahna — artefaktdagi chizmadan olingan rasm (o'rmon, o'rtada daraxt tanasi). Shox, tugmalar va kesilgan bo'lak
 * shu rasmdan qirqilgan; joylari fon rasmining piksellarida berilgan — rasm qanday o'lchamda chiqsa ham mos tushadi.
 * O'tinchi — PM bergan to'rtta kadr (2026-12-10): tayyor / kesdi / coin oldi / urildi. Oq foni
 * `scripts/tree-jack-sprites.py` bilan tozalangan; kadrlar almashishi — `play.css`.
 */
const BG_W = 1023;
const BG_H = 1914;
/** Daraxt tanasi (qora chizig'i bilan): chap va o'ng cheti. Ko'zgu: x → 1020 − x. */
const TRUNK_L = 400;
const TRUNK_R = 621;
const MIRROR = 1020;
/** Bo'g'in balandligi va eng pastki bo'g'in shoxining tanaga ulangan joyi (o'tinchi boshi balandligida). */
const SEG_H = 170;
const ATTACH_Y = 1322;
const BRANCH = { w: 266, h: 122, attach: 81 };
/**
 * O'tinchi kadrlarining umumiy ramkasi (rasmda 334 × 507). Rasmda u chapga qaragan: o'ng tomonda rasmning o'zi,
 * chap tomonda — ko'zgudagi aksi, shunda har doim daraxtga yuzlanadi. `x`, `y` — o'ng tomonda turgandagi joyi:
 * oyog'i yerda, boshi eng pastki shox balandligida, "kesdi" kadrida bolta tig'i daraxt tanasiga kiradi.
 */
const JACK = { x: 578, y: 1131, w: 280, h: 425 };
const LOG = { w: 221, h: 170, y: 1312 };
const BTN_LEFT = { x: 249, y: 1657, w: 230, h: 230 };
const BTN_RIGHT = { x: 549, y: 1665, w: 216, h: 214 };
/** Rasmning albatta ko'rinishi kerak bo'lgan qismi: bir necha shox balandligidan tugmalar tagigacha. */
const ROI = { top: 0.3, bottom: 0.995 };
/** Ekranda bir vaqtda turadigan bo'g'inlar (yuqoridagilari rasm tepasidan tashqarida kutib turadi). */
const VISIBLE = 10;

/**
 * Tangalar shoxning tepa qirrasi bo'ylab teriladi — shu chiziq (shox rasmi piksellarida, o'ng shox uchun).
 * Chiziq shoxning tanaga yaqin joyidan barglargacha; tangalar undan tashqariga chiqmaydi.
 */
const COIN_LINE: readonly (readonly [number, number])[] = [
  [36, 44],
  [82, 32],
  [128, 22],
  [174, 26],
  [220, 40],
];
/** Tanga diametri va qo'shni tangalar markazlari orasidagi odatiy masofa (fon piksellarida). */
const COIN_D = 56;
const COIN_GAP = 46;
/** coin-gold.png da tanga rasmning o'rtasida, atrofida bo'sh joy bor — shuncha marta kattaroq chiziladi */
const COIN_IMG_SCALE = 1.45;
/** Tangalar hisoblagichga birin-ketin uchadi: har biri oldingisidan shuncha kech; uchish vaqti play.css dagi bilan bir xil. */
const COIN_STAGGER_MS = 50;
const COIN_FLY_MS = 460;

/** Chiziqning `x` nuqtasidagi balandligi. */
function coinLineY(x: number): number {
  for (let i = 1; i < COIN_LINE.length; i++) {
    const [x0, y0] = COIN_LINE[i - 1]!;
    const [x1, y1] = COIN_LINE[i]!;
    if (x <= x1 || i === COIN_LINE.length - 1) return y0 + ((y1 - y0) * (Math.min(Math.max(x, x0), x1) - x0)) / (x1 - x0);
  }
  return COIN_LINE[0]![1];
}

interface CoinSpot {
  x: number;
  y: number;
  /** tanga diametri */
  d: number;
}

/**
 * `count` ta tanganing shoxdagi joyi (shox rasmi piksellarida, o'ng shox uchun). Tangalar shox o'rtasiga,
 * tanadan uchiga qarab teriladi. Odatiy masofada sig'masa (5 tadan ko'p) orasi ham, o'lchami ham kichrayadi —
 * nechta bo'lsa ham shox uzunligidan tashqariga chiqmaydi.
 */
function coinSpots(count: number): CoinSpot[] {
  if (count <= 0) return [];
  const first = COIN_LINE[0]![0];
  const last = COIN_LINE[COIN_LINE.length - 1]![0];
  const gap = count > 1 ? Math.min(COIN_GAP, (last - first) / (count - 1)) : 0;
  const d = count > 1 ? (COIN_D * gap) / COIN_GAP : COIN_D;
  const mid = (first + last) / 2;
  return Array.from({ length: count }, (_, i) => {
    const x = mid + (i - (count - 1) / 2) * gap;
    return { x, y: coinLineY(x), d };
  });
}

/** Tangalar yonidagi uchqunlar: birinchi tanga ustida, o'rtada va oxirgi tanga yonida (2 ta tangada — ikkitasi). */
function sparkleSpots(spots: CoinSpot[]): { x: number; y: number; delay: number }[] {
  if (spots.length === 0) return [];
  const k = spots[0]!.d / COIN_D;
  const a = spots[0]!;
  const z = spots[spots.length - 1]!;
  const mid = (a.x + z.x) / 2;
  return [
    { x: a.x + 22 * k, y: a.y - 40 * k, delay: 0 },
    ...(spots.length > 2 ? [{ x: mid + 22 * k, y: coinLineY(mid) - 32 * k, delay: 0.5 }] : []),
    { x: z.x + 18 * k, y: z.y - 32 * k, delay: 0.9 },
  ];
}

/** Raund tugagach natija ekraniga o'tishdan oldingi tanaffus — o'yinchi nima bo'lganini ko'rib ulguradi. */
const END_MS = 800;
const TICK_MS = 50;

const px = (v: number) => `${(v / BG_W) * 100}%`;
const py = (v: number) => `${(v / BG_H) * 100}%`;

const BAR_OK = 'linear-gradient(to bottom,#a5e895,#56bd4e 45%,#3da33c)';
const BAR_LOW = 'linear-gradient(to bottom,#ffb27a,#f2622b 45%,#dc4a17)';
/** Vaqt chizig'i har 50 ms da yangilanadi — ekranni qayta chizmasdan, to'g'ridan-to'g'ri elementga yoziladi. */
function paintBar(bar: HTMLDivElement | null, time: number) {
  if (!bar) return;
  bar.style.transform = `scaleX(${time})`;
  bar.style.background = time < 0.3 ? BAR_LOW : BAR_OK;
}

/** O'yin boshlanishidan oldin (kirish ekrani paytida) rasmlar yuklab qo'yiladi — birinchi kesishda miltillamaydi. */
export function preloadTreeAssets() {
  for (const src of [sceneBg, branchImg, logImg, btnLeftImg, btnRightImg, coinGold, jackIdle, jackChop, jackBoost, jackHit]) {
    const img = new Image();
    img.src = src;
  }
}

interface Game {
  next: () => TreeSegment;
  /** Pastdan yuqoriga; `segs[0]` — o'tinchi boshi balandligidagi bo'g'in (keyingi kesiladigan) */
  segs: TreeSegment[];
  chops: number;
  /** Oxirgi coinli shox nechanchi kesishda olingan (0 — hali olinmagan): o'sha kesishda "coin oldi" kadri chiqadi */
  coinAt: number;
  side: TreeSide;
  /** Vaqt chizig'i: 1 — to'la, 0 — tugadi */
  time: number;
  started: boolean;
  over: 'branch' | 'time' | null;
}

interface FlyingLog {
  id: number;
  /** Bo'lak qaysi tomonga uchadi (o'tinchining qarshisiga) */
  to: TreeSide;
  branch: TreeSide | null;
}

interface CoinFlight {
  id: number;
  coins: { x: number; y: number; dx: number; dy: number; size: number }[];
}

/**
 * "COIN DARAXTI" — o'tinchi daraxtni chap yoki o'ngdan kesadi (qoida: packages/shared/src/treeGame.ts).
 * Har kesish coin beradi; tangali shoxdan qochib, o'sha bo'g'in kesilganda tangalar ham olinadi. Shox o'tinchi
 * ustiga tushsa yoki vaqt chizig'i tugasa — raund tugaydi, yig'ilgan coin saqlanadi.
 * Daraxt raund urug'idan chiqadi; serverga faqat kesishlar soni ketadi, coinni server o'zi hisoblaydi.
 */
export function TreeGame({ round, onFinish }: GameProps) {
  const rule = round.tree ?? DEFAULT_TREE_RULE;
  const stageRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLDivElement>(null);
  const fit = useStageFit(stageRef, BG_W, BG_H, ROI);
  const fitRef = useRef(fit);
  fitRef.current = fit;
  const finish = useRef(onFinish);
  finish.current = onFinish;

  const [game] = useState<Game>(() => {
    const next = createTree(round.seed, rule);
    return { next, segs: Array.from({ length: VISIBLE }, next), chops: 0, coinAt: 0, side: 'left', time: 1, started: false, over: null };
  });
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  const [logs, setLogs] = useState<FlyingLog[]>([]);
  const [flights, setFlights] = useState<CoinFlight[]>([]);
  const [gain, setGain] = useState<{ id: number; amount: number } | null>(null);
  /** Uchib ketayotgan tangalar: `out` — hali hisoblagichga yetmagan, `landed` — yetib borgan (hisoblagich har birida "sakraydi") */
  const [fly, setFly] = useState({ out: 0, landed: 0 });
  const [press, setPress] = useState({ left: 0, right: 0 });
  const seq = useRef(0);
  const timers = useRef(new Set<number>());

  function later(ms: number, fn: () => void) {
    const t = window.setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  }

  function end(reason: 'branch' | 'time') {
    if (game.over) return;
    game.over = reason;
    haptic('error');
    if (reason === 'branch') {
      const board = boardRef.current;
      if (board) {
        board.classList.remove('play-shake');
        void board.offsetWidth;
        board.classList.add('play-shake');
      }
    }
    redraw();
    later(END_MS, () =>
      finish.current({
        score: treeCoins(round.seed, rule, game.chops),
        pickedCoins: treeBranchCoins(round.seed, rule, game.chops),
        chops: game.chops,
      }),
    );
  }

  /**
   * Tangalar shoxdan hisoblagichga birin-ketin uchadi (artefaktdagi 2-chizma). Har bir tanga yetib borganda
   * hisoblagich 1 ga oshadi — shoxdagi coin birdaniga emas, tanga-tanga qo'shiladi.
   */
  function flyCoins(side: TreeSide, amount: number) {
    const f = fitRef.current;
    const stage = stageRef.current;
    const pill = pillRef.current;
    const id = ++seq.current;
    setGain({ id, amount });
    later(1100, () => setGain((g) => (g?.id === id ? null : g)));
    if (!f || !stage || !pill) return;
    const s = stage.getBoundingClientRect();
    const p = pill.getBoundingClientRect();
    const tx = p.left + p.width / 2 - s.left;
    const ty = p.top + p.height / 2 - s.top;
    const coins = coinSpots(amount).map((c) => {
      const bx = side === 'right' ? TRUNK_R + c.x : MIRROR - TRUNK_R - c.x;
      const x = f.left + (bx / BG_W) * f.imgW;
      const y = f.top + ((ATTACH_Y - BRANCH.attach + c.y) / BG_H) * f.imgH;
      return { x, y, dx: tx - x, dy: ty - y, size: (c.d / BG_W) * f.imgW * COIN_IMG_SCALE };
    });
    setFlights((list) => [...list, { id, coins }]);
    // Harakat kamaytirilgan bo'lsa tangalar uchmaydi — hisob ham kutmaydi
    const flyMs = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : COIN_FLY_MS;
    setFly((v) => ({ ...v, out: v.out + coins.length }));
    coins.forEach((_, i) => later(i * COIN_STAGGER_MS + flyMs, () => setFly((v) => ({ out: v.out - 1, landed: v.landed + 1 }))));
    later((coins.length - 1) * COIN_STAGGER_MS + flyMs + 200, () => setFlights((list) => list.filter((c) => c.id !== id)));
  }

  function tap(side: TreeSide) {
    if (game.over) return;
    game.started = true;
    game.side = side;
    setPress((p) => ({ ...p, [side]: p[side] + 1 }));
    const bottom = game.segs[0]!;
    // Shox turgan tomonga o'tildi
    if (bottom.branch === side) {
      end('branch');
      return;
    }
    game.segs.shift();
    game.segs.push(game.next());
    game.chops += 1;
    game.time = Math.min(1, game.time + TREE_CHOP_REFILL);
    paintBar(barRef.current, game.time);
    haptic('light');

    const id = ++seq.current;
    setLogs((list) => [...list, { id, to: side === 'left' ? 'right' : 'left', branch: bottom.branch }]);
    later(420, () => setLogs((list) => list.filter((l) => l.id !== id)));
    if (bottom.branch && bottom.coins > 0) {
      game.coinAt = game.chops;
      flyCoins(bottom.branch, bottom.coins);
    }

    // Daraxt bir bo'g'in pastga tushdi — keyingi shox o'tinchi ustiga tushdimi
    if (game.segs[0]!.branch === side) end('branch');
    else redraw();
  }

  const tapRef = useRef(tap);
  tapRef.current = tap;
  const endRef = useRef(end);
  endRef.current = end;

  // Vaqt chizig'i: birinchi kesishdan boshlab kamayadi, kesishlar soni oshgani sari tezroq
  useEffect(() => {
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      // ilova fonga o'tib qaytsa, o'tgan vaqt birdaniga hisoblanmaydi
      const dt = Math.min(0.25, (now - last) / 1000);
      last = now;
      if (!game.started || game.over) return;
      game.time -= treeDrain(game.chops) * dt;
      if (game.time <= 0) {
        game.time = 0;
        endRef.current('time');
      }
      paintBar(barRef.current, game.time);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [game]);

  // Klaviatura (brauzerda): ← → yoki A / D
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') tapRef.current('left');
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') tapRef.current('right');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const list = timers.current;
    return () => {
      list.forEach((t) => window.clearTimeout(t));
      list.clear();
    };
  }, []);

  // Hisoblagich: kesish coini darhol, shoxdagi tangalar esa yetib borgani sari qo'shiladi
  const coins = treeCoins(round.seed, rule, game.chops) - fly.out;
  const bump = (game.chops + fly.landed) % 2 === 0 ? 'a' : 'b';

  return (
    <div ref={stageRef} className="relative min-h-0 flex-1 touch-manipulation overflow-hidden bg-[#3f8f38] select-none">
      {fit && (
        <div ref={boardRef} className="absolute" style={{ left: fit.left, top: fit.top, width: fit.imgW, height: fit.imgH }}>
          <img src={sceneBg} alt="" draggable={false} className="pointer-events-none absolute inset-0 size-full" />

          <Jack side={game.side} chops={game.chops} boost={game.chops > 0 && game.coinAt === game.chops} dead={game.over !== null} />

          {/* Shoxlar: har kesishda bir bo'g'in pastga siljiydi */}
          {game.segs.map((seg, level) =>
            seg.branch ? (
              <div
                key={seg.index}
                className="tree-branch pointer-events-none absolute z-[3]"
                style={{
                  left: px(seg.branch === 'right' ? TRUNK_R : MIRROR - TRUNK_R - BRANCH.w + 1),
                  top: py(ATTACH_Y - BRANCH.attach),
                  width: px(BRANCH.w),
                  height: py(BRANCH.h),
                  transform: `translateY(${((-level * SEG_H) / BRANCH.h) * 100}%)`,
                }}
              >
                <Branch side={seg.branch} coins={seg.coins} />
              </div>
            ) : null,
          )}

          {/* Kesilgan bo'lak (shoxi bilan) yon tomonga uchib ketadi */}
          {logs.map((l) => (
            <div
              key={l.id}
              className={`pointer-events-none absolute z-[4] ${l.to === 'right' ? 'tree-fly-right' : 'tree-fly-left'}`}
              style={{ left: px(TRUNK_L), top: py(LOG.y), width: px(LOG.w), height: py(LOG.h) }}
            >
              <img src={logImg} alt="" draggable={false} className="absolute inset-0 size-full" />
              {l.branch && (
                <div
                  className="absolute"
                  style={{
                    ...(l.branch === 'right' ? { left: '100%' } : { right: '100%' }),
                    top: `${((ATTACH_Y - BRANCH.attach - LOG.y) / LOG.h) * 100}%`,
                    width: `${(BRANCH.w / LOG.w) * 100}%`,
                    height: `${(BRANCH.h / LOG.h) * 100}%`,
                  }}
                >
                  <Branch side={l.branch} coins={0} />
                </div>
              )}
            </div>
          ))}

          {!game.started && (
            <p
              className="tree-hint pointer-events-none absolute z-[5] -translate-x-1/2 font-bold whitespace-nowrap text-white"
              style={{ left: px(MIRROR / 2), top: py(1592), fontSize: Math.max(13, fit.imgW * 0.044) }}
            >
              Chap yoki o‘ngni bosing
            </p>
          )}
          <img
            src={btnLeftImg}
            alt=""
            draggable={false}
            className={`pointer-events-none absolute z-[5] ${press.left ? `tree-press-${press.left % 2 ? 'a' : 'b'}` : ''}`}
            style={{ left: px(BTN_LEFT.x), top: py(BTN_LEFT.y), width: px(BTN_LEFT.w), height: py(BTN_LEFT.h) }}
          />
          <img
            src={btnRightImg}
            alt=""
            draggable={false}
            className={`pointer-events-none absolute z-[5] ${press.right ? `tree-press-${press.right % 2 ? 'a' : 'b'}` : ''}`}
            style={{ left: px(BTN_RIGHT.x), top: py(BTN_RIGHT.y), width: px(BTN_RIGHT.w), height: py(BTN_RIGHT.h) }}
          />
        </div>
      )}

      {/* Ekranning chap yarmi — chapdan, o'ng yarmi — o'ngdan kesish */}
      {(['left', 'right'] as const).map((side) => (
        <button
          key={side}
          type="button"
          aria-label={side === 'left' ? 'Chapdan kesish' : 'O‘ngdan kesish'}
          className={`absolute inset-y-0 z-10 w-1/2 touch-manipulation outline-none select-none ${side === 'left' ? 'left-0' : 'right-0'}`}
          onPointerDown={(e) => {
            e.preventDefault();
            tap(side);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!e.repeat) tap(side);
            }
          }}
        />
      ))}

      {/* Yuqorida: vaqt chizig'i va coin hisoblagichi */}
      <div className="pointer-events-none absolute inset-x-0 top-2 z-20 flex flex-col items-center gap-2">
        <div
          role="progressbar"
          aria-label="Vaqt"
          className="h-[20px] w-[min(62%,280px)] overflow-hidden rounded-full border-[3px] border-white bg-white shadow-[0_2px_6px_rgba(0,0,0,0.25)]"
        >
          <div
            ref={barRef}
            className="size-full origin-left rounded-full"
            style={{ background: BAR_OK }}
          />
        </div>
        <div className="relative">
          <div
            ref={pillRef}
            className="flex h-[40px] min-w-[94px] items-center justify-center rounded-full bg-[#3b2a21] pr-4 pl-1 shadow-[0_2px_6px_rgba(0,0,0,0.3)]"
          >
            <img src={coinGold} alt="" draggable={false} className="-my-1 size-[42px]" />
            <span className={`text-[18px] leading-none font-bold text-white tabular-nums ${game.chops > 0 ? `tree-bump-${bump}` : ''}`}>{coins}</span>
          </div>
          {gain && <span key={`g${gain.id}`} className="tree-pill-glow absolute -inset-[2px] rounded-full" />}
          {gain && (
            <span key={gain.id} className="tree-gain absolute top-1/2 left-full ml-2 text-[20px] leading-none font-bold whitespace-nowrap text-[#ffd54a]">
              +{gain.amount}
            </span>
          )}
        </div>
      </div>

      {flights.map((f) => (
        <div key={f.id} className="pointer-events-none absolute inset-0 z-30">
          {f.coins.map((c, i) => (
            <img
              key={i}
              src={coinGold}
              alt=""
              draggable={false}
              className="tree-coin-fly absolute max-w-none"
              style={
                {
                  left: c.x,
                  top: c.y,
                  width: c.size,
                  height: c.size,
                  animationDelay: `${i * COIN_STAGGER_MS}ms`,
                  '--dx': `${c.dx}px`,
                  '--dy': `${c.dy}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ))}

      {game.over && (
        <p className="tree-over pointer-events-none absolute inset-x-0 top-[34%] z-30 text-center text-[26px] leading-none font-bold text-white">
          {game.over === 'branch' ? 'Shoxga urildingiz!' : 'Vaqt tugadi!'}
        </p>
      )}
    </div>
  );
}

const JACK_FRAME = 'absolute inset-0 size-full max-w-none';

/**
 * O'tinchi. To'rtta kadr ustma-ust turadi, bir vaqtda bittasi ko'rinadi (play.css):
 * tayyor (bolta ko'tarilgan) → har kesishda "kesdi" kadri qisqa ko'rinadi → yana tayyor.
 * Coinli shox kesilganda "kesdi" dan keyin "coin oldi" kadri chiqadi; raund tugaganda — "urildi".
 * Animatsiya nomi har kesishda almashadi (a / b) — tez-tez bosilganda ham har safar boshidan o'ynaydi.
 */
function Jack({ side, chops, boost, dead }: { side: TreeSide; chops: number; boost: boolean; dead: boolean }) {
  const state = dead ? 'is-dead' : chops === 0 ? '' : `jack-${boost ? 'boost' : 'chop'}-${chops % 2 === 0 ? 'a' : 'b'}`;
  return (
    <div
      // o'yin paytida shoxlar o'tinchi ustida (aniq ko'rinsin), urilganda esa u oldinga chiqadi — yuzi shox ortida qolmaydi
      className={`pointer-events-none absolute ${dead ? 'z-[4]' : 'z-[2]'}`}
      style={{
        left: px(side === 'right' ? JACK.x : MIRROR - JACK.x - JACK.w + 1),
        top: py(JACK.y),
        width: px(JACK.w),
        height: py(JACK.h),
        transform: side === 'left' ? 'scaleX(-1)' : undefined,
      }}
    >
      <div className={`tree-jack absolute inset-0 ${state}`}>
        <img src={jackIdle} alt="" draggable={false} className={`jack-f-idle ${JACK_FRAME}`} />
        <img src={jackChop} alt="" draggable={false} className={`jack-f-chop ${JACK_FRAME}`} />
        <img src={jackBoost} alt="" draggable={false} className={`jack-f-boost ${JACK_FRAME}`} />
        <img src={jackHit} alt="" draggable={false} className={`jack-f-hit ${JACK_FRAME}`} />
      </div>
    </div>
  );
}

/** Shox: o'ng tomondagisi rasmning o'zi, chapdagisi — ko'zgudagi aksi. Coinli shoxda tangalar (2–5 ta) va uchqunlar. */
function Branch({ side, coins }: { side: TreeSide; coins: number }) {
  const mirror = side === 'left';
  const spots = coinSpots(coins);
  return (
    <div className="relative size-full" style={{ transform: mirror ? 'scaleX(-1)' : undefined }}>
      <img src={branchImg} alt="" draggable={false} className="absolute inset-0 size-full" />
      {spots.map((c, i) => (
        <img
          key={i}
          src={coinGold}
          alt=""
          draggable={false}
          className="absolute max-w-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]"
          style={{
            left: `${(c.x / BRANCH.w) * 100}%`,
            top: `${(c.y / BRANCH.h) * 100}%`,
            width: `${((c.d * COIN_IMG_SCALE) / BRANCH.w) * 100}%`,
            // tanga yozuvi teskari chiqmasligi uchun ko'zgu qaytariladi
            transform: `translate(-50%, -50%)${mirror ? ' scaleX(-1)' : ''}`,
          }}
        />
      ))}
      {sparkleSpots(spots).map((sp, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="tree-twinkle absolute"
          style={{
            left: `${(sp.x / BRANCH.w) * 100}%`,
            top: `${(sp.y / BRANCH.h) * 100}%`,
            width: '9%',
            animationDelay: `${sp.delay}s`,
          }}
          aria-hidden
        >
          <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" fill="#fff6c2" stroke="#ffd54a" strokeWidth="1" />
        </svg>
      ))}
    </div>
  );
}
