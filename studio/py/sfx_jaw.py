"""Bruitages de « la mâchoire » (aucune musique) : calculés d'après la simulation (videos/<v>/sim.json, écrit par node jaw_sim.mjs <v>).
- pluie de billes : un petit « clic » de plastique par choc (fréquences 2,5–7 kHz), nombre et force suivant les chocs de chaque image ;
- billes sur la paroi : clics plus graves ;
- bras qui raclent les billes : bruit filtré qui suit la force de poussée, souffle qui suit la vitesse de rotation ;
- morsures : claquement métallique + choc sourd ; inversion du sens : gros « clonk ».
usage : python3 py/sfx_jaw.py <video>   -> build/audio.m4a (−16 LUFS, crêtes ≤ −2 dBTP)"""
import json, os, subprocess, argparse
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--lufs", type=float, default=-16.0); A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build"); os.makedirs(B, exist_ok=True)
C = json.load(open(os.path.join(V, "jaw.json"))); SJ = json.load(open(os.path.join(V, "sim.json")))
FPS = SJ["fps"]; ST = np.array(SJ["stats"], float); NF = len(ST); T = C["total"]; n = int(T * SR) + SR
rng = np.random.default_rng(C.get("seed", 1) + 101)
out = np.zeros((n, 2))
pairN, pairE, pairP, armN, armE, armP, wallN, wallE, wallP, vrms = ST.T

def pan2(p):  # p dans [-1, 1] -> gains gauche/droite (loi de puissance constante)
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.cos(a), np.sin(a)

def reson(f, dec, L):  # bruit court passé dans un résonateur à 2 pôles : clic de bille
    x = np.zeros(L); k = int(SR * .0012); x[:k] = rng.standard_normal(k) * np.hanning(2 * k)[k:]
    r = np.exp(-1 / (dec * SR)); w = 2 * np.pi * f / SR
    y = lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x); return y / (np.abs(y).max() + 1e-9)

BANK_HI = [reson(rng.uniform(2500, 7000), rng.uniform(.0025, .006), int(SR * .03)) for _ in range(160)]
BANK_LO = [reson(rng.uniform(1100, 2800), rng.uniform(.005, .011), int(SR * .05)) for _ in range(80)]

def scatter(counts, energy, pans, bank, k_count, cap, gain, spread):
    for f in range(NF):
        c = counts[f]
        if c <= 0: continue
        m = min(cap, rng.poisson(min(cap * 2, c * k_count)))
        if m == 0: continue
        vavg = energy[f] / c; amp0 = gain * min(1.6, (vavg / 900) ** .8)
        t0 = f / FPS
        for _ in range(m):
            s = bank[rng.integers(len(bank))]; i0 = int((t0 + rng.uniform(0, 1 / FPS)) * SR)
            a = amp0 * rng.uniform(.25, 1) ** 2; gl, gr = pan2(pans[f] + rng.normal(0, spread))
            e = min(n, i0 + len(s)) - i0
            if e > 0: out[i0:i0 + e, 0] += s[:e] * a * gl; out[i0:i0 + e, 1] += s[:e] * a * gr

scatter(pairN, pairE, pairP, BANK_HI, .022, 70, .085, .45)   # pluie de billes
scatter(wallN, wallE, wallP, BANK_LO, .05, 30, .11, .25)    # billes contre la paroi

def env_from(frames_val, smooth=.03):  # enveloppe par image -> par échantillon (lissée)
    tt = np.arange(n) / SR; e = np.interp(tt, np.arange(NF) / FPS, frames_val)
    k = int(smooth * SR); return np.convolve(e, np.ones(k) / k, mode="same") if k > 1 else e

def band_noise(lo, hi, seed):
    x = np.random.default_rng(seed).standard_normal(n); sos = butter(2, [lo, hi], btype="band", fs=SR, output="sos"); return sosfilt(sos, x)

# raclement des bras dans les billes (bruit 700–2600 Hz) + souffle de rotation (graves)
scr = env_from(np.sqrt(armE / (armE.max() + 1e-9)), .04); scrP = env_from(np.clip(armP, -1, 1), .1)
nz = band_noise(700, 2600, 5) * scr * .22; gl, gr = pan2(scrP * .6); out[:, 0] += nz * gl; out[:, 1] += nz * gr
tl = json.load(open(os.path.join(B, "timeline.json"))) if os.path.exists(os.path.join(B, "timeline.json")) else None
om = np.abs(np.interp(np.arange(n) / SR, np.arange(len(tl["omega"])) / 20, tl["omega"])) if tl else np.zeros(n)
wh = band_noise(80, 420, 6) * (om / (om.max() + 1e-9)) ** 1.3 * .25; out[:, 0] += wh; out[:, 1] += wh
# souffle de sable : coule avec l'agitation générale
sand = band_noise(3500, 11000, 7) * env_from((pairE / (pairE.max() + 1e-9)) ** .6, .05) * .05; out[:, 0] += sand; out[:, 1] += sand

def add(x, t, amp, pan=0.0):
    i0 = int(t * SR); e = min(n, i0 + len(x)) - i0
    if e <= 0: return
    gl, gr = pan2(pan); out[i0:i0 + e, 0] += x[:e] * amp * gl; out[i0:i0 + e, 1] += x[:e] * amp * gr

def clack():  # claquement métallique de la mâchoire
    L = int(SR * .35); tt = np.arange(L) / SR; y = np.zeros(L)
    for f, d, a in [(1830, .07, 1), (3120, .05, .7), (4710, .035, .5), (6400, .02, .35)]: y += a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / d)
    k = int(SR * .004); y[:k] += rng.standard_normal(k) * np.linspace(1, 0, k) * 1.5
    y += .9 * np.sin(2 * np.pi * 85 * tt * (1 - tt * 1.5)) * np.exp(-tt / .07)
    return y / np.abs(y).max()

for tb in C.get("bites", []): add(clack(), tb, .5)
if tl:   # inversions du sens de rotation : gros choc sourd
    o = np.array(tl["omega"]); s = np.where(np.sign(o[1:]) * np.sign(o[:-1]) < 0)[0]
    for i in s:
        L = int(SR * .5); tt = np.arange(L) / SR; y = np.sin(2 * np.pi * 62 * tt * (1 - tt * .8)) * np.exp(-tt / .12) + .4 * band_noise(200, 1200, 9 + i)[:L] * np.exp(-tt / .05)
        add(y / np.abs(y).max(), (i + 1) / 20, .55)
if C.get("endClose") is not None: add(clack(), C["endClose"] + .5, .6)

fi = int(.01 * SR); out[:fi] *= np.linspace(0, 1, fi)[:, None]; fo = int(.6 * SR); out = out[: int(T * SR)]; out[-fo:] *= np.linspace(1, 0, fo)[:, None]

def wav(p, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def lufs(x):
    p = os.path.join(B, "_tmp.wav"); wav(p, x)
    o = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(p); return float([l for l in o.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def limit(x, ceil=10 ** (-2.0 / 20)):
    from scipy.signal import resample_poly
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    y = resample_poly(x, 4, 1, axis=0); env = np.max(np.abs(y), axis=1)
    if env.max() <= ceil: return x
    L = 4 * int(.003 * SR); req = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    g = uniform_filter1d(minimum_filter1d(req, L), L); g = uniform_filter1d(minimum_filter1d(g, L), L)
    return resample_poly(y * g[:, None], 1, 4, axis=0)[: len(x)]
I0 = lufs(out); g = 10 ** ((A.lufs - I0) / 20); mix = limit(out * g)
p = os.path.join(B, "audio.m4a")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "256k", p], input=np.clip(mix, -1, 1).astype(np.float32).tobytes(), check=True)
print(f"bruitages : {I0:.1f} LUFS avant réglage, gain {20 * np.log10(g):+.1f} dB ; crête {20 * np.log10(np.max(np.abs(mix)) + 1e-9):.1f} dBFS ; écrit {p}")
