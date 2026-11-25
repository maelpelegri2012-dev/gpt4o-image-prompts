#!/usr/bin/env python3
"""Contrôle des images rendues : images manquantes/noires, sauts anormaux entre images voisines (hors coupes)."""
import json, os, sys, glob
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); FR = os.path.join(HERE, "frames")
tl = json.load(open(os.path.join(HERE, "build", "timeline.json"))); FPS = 30
N = int(np.ceil(tl["total"] * FPS)); cuts = {int(round(s["t0"] * FPS)) for s in tl["shots"]}
miss = [i for i in range(N) if not os.path.exists(os.path.join(FR, f"f{i:05d}.jpg"))]
print("images attendues", N, "manquantes", len(miss), miss[:10])
prev = None; diffs = []; dark = []
for i in range(N):
    p = os.path.join(FR, f"f{i:05d}.jpg")
    if not os.path.exists(p): prev = None; continue
    im = np.asarray(Image.open(p).convert("L").resize((108, 192), Image.BILINEAR), dtype=np.float32)
    if im.mean() < 8: dark.append(i)
    if prev is not None: diffs.append((i, float(np.abs(im - prev).mean())))
    prev = im
d = np.array([x[1] for x in diffs]); med = np.median(d)
bad = [(i, round(v, 1)) for i, v in diffs if v > max(14, med * 5) and not any(abs(i - c) <= 4 for c in cuts)]
print("écart médian", round(float(med), 2), "| images noires", dark[:10], "| sauts hors coupes:", bad[:30])
