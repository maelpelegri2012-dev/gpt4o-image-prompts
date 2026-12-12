#!/usr/bin/env python3
"""Remplace le ciel vu par un hublot (zone bleue d'une image générée) par une autre vue (ex. une ville), en gardant le cadre du hublot et ce qui passe devant.
usage : python3 py/window_comp.py base.jpg vue.jpg sortie.jpg --box x0 y0 x1 y1 [--crop cx cy z] [--haze .15] [--bri 1]
  --box : rectangle (pixels de base) qui contient la vitre ; dans ce rectangle, les pixels « ciel » (bleus et clairs) et ce qu'ils entourent (nuages, avions) sont remplacés
  --crop : partie de la vue montrée (centre en fraction, zoom ≥ 1) ; --haze : voile clair (vitre, distance) ; --bri : luminosité de la vue"""
import argparse, numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage
ap = argparse.ArgumentParser(); ap.add_argument("base"); ap.add_argument("view"); ap.add_argument("out"); ap.add_argument("--box", type=int, nargs=4, required=True)
ap.add_argument("--crop", type=float, nargs=3, default=[.5, .5, 1.0]); ap.add_argument("--haze", type=float, default=.12); ap.add_argument("--bri", type=float, default=1.0); ap.add_argument("--mask", default="")
A = ap.parse_args()
b = np.asarray(Image.open(A.base).convert("RGB")).astype(np.float32); H, W = b.shape[:2]; x0, y0, x1, y1 = A.box
r, g, bl = b[..., 0], b[..., 1], b[..., 2]
sky = (bl > 140) & (bl > r + 25) & (bl > g + 5)
box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True; sky &= box
lab, n = ndimage.label(sky); sizes = ndimage.sum(sky, lab, range(1, n + 1)); keep = np.isin(lab, 1 + np.where(sizes > 0.02 * sky.sum())[0]) if n else sky
m = ndimage.binary_closing(keep, structure=np.ones((9, 9)), iterations=2); m = ndimage.binary_fill_holes(m) & box
loose = (bl > 120) & (bl > r + 12) & box                     # bords de la vitre (ciel plus pâle ou plus sombre) : on étend le masque sur le ciel voisin
for _ in range(6): m = m | (ndimage.binary_dilation(m, iterations=2) & loose)
m = ndimage.binary_fill_holes(ndimage.binary_closing(m, structure=np.ones((5, 5)))) & box
m = ndimage.binary_erosion(m, iterations=1)
E = 7   # la vitre touche le bord de l'image : on prolonge le masque jusqu'au bord (sinon il reste un liseré de ciel)
if x1 >= W: m[:, W - E:] |= m[:, W - E - 1:W - E]
if y0 <= 0: m[:E, :] |= m[E:E + 1, :]
if x0 <= 0: m[:, :E] |= m[:, E:E + 1]
if y1 >= H: m[H - E:, :] |= m[H - E - 1:H - E, :]
if A.mask: Image.fromarray((m * 255).astype(np.uint8)).save(A.mask)
ys, xs = np.where(m); bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; bw, bh = bx1 - bx0, by1 - by0
v = Image.open(A.view).convert("RGB"); vw, vh = v.size; cx, cy, z = A.crop; ch = vh / z; cw = ch * bw / bh
if cw > vw / z: cw = vw / z; ch = cw * bh / bw
vx0 = np.clip(cx * vw - cw / 2, 0, vw - cw); vy0 = np.clip(cy * vh - ch / 2, 0, vh - ch)
vv = np.asarray(v.crop((int(vx0), int(vy0), int(vx0 + cw), int(vy0 + ch))).resize((bw, bh), Image.LANCZOS)).astype(np.float32) * A.bri
vv = vv * (1 - A.haze) + 235 * A.haze
full = b.copy(); full[by0:by1, bx0:bx1] = vv
a = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))).astype(np.float32)[..., None] / 255
o = b * (1 - a) + full * a
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(A.out, quality=95); print("vitre remplacée :", A.out, f"({m.sum()} px, boîte {bx0},{by0} → {bx1},{by1})")
