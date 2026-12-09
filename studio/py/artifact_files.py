#!/usr/bin/env python3
"""Affiche la liste JSON `files` à passer à l'outil Artifact pour (re)publier le moteur : python3 py/artifact_files.py"""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"tiktok", "node_modules", "voices", "fonts", "frames", "build", "__pycache__", ".git"}
SKIP_EXT = {".mp4", ".png", ".jpg", ".jpeg", ".wav", ".m4a", ".zip", ".log", ".onnx", ".otf", ".pyc"}
SERVED = {".html", ".css", ".js", ".mjs", ".json", ".txt", ".md", ".csv", ".xml", ".svg"}
out = {}
for d, ds, fs in os.walk(ROOT):
    ds[:] = [x for x in ds if x not in SKIP_DIRS]
    for f in sorted(fs):
        ext = os.path.splitext(f)[1].lower()
        if ext in SKIP_EXT: continue
        rel = os.path.relpath(os.path.join(d, f), ROOT)
        pub = "engine_index.html" if rel == "index.html" else rel          # index.html = page de rendu du moteur (l'index de l'Artifact est une autre page)
        ent = {"from": os.path.join(ROOT, rel)}
        if ext not in SERVED: ent["contentType"] = "text/plain"
        out[pub] = ent
FD = os.path.join(ROOT, "fonts")   # polices libres du mode « pub » (petites, OFL) : sauvegardées aussi
for f in sorted(os.listdir(FD)) if os.path.isdir(FD) else []:
    if f.endswith(".woff2"): out["fonts/" + f] = {"from": os.path.join(FD, f), "contentType": "font/woff2"}
    if f == "LICENCES.txt": out["fonts/" + f] = {"from": os.path.join(FD, f), "contentType": "text/plain"}
print(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
