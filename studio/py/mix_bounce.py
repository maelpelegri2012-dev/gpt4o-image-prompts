"""Bande-son des vidéos « balle qui rebondit dans un cercle » (bounce.html) : la chanson fournie par l'utilisateur est jouée par morceaux,
un morceau à chaque rebond (au moins jusqu'au temps suivant de la chanson), sans jamais sauter ni répéter un passage : la chanson passe en entier,
de 0 à song.len, et finit pile à la fin de la vidéo. Les morceaux sont calculés par la page (timeline.json, champ songSegs).
usage : python3 py/mix_bounce.py <video> --music enregistrement.mp4      -> build/audio.m4a (−14 LUFS, crêtes ≤ −2 dBTP)"""
import json, os, subprocess, argparse
import numpy as np

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--music", required=True); ap.add_argument("--at", type=float, default=0.0, help="début de la chanson dans l'enregistrement (s)")
ap.add_argument("--fade_out", type=float, default=.07, help="fondu de fin de chaque morceau (s)")
A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build")
tl = json.load(open(os.path.join(B, "timeline.json"))); T = tl["total"]; n = int(T * SR) + SR

def decode(path):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(A.at), "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)

song = decode(A.music); out = np.zeros((n, 2))
segs = tl["songSegs"]
for k, g in enumerate(segs):
    a, d, i0 = int(round(g["s"] * SR)), int(round(g["d"] * SR)), int(round(g["t"] * SR))
    x = song[a:a + d].copy()
    if not len(x): continue
    fi = min(len(x), int(.003 * SR)); x[:fi] *= np.linspace(0, 1, fi)[:, None]
    last = k == len(segs) - 1; fo = min(len(x), int((.9 if last else A.fade_out) * SR))
    x[-fo:] *= np.linspace(1, 0, fo)[:, None] ** (1.5 if last else 1)
    m = min(len(x), n - i0); out[i0:i0 + m] += x[:m]
out = out[: int(T * SR)]
used = sum(g["d"] for g in segs); print(f"{len(segs)} morceaux, chanson utilisée {used:.2f} s sur {len(song) / SR:.2f} s, vidéo {T:.2f} s")

def wav(p, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def lufs_gain(x, target):
    p = os.path.join(B, "_tmp.wav"); wav(p, x)
    o = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float([l for l in o.splitlines() if l.strip().startswith("I:")][-1].split()[1]); os.remove(p); return 10 ** ((target - I) / 20), I
def limit(x, ceil=10 ** (-2.0 / 20)):
    from scipy.signal import resample_poly
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    y = resample_poly(x, 4, 1, axis=0); env = np.max(np.abs(y), axis=1)
    if env.max() <= ceil: return x
    L = 4 * int(.003 * SR); req = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    g = uniform_filter1d(minimum_filter1d(req, L), L); g = uniform_filter1d(minimum_filter1d(g, L), L)
    return resample_poly(y * g[:, None], 1, 4, axis=0)[: len(x)]
g, I0 = lufs_gain(out, -14.0); mix = limit(out * g)
p = os.path.join(B, "audio.m4a")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "256k", p], input=np.clip(mix, -1, 1).astype(np.float32).tobytes(), check=True)
print(f"mixage : {I0:.1f} LUFS avant réglage, gain {20 * np.log10(g):+.1f} dB ; crête {20 * np.log10(np.max(np.abs(mix)) + 1e-9):.1f} dBFS ; écrit {p}")
