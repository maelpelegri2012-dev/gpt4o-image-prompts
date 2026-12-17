"""Bande-son des vidéos « Creuse ! » (studio/dig.html) : la musique de l'utilisateur en entier + coups de pioche (terre ou roche), pioches qui tombent, percée finale.
usage : python3 py/mix_dig.py <video> --music enregistrement.mp4 [--at 4.2026] [--sfx 1]
lit videos/<v>/build/timeline.json (écrit par render.cjs) ; sorties build/audio.m4a (−14 LUFS, crêtes −2 dBTP) et build/audio_sans_musique.m4a (bruitages seuls)."""
import json, os, subprocess, argparse
import numpy as np

SR = 48000
ap = argparse.ArgumentParser(); ap.add_argument("vid"); ap.add_argument("--music", required=True); ap.add_argument("--at", type=float, default=0.0)
ap.add_argument("--sfx", type=float, default=1.0, help="niveau des bruitages (1 = normal)")
A = ap.parse_args()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); V = os.path.join(ROOT, "videos", A.vid); B = os.path.join(V, "build")
tl = json.load(open(os.path.join(B, "timeline.json"))); T = tl["total"]; n = int(T * SR) + 1
rng = np.random.default_rng(5)

def decode(path, ss=None):
    cmd = ["ffmpeg", "-v", "error"] + (["-ss", f"{ss}"] if ss else []) + ["-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
    y = np.zeros((n, 2)); y[:min(n, len(x))] = x[:n]; return y
music = decode(A.music, A.at); music[:int(.005 * SR)] *= np.linspace(0, 1, int(.005 * SR))[:, None]
nf = int(.6 * SR); music[-nf:] *= np.linspace(1, 0, nf)[:, None] ** 1.5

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
def dirt():                 # pioche dans la terre : coup sourd + terre qui s'émiette
    d = .35; t = np.arange(int(d * SR)) / SR; nz = rng.standard_normal(len(t))
    thud = np.sin(2 * np.pi * (95 + 60 * np.exp(-t * 40)) * t) * np.exp(-t * 26)
    crunch = lp1(nz, .18) * np.exp(-t * 14) * 1.6 + (nz - lp1(nz, .5)) * np.exp(-t * 60) * .25
    return (thud * .9 + crunch * .7) * np.minimum(1, t / .001)
def rock(stuck=False):      # pioche dans la roche : « tchink » métallique + éclats
    d = .45; t = np.arange(int(d * SR)) / SR; nz = rng.standard_normal(len(t))
    ring = sum(np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-t * k) for f, k in ((rng.uniform(2300, 2600), 16), (rng.uniform(3500, 3900), 22), (rng.uniform(5200, 5800), 30))) * (.32 if stuck else .22)
    hit = (nz - lp1(nz, .4)) * np.exp(-t * 70) * .8 + np.sin(2 * np.pi * 140 * t) * np.exp(-t * 35) * .5
    grit = (nz - lp1(nz, .3)) * np.exp(-t * 18) * .18
    return (ring + hit + grit) * np.minimum(1, t / .0008)
def addz(a, b):             # somme de deux sons de longueurs différentes
    o = np.zeros(max(len(a), len(b))); o[:len(a)] += a; o[:len(b)] += b; return o
def clatter():              # pioche lâchée : bois + métal qui rebondit
    out = np.zeros(int(.8 * SR))
    for k, (dt, g) in enumerate(((0, 1), (.13, .55), (.22, .3))):
        s = addz(rock() * g * .7, dirt() * g * .3); i = int(dt * SR); out[i:i + len(s)] += s[: len(out) - i]
    return out
def boom():
    d = 2.0; t = np.arange(int(d * SR)) / SR
    low = np.sin(2 * np.pi * (40 + 70 * np.exp(-t * 8)) * t) * np.exp(-t * 2.4)
    nz = rng.standard_normal(len(t)); rub = lp1(nz, .1) * np.exp(-t * 2.2) * 1.8
    return (low + rub * .6) * np.minimum(1, t / .002)
def riser(d):
    t = np.arange(int(d * SR)) / SR; nz = rng.standard_normal(len(t)); a = np.linspace(.015, .3, len(t)) ** 1.6
    y = np.zeros_like(nz); v = w = 0.0
    for i in range(len(nz)): v += a[i] * (nz[i] - v); w += a[i] * (v - w); y[i] = v - w
    return y * (t / d) ** 2 * 2.2
def shine():                # éclat de lumière à la percée (accord doux qui s'ouvre)
    d = 2.2; t = np.arange(int(d * SR)) / SR
    return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 1.6) * (1 - np.exp(-t * 30)) for f in (659.25, 830.61, 987.77, 1318.5)) * .25

ST = tl["strikes"]; tt = np.array([s["t"] for s in ST])
for s in ST:
    if s["fin"]: continue
    same = np.sum(np.abs(tt - s["t"]) < .02)                       # coups simultanés : on baisse chacun
    g = (1.0 if s["main"] else .55) * (1 if s["vis"] else .3) / np.sqrt(same)
    sig = rock(s["stuck"]) if s["hard"] else dirt()
    place(sig, s["t"] - .002, .32 * g, s["pan"] * .7)
fin = [s for s in ST if s["fin"]][0]["t"]
place(riser(1.6), fin - 1.6, .16)
place(rock(True), fin - .002, .5); place(boom(), fin, .55); place(shine(), fin + .05, .12)
for i in range(18): place(addz(dirt() * .5, rock() * .3), fin + .15 + rng.uniform(0, 1.1), .12 * rng.uniform(.4, 1), rng.uniform(.1, .8))
for d in tl["drops"]: place(clatter(), d["t"], .18, -.2)
sfx *= A.sfx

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
Im, Is = lufs(music), lufs(sfx); print(f"musique {Im:.1f} LUFS, bruitages {Is:.1f} LUFS (écart {Im - Is:.1f} dB)")
mix = music + sfx; I0 = lufs(mix); mix = limit(mix * 10 ** ((-14 - I0) / 20))
I1 = lufs(sfx); dry = limit(sfx * 10 ** ((-18 - I1) / 20))
print(f"mixage {I0:.1f} LUFS → −14 ; crête {20 * np.log10(np.max(np.abs(mix)) + 1e-9):.1f} dBFS")
print("écrit", m4a(mix, "audio.m4a"), m4a(dry, "audio_sans_musique.m4a"))
