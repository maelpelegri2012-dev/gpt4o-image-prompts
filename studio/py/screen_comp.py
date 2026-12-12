#!/usr/bin/env python3
"""Incruste une image dans un écran (télévision cathodique, moniteur…) d'une image générée, en perspective.
usage : python3 py/screen_comp.py base.jpg incrustation.jpg sortie.jpg x0 y0 x1 y1 x2 y2 x3 y3 [--crop cx cy z] [--crt 1] [--round 40] [--glow 1]
  x0 y0 … x3 y3 : coins de l'écran dans base (haut-gauche, haut-droite, bas-droite, bas-gauche), en pixels
  --crop cx cy z : partie de l'incrustation montrée (centre en fraction, zoom ≥ 1)
  --crt : lignes de balayage + léger flou + vignettage d'écran bombé ; --round : arrondi des coins de l'écran (px) ; --glow : halo de lumière autour de l'écran"""
import argparse, numpy as np
from PIL import Image, ImageDraw, ImageFilter
ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("inset"); ap.add_argument("out"); ap.add_argument("pts", type=float, nargs=8)
ap.add_argument("--crop", type=float, nargs=3, default=[.5, .5, 1.0]); ap.add_argument("--crt", type=float, default=1); ap.add_argument("--round", type=float, default=40); ap.add_argument("--glow", type=float, default=1)
A = ap.parse_args()
base = Image.open(A.base).convert("RGB"); W, H = base.size; Q = np.array(A.pts).reshape(4, 2)
ins = Image.open(A.inset).convert("RGB"); iw, ih = ins.size
# rapport largeur/hauteur de l'écran (approximatif, moyenne des côtés)
sw = (np.linalg.norm(Q[1] - Q[0]) + np.linalg.norm(Q[2] - Q[3])) / 2; sh = (np.linalg.norm(Q[3] - Q[0]) + np.linalg.norm(Q[2] - Q[1])) / 2; asp = sw / sh
cx, cy, z = A.crop; ch = ih / z; cw = ch * asp
if cw > iw / z: cw = iw / z; ch = cw / asp
x0 = np.clip(cx * iw - cw / 2, 0, iw - cw); y0 = np.clip(cy * ih - ch / 2, 0, ih - ch)
R = 1000; flat = ins.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((R, int(R / asp)), Image.LANCZOS); fw, fh = flat.size
fa = np.asarray(flat).astype(np.float32) / 255
if A.crt:
    yy = np.arange(fh)[:, None]; fa *= (1 - .16 * A.crt * (np.sin(yy / fh * fh / 2.6 * np.pi) ** 2))[..., None]   # lignes de balayage
    gx = np.linspace(-1, 1, fw)[None, :]; gy = np.linspace(-1, 1, fh)[:, None]; fa *= (1 - .35 * A.crt * (gx ** 4 + gy ** 4) / 2)[..., None]     # bords de l'écran plus sombres
    fa = fa * .92 + .05; fa[..., 2] *= 1.04
flat = Image.fromarray((np.clip(fa, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8 * A.crt))
# homographie : point de sortie -> point source (PIL attend l'inverse)
src = np.array([[0, 0], [fw, 0], [fw, fh], [0, fh]], float)
M = []; b = []
for (X, Y), (u, v) in zip(Q, src):
    M.append([X, Y, 1, 0, 0, 0, -u * X, -u * Y]); b.append(u); M.append([0, 0, 0, X, Y, 1, -v * X, -v * Y]); b.append(v)
coef = np.linalg.solve(np.array(M), np.array(b))
warped = flat.transform((W, H), Image.PERSPECTIVE, tuple(coef), Image.BICUBIC)
mask = Image.new("L", (W * 2, H * 2), 0); d = ImageDraw.Draw(mask); d.polygon([tuple(p * 2) for p in Q], fill=255)
if A.round: mask = mask.filter(ImageFilter.GaussianBlur(A.round / 3))
mask = mask.resize((W, H), Image.LANCZOS).point(lambda v: 0 if v < 128 else min(255, (v - 128) * 2))
out = base.copy(); out.paste(warped, (0, 0), mask)
if A.glow:   # la lumière de l'écran éclaire un peu autour (meuble, mur)
    g = Image.new("RGB", (W, H), (0, 0, 0)); g.paste(warped, (0, 0), mask); g = g.filter(ImageFilter.GaussianBlur(60))
    o = np.asarray(out).astype(np.float32); ga = np.asarray(g).astype(np.float32); m = np.asarray(mask).astype(np.float32)[..., None] / 255
    o = o + ga * .55 * A.glow * (1 - m); out = Image.fromarray(np.clip(o, 0, 255).astype(np.uint8))
out.save(A.out, quality=95); print("écran incrusté :", A.out, f"(rapport {asp:.2f})")
