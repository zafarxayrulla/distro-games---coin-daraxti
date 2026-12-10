import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { formatAmount, type GameCode, type GameInfo, type MeResponse } from '@distro/shared';
import coinBox from '../../assets/games/coin-box.png';
import coinGold from '../../assets/ui/coin-gold.png';
import iconBack from '../../assets/ui/bonus-back-white.svg';
import { Spinner } from '../../components/ui';
import { toast } from '../../components/Toast';
import type { ApiClientError } from '../../lib/api';
import { haptic, showBackButton } from '../../lib/telegram';
import { PillButton } from '../cart/parts';
import { GAME_META, GAME_ORDER, GameLogo, LivesCard, startRound, useGamesState } from './games';

/**
 * "MINI O'YINLAR" SAHIFASI (Figma 3316:60711). Bosh sahifadagi "O'yinlar" kartasi bosilganda ochiladi.
 *
 * Yashil sarlavha ("Bugun ishlab olindi: X/6 000 coin"), jonlar kartasi va o'yin kartalari ("Boshlash").
 * "Boshlash" bosilganda server bitta jon sarflaydi va o'yin darhol boshlanadi. Hamma raqam serverdan
 * (`GET /games`): jonlar soni, kunlik limit, bugungi coin. Maketdagi "Arzonini top" qo'shilmagan (wiki:
 * o'yin olib tashlangan) — to'rtta o'yin: Coin daraxti, Savatni to'ldir, Chaqqon ilon, Urib yut.
 */
export function GamesScreen({ me }: { me: MeResponse }) {
  const navigate = useNavigate();
  const { data, error, reload } = useGamesState(me.activeStoreId);
  const [starting, setStarting] = useState<GameCode | null>(null);

  const back = useCallback(() => navigate('/'), [navigate]);
  useEffect(() => showBackButton(back), [back]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  async function play(game: GameCode) {
    if (starting) return;
    haptic('light');
    setStarting(game);
    try {
      const round = await startRound(game);
      navigate(`/games/${game}`, { state: { round } });
    } catch (e) {
      const err = e as ApiClientError;
      haptic('error');
      toast(err.message, 'error');
      // Jonlar tugagan / o'yin o'chirilgan bo'lishi mumkin — holatni qayta so'raymiz
      void reload({ silent: true });
      setStarting(null);
    }
  }

  const noLives = !!data && data.livesLeft <= 0;
  const limitFull = !!data && data.coinsLeftToday <= 0;
  const playable = data?.enabled ? data.games.filter((g) => g.enabled) : [];
  const byCode = new Map<GameCode, GameInfo>(data?.games.map((g) => [g.game, g]));

  return (
    <div className="min-h-tg bg-page">
      <header className="relative h-[203px] overflow-hidden rounded-b-[24px] bg-[linear-gradient(to_bottom,#16a34a,#50ad14)]">
        <div className="relative z-10 flex h-[68px] items-center justify-between px-4 py-2">
          <button
            type="button"
            onClick={back}
            aria-label="Orqaga"
            className="flex size-9 items-center justify-center rounded-full bg-[rgba(242,244,245,0.1)] active:opacity-70"
          >
            <img src={iconBack} alt="" width={24} height={24} />
          </button>
          <h1 className="text-[16px] leading-[1.3] font-semibold whitespace-nowrap text-white">Mini o‘yinlar</h1>
          <span className="size-9" />
        </div>

        <div className="pointer-events-none absolute top-[26px] left-[calc(100%-198px)] h-[162px] w-[204px] overflow-hidden">
          <img src={coinBox} alt="" draggable={false} className="absolute top-0 left-0 h-[152.29%] w-[120.12%] max-w-none" />
        </div>

        {/* Limit to'lganda ostiga yorliq qo'shiladi — blok oq varaq ostida qolmasligi uchun biroz yuqoriroq turadi */}
        <div className={`absolute left-4 flex flex-col items-start gap-0.5 text-white ${limitFull ? 'top-[74px]' : 'top-[84px]'}`}>
          <p className="text-[12px] leading-[1.3]">Bugun ishlab olindi</p>
          {data ? (
            <p className="text-[24px] leading-[1.3] font-bold whitespace-nowrap">
              {formatAmount(data.coinsToday)}/{formatAmount(data.dailyCoinLimit)} coin
            </p>
          ) : (
            <span className="mt-1 block h-6 w-[150px] animate-pulse rounded-full bg-white/25" />
          )}
          {limitFull && (
            <span className="mt-1 rounded-full bg-white/[0.24] px-2 py-0.5 text-[11px] leading-[1.3] font-semibold">Bugungi limit to‘ldi</span>
          )}
        </div>
      </header>

      <main className="relative z-10 -mt-[47px] flex flex-col gap-[13px] rounded-t-[20px] bg-page p-3 pb-[max(24px,env(safe-area-inset-bottom))]">
        {!data && !error && (
          <>
            <div className="h-[72px] animate-pulse rounded-[20px] bg-card" />
            <div className="grid grid-cols-2 gap-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[163px] animate-pulse rounded-[20px] bg-card" />
              ))}
            </div>
          </>
        )}

        {!data && error && (
          <div className="flex flex-col items-center gap-3 rounded-[20px] bg-card px-4 py-8 text-center">
            <p className="text-[16px] leading-[1.3] font-semibold text-ink">Ma’lumotlarni yuklab bo‘lmadi</p>
            <p className="max-w-[265px] text-[12px] leading-[1.3] text-ink-2">{error.message}</p>
            <PillButton className="px-6" onClick={() => void reload()}>
              Qayta urinish
            </PillButton>
          </div>
        )}

        {data && (
          <>
            <LivesCard dailyLives={data.dailyLives} livesLeft={data.livesLeft} resetsAt={data.resetsAt} onReset={() => void reload({ silent: true })} />

            {playable.length === 0 ? (
              <div className="flex flex-col items-center gap-1 rounded-[20px] bg-card px-4 py-10 text-center">
                <p className="text-[16px] leading-[1.3] font-semibold text-ink">O‘yinlar hozircha yo‘q</p>
                <p className="max-w-[265px] text-[12px] leading-[1.3] text-ink-2">O‘yinlar chiqishi bilan shu yerda ko‘rinadi</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {GAME_ORDER.map((code) => {
                  const soon = !byCode.get(code)?.enabled;
                  return (
                    <GameCard
                      key={code}
                      code={code}
                      soon={soon}
                      noLives={noLives}
                      limitFull={limitFull}
                      busy={starting === code}
                      disabled={soon || noLives || starting !== null}
                      onPlay={() => void play(code)}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/**
 * O'yin kartasi (Figma 3316:60764): belgi, nom, qisqa matn, "Boshlash".
 * Coin daraxti kartasi ajralib turadi (artefaktdagi chizma): sariq hoshiya va belgi burchagida tanga.
 */
function GameCard({
  code,
  soon,
  noLives,
  limitFull,
  busy,
  disabled,
  onPlay,
}: {
  code: GameCode;
  soon: boolean;
  noLives: boolean;
  limitFull: boolean;
  busy: boolean;
  disabled: boolean;
  onPlay: () => void;
}) {
  const meta = GAME_META[code];
  const text = soon ? 'Tez kunda' : noLives ? 'Bugungi jonlar tugadi' : limitFull ? 'Bugun coin berilmaydi' : meta.text;
  const featured = code === 'tree' && !soon;
  return (
    <div className={`flex min-w-0 flex-col justify-between gap-2 rounded-[20px] bg-card p-2 ${featured ? 'shadow-[0_0_0_2px_#ffd54a]' : ''}`}>
      <div className="flex flex-col gap-2">
        <span className="relative block size-16">
          <span className="relative block size-16 overflow-hidden rounded-[14px]">
            <span className={soon ? 'opacity-60 grayscale' : ''}>
              <GameLogo icon={meta.icon} size={64} />
            </span>
            {soon && (
              <span className="absolute top-[7px] right-[-22px] flex w-[80px] rotate-[31.4deg] items-center justify-center bg-danger py-0.5">
                <span className="text-[7px] leading-[1.3] font-medium whitespace-nowrap text-white">Tez kunda</span>
              </span>
            )}
          </span>
          {featured && (
            <img
              src={coinGold}
              alt=""
              draggable={false}
              className="absolute -right-[9px] -bottom-[8px] size-[30px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
            />
          )}
        </span>
        <div className="flex flex-col gap-0.5">
          <p className="truncate text-[14px] leading-4 font-semibold text-ink">{meta.title}</p>
          <p className="line-clamp-2 text-[12px] leading-[1.3] text-ink-2">{text}</p>
        </div>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={onPlay}
        className="flex h-8 w-full items-center justify-center rounded-full bg-primary px-2 py-1 text-[12px] leading-[1.3] font-semibold text-white active:bg-primary-dark disabled:bg-[#d6d6d6] disabled:text-white"
      >
        {busy ? <Spinner className="size-4" /> : 'Boshlash'}
      </button>
    </div>
  );
}
