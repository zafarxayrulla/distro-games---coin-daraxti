#!/usr/bin/env python3
"""
Coin daraxti o'tinchisi: oq fonli JPEG kadrlardan shaffof fonli sprite'lar yasaydi.

    python3 scripts/tree-jack-sprites.py [rasmlar papkasi] [natija papkasi]

Odatda: rasmlar — repo ildizidagi `assets/` (PM qo'ygan asl fayllar, git'da yo'q),
natija — `apps/tma/src/assets/games/tree-jack-{idle,chop,hit,boost}.png`.
Kerak: numpy va macOS'dagi `sips` (JPEG'ni o'qish uchun). Boshqa kutubxona kerak emas.

Nima qiladi:
  1. Oq fonni chetdan boshlab "to'kadi" — personajning to'q chizig'iga yetganda to'xtaydi, shuning uchun
     ichkaridagi oq joylar (ko'z, tish, boltaning yaltirog'i) joyida qoladi. Qo'l va tana orasida qolib
     ketgan katta oq bo'shliqlar ham fon deb olinadi.
  2. Chetlarni silliqlaydi (oq hoshiya qolmaydi), sariq yog'duni (bolta izi, yaltirash) yarim shaffof qiladi.
  3. Hamma kadrni bitta umumiy ramkaga qirqadi (oyoqlar bir joyda — kadr almashganda personaj sakramaydi),
     4 marta kichraytiradi va 256 rangli PNG qilib saqlaydi (har biri ~40 KB).

Rasm almashsa: FRAMES dagi fayl nomini o'zgartiring va skriptni qayta yurgizing. Ramka o'lchami o'zgarsa
(skript oxirida chiqaradi) — `TreeGame.tsx` dagi JACK ni shunga moslang.
"""
import os, struct, subprocess, sys, tempfile, zlib
import numpy as np

FRAMES = {
    'idle': 'Gemini_Generated_Image_j5cz5uj5cz5uj5cz.jpeg',
    'chop': 'Gemini_Generated_Image_d3647md3647md364.jpeg',
    'hit': 'Gemini_Generated_Image_x5suc9x5suc9x5su.jpeg',
    'boost': 'Gemini_Generated_Image_hu6y66hu6y66hu6y.jpeg',
}
SCALE = 4          # necha marta kichraytiriladi
LIGHT = 170        # shundan yorug' piksel fon bo'lishi mumkin (yorug'lik, 0–255)
POCKET = 1200      # ichkarida qolgan oq "cho'ntak" shundan katta bo'lsa — fon (piksel)


def load(path):
    with tempfile.TemporaryDirectory() as tmp:
        bmp = os.path.join(tmp, 'f.bmp')
        subprocess.run(['sips', '-s', 'format', 'bmp', path, '--out', bmp], check=True, capture_output=True)
        d = open(bmp, 'rb').read()
    off = struct.unpack('<I', d[10:14])[0]
    w, h, _, bpp = struct.unpack('<iiHH', d[18:30])
    n = bpp // 8
    row = (w * n + 3) & ~3
    a = np.frombuffer(d, np.uint8, count=row * abs(h), offset=off).reshape(abs(h), row)[:, : w * n].reshape(abs(h), w, n)
    if h > 0:
        a = a[::-1]
    return a[:, :, 2::-1].astype(np.float32)


def lum(a):
    return a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114


def dil(m, n=1):
    for _ in range(n):
        p = np.pad(m, 1)
        m = p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    return m


def flood(passable, seeds):
    """Urug'lardan boshlab o'tish mumkin bo'lgan piksellar bo'ylab tarqaladi (qator va ustun bo'ylab sakrab)."""
    reached = seeds & passable
    h, w = passable.shape
    ids = []
    for ax in (1, 0):
        run = np.cumsum(~passable, axis=ax, dtype=np.int64)
        line = (np.arange(h)[:, None] if ax == 1 else np.arange(w)[None, :]) * (max(h, w) + 1)
        ids.append(run + line)
    size = (max(h, w) + 1) ** 2
    while True:
        before = reached.sum()
        for i in ids:
            hit = np.bincount(i[reached], minlength=size) > 0
            reached = passable & hit[i]
        if reached.sum() == before:
            return reached


def minf(a, r):
    """Atrofdagi (2r+1 kvadrat) eng kichik qiymat."""
    for ax in (0, 1):
        p = np.pad(a, [(r, r) if k == ax else (0, 0) for k in (0, 1)], mode='edge')
        a = np.min(np.stack([np.take(p, np.arange(s, s + a.shape[ax]), axis=ax) for s in range(2 * r + 1)]), axis=0)
    return a


def components(mask):
    out, left = [], mask.copy()
    while left.any():
        y, x = np.argwhere(left)[0]
        seed = np.zeros_like(mask)
        seed[y, x] = True
        c = flood(left, seed)
        out.append(c)
        left &= ~c
    return out


def matte(rgb, name=''):
    """Oq fonni shaffof qiladi: (rgb, alfa 0–1). Ichkaridagi oq joylar (ko'z, tish, yaltiroq) saqlanadi."""
    h, w, _ = rgb.shape
    L = lum(rgb)
    light = L >= LIGHT
    edge = np.zeros((h, w), bool)
    edge[0], edge[-1], edge[:, 0], edge[:, -1] = True, True, True, True
    # tor tirqishdan ichkariga sizib kirmasligi uchun avval toraytirilgan niqob bo'ylab, keyin 2 px qaytariladi
    core = ~dil(~light, 2)
    bg = dil(flood(core, edge), 3) & light
    # ichkarida qolgan katta oq "cho'ntaklar" (qo'l va tana orasi kabi) ham fon
    white = (rgb.min(axis=2) >= 244) & ~bg
    for c in components(~dil(~white, 1)):
        if c.sum() >= POCKET:
            c = dil(c, 4) & light & ~bg
            ys, xs = np.where(c)
            print(f'  {name}: cho\'ntak {int(c.sum())} px, x {xs.min()}–{xs.max()}, y {ys.min()}–{ys.max()}')
            bg |= c
    # fon ichida: oqdan qanchalik farq qilsa, shuncha ko'rinadi (yog'du, uchqun, chiziq cheti)
    raw = (255 - rgb).max(axis=2) / 255
    # sariq yog'du (bolta izi, yaltirash) to'q fonda ham yorug' ko'rinsin: rangli joy kuchliroq qoplaydi,
    # kulrang chet (to'q chiziqning oq bilan aralashmasi) esa o'zgarmaydi
    mx, mn = rgb.max(axis=2), rgb.min(axis=2)
    chroma = (mx - mn) / np.maximum(255 - mn, 1)
    warm = (rgb[..., 0] >= rgb[..., 1] - 4) & (rgb[..., 1] > rgb[..., 2])
    gain = 1 + 1.8 * np.clip((chroma - 0.45) / 0.3, 0, 1) * warm
    cover = np.clip(raw * gain, 1e-3, 1)
    a_bg = np.clip((cover - 0.035) / 0.9, 0, 1)
    c_bg = np.clip(255 - (255 - rgb) / cover[..., None], 0, 255)
    # personaj cheti: to'q chiziq oq bilan aralashgan piksellar
    band = dil(bg, 3) & ~bg
    dark = minf(L, 4)
    a_fg = np.where(band & (dark < 120), np.clip((255 - L) / np.maximum(255 - dark, 1), 0, 1), 1.0)
    c_fg = np.clip(255 - (255 - rgb) / np.maximum(a_fg, 0.05)[..., None], 0, 255)
    alpha = np.where(bg, a_bg, a_fg).astype(np.float32)
    color = np.where(bg[..., None], c_bg, np.where(band[..., None], c_fg, rgb)).astype(np.float32)
    return color, alpha


def shrink(color, alpha, k):
    h, w = alpha.shape
    h, w = h - h % k, w - w % k
    pm = (color[:h, :w] * alpha[:h, :w, None]).reshape(h // k, k, w // k, k, 3).mean(axis=(1, 3))
    a = alpha[:h, :w].reshape(h // k, k, w // k, k).mean(axis=(1, 3))
    return pm, a


def save_png8(path, rgba, colors=256):
    """256 rangli (palitrali) PNG: fayl 2–3 marta yengil. Ranglar "median cut" bilan tanlanadi."""
    h, w, _ = rgba.shape
    px = rgba.reshape(-1, 4).astype(np.float32)
    a = px[:, 3:4] / 255
    pm = np.concatenate([px[:, :3] * a, px[:, 3:4]], axis=1)   # shaffoflikka ko'paytirilgan: chet piksellar to'g'ri guruhlanadi
    solid = np.where(px[:, 3] > 0)[0]
    boxes = [solid]
    while len(boxes) < colors - 1:
        spans = [(np.ptp(pm[b], axis=0).max() * np.sqrt(len(b)) if len(b) > 1 else 0) for b in boxes]
        i = int(np.argmax(spans))
        if spans[i] == 0:
            break
        b = boxes.pop(i)
        ch = int(np.argmax(np.ptp(pm[b], axis=0)))
        order = b[np.argsort(pm[b, ch], kind='stable')]
        v = pm[order, ch]
        cut = int(np.searchsorted(v, (v[0] + v[-1]) / 2))      # oraliq o'rtasidan: kam uchraydigan ranglar ham saqlanadi
        cut = min(max(cut, 1), len(order) - 1)
        boxes += [order[:cut], order[cut:]]
    index = np.zeros(h * w, np.uint8)
    plte, trns = [0, 0, 0], [0]
    for k, b in enumerate(boxes, start=1):
        m = pm[b].mean(axis=0)
        al = max(m[3], 1)
        plte += [int(round(min(255, m[c] * 255 / al))) for c in range(3)]
        trns.append(int(round(m[3])))
        index[b] = k
    raw = np.concatenate([np.zeros((h, 1), np.uint8), index.reshape(h, w)], axis=1).tobytes()
    chunk = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    open(path, 'wb').write(b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0))
                           + chunk(b'PLTE', bytes(plte)) + chunk(b'tRNS', bytes(trns))
                           + chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b''))


def main(src, out):
    frames = {}
    for name, file in FRAMES.items():
        print(name, file)
        color, alpha = matte(load(os.path.join(src, file)), name)
        frames[name] = shrink(color, alpha, SCALE)
    # hamma kadr bitta umumiy ramkaga qirqiladi — oyoqlar bir joyda turadi, kadr almashganda sakramaydi
    any_a = np.max([a for _, a in frames.values()], axis=0) > 0.02
    ys, xs = np.where(any_a)
    y0, y1, x0, x1 = ys.min() - 2, ys.max() + 3, xs.min() - 2, xs.max() + 3
    print('ramka', x0, y0, x1 - x0, 'x', y1 - y0)
    for name, (pm, a) in frames.items():
        pm, a = pm[y0:y1, x0:x1], a[y0:y1, x0:x1]
        rgb = np.where(a[..., None] > 0.004, pm / np.maximum(a, 1e-3)[..., None], 0)
        rgba = np.dstack([np.clip(rgb, 0, 255), np.clip(a * 255, 0, 255)])
        fa = np.where(a > 0.5)
        print(f'  {name}: tana x {fa[1].min()}–{fa[1].max()}, y {fa[0].min()}–{fa[0].max()}')
        save_png8(os.path.join(out, f'tree-jack-{name}.png'), rgba.astype(np.uint8))


if __name__ == '__main__':
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(root, 'assets'),
         sys.argv[2] if len(sys.argv) > 2 else os.path.join(root, 'apps', 'tma', 'src', 'assets', 'games'))
