"""Bande-son des vidéos « balle et cercles » : musique découpée sur les temps + bruitages synthétisés (rebonds, franchissements, final).
usage : python3 py/mix_rings.py <video> [--music autre.mp3 --at 12.3]   (lit videos/<v>/build/timeline.json écrit par render.cjs)
sorties : build/audio.m4a (musique + bruitages, −14 LUFS) et build/audio_sans_musique.m4a (bruitages seuls, pour poser le son tendance dans TikTok)."""
import json, os, subprocess, sys, argparse
import numpy as np

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--music"); ap.add_argument("--at", type=float, default=0.0)
ap.add_argument("--sfx", type=float, default=1.0, help="niveau des bruitages (1 = normal)")
ap.add_argument("--duck", type=float, default=None, help="baisse de la musique en dB quand la balle est coincée (entre la fin d'une cascade et la sortie suivante) ; défaut : music.duck_db du rings.json, sinon aucune")
A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build")
tl = json.load(open(os.path.join(B, "timeline.json"))); T = tl["total"]; n = int(T * SR) + 1
rng = np.random.default_rng(7)

def decode(path, ss=None, to=None):
    cmd = ["ffmpeg", "-v", "error"] + (["-ss", f"{ss}"] if ss is not None else []) + (["-to", f"{to}"] if to is not None else []) + ["-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)

def fade(x, a, b):
    x = x.copy(); na, nb = int(a * SR), int(b * SR)
    if na: x[:na] *= np.linspace(0, 1, na)[:, None]
    if nb: x[-nb:] *= np.linspace(1, 0, nb)[:, None]
    return x

# ---------- musique ----------
music = np.zeros((n, 2))
M = tl.get("music") or {}
if A.music:                                   # musique fournie par l'utilisateur : posée telle quelle à partir de --at
    m = decode(A.music, ss=A.at)[:n]; music[:len(m)] = fade(m, .005, 0); music[-int(.9 * SR):] *= np.linspace(1, 0, int(.9 * SR))[:, None]
elif M.get("file"):
    src = os.path.join(ROOT, M["file"])
    for k, (a, b, at) in enumerate(M["parts"]):
        m = decode(src, ss=a, to=b + .012); m = fade(m, .004 if k == 0 else .012, .012)
        i0 = int(at * SR); m = m[: max(0, n - i0)]; music[i0:i0 + len(m)] += m
    nf = int(M.get("fade", .9) * SR); music[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 1.5

# ---------- musique baissée quand la balle est coincée ----------
# pendant chaque pause (rebonds dans un cercle) la musique descend de `duck` dB en 60 ms, puis remonte d'un coup (12 ms) pile à la sortie
duck = A.duck if A.duck is not None else float(M.get("duck_db", 0) or 0)
if duck and np.any(music):
    sh, es, low = tl.get("shots", []), tl.get("escapes", []), 10 ** (duck / 20)
    kt, kg = [0.0], [1.0]
    for k, c in enumerate(sh):
        if k + 1 >= len(es): break
        a, b = c["t1"], es[k + 1]["t"]
        if b - a < .1: continue
        dn, up = min(.06, (b - a) * .3), .012
        kt += [a, a + dn, b - up, b]; kg += [1.0, low, low, 1.0]
    kt.append(T + 1); kg.append(1.0)
    gain = np.interp(np.arange(n) / SR, kt, kg); music *= gain[:, None]
    print(f"musique baissée de {duck:.0f} dB pendant {(len(kg) - 2) // 4} pauses")

# ---------- bruitages ----------
sfx = np.zeros((n, 2))
def place(sig, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= n or i + len(sig) <= 0: return
    s = sig[: n - i] * g; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    sfx[i:i + len(s), 0] += s * l * 1.414; sfx[i:i + len(s), 1] += s * r * 1.414
def env(d, a=.001, k=30.0):
    t = np.arange(int(d * SR)) / SR; return np.minimum(1, t / a) * np.exp(-t * k)
def tok(f):          # petit « tok » de verre : deux partiels + clic filtré
    t = np.arange(int(.12 * SR)) / SR; e = env(.12, .0008, 38)
    s = (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 30)) * e
    c = rng.standard_normal(len(t)) * np.exp(-t * 900) * .35; return s + c
def tick():         # micro-clic de franchissement (granulaire)
    d = .012; t = np.arange(int(d * SR)) / SR; f = rng.uniform(2600, 5200)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 520) * .9 + rng.standard_normal(len(t)) * np.exp(-t * 1500) * .25
def swoosh(d=.28, up=True):
    t = np.arange(int(d * SR)) / SR; w = rng.standard_normal(len(t)); fc = np.linspace(.04, .25, len(t)) if up else np.linspace(.25, .04, len(t))
    y = np.zeros_like(w); a = 0.0
    for i in range(len(w)): a += fc[i] * (w[i] - a); y[i] = a
    return y * np.sin(np.pi * np.minimum(1, t / d)) ** 2 * 2.2
def boom():
    d = 1.6; t = np.arange(int(d * SR)) / SR
    low = np.sin(2 * np.pi * (48 + 60 * np.exp(-t * 9)) * t) * np.exp(-t * 3.2)
    nz = rng.standard_normal(len(t)) * np.exp(-t * 7) * .5
    sh = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) for f in (1568, 1976, 2349, 3136)) * np.exp(-t * 2.4) * .08
    return (low * .9 + nz * .45 + sh) * np.minimum(1, t / .003)

for b in tl.get("bounces", []):
    place(tok(rng.uniform(1150, 1500) if not b.get("first") else 900), b["t"], .22 if not b.get("first") else .3, b.get("pan", 0) * .6)
br = np.array(tl.get("breaks", []))
for i, t in enumerate(br):
    dens = np.sum(np.abs(br - t) < .05) / .1            # franchissements par seconde autour de t
    place(tick(), t, .11 / max(1.0, np.sqrt(dens / 25)), rng.uniform(-.4, .4))
for e in tl.get("escapes", []):
    if e.get("last"): continue
    place(swoosh(.22), e["t"] - .02, .09 if e["n"] > 5 else .06)
if tl.get("final") is not None:
    place(boom(), tl["final"], .55); place(swoosh(.5, False), tl["final"], .12)

def pop(f):          # « pop » des balles qui apparaissent (bulle qui monte) ; petit « tic » pour les simples chocs
    d = .09; t = np.arange(int(d * SR)) / SR; fr = f * (1 + .5 * (1 - np.exp(-t * 90))); ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * np.exp(-t * 42) * np.minimum(1, t / .0015) + rng.standard_normal(len(t)) * np.exp(-t * 900) * .15
NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66]
pp = np.array([p["t"] for p in tl.get("pops", [])])
for p in tl.get("pops", []):
    dens = np.sum(np.abs(pp - p["t"]) < .1) / .2
    g = (.13 if p["k"] == "spawn" else .05) / max(1.0, np.sqrt(dens / 8))
    place(pop(NOTES[rng.integers(len(NOTES))] * (1 if p["k"] == "spawn" else 2)), p["t"], g, p.get("pan", 0) * .7)

sfx *= A.sfx
def lufs_gain(x, target):
    p = os.path.join(B, "_tmp.wav"); wav(p, x)
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = float([l for l in out.splitlines() if l.strip().startswith("I:")][-1].split()[1]); os.remove(p); return 10 ** ((target - I) / 20), I
def wav(p, x):
    y = np.clip(x, -1, 1); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=y.astype(np.float32).tobytes(), check=True)
def m4a(x, name):
    p = os.path.join(B, name); y = np.clip(x, -1, 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "256k", p], input=y.astype(np.float32).tobytes(), check=True); return p

def limit(x, ceil=10 ** (-2.0 / 20)):           # limiteur « true peak » : suréchantillonnage ×4, gain anticipé, crêtes ≤ −2 dBTP
    from scipy.signal import resample_poly
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    y = resample_poly(x, 4, 1, axis=0); env = np.max(np.abs(y), axis=1)
    if env.max() <= ceil: return x
    L = 4 * int(.003 * SR); req = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    g = uniform_filter1d(minimum_filter1d(req, L), L); g = uniform_filter1d(minimum_filter1d(g, L), L)
    return resample_poly(y * g[:, None], 1, 4, axis=0)[: len(x)]
mix = music + sfx * (1.4 if np.any(music) else 1.0)
if np.any(music):
    _, Im = lufs_gain(music, -14.0); _, Is = lufs_gain(sfx * 1.4, -14.0); print(f"musique {Im:.1f} LUFS, bruitages {Is:.1f} LUFS (écart {Im-Is:.1f} dB)")
g, I0 = lufs_gain(mix, -14.0); mix = limit(mix * g)
g2, I1 = lufs_gain(sfx, -18.0); dry = limit(sfx * g2)
print(f"mixage : {I0:.1f} LUFS avant réglage, gain {20*np.log10(g):+.1f} dB ; crête {20*np.log10(np.max(np.abs(mix))+1e-9):.1f} dBFS")
print("écrit", m4a(mix, "audio.m4a"), m4a(dry, "audio_sans_musique.m4a"))
