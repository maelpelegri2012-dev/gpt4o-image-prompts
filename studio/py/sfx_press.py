"""Bruitages de « la roue tourne, les boules se multiplient » (aucune musique), calculés d'après la simulation
(videos/<v>/sim.json, écrit par node press_sim.mjs <v>), comme dans la référence :
- chocs des boules entre elles et contre le cercle : petits « clics » de plastique, rares au début, en nuée ensuite ;
- écrasement : grondement grave + craquements de plus en plus serrés pendant que les bras se referment (≈ 0,4 s au début, ≈ 1 s à la fin) ;
- « pop » : claquement sec + « bloop » tonal (≈ 450 → 750 Hz) + coup sourd, puis petites bulles quand les nouvelles boules naissent ;
- éclatement du cercle : verre qui se brise + boum ; envol des boules : souffle ; dernier pop : gros bloop et la masse verte qui gonfle.
usage : python3 py/sfx_press.py <video> [--lufs -14] [--ceil -3.5]   -> build/audio.m4a (limiteur à −3,5 dB : l'AAC ajoute ≈ 2 dB sur les claquements)"""
import json, os, subprocess, argparse
import numpy as np
from scipy.signal import butter, sosfilt, lfilter

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--lufs", type=float, default=-14.0); ap.add_argument("--ceil", type=float, default=-3.5); A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build"); os.makedirs(B, exist_ok=True)
C = json.load(open(os.path.join(V, "press.json"))); SJ = json.load(open(os.path.join(V, "sim.json")))
FPS = SJ["fps"]; ST = np.array(SJ["stats"], float); NF = len(ST); T = C["total"]; n = int(T * SR) + SR
pairN, pairE, armN, armE, wallN, wallE, wallP, lensN, crushN, spawnN, popF, burstF = ST.T
POPS = SJ["pops"]; CR = np.array(SJ["crush"], float) if SJ["crush"] else np.zeros((0, 4))
RC = C["RC"]; TB = C.get("burst", 1e9)
rng = np.random.default_rng(C.get("seed", 1) + 202)
out = np.zeros((n, 2))

def pan2(p):  # p dans [-1, 1] -> gains gauche/droite (puissance constante)
    a = (np.clip(p, -1, 1) + 1) * np.pi / 4; return np.cos(a), np.sin(a)

def add(x, t, amp, pan=0.0):
    i0 = int(t * SR)
    if i0 < 0: x = x[-i0:]; i0 = 0
    e = min(n, i0 + len(x)) - i0
    if e <= 0: return
    gl, gr = pan2(pan); out[i0:i0 + e, 0] += x[:e] * amp * gl; out[i0:i0 + e, 1] += x[:e] * amp * gr

def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)

def reson(f, dec, L):  # bruit très court dans un résonateur : clic de bille en plastique
    x = np.zeros(L); k = int(SR * .0012); x[:k] = rng.standard_normal(k) * np.hanning(2 * k)[k:]
    r = np.exp(-1 / (dec * SR)); w = 2 * np.pi * f / SR
    y = lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x); return y / (np.abs(y).max() + 1e-9)

BANK_HI = [reson(rng.uniform(2600, 7500), rng.uniform(.002, .005), int(SR * .03)) for _ in range(160)]
BANK_LO = [reson(rng.uniform(1200, 3000), rng.uniform(.004, .009), int(SR * .05)) for _ in range(80)]
BANK_GLASS = [reson(rng.uniform(3500, 10500), rng.uniform(.01, .035), int(SR * .12)) for _ in range(60)]

def crunch():  # craquement d'une boule écrasée : bruit filtré très court + petit choc
    L = int(SR * rng.uniform(.006, .016)); x = rng.standard_normal(L) * np.exp(-np.arange(L) / (L * .28))
    lo = rng.uniform(500, 2200); y = bp(x, lo, min(lo * rng.uniform(2.5, 6), 16000))
    return y / (np.abs(y).max() + 1e-9)
BANK_CR = [crunch() for _ in range(120)]

def plip(f0):  # petite bulle qui naît (« plip » qui monte)
    L = int(SR * .07); tt = np.arange(L) / SR; f = f0 * (1 + 1.6 * tt / .07)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .018) * (1 - np.exp(-tt / .0015)); return y

# 1) chocs (rares au début, nuée ensuite)
def scatter(counts, energy, pans, bank, k_count, cap, gain, spread, vref):
    for f in range(NF):
        c = counts[f]
        if c <= 0: continue
        m = min(cap, rng.poisson(min(cap * 2, c * k_count)))
        if m == 0: continue
        vavg = energy[f] / c; amp0 = gain * min(1.5, (vavg / vref) ** .8); t0 = f / FPS
        for _ in range(m):
            p = pans[f] if np.ndim(pans) else pans
            add(bank[rng.integers(len(bank))], t0 + rng.uniform(0, 1 / FPS), amp0 * rng.uniform(.25, 1) ** 2, p + rng.normal(0, spread))
# quand le cercle est plein, les chocs se fondent en un léger souffle (la référence reste calme entre deux écrasements)
k_pair = np.where(np.arange(NF) / FPS < TB, 1.0, .35) / np.sqrt(1 + pairN / 150)
scatter(pairN, pairE * k_pair, 0.0, BANK_HI, .03, 5, .07, .55, 260)
scatter(wallN, wallE / np.sqrt(1 + wallN / 15), wallP, BANK_LO, .25, 3, .09, .2, 300)

def env_from(vals, smooth=.03):
    tt = np.arange(n) / SR; e = np.interp(tt, np.arange(NF) / FPS, vals); k = int(smooth * SR)
    return np.convolve(e, np.ones(k) / k, mode="same") if k > 1 else e
# souffle de fond quand le cercle est plein (agitation générale)
haze = bp(rng.standard_normal(n), 2500, 12000) * env_from(np.clip(pairE / (np.percentile(pairE, 99) + 1e-9), 0, 1) ** .7, .08) * .008
out[:, 0] += haze; out[:, 1] += np.roll(haze, 37)

# 2) écrasements : pour chaque cycle, du premier craquement jusqu'au pop
pop_t = [p[0] for p in POPS]
cyc = []   # (t début, t pop, nb écrasées, x moyen, pop)
for p in POPS:
    tp = p[0]; sel = (CR[:, 0] <= tp + 1e-6) & (CR[:, 0] > tp - 1.6) if len(CR) else np.zeros(0, bool)
    prev = [q for q in pop_t if q < tp - 1e-6]
    if prev: sel &= CR[:, 0] > prev[-1] + 1e-6
    k = int(sel.sum()); t0 = float(CR[sel, 0].min()) if k else tp - .3
    cyc.append((t0, tp, k, float(CR[sel, 1].mean()) if k else p[1], p))
kmax = max(1, max(c[2] for c in cyc if not c[4][6]))
rum_noise = bp(rng.standard_normal(n), 35, 260, 3); sq_lo = bp(rng.standard_normal(n), 250, 3000); sq_hi = bp(rng.standard_normal(n), 3000, 13000)
for t0, tp, k, xm, p in cyc:
    final = bool(p[6]); w = min(1.0, (k / kmax) ** .5); dur = max(.25, tp - t0); pan = np.clip(xm / RC, -1, 1) * .7
    # grondement qui monte pendant que les bras serrent
    L = int((dur + .12) * SR); i0 = int(t0 * SR); tt = np.arange(L) / SR; u = np.clip(tt / dur, 0, 1)
    envr = (u ** 1.3) * np.exp(-np.maximum(0, tt - dur) / .05) * (.35 + .65 * w)
    seg = rum_noise[i0:i0 + L] if i0 + L <= n else np.zeros(L)
    mod = 1 + .5 * np.sin(2 * np.pi * (22 + 18 * u) * tt)          # grain mécanique
    add(seg * envr * mod * 1.3, t0, .55, pan * .5)
    # pression : bruit large bande qui enfle jusqu'au pop (le « bloc » rouge du spectre de la référence)
    sq = (sq_lo[i0:i0 + L] + .45 * sq_hi[i0:i0 + L]) if i0 + L <= n else np.zeros(L)
    add(sq * envr * (.25 + .75 * w), t0, .16, pan * .6)
    # craquements : répartis jusqu'au pop, de plus en plus serrés
    m = min(420, max(1, int(k * (1.0 if k < 60 else .8))))
    for j in range(m):
        uu = rng.uniform(0, 1) ** .65; tj = t0 + uu * dur
        add(BANK_CR[rng.integers(len(BANK_CR))], tj, (.08 + .16 * w) * (.4 + .6 * uu) * rng.uniform(.3, 1), pan + rng.normal(0, .3))
    # 3) le pop : claquement + bloop + coup sourd
    ns = p[5]; s = min(1.0, .45 + .55 * np.log1p(ns) / np.log1p(600)); px = np.clip(p[8] / RC, -1, 1) * .7
    Lc = int(SR * .06); cr = rng.standard_normal(Lc) * np.exp(-np.arange(Lc) / (SR * .006)); cr = bp(cr, 1800, 14000); cr[:48] *= np.linspace(0, 1, 48); cr /= np.abs(cr).max()   # attaque de 1 ms : moins de dépassement après l'AAC
    add(cr, tp, .55 * s, px)
    Lb = int(SR * .16); tt = np.arange(Lb) / SR; f = 430 + 330 * (1 - np.exp(-tt / .03)) + (60 if final else 0)
    bl = (np.sin(2 * np.pi * np.cumsum(f) / SR) + .35 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-tt / .045) * (1 - np.exp(-tt / .002))
    add(bl / np.abs(bl).max(), tp + .005, .5 * s * (1.25 if final else 1), px)
    Lt = int(SR * .3); tt = np.arange(Lt) / SR; th = np.sin(2 * np.pi * 68 * tt * (1 - tt * .9)) * np.exp(-tt / .07)
    add(th, tp, .6 * s * (1.3 if final else 1), px * .4)
    # naissances : petites bulles pendant que la nouvelle couleur apparaît
    nb = int(min(60, 6 + ns * .1)) if not final else 90; dsp = (C.get("finalDur", .45) if final else min(.22, .08 + ns * .0003)) + .05
    for j in range(nb):
        tj = tp + C.get("spawnDelay", .08) + rng.uniform(0, 1) ** 1.3 * dsp
        add(plip(rng.uniform(700, 1900)), tj, .07 * rng.uniform(.4, 1) * (1.2 if final else 1), px + rng.normal(0, .35))

# 4) éclatement du cercle : verre qui se brise + boum ; puis envol (souffle)
if TB < T:
    for j in range(170):
        tj = TB + rng.uniform(0, 1) ** 2.2 * .55; a = rng.uniform(-1, 1)
        add(BANK_GLASS[rng.integers(len(BANK_GLASS))], tj, .16 * rng.uniform(.2, 1) ** 1.5 * (1 - (tj - TB) / .7), a)
    Ln = int(SR * .5); x = bp(rng.standard_normal(Ln), 1500, 14000) * np.exp(-np.arange(Ln) / (SR * .09)); add(x / np.abs(x).max(), TB, .35)
    Lt = int(SR * .9); tt = np.arange(Lt) / SR; boom = np.sin(2 * np.pi * 52 * tt * (1 - tt * .5)) * np.exp(-tt / .22) * (1 - np.exp(-tt / .004))
    add(boom, TB, .8)
    # souffle de l'envol (bruit qui monte puis s'éteint)
    Lw = int(SR * 2.6); tt = np.arange(Lw) / SR; wn = rng.standard_normal(Lw); fc = 300 + 2200 * np.sin(np.pi * np.clip(tt / 2.6, 0, 1)) ** 2
    y = np.zeros(Lw)
    for s0 in range(0, Lw, 2400):   # filtre qui glisse, par blocs
        s1 = min(Lw, s0 + 2400); y[s0:s1] = bp(wn[max(0, s0 - 2400):s1], fc[s0] * .5, min(fc[s0] * 2, 20000))[-(s1 - s0):]
    y *= np.sin(np.pi * np.clip(tt / 2.6, 0, 1)) ** 1.5; add(y / (np.abs(y).max() + 1e-9), TB + .1, .2)

fi = int(.01 * SR); out[:fi] *= np.linspace(0, 1, fi)[:, None]; out = out[: int(T * SR)]; fo = int(.5 * SR); out[-fo:] *= np.linspace(1, 0, fo)[:, None]

def wav(p, x):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def lufs(x):
    p = os.path.join(B, "_tmp.wav"); wav(p, x)
    o = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    os.remove(p); return float([l for l in o.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def limit(x, ceil=10 ** (A.ceil / 20)):
    from scipy.signal import resample_poly
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    y = resample_poly(x, 4, 1, axis=0); env = np.max(np.abs(y), axis=1)
    if env.max() <= ceil: return x
    L = 4 * int(.003 * SR); req = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    g = uniform_filter1d(minimum_filter1d(req, L), L); g = uniform_filter1d(minimum_filter1d(g, L), L)
    return resample_poly(y * g[:, None], 1, 4, axis=0)[: len(x)]
mix = out
for _ in range(4):   # gain puis limiteur, jusqu'à tomber juste (± 0,3 dB)
    I0 = lufs(mix)
    if abs(I0 - A.lufs) < .3: break
    mix = limit(mix * 10 ** ((A.lufs - I0) / 20))
I1 = lufs(mix); p = os.path.join(B, "audio.m4a")
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "256k", p], input=np.clip(mix, -1, 1).astype(np.float32).tobytes(), check=True)
print(f"bruitages : {I1:.1f} LUFS ; crête {20 * np.log10(np.max(np.abs(mix)) + 1e-9):.1f} dBFS ; {len(cyc)} pops ; écrit {p}")
