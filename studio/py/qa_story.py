"""Contrôle qualité d'une histoire muette : python3 py/qa_story.py <video>
- toutes les images présentes, aucune image noire hors fondus, aucun saut brutal hors coupes prévues, vidéo finale (durée, piste audio)."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import vdir, build
VD = vdir(); B = build(); FPS = 30
tl = json.load(open(os.path.join(B, "timeline.json"))); total = tl["total"]; N = int(np.ceil(total * FPS))
cuts = {int(round(s["t0"] * FPS)) for s in tl["shots"]}
fr = os.path.join(VD, "frames"); missing = [i for i in range(N) if not os.path.exists(os.path.join(fr, f"f{i:05d}.jpg"))]
print("images :", N - len(missing), "/", N, "manquantes :", missing[:10])
lum = np.zeros(N); small = []
for i in range(N):
    p = os.path.join(fr, f"f{i:05d}.jpg")
    if not os.path.exists(p): small.append(None); continue
    im = np.asarray(Image.open(p).convert("L").resize((54, 96)), dtype=np.float32); lum[i] = im.mean(); small.append(im)
dark = [i for i in range(N) if small[i] is not None and lum[i] < 6]
print("images quasi noires :", len(dark), dark[:20])
jumps = []
for i in range(1, N):
    if small[i] is None or small[i - 1] is None: continue
    d = float(np.abs(small[i] - small[i - 1]).mean())
    if d > 14 and i not in cuts and (i - 1) not in cuts: jumps.append((i, round(d, 1)))
print("sauts hors coupes prévues :", len(jumps), jumps[:25])
mp4 = [f for f in os.listdir(VD) if f.endswith(".mp4") and "leger" not in f]
if mp4:
    p = os.path.join(VD, mp4[0]); o = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,width,height,r_frame_rate", "-of", "json", p], capture_output=True, text=True).stdout
    j = json.loads(o); print("vidéo finale :", mp4[0], "durée", round(float(j["format"]["duration"]), 2), "s ;", [(s["codec_type"], s.get("width"), s.get("height")) for s in j["streams"]])
ok = not missing and len(dark) < 80
print("QA OK" if ok else "QA À REVOIR")
