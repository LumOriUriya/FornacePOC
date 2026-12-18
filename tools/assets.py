# Builds img/ (pizza discs, board base, thumbs, oven stills, og) and film/ (k1 atlases) from the approved assets.
# Run: python tools/assets.py   (PIL + cv2; no ffmpeg)
import cv2, sys
import numpy as np
from PIL import Image, ImageFilter
from concurrent.futures import ProcessPoolExecutor
A = 'C:/Users/uriya/fb-reels/wa/sites/pizza/assets/'
CX, CY = 1920, 1060          # board centre in the 3840x2160 stills (measured)
RD, FD = 890, 34             # rotating disc: radius / feather (pizza edge ~840, board rim ~930)
RB, FB = 985, 40             # static board base (from p1)

def disc(im, r, f):
    sq = im.crop((CX - r, CY - r, CX + r, CY + r)).convert('RGBA')
    Y, X = np.mgrid[0:2 * r, 0:2 * r]; R = np.hypot(X - r + .5, Y - r + .5)
    a = np.clip((r - R) / f, 0, 1); a = a * a * (3 - 2 * a)
    arr = np.asarray(sq).copy(); arr[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(arr)

def pizza(i):
    im = Image.open(A + f'p{i}.png').convert('RGB'); assert im.size == (3840, 2160)
    d = disc(im, RD, FD)
    d.save(f'img/pz{i}-1780.webp', quality=90, method=6)
    d.resize((900, 900), Image.LANCZOS).save(f'img/pz{i}-900.webp', quality=88, method=6)
    t = disc(im, 845, 6).resize((160, 160), Image.LANCZOS); t.save(f'img/pz{i}-t.webp', quality=86, method=6)
    if i == 1:
        b = disc(im, RB, FB); b.save('img/board-1970.webp', quality=88, method=6)
        b.resize((1000, 1000), Image.LANCZOS).save('img/board-1000.webp', quality=86, method=6)
        og = im.resize((1200, 675), Image.LANCZOS).crop((0, 22, 1200, 652)); og.save('img/og.jpg', quality=86)
    return i

PX = 0.60                    # phone square crop centre (share of width) on the oven shots: the pizza
def oven():
    im = Image.open(A + 'p5.png').convert('RGB'); assert im.size == (3840, 2160)
    im.save('img/oven-3840.webp', quality=86, method=6)
    im.resize((1920, 1080), Image.LANCZOS).save('img/oven-1920.webp', quality=84, method=6)
    x0 = int(PX * 3840 - 1080); sq = im.crop((x0, 0, x0 + 2160, 2160))
    sq.resize((1440, 1440), Image.LANCZOS).save('img/oven-m1440.webp', quality=86, method=6)
    sq.resize((800, 800), Image.LANCZOS).save('img/oven-m800.webp', quality=84, method=6)
    return 'oven'

PER, COLS = 8, 4
def atlas(frames, path, q):
    w, h = frames[0].size; rows = (len(frames) + COLS - 1) // COLS
    at = Image.new('RGB', (w * COLS, h * rows))
    for j, fr in enumerate(frames): at.paste(fr, ((j % COLS) * w, (j // COLS) * h))
    at.save(path, quality=q, method=4)

def clip():
    cap = cv2.VideoCapture(A + 'k1.mp4'); D, M = [], []
    while True:
        ok, fr = cap.read()
        if not ok: break
        im = Image.fromarray(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB))
        D.append(im.filter(ImageFilter.UnsharpMask(1.2, 40, 2)))
        x0 = int(PX * 1920 - 540); M.append(im.crop((x0, 0, x0 + 1080, 1080)).filter(ImageFilter.UnsharpMask(1, 40, 2)))
    for x in range(0, len(D), PER):
        atlas(D[x:x + PER], f'film/d/k1_a{x // PER:02d}.webp', 82)
        atlas(M[x:x + PER], f'film/m/k1_a{x // PER:02d}.webp', 80)
    D[-1].save('img/oven-end-1920.webp', quality=86, method=6)
    return 'k1', len(D)

if __name__ == '__main__':
    with ProcessPoolExecutor(6) as ex:
        fs = [ex.submit(pizza, i) for i in range(1, 5)] + [ex.submit(oven), ex.submit(clip)]
        print([f.result() for f in fs])
