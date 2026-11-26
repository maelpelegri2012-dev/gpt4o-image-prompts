#!/usr/bin/env python3
"""Contrôle qualité : images manquantes/noires, sauts anormaux hors coupes, voix (WER Whisper) sur la bande-son finale."""
import json, os, sys, glob, re
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir, build
V = vdir(); B = build(); FR = os.path.join(V, "frames"); FPS = 30
tl = json.load(open(os.path.join(B, "timeline.json")))
N = int(np.ceil(tl["total"] * FPS)); cuts = {int(round(s["t0"] * FPS)) for s in tl["shots"]}
miss = [i for i in range(N) if not os.path.exists(os.path.join(FR, f"f{i:05d}.jpg"))]
print("images attendues", N, "| manquantes", len(miss), miss[:10])
prev = None; diffs = []; dark = []
for i in range(N):
    p = os.path.join(FR, f"f{i:05d}.jpg")
    if not os.path.exists(p): prev = None; continue
    im = np.asarray(Image.open(p).convert("L").resize((108, 192), Image.BILINEAR), dtype=np.float32)
    if im.mean() < 6 and i > 8 and i < N - 20: dark.append(i)
    if prev is not None: diffs.append((i, float(np.abs(im - prev).mean())))
    prev = im
d = np.array([x[1] for x in diffs]); med = float(np.median(d)) if len(d) else 0
near = lambda i: any(abs(i - c) <= 6 for c in cuts)
bad = [(i, round(v, 1)) for i, v in diffs if v > max(16, med * 6) and not near(i)]
print("écart médian", round(med, 2), "| images noires", dark[:10], "| sauts hors coupes:", bad[:20])
ok = not miss and not dark and len(bad) < 5
if len(sys.argv) > 2 and sys.argv[2] == "audio":
    import asr
    seg = asr.transcribe(os.path.join(B, "audio.m4a")); hyp = " ".join(s.text.strip() for s in seg)
    ref = " ".join(l["s"] for l in json.load(open(os.path.join(V, "script.json")))["lines"])
    w = asr.wer(ref, hyp); print("WER voix sur le mixage final :", round(w, 3)); ok = ok and w < .30
print("QA OK" if ok else "QA : PROBLÈMES À CORRIGER")
sys.exit(0 if ok else 1)
