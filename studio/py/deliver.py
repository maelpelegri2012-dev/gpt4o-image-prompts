#!/usr/bin/env python3
"""Prépare le dossier de livraison : <out>/<date>_video-NN/ avec MP4, aperçu léger, couverture, légende, description à coller.
Usage : python3 py/deliver.py v02 slug-court [--out DOSSIER]   (DOSSIER = répertoire de travail principal de la session si possible)"""
import json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT
a = [x for x in sys.argv[1:] if not x.startswith("--")]; vid, slug = a[0], (a[1] if len(a) > 1 else "video")
out = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else ("/home/user/gpt4o-image-prompts/tiktok" if os.path.isdir("/home/user/gpt4o-image-prompts") else "/home/user/tiktok")
cal = json.load(open(os.path.join(ROOT, "docs", "CALENDAR.json"))); e = next(v for v in cal["videos"] if v["id"] == vid); nn = f"{e['n']:02d}"
V = os.path.join(ROOT, "videos", vid); D = os.path.join(out, f"{e['date']}_video-{nn}"); os.makedirs(D, exist_ok=True)
files = {f"video_{vid}.mp4": f"video_{nn}_{slug}.mp4", f"video_{vid}_leger.mp4": f"video_{nn}_apercu_leger.mp4", f"couverture_{vid}.png": f"couverture_{nn}.png", "legende.md": f"legende_{nn}.md"}
for s, d in files.items():
    if os.path.exists(os.path.join(V, s)): shutil.copy(os.path.join(V, s), os.path.join(D, d))
    else: print("MANQUE", s)
md = open(os.path.join(V, "legende.md"), encoding="utf-8").read()
m = re.search(r"## ✅ Description à copier-coller dans TikTok\n\n(.*?)\n\n## ", md, re.S)
men = re.search(r"## 📝 Mentions[^\n]*\n(.*?)\n\n## ", md, re.S)
set_ = re.search(r"## ⚙️ Réglages TikTok[^\n]*\n(.*?)\n\n## ", md, re.S)
txt = (m.group(1).strip() if m else "(description manquante)") + "\n\n— MENTIONS À GARDER —\n" + (men.group(1).strip() if men else "") + "\n\n— RÉGLAGES TIKTOK —\n" + (set_.group(1).strip() if set_ else "")
open(os.path.join(D, f"description_a_coller_{nn}.txt"), "w", encoding="utf-8").write(txt + "\n")
print("Dossier :", D); print(*sorted(os.listdir(D)), sep="\n")
