"""Bande-son des vidéos « 5 anneaux avant le drop » (studio/drop.html) : la musique de l'utilisateur, séparée en couches (Demucs : voix, autres, basse, batterie),
s'ouvre anneau après anneau (son étouffé « derrière les murs » au départ, le drop complet quand le 5ᵉ anneau casse), puis se referme quand les anneaux se reforment (boucle).
usage : python3 py/mix_drop.py <video> --music enregistrement.mp4 --stems dossier_des_couches [--at 0] [--sfx 1]
  - le dossier des couches contient vocals.wav, other.wav, bass.wav, drums.wav, alignés sur la musique à partir de --at (voir docs/STORY_MODE.md § « 5 anneaux avant le drop ») ;
  - les états du son sont dans drop.json → "layers" (un état par nombre d'anneaux ouverts, 0 à 5) ;
  - lit videos/<v>/build/timeline.json (écrit par render.cjs). Sorties : build/audio.m4a (−14 LUFS, crêtes −2 dBTP) et build/audio_sans_musique.m4a."""
import json, os, subprocess, argparse
import numpy as np
from scipy.signal import butter, sosfiltfilt

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--music", required=True); ap.add_argument("--stems", required=True)
ap.add_argument("--at", type=float, default=0.0); ap.add_argument("--sfx", type=float, default=1.0, help="niveau des bruitages (1 = normal)"); ap.add_argument("--dump", action="store_true", help="écrit aussi build/_musique.wav et build/_bruitages.wav (contrôle)")
A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build")
C = json.load(open(os.path.join(V, "drop.json"))); tl = json.load(open(os.path.join(B, "timeline.json"))); T = tl["total"]; n = int(T * SR) + 1
rng = np.random.default_rng(11)

def decode(path, ss=None):
    cmd = ["ffmpeg", "-v", "error"] + (["-ss", f"{ss}"] if ss else []) + ["-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
    y = np.zeros((n, 2)); y[:min(n, len(x))] = x[:n]; return y

# ---------- musique par couches ----------
full = decode(A.music, A.at)
stems = {k: decode(os.path.join(A.stems, k + ".wav")) for k in ("vocals", "other", "bass", "drums")}
LAY = C.get("layers") or [
    {"stems": ["other", "vocals"], "lp": 450, "width": .2, "db": 3},
    {"stems": ["other", "vocals"], "lp": 900, "width": .35, "db": 2},
    {"stems": ["other", "vocals"], "lp": 1800, "width": .5, "db": 1},
    {"stems": ["other", "vocals"], "lp": 4000, "width": .7, "db": 0},
    {"stems": ["other", "vocals"], "lp": None, "width": 1, "db": 0},
    {"stems": "full", "lp": None, "width": 1, "db": 0}]
def state_sig(L):
    x = full.copy() if L["stems"] == "full" else sum(stems[k] for k in L["stems"])
    if L.get("lp"): x = sosfiltfilt(butter(2, L["lp"], "low", fs=SR, output="sos"), x, axis=0)
    w = L.get("width", 1); m, s = (x[:, 0] + x[:, 1]) / 2, (x[:, 0] - x[:, 1]) / 2 * w; x = np.stack([m + s, m - s], 1)
    return x * 10 ** (L.get("db", 0) / 20)
X = [state_sig(L) for L in LAY]
# nombre d'anneaux ouverts au cours du temps : +1 à chaque anneau brisé, −1 quand un anneau s'est reformé
ev = sorted([(b["t"], +1) for b in tl["breaks"]] + [(r["t"] + .26, -1) for r in tl["reform"]])
times, states, s = [0.0], [0], 0
for t, d in ev: s = max(0, min(len(LAY) - 1, s + d)); times.append(t); states.append(s)
ta = np.arange(n) / SR; music = np.zeros((n, 2)); XF = .012
for k in range(len(LAY)):
    kt, kg = [], []
    for i, (t, st) in enumerate(zip(times, states)):
        g = 1.0 if st == k else 0.0
        if i == 0: kt.append(-1.0); kg.append(g); continue
        kt += [t - XF, t]; kg += [kg[-1], g]                  # fondu de 12 ms qui finit pile sur l'instant de la casse
    kt.append(T + 1); kg.append(kg[-1]); g = np.interp(ta, kt, kg)
    if g.any(): music += X[k] * g[:, None]
music[:int(.006 * SR)] *= np.linspace(0, 1, int(.006 * SR))[:, None]; nf = int(.25 * SR); music[-nf:] *= np.linspace(1, 0, nf)[:, None]
print("états du son :", " → ".join(f"{st}@{t:.2f}s" for t, st in zip(times, states)))

# ---------- bruitages ----------
sfx = np.zeros((n, 2))
def place(sig, t, g=1.0, pan=0.0):
    i = int(t * SR)
    if i >= n or i + len(sig) <= 0: return
    if i < 0: sig, i = sig[-i:], 0
    s = sig[: n - i] * g; l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    sfx[i:i + len(s), 0] += s * l * 1.414; sfx[i:i + len(s), 1] += s * r * 1.414
def lp1(x, a):
    y = np.zeros_like(x); v = 0.0
    for i in range(len(x)): v += a * (x[i] - v); y[i] = v
    return y
NOTE = {"E4": 329.63, "G4": 392.0, "A4": 440.0, "B4": 493.88, "D5": 587.33, "E5": 659.25, "G5": 783.99, "A5": 880.0, "B5": 987.77, "D6": 1174.66, "E6": 1318.51}
PENTA = ["E5", "G5", "A5", "B5", "D6", "E6"]
def tok(f, d=.16):          # rebond : petit « tok » de verre accordé (mi mineur pentatonique)
    t = np.arange(int(d * SR)) / SR; e = np.minimum(1, t / .0008) * np.exp(-t * 30)
    s = (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 25) + .25 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 45)) * e
    return s + rng.standard_normal(len(t)) * np.exp(-t * 900) * .3
def shatter(big=1.0):       # anneau qui casse : verre (bruit aigu + partiels inharmoniques) + coup sourd
    d = .9 + .6 * big; t = np.arange(int(d * SR)) / SR
    nz = rng.standard_normal(len(t)); hi = nz - lp1(nz, .25); crack = hi * np.exp(-t * (26 - 8 * big)) * .7
    parts = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * rng.uniform(6, 14)) for f in rng.uniform(2200, 7400, 9)) * .09
    thump = np.sin(2 * np.pi * (70 + 90 * np.exp(-t * 30)) * t) * np.exp(-t * 11) * .8 * big
    return (crack + parts + thump) * np.minimum(1, t / .0015)
def boom():
    d = 1.8; t = np.arange(int(d * SR)) / SR
    low = np.sin(2 * np.pi * (44 + 70 * np.exp(-t * 9)) * t) * np.exp(-t * 2.8)
    nz = rng.standard_normal(len(t)); nz = lp1(nz, .12) * np.exp(-t * 6) * 1.6
    return (low + nz * .5) * np.minimum(1, t / .003)
def riser(d):               # souffle qui monte avant le drop (coupé net sur le drop)
    t = np.arange(int(d * SR)) / SR; nz = rng.standard_normal(len(t)); a = np.linspace(.02, .32, len(t)) ** 1.5
    y = np.zeros_like(nz); v = 0.0; w = 0.0
    for i in range(len(nz)): v += a[i] * (nz[i] - v); w += a[i] * (v - w); y[i] = v - w
    return y * (t / d) ** 2.2 * 2.0
def chime(f, d=.9):
    t = np.arange(int(d * SR)) / SR; e = np.minimum(1, t / .002) * np.exp(-t * 4.5)
    return (np.sin(2 * np.pi * f * t) + .4 * np.sin(2 * np.pi * f * 2.01 * t) * np.exp(-t * 3) + .15 * np.sin(2 * np.pi * f * 3 * t) * np.exp(-t * 6)) * e
def pop(f):
    d = .09; t = np.arange(int(d * SR)) / SR; fr = f * (1 + .5 * (1 - np.exp(-t * 90))); ph = 2 * np.pi * np.cumsum(fr) / SR
    return np.sin(ph) * np.exp(-t * 42) * np.minimum(1, t / .0015) + rng.standard_normal(len(t)) * np.exp(-t * 900) * .12
def tick():
    d = .012; t = np.arange(int(d * SR)) / SR; f = rng.uniform(2600, 5200)
    return np.sin(2 * np.pi * f * t) * np.exp(-t * 520) * .9

for b in tl["bounces"]:
    f = NOTE[PENTA[(b["k"] + rng.integers(0, 2)) % len(PENTA)]] * .5
    place(tok(f), b["t"], .2 * min(1.4, .55 + b["vn"] / 1400), b["pan"] * .6)
for b in tl["breaks"]:
    last = b["k"] == len(tl["breaks"]) - 1
    place(shatter(1.0 if last else .5 + .1 * b["k"]), b["t"] - .004, .32 if last else .28, b["pan"] * .5)
    if last: place(boom(), b["t"], .42); place(riser(1.7), b["t"] - 1.7, .2)
place(boom(), tl["boom"], .4); place(shatter(1.0), tl["boom"], .26)
CH = ["E5", "G5", "A5", "B5", "E6"]
for i, r in enumerate(sorted(tl["reform"], key=lambda r: r["t"])):
    place(chime(NOTE[CH[i]]), r["t"] + .26, .11); place(riser(.26), r["t"], .05)
place(chime(NOTE["E5"] * .5, 1.2), tl["appear"], .14)
pp = np.array([p["t"] for p in tl["pops"]])
for p in tl["pops"]:
    dens = np.sum(np.abs(pp - p["t"]) < .1) / .2
    place(pop(NOTE[PENTA[rng.integers(len(PENTA))]]), p["t"], .12 / max(1.0, np.sqrt(dens / 8)), p["pan"] * .7)
for w in tl["walls"]: place(tick(), w["t"], .05, w["pan"] * .7)
sfx *= A.sfx

# ---------- niveaux ----------
def wav(p, x):
    y = np.clip(x, -1, 1); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", p], input=y.astype(np.float32).tobytes(), check=True)
def lufs(x):
    p = os.path.join(B, "_tmp.wav"); wav(p, x)
    out = subprocess.run(["ffmpeg", "-v", "info", "-i", p, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr; os.remove(p)
    return float([l for l in out.splitlines() if l.strip().startswith("I:")][-1].split()[1])
def limit(x, ceil=10 ** (-2.0 / 20)):
    from scipy.signal import resample_poly
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    y = resample_poly(x, 4, 1, axis=0); env = np.max(np.abs(y), axis=1)
    if env.max() <= ceil: return x
    L = 4 * int(.003 * SR); req = np.minimum(1.0, ceil / np.maximum(env, 1e-9))
    g = uniform_filter1d(minimum_filter1d(req, L), L); g = uniform_filter1d(minimum_filter1d(g, L), L)
    return resample_poly(y * g[:, None], 1, 4, axis=0)[: len(x)]
def m4a(x, name):
    p = os.path.join(B, name); y = np.clip(x, -1, 1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "aac", "-b:a", "256k", p], input=y.astype(np.float32).tobytes(), check=True); return p
mix = music + sfx * 1.3
if A.dump: wav(os.path.join(B, "_musique.wav"), music); wav(os.path.join(B, "_bruitages.wav"), sfx * 1.3)
Im, Is = lufs(music), lufs(sfx * 1.3); print(f"musique {Im:.1f} LUFS, bruitages {Is:.1f} LUFS (écart {Im - Is:.1f} dB)")
I0 = lufs(mix); mix = limit(mix * 10 ** ((-14 - I0) / 20))
I1 = lufs(sfx); dry = limit(sfx * 10 ** ((-18 - I1) / 20))
print(f"mixage {I0:.1f} LUFS → −14 ; crête {20 * np.log10(np.max(np.abs(mix)) + 1e-9):.1f} dBFS")
print("écrit", m4a(mix, "audio.m4a"), m4a(dry, "audio_sans_musique.m4a"))
