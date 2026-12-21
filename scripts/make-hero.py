# -*- coding: utf-8 -*-
"""
Kirish ekrani uchun suratdan fonni ajratib olish.
Manba surat → gimnastikachi va lenta ajratiladi, fon shaffof qilinadi.
Natija: public/gimnastka.png (shaffof fonli PNG)

Ishga tushirish:  python3 scripts/make-hero.py <manba-surat>
"""
import sys, cv2, numpy as np

SRC = sys.argv[1] if len(sys.argv) > 1 else '/mnt/user-data/uploads/6ee7dfcc-image.png'
OUT = 'public/gimnastka.png'
CROP = (830, 1650)          # x boshi va oxiri
RECT = (150, 100, 540, 830) # GrabCut uchun gimnastikachi atrofidagi to'rtburchak

src = cv2.imread(SRC)
img = src[0:src.shape[0], CROP[0]:CROP[1]].copy()
h, w = img.shape[:2]

# 1) Gimnastikachini ajratish
mask = np.zeros((h, w), np.uint8)
cv2.grabCut(img, mask, RECT, np.zeros((1, 65), np.float64),
            np.zeros((1, 65), np.float64), 6, cv2.GC_INIT_WITH_RECT)
person = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)

lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB); L = lab[:, :, 0].astype(np.float32)
hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
Hu, S, V = (hsv[:, :, i].astype(np.float32) for i in range(3))

person = cv2.morphologyEx(person, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))

# 2) Ichki teshiklarni to'ldirish (qo'l-tana orasidagi bo'shliq qoladi)
ff = (person == 0).astype(np.uint8)
cv2.floodFill(ff, np.zeros((h + 2, w + 2), np.uint8), (0, 0), 0)
person = np.clip(person + ff, 0, 1).astype(np.uint8)

n, lb, st, _ = cv2.connectedComponentsWithStats(person, 8)
person = np.isin(lb, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 1500]).astype(np.uint8)

# 3) Fon qoldiqlarini (devor, deraza ramkasi) olib tashlash.
#    Teri va kiyim to'yingan bo'lgani uchun ular saqlanadi.
#    Teri rangi (iliq ton) himoyalanadi, devor esa och-ko'k/neytral.
#    Devor och-ko'k (rang toni ~100), kiyim esa feruza (~88) va ancha
#    to'yingan — shu farq ikkisini ajratadi.
skin = ((Hu < 28) | (Hu > 158)) & (S > 28)
pale_wall = (Hu >= 97) & (Hu <= 118) & (L > 172) & (S < 130)
whiteish = (person.astype(bool) & ~skin &
            (((L > 182) & (S < 48)) | pale_wall)).astype(np.uint8)
whiteish = cv2.morphologyEx(whiteish, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lb, st, _ = cv2.connectedComponentsWithStats(whiteish, 8)
big = np.isin(lb, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 120]).astype(np.uint8)
person = person * (1 - cv2.dilate(big, np.ones((3, 3), np.uint8)))
person = cv2.morphologyEx(person, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))

n, lb, st, _ = cv2.connectedComponentsWithStats(person, 8)
person = np.isin(lb, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 600]).astype(np.uint8)

# 4) Lentani rang bo'yicha qo'shish
pink = (((Hu > 150) | (Hu < 12)) & (S > 90) & (V > 60)).astype(np.uint8)
pink = cv2.morphologyEx(pink, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
pink = cv2.morphologyEx(pink, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
n, lb, st, _ = cv2.connectedComponentsWithStats(pink, 8)
pink = np.isin(lb, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= 500]).astype(np.uint8)

# 5) Chetlarni yumshatish
alpha = np.clip(person + pink, 0, 1).astype(np.float32)
alpha = cv2.GaussianBlur(alpha, (0, 0), 1.4)
alpha = np.clip((alpha - 0.30) / 0.44, 0, 1)
alpha = cv2.GaussianBlur(alpha, (0, 0), 0.8)

# 6) Bo'sh chetlarni qirqib, o'lchamni kichraytirish
ys, xs = np.where(alpha > 0.04)
y0, y1 = max(0, ys.min() - 8), min(h, ys.max() + 9)
x0, x1 = max(0, xs.min() - 8), min(w, xs.max() + 9)
img, alpha = img[y0:y1, x0:x1], alpha[y0:y1, x0:x1]

out = np.dstack([img, (alpha * 255).astype(np.uint8)])
scale = min(1.0, 820 / out.shape[1])
if scale < 1:
    out = cv2.resize(out, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

cv2.imwrite(OUT, out, [cv2.IMWRITE_PNG_COMPRESSION, 9])
print(f'{OUT}: {out.shape[1]}x{out.shape[0]} | maydon {alpha.mean()*100:.1f}%')
