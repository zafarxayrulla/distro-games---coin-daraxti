import { useCallback, useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import type { GameStartResponse } from '@distro/shared';
import { haptic, showBackButton } from '../../lib/telegram';
import { GameResult } from './GameResult';
import { GAME_META, GameLogo, isRoundUsed, markRoundUsed, type RoundOutcome } from './games';
import { CatchGame } from './play/CatchGame';
import { SnakeGame } from './play/SnakeGame';
import { TreeGame, preloadTreeAssets } from './play/TreeGame';
import { WhackGame } from './play/WhackGame';

/** Kirish ekrani kamida shuncha turadi (wiki: 1,4 soniya) — o'yinchi qoidani o'qib ulgurishi uchun. */
const SPLASH_MS = 1400;

/**
 * O'YIN EKRANI (`/games/:game`): kirish → o'yin → natija.
 *
 * Raundni o'yinlar sahifasidagi "Boshlash" (yoki natijadagi "Qayta o'yinni boshlash") ochadi va shu yerga
 * uzatadi — jon o'sha bosishda sarflanadi. Bu manzil raundsiz ochilsa (havola, sahifani yangilash, "orqaga")
 * yoki raund allaqachon o'ynalgan bo'lsa — o'yinlar ro'yxatiga qaytariladi, jon qayta sarflanmaydi.
 */
export function GamePlayScreen() {
  const { game } = useParams();
  const location = useLocation();
  const round = (location.state as { round?: GameStartResponse } | null)?.round;
  if (!round || round.game !== game || !(round.game in GAME_META)) return <Navigate to="/games" replace />;
  // key: "Qayta o'yinni boshlash" yangi raund beradi — ekran boshidan ochiladi
  return <Round key={round.attemptId} round={round} />;
}

function Round({ round }: { round: GameStartResponse }) {
  const navigate = useNavigate();
  // Raund oldin ochilganmi — faqat birinchi chizishda tekshiriladi (keyin o'zimiz belgilaymiz)
  const [stale] = useState(() => isRoundUsed(round));
  const [phase, setPhase] = useState<'splash' | 'play' | 'result'>('splash');
  const [outcome, setOutcome] = useState<RoundOutcome | null>(null);
  const meta = GAME_META[round.game];

  useEffect(() => {
    if (!stale) markRoundUsed(round);
  }, [stale, round]);

  // Kirish ekrani turgan paytda o'yin rasmlari yuklab olinadi
  useEffect(() => {
    if (!stale && round.game === 'tree') preloadTreeAssets();
  }, [stale, round.game]);

  useEffect(() => {
    if (stale || phase !== 'splash') return;
    const t = setTimeout(() => setPhase('play'), SPLASH_MS);
    return () => clearTimeout(t);
  }, [stale, phase]);

  // O'yindan chiqish — ro'yxatga; o'yin o'rtasida chiqilsa raund yutqazilgan bo'ladi (jon qaytmaydi)
  const leave = useCallback(() => navigate('/games', { replace: true }), [navigate]);
  useEffect(() => showBackButton(leave), [leave]);

  const onFinish = useCallback((result: RoundOutcome) => {
    haptic('success');
    setOutcome(result);
    setPhase('result');
  }, []);

  if (stale) return <Navigate to="/games" replace />;
  if (phase === 'result' && outcome) return <GameResult round={round} outcome={outcome} />;

  const Game = round.game === 'tree' ? TreeGame : round.game === 'catch' ? CatchGame : round.game === 'snake' ? SnakeGame : WhackGame;
  return (
    <div className="theme-light fixed inset-0 z-40 flex flex-col overflow-hidden bg-[linear-gradient(to_bottom,#16a34a_9.6%,#65dd17)] select-none">
      <div className="flex h-12 shrink-0 items-center justify-between px-4 pt-2">
        <button
          type="button"
          onClick={leave}
          aria-label="O‘yindan chiqish"
          className="flex size-7 items-center justify-center rounded-full bg-white/[0.16] text-white active:opacity-70"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <p className="text-[14px] leading-[1.3] font-semibold text-white">{meta.title}</p>
        <span className="size-7" />
      </div>

      {phase === 'splash' ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 pb-16 text-center text-white">
          <span className="game-splash-logo">
            <GameLogo icon={meta.icon} size={112} />
          </span>
          <p className="text-[28px] leading-[1.15] font-bold">{meta.splash}</p>
          <p className="max-w-[260px] text-[14px] leading-[1.4] text-white/90">{meta.hint}</p>
        </div>
      ) : (
        <Game round={round} onFinish={onFinish} />
      )}
    </div>
  );
}
