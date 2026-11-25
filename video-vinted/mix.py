#!/usr/bin/env python3
"""Mixe musique + bruitages (calés sur la chronologie du montage) + voix off -> build/audio.m4a"""
import json, os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, "build")
sys.path.insert(0, os.path.join(HERE, "..", "reels-semaine"))
from engine import Reel, Scene, Theme
tl = json.load(open(os.path.join(B, "timeline.json")))
KIND = {"title": "pop", "chip": "pop", "check": "tick", "num": "ding", "big": "ding", "flash": "tick", "small": None}
scenes = []
for s in tl["shots"]:
    ev = [(e["t"], KIND.get(e["k"])) for e in s["txt"] if KIND.get(e["k"])]
    scenes.append(Scene(s["t1"] - s["t0"], None, events=ev))
r = Reel("vinted", "", Theme((0, 0, 0), (0, 0, 0), [(255, 255, 255)] * 4), scenes, bpm=112,
         prog=[(261.6, 329.6, 392.0), (220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7)],
         mel=[523.3, 659.3, 784.0, 659.3, 587.3, 659.3, 523.3, 440.0], seed=21)
mus = os.path.join(B, "music.wav"); r.audio(mus)
out = os.path.join(B, "audio.m4a")
fc = "[0:a]aresample=44100,volume=0.55[m];[1:a]aresample=44100,asplit=2[v1][v2];[m][v1]sidechaincompress=threshold=0.02:ratio=10:attack=15:release=350[d];[d][v2]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95[o]"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", mus, "-i", os.path.join(B, "voice.wav"), "-filter_complex", fc, "-map", "[o]", "-c:a", "aac", "-b:a", "192k", out], check=True)
print("audio ->", out)
