import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import type { GameProduct, GameStartResponse } from '@distro/shared';
import bombSprite from '../../../assets/games/bomb.png';
import coinGold from '../../../assets/ui/coin-gold.png';
import type { RoundOutcome } from '../games';
import './play.css';

/*
 * O'yinlar uchun umumiy qism: tasodifiy sonlar, rasmlarni oldindan yuklash, chizish yordamchilari, yuqori panel.
 * O'yinlar faqat ochko sanaydi; coinni server hisoblaydi (1 ochko = 1 coin, kunlik limit bilan).
 * Coin daraxtida ilova faqat kesishlar sonini yuboradi (TreeGame.tsx).
 */

export interface GameProps {
  round: GameStartResponse;
  onFinish: (outcome: RoundOutcome) => void;
}

/** Bombaga tegilganda / tutilganda ayriladigan ochko (0 dan pastga tushmaydi). */
export const BOMB_PENALTY = 20;

/** Urug'dan chiqadigan tasodifiy sonlar (mulberry32): bir xil urug' — bir xil raund. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * clamp(t, 0, 1);

/** Mahsulot rasmlari va tanga rasmi — o'yin boshlanishidan oldin yuklab qo'yiladi (yuklanmagani chizilmaydi). */
export function useGameImages(products: GameProduct[]) {
  const images = useRef(new Map<number | 'coin', HTMLImageElement>());
  useEffect(() => {
    const load = (key: number | 'coin', src: string) => {
      const img = new Image();
      img.onload = () => images.current.set(key, img);
      img.src = src;
    };
    load('coin', coinGold);
    for (const p of products) if (p.imageUrl) load(p.id, p.imageUrl);
  }, [products]);
  return images;
}

/** O'yin rasmlari (bomba, savat va h.k.) bir marta yuklanadi; yuklanib bo'lmagani chizilmaydi. */
const sprites = new Map<string, HTMLImageElement>();
export function sprite(src: string): HTMLImageElement | null {
  let img = sprites.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    sprites.set(src, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** Fon rasmi sahnani to'liq yopadigan qilib joylanadi (CSS `cover` kabi), lekin o'lchami ma'lum bo'ladi —
 *  ustidagi narsalar (teshiklar, panel) rasmga nisbatan foizda qo'yiladi. */
export interface StageFit {
  /** Sahna o'lchami */
  w: number;
  h: number;
  /** Fon rasmining sahnadagi joyi */
  left: number;
  top: number;
  imgW: number;
  imgH: number;
}

/**
 * @param roi rasmning albatta ko'rinib turishi kerak bo'lgan qismi (balandlikka nisbatan 0..1): sahna past bo'lsa
 *            rasm yuqoriga suriladi, baribir sig'masa — kichraytiriladi (yonlarida sahna foni qoladi).
 */
export function useStageFit(ref: RefObject<HTMLElement | null>, imgW: number, imgH: number, roi?: { top: number; bottom: number }): StageFit | null {
  const [fit, setFit] = useState<StageFit | null>(null);
  const roiTop = roi?.top ?? 0;
  const roiBottom = roi?.bottom ?? 0;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (w <= 0 || h <= 0) return;
      let scale = Math.max(w / imgW, h / imgH);
      let top = 0;
      if (roiBottom > roiTop) {
        const span = (roiBottom - roiTop) * imgH;
        if (span * scale > h) scale = h / span;
        // kerakli qismning pasti sahnadan chiqib ketmasin
        top = Math.min(0, h - roiBottom * imgH * scale);
        // tepasi ham ko'rinsin
        top = Math.min(0, Math.max(top, -roiTop * imgH * scale));
      }
      const next = { w, h, left: (w - imgW * scale) / 2, top, imgW: imgW * scale, imgH: imgH * scale };
      setFit((prev) => (prev && prev.w === next.w && prev.h === next.h ? prev : next));
    };
    measure();
    window.addEventListener('resize', measure);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => {
      window.removeEventListener('resize', measure);
      ro?.disconnect();
    };
  }, [ref, imgW, imgH, roiTop, roiBottom]);
  return fit;
}

/** Canvas'ni ekran zichligiga moslaydi; o'lchamni CSS piksellarda qaytaradi. */
export function fitCanvas(canvas: HTMLCanvasElement): { w: number; h: number; ctx: CanvasRenderingContext2D } {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: rect.width, h: rect.height, ctx };
}

/** `ctx.roundRect` eski Telegram brauzerlarida yo'q — shuning uchun qo'lda chiziladi. */
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Mahsulot: fonsiz, o'z rasmi (PM rasmlaridagidek). `size` — rasm balandligi; mahsulot rasmlari kvadrat va
 * shaffof fonda, butilka o'rtada turadi. Aksiyadagisi — sariq yog'du va yulduzcha bilan.
 */
export function drawProduct(
  ctx: CanvasRenderingContext2D,
  images: Map<number | 'coin', HTMLImageElement>,
  p: GameProduct,
  cx: number,
  cy: number,
  size: number,
) {
  const img = images.get(p.id);
  if (img) {
    const k = size / Math.max(img.width, img.height);
    const w = img.width * k;
    const h = img.height * k;
    ctx.save();
    ctx.shadowColor = p.promo ? 'rgba(255,184,0,0.95)' : 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = p.promo ? 10 : 5;
    ctx.shadowOffsetY = p.promo ? 0 : 2;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
  } else {
    // rasm yuklanmagan: mahsulot rangidagi "butilka"
    roundRect(ctx, cx - size * 0.14, cy - size * 0.42, size * 0.28, size * 0.84, size * 0.08);
    ctx.fillStyle = p.accentColor ?? '#16a34a';
    ctx.fill();
  }
  if (p.promo) drawStar(ctx, cx + size * 0.2, cy - size * 0.36, size * 0.15);
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fillStyle = '#ffb800';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
}

export function drawCoin(ctx: CanvasRenderingContext2D, images: Map<number | 'coin', HTMLImageElement>, cx: number, cy: number, size: number) {
  const img = images.get('coin');
  if (img) {
    // coin-gold.png da tanga rasmning o'rtasida, atrofida bo'sh joy bor — biroz kattaroq chiziladi
    const s = size * 1.27;
    ctx.drawImage(img, cx - s / 2, cy - s / 2, s, s);
    return;
  }
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffc93c';
  ctx.fill();
}

/** Bomba: qora, tilla yulduzli (PM rasmidan). Rasm yuklanmagan bo'lsa — oddiy chizma. */
export function drawBomb(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number) {
  const img = sprite(bombSprite);
  if (img) {
    const w = size * 0.92;
    const h = (w * img.height) / img.width;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
    ctx.restore();
    return;
  }
  const r = size * 0.38;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + size * 0.06, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1f1f24';
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fill();
  ctx.restore();
  // yaltiroq dog'
  ctx.beginPath();
  ctx.arc(cx - r * 0.35, cy - r * 0.2, r * 0.22, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fill();
  // pilik va uchqun
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.3, cy - r * 0.75);
  ctx.quadraticCurveTo(cx + r * 0.7, cy - r * 1.5, cx + r * 1.05, cy - r * 1.15);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8e8e94';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + r * 1.05, cy - r * 1.15, size * 0.09, 0, Math.PI * 2);
  ctx.fillStyle = '#ff3535';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx + r * 1.05, cy - r * 1.15, size * 0.045, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd23c';
  ctx.fill();
}

/** Ekranda ko'tarilib yo'qoladigan "+10" yozuvi. */
export interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  born: number;
}

export function drawFloatTexts(ctx: CanvasRenderingContext2D, list: FloatText[], now: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const f = list[i]!;
    const age = (now - f.born) / 700;
    if (age >= 1) {
      list.splice(i, 1);
      continue;
    }
    ctx.globalAlpha = 1 - age;
    ctx.font = '700 18px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeText(f.text, f.x, f.y - age * 36);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y - age * 36);
    ctx.globalAlpha = 1;
  }
}

/**
 * Yuqori panel (PM rasmlaridagidek): oq karta, chapda "Coin" (yig'ilgan ochko — 1 ochko = 1 coin),
 * o'ngda vaqt yoki boshqa ko'rsatkich. `danger` — vaqt oz qolganda qiymat qizil bo'ladi.
 */
export function Hud({
  coin,
  label = 'Vaqt',
  value,
  danger = false,
  className = '',
  style,
}: {
  coin: number;
  label?: string;
  value: ReactNode;
  danger?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={`pointer-events-none flex items-center justify-between rounded-[16px] bg-white/[0.96] px-4 py-1.5 shadow-[0_2px_10px_rgba(15,23,42,0.14)] ${className}`}
      style={style}
    >
      <div className="flex flex-col items-start">
        <span className="text-[11px] leading-[1.2] font-semibold text-[#5b6b85]">Coin</span>
        <span className="text-[22px] leading-[1.1] font-bold text-[#0f172a] tabular-nums">{coin}</span>
      </div>
      <div className="flex flex-col items-end">
        <span className="text-[11px] leading-[1.2] font-semibold text-[#5b6b85]">{label}</span>
        <span className={`text-[22px] leading-[1.1] font-bold tabular-nums ${danger ? 'text-[#f04a23]' : 'text-[#0f172a]'}`}>{value}</span>
      </div>
    </div>
  );
}

/** Vaqt shu soniyadan kam qolganda qizil ko'rsatiladi (30 soniyali raundda — 10, 20 soniyalida — 7). */
export const dangerSeconds = (roundSeconds: number) => Math.max(5, Math.round(roundSeconds / 3));
