import { useCallback, useEffect, useRef, useState } from 'react';
import type { GameCode, GameFinishResponse, GameStartResponse, GamesState } from '@distro/shared';
import iconCatch from '../../assets/games/game-catch.png';
import iconPrice from '../../assets/games/game-price.png';
import iconSnake from '../../assets/games/game-snake.png';
import iconTree from '../../assets/games/game-tree.jpg';
import iconWhack from '../../assets/games/game-whack.png';
import heart from '../../assets/games/heart.svg';
import { api, type ApiClientError } from '../../lib/api';
import { useAutoRefresh } from '../../lib/useAutoRefresh';
import { useCoins } from '../../store/coins';
import { useSession } from '../../store/session';

/*
 * MINI O'YINLAR — sahifa, natija ekrani va bosh sahifadagi karta uchun umumiy qism
 * (qoidalar: wiki "API: games"; docs/flows/10-mini-oyinlar.md).
 * Jonlar, kunlik limit va coin serverdan keladi; ilova faqat o'ynatadi va ochkoni yuboradi.
 */

/** Rasm ramkadan biroz katta turadi va chetlari kesiladi (Figma'dagi kesim). */
export interface GameIcon {
  src: string;
  /** Rasm o'lchami ramkaga nisbatan, % */
  scale: number;
  /** Chap va yuqoridan siljish, % */
  left: number;
  top: number;
  /** Burchak radiusi 64px ramka uchun */
  radius: number;
}

const ICON_CATCH: GameIcon = { src: iconCatch, scale: 106.67, left: -3.33, top: -3.33, radius: 14.222 };
const ICON_SNAKE: GameIcon = { src: iconSnake, scale: 105.56, left: -2.78, top: -2.78, radius: 16 };
const ICON_PRICE: GameIcon = { src: iconPrice, scale: 105.88, left: -2.94, top: -2.15, radius: 14.222 };
const ICON_WHACK: GameIcon = { src: iconWhack, scale: 105.88, left: -2.94, top: -2.94, radius: 14.222 };
const ICON_TREE: GameIcon = { src: iconTree, scale: 100, left: 0, top: 0, radius: 14.222 };

export const GAME_META: Record<GameCode, { title: string; splash: string; text: string; hint: string; icon: GameIcon }> = {
  tree: {
    title: 'Coin daraxti',
    splash: 'Coin Daraxti!',
    text: 'Kes, coin yig‘, shoxlardan qoch',
    hint: 'Chap yoki o‘ngni bosing. Shoxga urilmang!',
    icon: ICON_TREE,
  },
  catch: {
    title: 'Savatni to‘ldir',
    splash: 'Savatni To‘ldir!',
    text: 'Mahsulotlarni savatga yig‘',
    hint: 'Savatni barmoq bilan suring. Bombadan qoching!',
    icon: ICON_CATCH,
  },
  snake: {
    title: 'Chaqqon ilon',
    splash: 'Chaqqon Ilon!',
    text: 'Yig‘, o‘s va rekord o‘rnat',
    hint: 'Yo‘nalishni barmoq bilan suring. Devorga va o‘zingizga urilmang.',
    icon: ICON_SNAKE,
  },
  whack: {
    title: 'Urib yut',
    splash: 'Urib Yut!',
    text: 'Nishonga ur, mukofot ol',
    hint: 'Chiqqan mahsulotni tez bosing. Bombaga tegmang!',
    icon: ICON_WHACK,
  },
};

/** O'yinlar sahifasidagi kartalar tartibi (wiki, MMAB 2 §8); Coin daraxti — birinchi (PM, 2026-12-09). */
export const GAME_ORDER: GameCode[] = ['tree', 'catch', 'snake', 'whack'];

/** Bosh sahifadagi "O'yinlar" kartasidagi to'rtta belgi — maketdagidek (Figma "Quick Actions"). */
export const HOME_GAME_ICONS: GameIcon[] = [ICON_CATCH, ICON_SNAKE, ICON_PRICE, ICON_WHACK];

export function GameLogo({ icon, size }: { icon: GameIcon; size: number }) {
  return (
    <span
      className="relative block shrink-0 overflow-hidden bg-[#d9d9d9]"
      style={{ width: size, height: size, borderRadius: (icon.radius * size) / 64 }}
    >
      <img
        src={icon.src}
        alt=""
        draggable={false}
        className="absolute max-w-none"
        style={{ width: `${icon.scale}%`, height: `${icon.scale}%`, left: `${icon.left}%`, top: `${icon.top}%` }}
      />
    </span>
  );
}

/* ---------------- Bugungi holat ---------------- */

let cached: { storeId: number; data: GamesState } | null = null;
const listeners = new Set<() => void>();

/** Raund boshlanganda / tugaganda server javobidagi raqamlar darhol shu yerga yoziladi (qo'shimcha so'rovsiz). */
function patchGamesState(patch: Partial<GamesState>) {
  if (!cached) return;
  cached = { ...cached, data: { ...cached.data, ...patch } };
  listeners.forEach((l) => l());
}

export function useGamesState(storeId: number | null) {
  const refreshMe = useSession((s) => s.refreshMe);
  const [data, setData] = useState<GamesState | null>(cached && cached.storeId === storeId ? cached.data : null);
  const [error, setError] = useState<ApiClientError | null>(null);
  const seq = useRef(0);

  const load = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      const mine = ++seq.current;
      if (!opts.silent) setError(null);
      try {
        const next = await api<GamesState>('/games');
        if (mine !== seq.current) return;
        if (storeId != null) {
          cached = { storeId, data: next };
          // Bosh sahifa, Profil va Coinlarim ham shu balansni ko'rsatadi
          useCoins.getState().setBalance(storeId, next.balance);
        }
        setData(next);
        setError(null);
      } catch (e) {
        if (mine !== seq.current) return;
        const err = e as ApiClientError;
        // Do'kon bloklangan / tasdiqlanmagan — ilova tegishli ekranga o'tadi
        if (['store_blocked', 'store_not_active', 'store_required'].includes(err.code)) void refreshMe().catch(() => {});
        if (!opts.silent) setError(err);
      }
    },
    [storeId, refreshMe],
  );

  useEffect(() => {
    void load({ silent: cached?.storeId === storeId });
    const onPatch = () => cached && cached.storeId === storeId && setData(cached.data);
    listeners.add(onPatch);
    return () => {
      seq.current++;
      listeners.delete(onPatch);
    };
  }, [load, storeId]);
  // Jonlar yarim tunda yangilanadi, limit boshqa qurilmadan to'lishi mumkin — fonda yangilanadi
  useAutoRefresh(() => void load({ silent: true }));

  return { data, error, reload: load };
}

/* ---------------- Raund ---------------- */

/** "Boshlash": server bitta jon sarflaydi va raundni ochadi. Xato bo'lsa — `ApiClientError` (xabari o'zbekcha). */
export async function startRound(game: GameCode): Promise<GameStartResponse> {
  const round = await api<GameStartResponse>(`/games/${game}/start`, { method: 'POST', body: {} });
  patchGamesState({ livesLeft: round.livesLeft, dailyLives: round.dailyLives });
  return round;
}

/** Xotiradagi oxirgi holat (so'rovsiz) — natija ekrani javob kelguncha shu raqamlarni ko'rsatadi. */
export const peekGamesState = (): GamesState | null => cached?.data ?? null;

/**
 * Ochilgan (o'ynalayotgan yoki tugagan) raundlar. Bitta raund ekranda bir marta o'ynaladi: "orqaga/oldinga"
 * bosilganda yoki sahifa yangilanganda o'sha raund qaytadan boshlanmaydi — o'yinlar ro'yxati ochiladi.
 */
const USED_KEY = 'distro.games.used';
const usedRounds = new Set<string>(readUsed());
function readUsed(): string[] {
  try {
    const list: unknown = JSON.parse(sessionStorage.getItem(USED_KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
/** Raund raqami + boshlangan vaqti: sinov bazasi tozalanib, raqamlar qaytadan 1 dan boshlansa ham adashmaydi. */
const roundKey = (round: GameStartResponse) => `${round.attemptId}:${round.startedAt}`;
export const isRoundUsed = (round: GameStartResponse) => usedRounds.has(roundKey(round));
export function markRoundUsed(round: GameStartResponse) {
  usedRounds.add(roundKey(round));
  try {
    sessionStorage.setItem(USED_KEY, JSON.stringify([...usedRounds].slice(-50)));
  } catch {
    /* sessionStorage yopiq bo'lsa — faqat xotirada */
  }
}

export interface RoundOutcome {
  score: number;
  pickedCoins: number;
  /** Coin daraxti: necha marta kesildi — coinni server shundan o'zi hisoblaydi */
  chops?: number;
}

/** Tarmoq yoki server vaqtincha ishlamasa qayta urinish oralig'i (wiki: 1 s, 2,5 s, 5 s). */
const FINISH_RETRY_MS = [1000, 2500, 5000];
const finishing = new Map<number, Promise<GameFinishResponse>>();

/**
 * Raund natijasini yuboradi. Aloqa uzilsa o'zi 3 marta qayta urinadi; bo'lmasa xato qaytaradi (ekranda
 * "Qayta yuborish" chiqadi). Takror yuborish xavfsiz: server coinni bir marta yozadi.
 * Bitta raund uchun bir vaqtda bitta so'rov ketadi (ekran qayta chizilsa ham).
 */
export function finishRound(round: GameStartResponse, outcome: RoundOutcome): Promise<GameFinishResponse> {
  const running = finishing.get(round.attemptId);
  if (running) return running;
  const job = (async () => {
    for (let attempt = 0; ; attempt++) {
      try {
        const res = await api<GameFinishResponse>(`/games/${round.game}/finish`, {
          method: 'POST',
          body: { attemptId: round.attemptId, score: outcome.score, pickedCoins: outcome.pickedCoins, chops: outcome.chops },
        });
        patchGamesState({
          livesLeft: res.livesLeft,
          dailyLives: res.dailyLives,
          coinsToday: res.coinsToday,
          dailyCoinLimit: res.dailyCoinLimit,
          coinsLeftToday: Math.max(0, res.dailyCoinLimit - res.coinsToday),
          balance: res.balance,
          resetsAt: res.resetsAt,
        });
        // O'yinda ishlangan coin bosh sahifa, Profil va Coinlarimda ham darhol ko'rinadi
        if (cached) useCoins.getState().setBalance(cached.storeId, res.balance);
        return res;
      } catch (e) {
        const err = e as ApiClientError;
        const temporary = err.code === 'network' || err.status >= 500;
        const wait = FINISH_RETRY_MS[attempt];
        if (!temporary || wait === undefined) throw err;
        await new Promise((r) => setTimeout(r, wait));
      }
    }
  })();
  finishing.set(round.attemptId, job);
  void job.catch(() => {}).finally(() => finishing.delete(round.attemptId));
  return job;
}

/* ---------------- Jonlar kartasi ---------------- */

/** Yangi jonlargacha qolgan vaqt: "5 soat 12 daq." */
function untilText(resetsAt: string, now: number): string {
  const mins = Math.max(1, Math.ceil((new Date(resetsAt).getTime() - now) / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} soat ${m} daq.` : `${m} daq.`;
}

/**
 * Jonlar kartasi (Figma 3316:60901): har jonga bitta yurakcha — qolganlari to'q sariq, sarflanganlari kulrang.
 * O'yinlar sahifasida (oq karta) va natija ekranida (yashil fonda, yarim shaffof) bir xil ishlatiladi.
 * Yurakchalar soni serverdan keladi; 13 tadan ko'p bo'lsa qator chizilmaydi, faqat matn qoladi.
 * Maketdagi yurakchalar ostidagi chiziq qo'yilmagan (wiki: ataylab olib tashlangan — yurakchalarni takrorlaydi).
 */
export function LivesCard({
  dailyLives,
  livesLeft,
  resetsAt,
  tone = 'light',
  onReset,
}: {
  dailyLives: number;
  livesLeft: number;
  resetsAt: string;
  tone?: 'light' | 'green';
  /** Yarim tun o'tdi — holatni qayta so'rash */
  onReset?: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const empty = livesLeft <= 0;
  useEffect(() => {
    if (!empty) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= new Date(resetsAt).getTime()) onReset?.();
    }, 20_000);
    return () => clearInterval(timer);
  }, [empty, resetsAt, onReset]);

  const green = tone === 'green';
  return (
    <div className={`flex w-full flex-col gap-[13px] rounded-[20px] px-2 py-3 ${green ? 'bg-white/[0.24]' : 'bg-card'}`}>
      {dailyLives > 0 && dailyLives <= 13 && (
        <div className="flex items-start justify-center gap-1" aria-hidden>
          {Array.from({ length: dailyLives }, (_, i) => (
            <span
              key={i}
              className={`flex aspect-square w-[22px] min-w-0 shrink items-center justify-center rounded-full border-[0.85px] border-white/10 ${
                i < livesLeft ? 'bg-[#f75908]' : 'bg-[#989898]'
              }`}
            >
              <img src={heart} alt="" className="size-[61.5%]" draggable={false} />
            </span>
          ))}
        </div>
      )}
      <p className={`text-[12px] leading-[1.3] font-medium ${green ? 'text-white' : 'text-ink-2'}`}>
        {empty ? `Bugungi jonlar tugadi · Yangi jonlargacha ${untilText(resetsAt, now)}` : `Jonlar: ${livesLeft}/${dailyLives} qoldi`}
      </p>
    </div>
  );
}
