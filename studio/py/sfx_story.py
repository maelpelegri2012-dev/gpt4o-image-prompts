"""Bande-son d'une histoire muette : bruitages seulement (ni voix, ni musique).
usage : python3 py/sfx_story.py <video>   -> videos/<video>/build/audio.m4a  (+ mix.wav)
Lit build/timeline.json : {total, sfx:[{t,k,v,pan,r}], beds:[{t0,t1,k,v}]}"""
import json, os, subprocess, sys, wave
import numpy as np
from scipy import signal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import build
B = build(); SR = 44100
rng = np.random.default_rng(7)
tl = json.load(open(os.path.join(B, "timeline.json"))); TOTAL = tl["total"]; N = int((TOTAL + 1.0) * SR)

# ------------------------------------------------------------------ outils DSP
def tt(n): return np.arange(n) / SR
def sosf(x, kind, fc, o=2): return signal.sosfilt(signal.butter(o, np.clip(fc, 20, SR / 2 - 300), btype=kind, fs=SR, output="sos"), x)
def lp(x, fc, o=2): return sosf(x, "low", fc, o)
def hp(x, fc, o=2): return sosf(x, "high", fc, o)
def bp(x, f0, f1, o=2): return signal.sosfilt(signal.butter(o, [max(20, f0), min(SR / 2 - 300, f1)], btype="band", fs=SR, output="sos"), x)
def ex(n, tau): return np.exp(-tt(n) / tau)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def noise(n): return rng.standard_normal(n)
def fit(x, n): return np.pad(x, (0, max(0, n - len(x))))[:n]
def norm(x, p=1.0): m = np.abs(x).max(); return x * (p / m) if m > 0 else x
def bus(): return np.zeros((2, N))
def place(b, sig, t, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if i >= N: return
    if i < 0: sig = sig[-i:]; i = 0
    e = min(N, i + len(sig))
    if e <= i: return
    s = sig[: e - i] * gain; a = (np.clip(pan, -1, 1) + 1) * np.pi / 4
    b[0, i:e] += s * np.cos(a); b[1, i:e] += s * np.sin(a)
def sweep(dur, f0, f1, q=1.4, shape="swell"):
    n = int(dur * SR); x = noise(n); y = np.zeros(n); zi = None; ch = 441
    for s in range(0, n, ch):
        e = min(n, s + ch); u = (s + e) / 2 / n; f = f0 * (f1 / f0) ** u
        sos = signal.butter(2, [max(30, f / (1 + 1 / q)), min(SR / 2 - 300, f * (1 + 1 / q))], btype="band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[s:e], zi = signal.sosfilt(sos, x[s:e], zi=zi)
    u = np.linspace(0, 1, n); env = {"swell": np.sin(np.pi * u) ** 2, "rise": u ** 2.2, "fall": (1 - u) ** 2}[shape]
    return norm(y) * env
def bell(f, n, partials=((1, 1, .5), (2.01, .45, .32), (3.03, .25, .2), (4.2, .12, .12)), g=1.0):
    t = tt(n); y = np.zeros(n)
    for r, a, tau in partials: y += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau)
    return y * g * (1 - np.exp(-t * 900))
def thud(n=.3, f0=95, f1=40, tau=.07, g=.8):
    m = int(n * SR); t = tt(m); return (np.sin(2 * np.pi * (f0 - (f0 - f1) * np.minimum(t / .08, 1)) * t) * np.exp(-t / tau) + lp(noise(m), 600) * np.exp(-t / (tau / 2.3)) * .6) * g
def glide(f0, f1, dur, vib=0.0, vf=30, env=None, harm=((1, 1),)):
    n = int(dur * SR); t = tt(n); f = f0 + (f1 - f0) * (t / dur) + vib * np.sin(2 * np.pi * vf * t); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.zeros(n)
    for h, a in harm: y += a * np.sin(ph * h)
    return y * (env if env is not None else np.sin(np.pi * t / dur) ** 1.5)

# ------------------------------------------------------------------ bruitages ponctuels
def sfx_step(r=.5):          # bottes sur pavés
    n = int(.16 * SR); t = tt(n); f = 70 + 40 * r
    return (np.sin(2 * np.pi * (f - 30 * np.minimum(t / .05, 1)) * t) * np.exp(-t / .035) * .55 + bp(noise(n), 1300 + 700 * r, 5200) * np.exp(-t / .011) * .5 + lp(noise(n), 400) * np.exp(-t / .03) * .25)
def sfx_stepg(r=.5):         # sur l'herbe
    n = int(.18 * SR); t = tt(n); return lp(noise(n), 1500 + 600 * r) * np.exp(-t / .04) * .5 + np.sin(2 * np.pi * 70 * t) * np.exp(-t / .03) * .25
def sfx_pad():               # pattes de chat
    n = int(.1 * SR); return lp(noise(n), 900) * ex(n, .02) * .22
def sfx_pop():
    n = int(.1 * SR); t = tt(n); return np.sin(2 * np.pi * (480 + 4200 * t) * t) * np.exp(-t * 30) * .45
def sfx_pop_hi():
    n = int(.16 * SR); t = tt(n); return (np.sin(2 * np.pi * (700 + 3800 * t) * t) * np.exp(-t * 18) * .5 + bp(noise(n), 3000, 8000) * np.exp(-t * 60) * .15)
def sfx_ding(): n = int(1.1 * SR); return bell(1318.5, n, g=.3) + bell(1975.5, n, g=.18)
def sfx_heart():
    y = np.zeros(int(.9 * SR))
    for o, f in ((0, 1568), (.11, 2093)): n = int(.6 * SR); t = tt(n); b = (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t / .16) * .28; i = int(o * SR); y[i:i + n] += b[: len(y) - i]
    return y
def sfx_sting():              # « boing » de surprise
    n = int(.8 * SR); t = tt(n); f = 230 + 520 * np.exp(-t / .1) + 40 * np.sin(2 * np.pi * 26 * t) * np.exp(-t / .25); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .22) * .5
    y += .25 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * np.exp(-t / .12)
    out = np.zeros(n); out += y; th = thud(.4, 80, 38, .09, .9); out[: len(th)] += th * .8
    return out
def sfx_sting2():             # deux coups sourds : le soupçon
    out = np.zeros(int(.8 * SR))
    for o, f in ((0, 70), (.24, 55)): th = thud(.5, f + 20, f - 15, .12, .85); i = int(o * SR); out[i:i + len(th)] += th
    return out
def sfx_squeak(r=None):
    f = rng.uniform(2600, 3600); y = glide(f, f * 1.45, .09, vib=120, vf=40) * .26; y2 = glide(f * 1.2, f * .95, .07, vib=80, vf=35) * .2
    out = np.zeros(int(.32 * SR)); out[: len(y)] += y; i = int(.12 * SR); out[i:i + len(y2)] += y2; return out
def sfx_squeak_chorus():
    out = np.zeros(int(1.4 * SR))
    for k in range(9):
        s = sfx_squeak() * rng.uniform(.4, .9); i = int(rng.uniform(0, 1.0) * SR); out[i:i + len(s)] += s[: len(out) - i]
    return out
def sfx_meow():
    dur = .72; n = int(dur * SR); t = tt(n); u = t / dur; f0 = 430 + 260 * np.sin(np.pi * np.minimum(u * 1.15, 1)) - 90 * u
    src = np.zeros(n); ph = 2 * np.pi * np.cumsum(f0) / SR
    for h in range(1, 14): src += np.sin(ph * h) / h ** .85
    y = bp(src, 650, 1150) * 1.0 + bp(src, 1700, 2600) * .7 + bp(src, 3200, 4200) * .25
    env = np.sin(np.pi * np.minimum(u * 1.0, 1)) ** .7 * (1 - u * .3)
    return norm(y) * env * .4
def sfx_whoosh(): return sweep(.36, 380, 5200, 1.0, "swell") * .75
def sfx_whirr(): return sweep(.9, 500, 3800, 1.2, "swell") * .5
def sfx_brick_pick():
    n = int(.2 * SR); t = tt(n); return (bp(noise(n), 900, 3800) * np.exp(-t / .02) * .6 + np.sin(2 * np.pi * 780 * t) * np.exp(-t / .03) * .22 + fit(thud(.2, 120, 60, .04, .5), n))
def sfx_brick_place():
    n = int(.5 * SR); t = tt(n); y = fit(thud(.4, 110, 45, .09, .85), n) + bp(noise(n), 700, 3200) * np.exp(-t / .03) * .7 + np.sin(2 * np.pi * 820 * t) * np.exp(-t / .09) * .3 + np.sin(2 * np.pi * 1230 * t) * np.exp(-t / .06) * .15
    y[int(.05 * SR):] += lp(noise(n - int(.05 * SR)), 2500) * np.exp(-tt(n - int(.05 * SR)) / .06) * .25
    return y
def sfx_scrape():
    n = int(.4 * SR); x = bp(noise(n), 1200, 6500); t = tt(n); rough = .5 + .5 * np.sign(np.sin(2 * np.pi * 52 * t + 3 * np.sin(2 * np.pi * 7 * t))); env = np.sin(np.pi * np.linspace(0, 1, n)) ** .6
    return x * rough * env * .38
def sfx_pat(): n = int(.18 * SR); t = tt(n); return fit(thud(.2, 140, 70, .035, .5), n) + bp(noise(n), 500, 2200) * np.exp(-t / .03) * .5
def sfx_clatter():
    out = np.zeros(int(.9 * SR))
    for k, (o, g) in enumerate(((0, 1.0), (.09, .7), (.17, .5), (.24, .35), (.3, .22))):
        n = int(.25 * SR); t = tt(n); f = rng.uniform(1500, 3200); b = (bp(noise(n), 2000, 7000) * np.exp(-t / .012) * .7 + np.sin(2 * np.pi * f * t) * np.exp(-t / .07) * .4 + np.sin(2 * np.pi * f * 1.77 * t) * np.exp(-t / .045) * .25) * g * .6
        i = int(o * SR); out[i:i + n] += b
    return out
def sfx_gasp_wind(): return sweep(.55, 350, 1600, .8, "swell") * .3
def sfx_thud_soft(): n = int(.18 * SR); t = tt(n); return (np.sin(2 * np.pi * (110 - 50 * t) * t) * np.exp(-t / .045) + lp(noise(n), 500) * np.exp(-t / .02) * .4) * .5
def sfx_thump():
    n = int(.4 * SR); t = tt(n); return fit(thud(.35, 100, 50, .08, .75), n) + lp(noise(n), 1100) * np.exp(-t / .12) * .35
def sfx_clap_burst():
    out = np.zeros(int(1.4 * SR))
    for k in range(16):
        n = int(.12 * SR); b = bp(noise(n), 1100, 4500) * ex(n, .022) * rng.uniform(.3, .7); i = int(rng.uniform(0, 1.0) * SR); out[i:i + n] += b[: len(out) - i]
    return out
def sfx_puff(): n = int(.26 * SR); t = tt(n); return lp(noise(n), 1300) * np.sin(np.pi * np.minimum(t / .22, 1)) ** 1.2 * np.exp(-t / .12) * .5 + hp(noise(n), 3000) * np.exp(-t / .05) * .1
def sfx_owl():
    out = np.zeros(int(1.4 * SR))
    for o in (0, .55):
        h = glide(430, 360, .38, vib=7, vf=9, harm=((1, 1), (2, .25), (3, .08))) * .3 * np.sin(np.pi * np.linspace(0, 1, int(.38 * SR))) ** .8; i = int(o * SR); out[i:i + len(h)] += h
    return lp(out, 1800)
def sfx_cloth(): n = int(.5 * SR); t = tt(n); return (bp(noise(n), 800, 3500) * (rng.random(n // 300 + 2)[np.minimum(np.arange(n) // 300, n // 300 + 1)] ** 2) * np.sin(np.pi * np.linspace(0, 1, n)) ** .8) * .22
def sfx_cloth_soft(): n = int(.3 * SR); t = tt(n); return lp(noise(n), 800) * np.exp(-t / .09) * .45 + fit(thud(.2, 90, 50, .05, .3), n)
def sfx_rustle():
    n = int(1.0 * SR); x = bp(noise(n), 1800, 7500); env = rng.random(n // 400 + 2) ** 3; env = np.interp(np.arange(n), np.arange(len(env)) * 400, env); return x * env * np.sin(np.pi * np.linspace(0, 1, n)) ** .7 * .5
def sfx_thunder():
    n = int(4.2 * SR); t = tt(n); body = lp(noise(n), 130, 3) * np.minimum(t / .5, 1) * np.exp(-t / 1.4); crack = bp(noise(int(.35 * SR)), 700, 3500) * ex(int(.35 * SR), .08)
    roll = lp(noise(n), 260, 2) * (.6 + .4 * np.sin(2 * np.pi * 2.3 * t)) * np.exp(-t / 1.1) * np.minimum(t / .25, 1)
    y = body * 1.6 + roll * .9; y[: len(crack)] += crack * .8; return norm(y) * .85
def sfx_sparkle():
    y = np.zeros(int(.9 * SR))
    for k in range(9):
        n = int(.3 * SR); f = rng.choice([2093, 2637, 3136, 3951, 4699]); t = tt(n); b = np.sin(2 * np.pi * f * t) * np.exp(-t / .07) * rng.uniform(.08, .2); i = int(rng.uniform(0, .5) * SR); y[i:i + n] += b
    return y
def sfx_tada():
    y = np.zeros(int(2.2 * SR))
    for k, m in enumerate((84, 88, 91, 96)): b = bell(mtof(m), int(1.6 * SR), g=.22); i = int(k * .075 * SR); y[i:i + len(b)] += b[: len(y) - i]
    return y
def sfx_bell_tiny():
    y = np.zeros(int(1.0 * SR))
    for o in (0, .08, .19, .3): b = bell(rng.uniform(3600, 4900), int(.5 * SR), partials=((1, 1, .18), (2.7, .4, .09), (5.1, .2, .05)), g=.12); i = int(o * SR); y[i:i + len(b)] += b[: len(y) - i]
    return y
def sfx_chalk(): n = int(.25 * SR); t = tt(n); return fit(thud(.2, 220, 120, .03, .4), n) + bp(noise(n), 1800, 6500) * np.exp(-t / .02) * .5
def sfx_key(): n = int(.035 * SR); f = rng.uniform(1800, 3200); return (bp(noise(n), f, f * 2.2) * ex(n, .005) + np.sin(2 * np.pi * rng.uniform(900, 1400) * tt(n)) * ex(n, .008) * .4) * rng.uniform(.3, .5)

def sfx_coin(r=.5):
    n = int(.5 * SR); t = tt(n); f = 2500 + 900 * r
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / .12) + .55 * np.sin(2 * np.pi * f * 1.51 * t) * np.exp(-t / .09) + .3 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .06) + bp(noise(n), 3000, 9000) * np.exp(-t / .006) * .4) * .3
def sfx_coins():
    out = np.zeros(int(2.0 * SR))
    for k in range(20):
        c = sfx_coin(rng.uniform(0, 1)) * rng.uniform(.35, 1.0); i = int((((k / 20) ** 1.5) * 1.2 + rng.uniform(0, .04)) * SR); out[i:i + len(c)] += c[: len(out) - i]
    return out
def sfx_cha_ching():
    y = np.zeros(int(1.6 * SR)); y[: int(.06 * SR)] += bp(noise(int(.06 * SR)), 700, 4500) * ex(int(.06 * SR), .014) * .6
    for k, f in enumerate((2093, 2637)):
        b = bell(f, int(1.1 * SR), g=.3); o = int((.1 + k * .13) * SR); y[o:o + len(b)] += b[: len(y) - o]
    for k in range(6):
        c = sfx_coin(rng.uniform(0, 1)) * .8; o = int((.28 + k * .05) * SR); y[o:o + len(c)] += c[: len(y) - o]
    return y
def sfx_card_buzz():
    n = int(1.0 * SR); t = tt(n); y = np.zeros(n)
    for o in (0, .27, .54):
        m = int(.2 * SR); tm = tt(m); env = np.sin(np.pi * np.linspace(0, 1, m)) ** .5; b = lp(signal.square(2 * np.pi * 138 * tm) * .5 + signal.square(2 * np.pi * 91 * tm) * .3, 900) * env + bp(noise(m), 250, 1500) * env * .3
        i = int(o * SR); y[i:i + m] += b
    return y * .5
def sfx_door_creak():
    dur = 1.0; n = int(dur * SR); t = tt(n); f = 210 + 70 * (t / dur) + 12 * np.sin(2 * np.pi * 13 * t); ph = 2 * np.pi * np.cumsum(f) / SR; src = np.zeros(n)
    for h in range(1, 9): src += np.sin(ph * h) / h ** .6
    y = bp(src, 350, 2600) * np.sin(np.pi * np.minimum(t / dur, 1)) ** 1.2 * (.6 + .4 * np.sin(2 * np.pi * 7 * t)) + bp(noise(n), 800, 3200) * .08 * np.sin(np.pi * t / dur)
    return norm(y) * .42
def sfx_door_close():
    n = int(.5 * SR); t = tt(n); y = fit(thud(.45, 130, 55, .09, .8), n) + bp(noise(n), 500, 2500) * np.exp(-t / .03) * .5; c = int(.16 * SR); y[c:c + int(.05 * SR)] += bp(noise(int(.05 * SR)), 2000, 6000) * ex(int(.05 * SR), .008) * .6
    return fit(y, n)
def sfx_box_drop(): n = int(.5 * SR); t = tt(n); return fit(thud(.4, 90, 42, .1, .85), n) + lp(noise(n), 1800) * np.exp(-t / .05) * .35
def sfx_heartbeat():
    out = np.zeros(int(1.0 * SR))
    for o, g in ((0, 1.0), (.17, .75)): th = thud(.25, 70, 38, .06, g); i = int(o * SR); out[i:i + len(th)] += lp(th, 220)
    return out * .8
def sfx_lamp_click(): n = int(.12 * SR); t = tt(n); return bp(noise(n), 2000, 7000) * np.exp(-t / .008) * .5 + np.sin(2 * np.pi * 900 * t) * np.exp(-t / .02) * .2
def sfx_scale_tip():
    n = int(.9 * SR); t = tt(n); creak = bp(noise(n), 700, 2500) * (.5 + .5 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * np.minimum(t / .6, 1)) * .25; out = creak
    th = fit(thud(.3, 100, 50, .07, .8), n); i = int(.55 * SR); out = out.copy(); out[i:] += th[: n - i]; return out + 0
def sfx_knock():
    out = np.zeros(int(.9 * SR))
    for o in (0, .22, .44): n = int(.15 * SR); t = tt(n); b = (np.sin(2 * np.pi * 240 * t) * np.exp(-t / .03) * .6 + bp(noise(n), 700, 3000) * np.exp(-t / .012) * .5); i = int(o * SR); out[i:i + n] += b
    return out
def sfx_paper_flutter(): n = int(.7 * SR); x = bp(noise(n), 2500, 9000); env = rng.random(n // 250 + 2) ** 2.5; env = np.interp(np.arange(n), np.arange(len(env)) * 250, env); return x * env * np.sin(np.pi * np.linspace(0, 1, n)) ** .6 * .5
def sfx_swoon(): return glide(520, 880, .5, vib=14, vf=18, harm=((1, 1), (2, .2))) * .18

# ---- « War Dogs » : tampon, marteau de juge, porte de cellule, corde de guitare
def sfx_stamp():            # tampon : « ka-chunk » + claquement de papier
    n = int(.5 * SR); t = tt(n); k = int(.012 * SR); click = np.zeros(n); click[:k] = np.sin(2 * np.pi * 900 * tt(k)) * np.exp(-tt(k) / .004) * .3
    return fit(thud(.35, 130, 46, .085, 1.0), n) + bp(noise(n), 1100, 5200) * np.exp(-t / .013) * .55 + click
def sfx_gavel():            # marteau de juge : claquement de bois sec
    n = int(.6 * SR); t = tt(n)
    return np.sin(2 * np.pi * 520 * t) * np.exp(-t / .045) * .55 + np.sin(2 * np.pi * 1130 * t) * np.exp(-t / .02) * .3 + bp(noise(n), 1500, 6500) * np.exp(-t / .007) * .6 + fit(thud(.3, 150, 60, .06, .6), n)
def sfx_clang():            # barreaux / porte de cellule : métal creux
    n = int(1.5 * SR); y = np.zeros(n); t = tt(n)
    for r, a, tau in ((1, 1, .45), (2.76, .6, .3), (5.4, .35, .18), (8.93, .2, .09)): y += a * np.sin(2 * np.pi * 330 * r * t) * np.exp(-t / tau)
    return y * .35 + bp(noise(n), 1500, 7000) * np.exp(-t / .008) * .5 + fit(thud(.3, 120, 50, .07, .7), n)
def sfx_pluck(r=.5):        # corde de guitare pincée (Karplus-Strong)
    f = [196.0, 220.0, 246.9, 293.7, 329.6][int(float(r) * 4.99) % 5]; n = int(1.3 * SR); p = int(SR / f); buf = noise(p) * .8; out = np.zeros(n)
    for i in range(n): j = i % p; out[i] = buf[j]; buf[j] = .5 * (buf[j] + buf[(j + 1) % p]) * .996
    return out * .5
# ---- « montage en relief » : impact grave, montée, déclencheur photo, glitch numérique, sonnerie de téléphone, frappe, tic de compteur
def sfx_boom():             # impact grave de bande-annonce (sans note de musique)
    n = int(1.6 * SR); t = tt(n); f = 46 + 80 * np.exp(-t / .06); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t / .5) * .9 + lp(noise(n), 900) * np.exp(-t / .07) * .55 + hp(noise(n), 2500) * np.exp(-t / .012) * .3
def sfx_riser():            # souffle qui monte pendant 1 s (à placer 1 s avant l'impact)
    n = int(1.0 * SR); u = np.linspace(0, 1, n); return sweep(1.0, 250, 7500, 2.2, "rise") * .7 + lp(noise(n), 300) * u ** 3 * .25
def sfx_shutter():          # déclencheur d'appareil photo : deux clics secs
    n = int(.16 * SR); y = np.zeros(n)
    for d, g in ((0, 1), (.055, .7)): k = int(d * SR); m = int(.03 * SR); y[k:k + m] += (bp(noise(m), 1800, 9000) * ex(m, .004) + np.sin(2 * np.pi * 2300 * tt(m)) * ex(m, .003) * .3) * g
    return y * .8
def sfx_glitch():           # bégaiement numérique : petits blocs carrés / bruit
    n = int(.32 * SR); y = np.zeros(n); i = 0
    while i < n:
        m = int(rng.uniform(.012, .04) * SR); f = rng.choice([180, 420, 900, 1800, 3100]); seg = np.sign(np.sin(2 * np.pi * f * tt(m))) * .35 if rng.random() < .6 else hp(noise(m), 1500) * .5
        y[i:i + m] += seg[: n - i] * (rng.random() > .2); i += m
    return y * np.linspace(1, .5, n) * .55
def sfx_ring():             # sonnerie de vieux téléphone à cloche (~0,9 s)
    n = int(.95 * SR); t = tt(n); hammer = (np.sin(2 * np.pi * 22 * t) > 0).astype(float)
    y = (np.sin(2 * np.pi * 1180 * t) + .7 * np.sin(2 * np.pi * 1530 * t) + .25 * np.sin(2 * np.pi * 2410 * t)) * (.55 + .45 * hammer)
    return y * np.minimum(1, t / .01) * np.minimum(1, (n / SR - t) / .12) * .28
def sfx_hit():              # frappe sèche de montage
    n = int(.45 * SR); t = tt(n); return fit(thud(.4, 120, 45, .08, 1.0), n) + bp(noise(n), 900, 6000) * np.exp(-t / .03) * .55
def sfx_tick(): n = int(.03 * SR); return (bp(noise(n), 2500, 8000) * ex(n, .003) + np.sin(2 * np.pi * 3200 * tt(n)) * ex(n, .004) * .3) * .6
SFX = {"step": sfx_step, "stepg": sfx_stepg, "pad": lambda r=0: sfx_pad(), "pop": lambda r=0: sfx_pop(), "pop_hi": lambda r=0: sfx_pop_hi(), "ding": lambda r=0: sfx_ding(), "heart": lambda r=0: sfx_heart(),
       "sting": lambda r=0: sfx_sting(), "sting2": lambda r=0: sfx_sting2(), "squeak": sfx_squeak, "squeak_chorus": lambda r=0: sfx_squeak_chorus(), "meow": lambda r=0: sfx_meow(), "whoosh": lambda r=0: sfx_whoosh(),
       "whirr": lambda r=0: sfx_whirr(), "brick_pick": lambda r=0: sfx_brick_pick(), "brick_place": lambda r=0: sfx_brick_place(), "scrape": lambda r=0: sfx_scrape(), "pat": lambda r=0: sfx_pat(),
       "clatter": lambda r=0: sfx_clatter(), "gasp_wind": lambda r=0: sfx_gasp_wind(), "thud_soft": lambda r=0: sfx_thud_soft(), "thump": lambda r=0: sfx_thump(), "cheer_small": lambda r=0: sfx_clap_burst(),
       "puff": lambda r=0: sfx_puff(), "owl": lambda r=0: sfx_owl(), "yawn_breath": lambda r=0: sfx_cloth(), "cloth": lambda r=0: sfx_cloth(), "shh": lambda r=0: sfx_cloth(), "cloth_soft": lambda r=0: sfx_cloth_soft(),
       "rustle": lambda r=0: sfx_rustle(), "thunder": lambda r=0: sfx_thunder(), "sparkle": lambda r=0: sfx_sparkle(), "tada": lambda r=0: sfx_tada(), "bell_tiny": lambda r=0: sfx_bell_tiny(), "chalk": lambda r=0: sfx_chalk(), "key": lambda r=0: sfx_key(), "coin": sfx_coin, "coins": lambda r=0: sfx_coins(), "cha_ching": lambda r=0: sfx_cha_ching(), "card_buzz": lambda r=0: sfx_card_buzz(), "door_creak": lambda r=0: sfx_door_creak(), "door_close": lambda r=0: sfx_door_close(), "box_drop": lambda r=0: sfx_box_drop(), "heartbeat": lambda r=0: sfx_heartbeat(), "lamp_click": lambda r=0: sfx_lamp_click(), "scale_tip": lambda r=0: sfx_scale_tip(), "knock": lambda r=0: sfx_knock(), "paper_flutter": lambda r=0: sfx_paper_flutter(), "swoon": lambda r=0: sfx_swoon()}
GAIN = {"step": .9, "stepg": .7, "pad": .8, "pop": .5, "pop_hi": .55, "ding": .5, "heart": .6, "sting": .8, "sting2": .8, "squeak": .55, "squeak_chorus": .6, "meow": .75, "whoosh": .5, "whirr": .5, "brick_pick": .8,
        "brick_place": .9, "scrape": .7, "pat": .8, "clatter": .8, "gasp_wind": .6, "thud_soft": .8, "thump": .8, "cheer_small": .7, "puff": .7, "owl": .6, "yawn_breath": .5, "cloth": .6, "shh": .5, "cloth_soft": .8,
        "rustle": .7, "thunder": 1.0, "sparkle": .5, "tada": .6, "bell_tiny": .7, "chalk": .8, "key": .6, "coin": .7, "coins": .7, "cha_ching": .75, "card_buzz": .85, "door_creak": .8, "door_close": .85, "box_drop": .8, "heartbeat": .8, "lamp_click": .6, "scale_tip": .8, "knock": .8, "paper_flutter": .6, "swoon": .5}


SFX.update({"stamp": lambda r=0: sfx_stamp(), "gavel": lambda r=0: sfx_gavel(), "clang": lambda r=0: sfx_clang(), "pluck": sfx_pluck})
GAIN.update({"stamp": .95, "gavel": .9, "clang": .8, "pluck": .6})
SFX.update({"boom": lambda r=0: sfx_boom(), "riser": lambda r=0: sfx_riser(), "shutter": lambda r=0: sfx_shutter(), "glitch": lambda r=0: sfx_glitch(), "ring": lambda r=0: sfx_ring(), "hit": lambda r=0: sfx_hit(), "tick": lambda r=0: sfx_tick()})
GAIN.update({"boom": .95, "riser": .5, "shutter": .6, "glitch": .45, "ring": .55, "hit": .85, "tick": .35})
# --- court-métrage « avion » (h01) : carillon de cabine, à-coup de turbulence, grondement, combiné de téléphone
def sfx_chime():            # « bing-bong » de cabine (deux notes de cloche)
    n = int(1.7 * SR); y = bell(1318.5, n, g=.32); k = int(.42 * SR); y[k:] += bell(1046.5, n - k, g=.32); return y
def sfx_jolt():             # à-coup : choc sourd + cliquetis de la cabine
    n = int(1.4 * SR); t = tt(n); y = fit(thud(.5, 70, 30, .18, 1.0), n) + lp(noise(n), 900) * np.exp(-t / .35) * .45
    for _ in range(26):
        k = int(rng.uniform(0, .9) * SR); m = int(.02 * SR); f = rng.uniform(1500, 4000); seg = bp(noise(m), f, f * 1.6) * ex(m, .004) * rng.uniform(.15, .4) * (1 - k / n); e = min(n, k + m); y[k:e] += seg[: e - k]
    return y * .8
def sfx_rumble():           # grondement grave qui enfle puis retombe (≈ 2,2 s)
    n = int(2.2 * SR); t = tt(n); return lp(noise(n), 160, 3) * np.sin(np.pi * np.minimum(t / 2.2, 1)) ** .7 * 1.6
def sfx_handset():          # on décroche le combiné : clic plastique + frottement
    n = int(.35 * SR); t = tt(n); return bp(noise(n), 1200, 5000) * np.exp(-t / .012) * .6 + fit(thud(.12, 300, 160, .02, .35), n) + bp(noise(n), 800, 3000) * np.exp(-((t - .12) / .03) ** 2) * .25
def sfx_jetpass():          # avion de ligne qui passe / décolle (≈ 4,5 s) : souffle des réacteurs + sifflement
    n = int(4.5 * SR); t = tt(n); env = np.exp(-((t - 2.0) / 1.15) ** 2); whine = np.sin(2 * np.pi * np.cumsum(2600 - 500 * np.tanh((t - 2) / .8)) / SR) * .05
    return (lp(noise(n), 1800) * .7 + bp(noise(n), 2000, 6000) * .22 + whine) * env * 1.2
SFX.update({"chime": lambda r=0: sfx_chime(), "jolt": lambda r=0: sfx_jolt(), "rumble": lambda r=0: sfx_rumble(), "handset": lambda r=0: sfx_handset(), "jetpass": lambda r=0: sfx_jetpass()})
GAIN.update({"chime": .42, "jolt": .9, "rumble": .75, "handset": .6, "jetpass": .8})
fx = bus(); send = bus()
for ev in tl["sfx"]:
    k = ev["k"]
    if k not in SFX: print("bruitage inconnu :", k); continue
    f = SFX[k]
    try: s = f(ev.get("r", .5))
    except TypeError: s = f()
    g = GAIN.get(k, .6) * float(ev.get("v", 1)); pan = float(ev.get("pan", 0) or 0)
    if k in ("tada", "ding", "bell_tiny", "sparkle", "heart", "thunder", "cha_ching", "coins", "chime"): place(send, s, ev["t"], pan * .5, g * .5)
    if k in ("step", "stepg", "pad"): pan *= .85
    place(fx, s, ev["t"], pan, g)

# ------------------------------------------------------------------ ambiances (lits sonores)
def fade_env(t0, t1, fi=1.6, fo=1.6):
    n = int((t1 - t0) * SR); t = tt(n); return np.minimum(1, t / fi) * np.minimum(1, (t1 - t0 - t) / fo)
def bed_wind(t0, t1, v):
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for c in range(2):
        x = lp(noise(n), 520, 2) * (.55 + .35 * np.sin(2 * np.pi * .13 * t + rng.uniform(0, 6)) + .1 * np.sin(2 * np.pi * .41 * t + c)); out[c] = x * .5
    return out * fade_env(t0, t1) * v
def bed_rain(t0, t1, v):
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for c in range(2): out[c] = (hp(noise(n), 900) * .22 + bp(noise(n), 2500, 8500) * .28 + lp(noise(n), 400) * .12) * (.8 + .2 * np.sin(2 * np.pi * .2 * t + c))
    for _ in range(int((t1 - t0) * 9)):                    # gouttes qui claquent
        m = int(.03 * SR); f = rng.uniform(1800, 4200); d = np.sin(2 * np.pi * f * tt(m)) * ex(m, .006) * rng.uniform(.03, .1); i = int(rng.uniform(0, n - m)); out[rng.integers(0, 2), i:i + m] += d
    return out * fade_env(t0, t1, 3.0, 2.5) * v
def bed_birds(t0, t1, v):
    n = int((t1 - t0) * SR); out = np.zeros((2, n)); t = 0.0
    while t < (t1 - t0):
        t += rng.exponential(1.0 / (1.3 * max(v, .1) + .15)); f0 = rng.uniform(2600, 5400); notes = int(rng.integers(2, 7)); gap = rng.uniform(.06, .13); pan = rng.uniform(-.9, .9); g = rng.uniform(.03, .1) * v; o = t
        for k in range(notes):
            d = rng.uniform(.035, .1); m = int(d * SR); tq = tt(m); f = f0 * (1 + .22 * np.sin(np.pi * tq / d * rng.uniform(1, 2.6))) * (1 + .05 * k); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tq / d) ** 1.4 * g
            i = int(o * SR); a = (pan + 1) * np.pi / 4
            if i + m < n: out[0, i:i + m] += y * np.cos(a); out[1, i:i + m] += y * np.sin(a)
            o += d + gap
    return out * fade_env(t0, t1)
def bed_crickets(t0, t1, v):
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for k in range(5):
        fc = rng.uniform(4100, 5300); rate = rng.uniform(2.0, 2.9); pulse = rng.uniform(34, 44); ph = rng.uniform(0, 1)
        chirp = ((t * rate + ph) % 1) < .45; am = (np.sign(np.sin(2 * np.pi * pulse * t)) * .5 + .5) * chirp; y = np.sin(2 * np.pi * fc * t) * am * .05
        pan = rng.uniform(-.8, .8); a = (pan + 1) * np.pi / 4; out[0] += y * np.cos(a); out[1] += y * np.sin(a)
    return out * fade_env(t0, t1, 2.5, 2.5) * v
def bed_skitter(t0, t1, v):
    n = int((t1 - t0) * SR); out = np.zeros((2, n)); t = 0.0
    while t < (t1 - t0):
        t += rng.exponential(.28); cnt = int(rng.integers(6, 18)); rate = rng.uniform(26, 44); pan = rng.uniform(-.8, .8); g = rng.uniform(.05, .13) * v
        for k in range(cnt):
            m = int(.012 * SR); y = bp(noise(m), 2500, 9000) * ex(m, .004) * g; i = int((t + k / rate) * SR); a = (np.clip(pan + (k / cnt - .5) * .5, -1, 1) + 1) * np.pi / 4
            if i + m < n: out[0, i:i + m] += y * np.cos(a); out[1, i:i + m] += y * np.sin(a)
    return out * fade_env(t0, t1, .8, 1.2)

def bed_roomtone(t0, t1, v):   # souffle d'une grande pièce : bruit grave + ventilation lointaine
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for c in range(2): out[c] = lp(noise(n), 260, 2) * (.6 + .25 * np.sin(2 * np.pi * .07 * t + c)) * .28 + bp(noise(n), 900, 2400) * .018 + np.sin(2 * np.pi * 50 * t) * .012
    return out * fade_env(t0, t1, 2.0, 2.5) * v
def bed_drone(t0, t1, v):      # nappe grave de tension (aucune mélodie)
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for c in range(2):
        y = np.zeros(n)
        for f in (55.0, 55.6 + c * .3, 82.4, 110.2): y += np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * (.5 if f < 100 else .2)
        out[c] = lp(y, 420, 2) * (.5 + .5 * np.sin(2 * np.pi * .11 * t + c)) * .22
    return out * fade_env(t0, t1, 2.5, 2.5) * v
BEDS = {"wind": bed_wind, "rain": bed_rain, "birds": bed_birds, "crickets": bed_crickets, "skitter": bed_skitter}
BEDS.update({"roomtone": bed_roomtone, "drone": bed_drone})
def bed_cabin(t0, t1, v):      # cabine d'avion de ligne en vol : souffle grave continu + ronronnement des réacteurs
    n = int((t1 - t0) * SR); t = tt(n); out = np.zeros((2, n))
    for c in range(2):
        x = (lp(noise(n), 380, 2) * .55 + bp(noise(n), 400, 1600) * .10 + bp(noise(n), 2500, 7000) * .018) * (.92 + .08 * np.sin(2 * np.pi * .09 * t + c * 1.3))
        x += (np.sin(2 * np.pi * 92 * t + c) * .03 + np.sin(2 * np.pi * 184.4 * t) * .012 + np.sin(2 * np.pi * 61.3 * t + 2 * c) * .02) * (.8 + .2 * np.sin(2 * np.pi * .23 * t))
        out[c] = x * .5
    return out * fade_env(t0, t1, 1.2, 1.6) * v
def bed_line(t0, t1, v):       # ligne téléphonique : souffle étroit + petits craquements
    n = int((t1 - t0) * SR); out = np.zeros((2, n)); x = bp(noise(n), 400, 3200) * .06
    for _ in range(int((t1 - t0) * 6)):
        k = int(rng.uniform(0, max(1, n - 400))); x[k:k + 300] += bp(noise(300), 1000, 4000)[: len(x[k:k + 300])] * .25 * rng.uniform(.3, 1)
    out[0] = out[1] = x; return out * fade_env(t0, t1, .3, .4) * v
BEDS.update({"cabin": bed_cabin, "line": bed_line})
beds = bus()
for b in tl.get("beds", []):
    if b["k"] not in BEDS: print("ambiance inconnue :", b["k"]); continue
    t0, t1 = max(0, b["t0"]), min(TOTAL, b["t1"]); y = BEDS[b["k"]](t0, t1, float(b.get("v", 1))); i = int(t0 * SR); e = min(N, i + y.shape[1]); beds[:, i:e] += y[:, : e - i]

# ------------------------------------------------------------------ réverbération légère + mixage
def hall(rt=1.3):
    n = int(rt * 1.2 * SR); o = []
    for k in range(2):
        x = noise(n) * np.exp(-6.9 * tt(n) / rt); x = lp(x, 5000); x[: int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR)); o.append(x / np.sqrt((x ** 2).sum()))
    return o
irs = hall(); wet = np.stack([signal.fftconvolve(send[c], irs[c])[:N] for c in range(2)]) * 2.4
VOICE = os.path.join(B, "voice.wav"); HAS_VOICE = os.path.exists(VOICE) and not os.environ.get("NOVOICE"); voice_m = np.zeros(N); duck = np.ones(N); LUFS = -16
if HAS_VOICE:
    LUFS = -14; proc = os.path.join(B, "voice_proc.wav")
    try: PROVIDED = json.load(open(os.path.join(B, "voice.json"))).get("source") == "voix fournie"   # voix enregistrée/générée ailleurs (ex. ElevenLabs)
    except Exception: PROVIDED = False
    if PROVIDED:   # déjà produite : traitement léger (filtre grave, léger creux de boîte, désibilance, compression douce), pas de coloration
        chain = "highpass=f=75,equalizer=f=200:t=q:w=1.2:g=-1.2,deesser=i=0.3:m=0.5:f=0.5:s=o,acompressor=threshold=-24dB:ratio=2.4:attack=8:release=180:makeup=2,aresample=44100,alimiter=limit=0.95"
    else:          # voix de synthèse locale (Piper) : un peu de présence
        chain = "highpass=f=85,equalizer=f=250:t=q:w=1.2:g=-1.5,equalizer=f=3600:t=q:w=1.0:g=2.5,equalizer=f=9500:t=q:w=1.5:g=-2,deesser=i=0.35:m=0.5:f=0.5:s=o,acompressor=threshold=-21dB:ratio=3.2:attack=6:release=140:makeup=4,aresample=44100,alimiter=limit=0.95"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", VOICE, "-af", chain, "-ac", "1", proc], check=True)
    with wave.open(proc) as w: va = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if PROVIDED:   # niveau de parole constant d'une voix à l'autre (le mixage bruitages/ambiances est réglé pour ce niveau)
        sp = np.abs(va) > .02; cur = float(np.sqrt((va[sp] ** 2).mean())) if sp.any() else 1.0; va = va * (float(os.environ.get("VOICE_RMS", .22)) / cur); print("voix fournie : niveau de parole x%.2f" % (float(os.environ.get("VOICE_RMS", .22)) / cur))
    for vf in tl.get("voicefx", []):   # passages de la voix « au téléphone » : bande étroite + légère saturation
        if vf.get("k") != "phone": continue
        a0, a1 = max(0, int(vf["t0"] * SR)), min(len(va), int(vf["t1"] * SR))
        if a1 - a0 < 64: continue
        seg = va[a0:a1].astype(np.float64); ph = np.tanh(bp(seg, 320, 3200, 4) * 3.0) / 2.2 + bp(noise(len(seg)), 400, 3000) * .004
        rmp = np.ones(len(seg)); r = min(int(.03 * SR), len(seg) // 2); rmp[:r] = np.linspace(0, 1, r); rmp[-r:] = np.linspace(1, 0, r)
        va = va.copy(); va[a0:a1] = (seg * (1 - rmp) + ph * rmp * float(vf.get("g", 1.15))).astype(np.float32); print("voix téléphone :", vf["t0"], "→", vf["t1"], "s")
    voice = np.zeros(N); voice[: min(N, len(va))] = va[:N]
    ir_n = int(.3 * SR); ir = noise(ir_n) * np.exp(-6.9 * tt(ir_n) / .28); ir = lp(ir, 4500); ir[: int(.012 * SR)] = 0; ir /= np.abs(ir).sum() * .35
    voice_m = voice + signal.fftconvolve(voice, ir)[:N] * (.06 if PROVIDED else .08)
    env = signal.lfilter([1 - np.exp(-1 / (.04 * SR))], [1, -np.exp(-1 / (.04 * SR))], np.abs(voice)); act = np.clip((env - .01) / .03, 0, 1)
    rel = np.exp(-1 / (.30 * SR)); atk = np.exp(-1 / (.03 * SR)); sm = np.maximum(signal.lfilter([1 - rel], [1, -rel], act), signal.lfilter([1 - atk], [1, -atk], act)); duck = 1 - .45 * sm
    print("voix : oui (", round(len(va) / SR, 1), "s )")
if HAS_VOICE:
    spk = np.abs(voice) > .02
    r = lambda x: float(np.sqrt((x[:, spk] ** 2).mean())) if x.ndim == 2 else float(np.sqrt((x[spk] ** 2).mean()))
    print("RMS pendant la parole : voix", round(r(voice_m), 4), "| bruitages", round(r(fx * .9 * float(os.environ.get("SFX_GAIN", 1)) * duck), 4), "| ambiances", round(r(beds), 4), "| bruitages/voix (dB)", round(20 * np.log10(r(fx * .9 * duck) / r(voice_m)), 1))
SFXG = float(os.environ.get("SFX_GAIN", 1))   # niveau global des bruitages (1 = réglage d'origine)
gate = np.ones(N)   # « mutes » : coupure nette de tous les bruitages et ambiances (ex. l'impact : noir et silence), la voix reste
for a0, a1 in tl.get("mutes", []):
    i0, i1 = max(0, int(a0 * SR)), min(N, int(a1 * SR)); rr = int(.012 * SR); gate[i0:i1] = 0
    if i0 - rr > 0: gate[i0 - rr:i0] = np.minimum(gate[i0 - rr:i0], np.linspace(1, 0, rr))
    if i1 + rr * 8 < N: gate[i1:i1 + rr * 8] = np.minimum(gate[i1:i1 + rr * 8], np.linspace(0, 1, rr * 8))
mix = (fx * .9 * SFXG * duck + wet * .5 * SFXG * duck + beds * (.6 if HAS_VOICE else 1.0) * (1 - .25 * (1 - duck) / .45 if HAS_VOICE else 1)) * gate + voice_m * 1.0
fo = int(1.4 * SR); fi = int((TOTAL - 1.4) * SR); fade = np.ones(N); fade[fi:fi + fo] = np.linspace(1, 0, fo) ** 1.5; fade[fi + fo:] = 0; fade[: int(.08 * SR)] *= np.linspace(0, 1, int(.08 * SR)); mix *= fade
mix = np.tanh(mix * 1.1) / 1.1; mix = mix[:, : int(TOTAL * SR)]
print("crête avant normalisation :", round(float(np.abs(mix).max()), 3))
raw = os.path.join(B, "mix.wav")
with wave.open(raw, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T, -1, 1) * 32767 * .95).astype("<i2").tobytes())
def run(a): return subprocess.run(a, capture_output=True, text=True)
r1 = run(["ffmpeg", "-hide_banner", "-i", raw, "-af", f"loudnorm=I={LUFS}:TP=-1.5:LRA=12:print_format=json", "-f", "null", "-"])
js = json.loads(r1.stderr[r1.stderr.rindex("{"): r1.stderr.rindex("}") + 1])
ln = f"loudnorm=I={LUFS}:TP=-1.5:LRA=12:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}"
out = os.path.join(B, "audio.m4a")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", ln + ",alimiter=limit=0.89", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", out], check=True)
print("mesuré avant :", js["input_i"], "LUFS ; pic", js["input_tp"], "dBTP -> audio.m4a ;", len(tl["sfx"]), "bruitages,", len(tl.get("beds", [])), "ambiances")
