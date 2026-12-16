"""Spectre de la musique image par image pour le visualiseur final des vidéos « balle et cercles » (thème gold).
usage : python3 py/spectrum.py <video> --music enregistrement.mp4 [--at 0] [--fps 60] [--bands 36]   -> videos/<v>/spectrum.json
Valeurs 0–255 par bande (bandes logarithmiques 40 Hz – 12 kHz), montée rapide et descente douce comme un vrai visualiseur."""
import json, os, subprocess, argparse
import numpy as np
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--music", required=True); ap.add_argument("--at", type=float, default=0.0)
ap.add_argument("--fps", type=int, default=60); ap.add_argument("--bands", type=int, default=36)
A = ap.parse_args(); SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid)
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(A.at), "-i", A.music, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
N = 4096; hop = SR / A.fps; nf = int(len(x) / hop); win = np.hanning(N); f = np.fft.rfftfreq(N, 1 / SR)
edges = np.geomspace(40, 12000, A.bands + 1); idx = [(np.searchsorted(f, edges[i]), max(np.searchsorted(f, edges[i]) + 1, np.searchsorted(f, edges[i + 1]))) for i in range(A.bands)]
E = np.zeros((nf, A.bands))
for k in range(nf):
    c = int(k * hop); seg = x[max(0, c - N // 2): c + N // 2]
    if len(seg) < N: seg = np.pad(seg, (0, N - len(seg)))
    sp = np.abs(np.fft.rfft(seg * win)) ** 2
    E[k] = [10 * np.log10(sp[a:b].mean() + 1e-12) for a, b in idx]
lo, hi = np.percentile(E, 8, axis=0), np.percentile(E, 99, axis=0); V01 = np.clip((E - lo) / np.maximum(hi - lo, 1e-6), 0, 1)
out = np.zeros_like(V01); s = np.zeros(A.bands)
for k in range(nf): s = np.where(V01[k] > s, s + (V01[k] - s) * .6, s * .86 + V01[k] * .14); out[k] = s
json.dump({"fps": A.fps, "bands": A.bands, "n": nf, "data": np.round(out * 255).astype(int).ravel().tolist()}, open(os.path.join(V, "spectrum.json"), "w"), separators=(",", ":"))
print("spectre :", nf, "images ×", A.bands, "bandes ->", os.path.join(V, "spectrum.json"))
