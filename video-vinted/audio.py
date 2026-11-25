#!/usr/bin/env python3
"""Bande-son complète : musique (synthèse), bruitages calés sur le montage, ambiance, voix off mastérisée
avec ducking, puis normalisation (loudnorm, -14 LUFS) -> build/audio.m4a. Aucune ressource externe."""
import json, os, subprocess, sys, wave
import numpy as np
from scipy import signal

HERE = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(HERE, "build")
SR = 44100
rng = np.random.default_rng(42)
tl = json.load(open(os.path.join(B, "timeline.json"))); V = json.load(open(os.path.join(B, "voice.json")))
TOTAL = tl["total"]; N = int((TOTAL + 2.5) * SR)
SEG = [s["start"] for s in V["segs"]]

# ---------------------------------------------------------------- outils DSP
def tt(n): return np.arange(n) / SR
def sos_f(x, kind, fc, order=2):
    fc = np.clip(fc, 20, SR / 2 - 200)
    return signal.sosfilt(signal.butter(order, fc, btype=kind, fs=SR, output="sos"), x)
def lp(x, fc, o=2): return sos_f(x, "low", fc, o)
def hp(x, fc, o=2): return sos_f(x, "high", fc, o)
def bp(x, f0, f1, o=2): return signal.sosfilt(signal.butter(o, [max(20, f0), min(SR / 2 - 200, f1)], btype="band", fs=SR, output="sos"), x)
def ex(n, tau): return np.exp(-tt(n) / tau)
def mtof(m): return 440.0 * 2 ** ((m - 69) / 12)
def norm(x, peak=1.0): m = np.abs(x).max(); return x * (peak / m) if m > 0 else x
def newbus(): return np.zeros((2, N))
def place(bus, sig, t, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if i >= N: return
    if i < 0: sig = sig[-i:]; i = 0
    e = min(N, i + len(sig))
    if e <= i: return
    s = sig[: e - i] * gain; a = (pan + 1) * np.pi / 4
    bus[0, i:e] += s * np.cos(a); bus[1, i:e] += s * np.sin(a)
def sweep_noise(dur, f0, f1, q=1.6, shape="swell"):
    n = int(dur * SR); x = rng.standard_normal(n); y = np.zeros(n); zi = None; ch = 441
    for s in range(0, n, ch):
        e = min(n, s + ch); u = (s + e) / 2 / n; f = f0 * (f1 / f0) ** u
        sos = signal.butter(2, [max(30, f / (1 + 1 / q)), min(SR / 2 - 300, f * (1 + 1 / q))], btype="band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[s:e], zi = signal.sosfilt(sos, x[s:e], zi=zi)
    u = np.linspace(0, 1, n)
    env = {"swell": np.sin(np.pi * u) ** 2, "rise": u ** 2.2, "fall": (1 - u) ** 2}[shape]
    return norm(y) * env

# ---------------------------------------------------------------- bruitages
def sfx_pop(): n = int(.1 * SR); t = tt(n); return np.sin(2 * np.pi * (480 + 4200 * t) * t) * np.exp(-t * 30) * .45
def bell(f, n, partials=((1, 1, .5), (2.01, .45, .32), (3.03, .25, .2), (4.2, .12, .12)), g=1.0):
    t = tt(n); y = np.zeros(n)
    for r, a, tau in partials: y += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / tau)
    return y * g * (1 - np.exp(-t * 900))
def sfx_ding():
    n = int(1.1 * SR); return bell(1318.5, n, g=.3) + bell(1975.5, n, g=.18)
def sfx_tick(): n = int(.03 * SR); return bp(rng.standard_normal(n), 2500, 6500) * ex(n, .006) * .5
def sfx_key(): n = int(.035 * SR); f = rng.uniform(1800, 3200); return (bp(rng.standard_normal(n), f, f * 2.2) * ex(n, .005) + np.sin(2 * np.pi * rng.uniform(900, 1400) * tt(n)) * ex(n, .008) * .4) * rng.uniform(.25, .45)
def sfx_click(): n = int(.04 * SR); return bp(rng.standard_normal(n), 2000, 7000) * ex(n, .007) * .6
def sfx_shutter():
    y = np.zeros(int(.25 * SR))
    a = bp(rng.standard_normal(int(.03 * SR)), 1800, 8000) * ex(int(.03 * SR), .005); b = bp(rng.standard_normal(int(.05 * SR)), 900, 4500) * ex(int(.05 * SR), .011)
    y[:len(a)] += a * .9; y[int(.055 * SR):int(.055 * SR) + len(b)] += b * .7
    return y
def sfx_coin():
    n = int(.45 * SR); t = tt(n); f = rng.uniform(2300, 3300)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t / .16) + .6 * np.sin(2 * np.pi * f * 1.51 * t) * np.exp(-t / .11) + .35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t / .07)
    y[:60] += rng.standard_normal(60) * .4
    return y * .22
def sfx_chaching():
    y = np.zeros(int(1.5 * SR)); y[:int(.05 * SR)] += bp(rng.standard_normal(int(.05 * SR)), 800, 5000) * ex(int(.05 * SR), .012) * .6
    for k, f in enumerate((2093, 2637)):
        b = bell(f, int(1.1 * SR), g=.28); o = int((.09 + k * .12) * SR); y[o:o + len(b)] += b[: len(y) - o]
    for k in range(7):
        c = sfx_coin() * .9; o = int((.22 + k * .045) * SR); y[o:o + len(c)] += c[: len(y) - o]
    return y
def sfx_clink(): n = int(.22 * SR); t = tt(n); f = rng.uniform(2600, 3400); return (np.sin(2 * np.pi * f * t) * np.exp(-t / .05) + .6 * np.sin(2 * np.pi * f * 1.62 * t) * np.exp(-t / .035) + .3 * np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t / .02)) * .22
def sfx_zip(): d = .46; y = sweep_noise(d, 1800, 5200, 1.2, "swell"); n = len(y); t = tt(n); return y * (.55 + .45 * (np.sign(np.sin(2 * np.pi * 85 * t)))) * .35
def sfx_paper(): d = .4; n = int(d * SR); x = bp(rng.standard_normal(n), 2200, 8000); env = (rng.random(n // 220 + 2) ** 3); env = np.interp(np.arange(n), np.arange(len(env)) * 220, env) * np.sin(np.pi * np.linspace(0, 1, n)); return x * env * .5
def sfx_tape(): d = .75; n = int(d * SR); x = hp(rng.standard_normal(n), 1500); t = tt(n); mod = .6 + .4 * np.sign(np.sin(2 * np.pi * (95 + 40 * t) * t)); return lp(x, 7000) * mod * np.sin(np.pi * np.linspace(0, 1, n)) ** .6 * .33
def sfx_thud(): n = int(.3 * SR); t = tt(n); return (np.sin(2 * np.pi * (95 - 40 * t) * t) * np.exp(-t / .07) + lp(rng.standard_normal(n), 600) * np.exp(-t / .03) * .6) * .8
def sfx_thud_soft(): n = int(.18 * SR); t = tt(n); return (np.sin(2 * np.pi * (110 - 50 * t) * t) * np.exp(-t / .045) + lp(rng.standard_normal(n), 500) * np.exp(-t / .02) * .4) * .45
def sfx_clap():
    n = int(.25 * SR); y = np.zeros(n)
    for k, o in enumerate((0, .008, .017)): m = int(.12 * SR); y[int(o * SR):int(o * SR) + m] += bp(rng.standard_normal(m), 1100, 4500) * ex(m, .02 if k < 2 else .05)
    return y * .55
def sfx_step_snow():
    n = int(.14 * SR); x = bp(rng.standard_normal(n), 1300, 6500); t = tt(n); env = np.exp(-t / .03) * (.5 + .5 * (rng.random(n) > .88) * 1.8)
    return (x * env * .5 + lp(rng.standard_normal(n), 220) * np.exp(-t / .02) * .25)
def sfx_step_wood():
    n = int(.14 * SR); t = tt(n); return (np.sin(2 * np.pi * (120 - 40 * t) * t) * np.exp(-t / .03) * .55 + lp(rng.standard_normal(n), 900) * np.exp(-t / .015) * .35 + bp(rng.standard_normal(n), 1800, 3500) * np.exp(-t / .006) * .18) * .65
def sfx_doorbell():
    y = np.zeros(int(2.2 * SR))
    for o, f in ((0, 1318.5), (.36, 987.8)):
        b = bell(f, int(1.5 * SR), partials=((1, 1, .9), (2.4, .4, .5), (4.1, .2, .3), (6.3, .1, .15)), g=.3); i = int(o * SR); y[i:i + len(b)] += b[: len(y) - i]
    return y
def sfx_notif():
    y = np.zeros(int(.9 * SR))
    for o, f in ((0, 1568), (.13, 2093)):
        n = int(.6 * SR); t = tt(n); b = (np.sin(2 * np.pi * f * t) + .25 * np.sin(2 * np.pi * f * 2 * t)) * np.exp(-t / .16) * .3; i = int(o * SR); y[i:i + n] += b[: len(y) - i]
    return y
def sfx_alert():
    y = np.zeros(int(1.0 * SR))
    for o, f in ((0, 660), (.22, 495)):
        n = int(.2 * SR); t = tt(n); b = lp(signal.square(2 * np.pi * f * t) * .3, 2200) * np.sin(np.pi * np.linspace(0, 1, n)) ** .5; i = int(o * SR); y[i:i + n] += b
    n = int(.8 * SR); t = tt(n); y[:n] += np.sin(2 * np.pi * (60 - 20 * t) * t) * np.exp(-t / .22) * .7
    return y
def sfx_tada():
    y = np.zeros(int(2.2 * SR))
    for k, m in enumerate((84, 88, 91, 96)):
        b = bell(mtof(m), int(1.6 * SR), g=.22); i = int((k * .075) * SR); y[i:i + len(b)] += b[: len(y) - i]
    return y
def sfx_sparkle():
    y = np.zeros(int(.9 * SR))
    for k in range(9):
        n = int(.3 * SR); f = rng.choice([2093, 2637, 3136, 3951, 4699]); t = tt(n); b = np.sin(2 * np.pi * f * t) * np.exp(-t / .07) * rng.uniform(.08, .2); i = int(rng.uniform(0, .5) * SR); y[i:i + n] += b
    return y
def sfx_carpass():
    d = 1.6; n = int(d * SR); t = tt(n); u = np.linspace(0, 1, n); env = np.exp(-((u - .5) / .22) ** 2)
    x = lp(rng.standard_normal(n), 900) * env * (.7 + .5 * np.exp(-((u - .5) / .2) ** 2)); hum = np.sin(2 * np.pi * (150 - 40 * u) * t) * env * .25
    return (x * .5 + hum) * .6
def wind(dur):
    n = int(dur * SR); x = lp(rng.standard_normal(n), 520, 2); t = tt(n)
    lfo = .55 + .35 * np.sin(2 * np.pi * .13 * t + rng.uniform(0, 6)) + .1 * np.sin(2 * np.pi * .41 * t + 1.7)
    return x * lfo
SFX = {"pop": sfx_pop, "ding": sfx_ding, "tick": sfx_tick, "key": sfx_key, "click": sfx_click, "shutter": sfx_shutter, "coin": sfx_coin, "chaching": sfx_chaching, "clink": sfx_clink, "zip": sfx_zip,
       "paper": sfx_paper, "tape": sfx_tape, "thud": sfx_thud, "thud_soft": sfx_thud_soft, "clap": sfx_clap, "doorbell": sfx_doorbell, "notif": sfx_notif, "alert": sfx_alert, "tada": sfx_tada,
       "sparkle": sfx_sparkle, "carpass": sfx_carpass}
GAIN = {"pop": .55, "ding": .6, "tick": .5, "key": 1, "click": .7, "shutter": .8, "coin": .8, "chaching": .75, "clink": .8, "zip": .8, "paper": .8, "tape": .7, "thud": .9, "thud_soft": .7, "clap": .75,
        "doorbell": .7, "notif": .8, "alert": .8, "tada": .8, "sparkle": .55, "carpass": .55, "step_snow": .75, "step_wood": .7}
KIND = {"title": "pop", "chip": "pop", "check": "tick", "num": "ding", "big": "ding"}

# ---------------------------------------------------------------- musique
BJ = json.load(open(os.path.join(B, "beat.json"))); BPM = BJ["bpm"]; OFF = BJ["off"]; BEAT = 60 / BPM; BAR = 4 * BEAT
CH = [(36, [60, 64, 67, 71]), (31, [59, 62, 67, 74]), (33, [57, 60, 64, 69]), (29, [57, 60, 65, 69])]   # basse, accord (do, sol, la m, fa)
def saw(f, n, ph=0.0): t = tt(n); return 2 * ((f * t + ph) % 1) - 1
def pad_note(m, dur, det=.0035):
    n = int((dur + .8) * SR); f = mtof(m); l = (saw(f * (1 - det), n) + saw(f * (1 + det), n, .3)) * .5; r = (saw(f * (1 + det * 1.2), n, .1) + saw(f * (1 - det * 1.1), n, .6)) * .5
    env = np.minimum(1, tt(n) / .45) * np.clip((dur + .8 - tt(n)) / .6, 0, 1)
    return lp(l, 1100) * env, lp(r, 1100) * env
def pluck(m, dur=.36):
    n = int((dur + .25) * SR); t = tt(n); f = mtof(m); y = np.zeros(n)
    for h in range(1, 11): y += (1 / h) * np.sin(2 * np.pi * f * h * t * (1 + 1e-4 * h)) * np.exp(-t * (3.2 + h * 2.3))
    return y * (1 - np.exp(-t * 600))
def bass_note(m, dur):
    n = int((dur + .1) * SR); t = tt(n); f = mtof(m); y = np.sin(2 * np.pi * f * t) * .8 + lp(saw(f, n), 380) * .5
    env = np.minimum(1, t / .008) * np.exp(-t * 1.6) * np.clip((dur + .1 - t) / .08, 0, 1)
    return y * env
def kick():
    n = int(.4 * SR); t = tt(n); ph = 2 * np.pi * (46 * t + (130 - 46) * .035 * (1 - np.exp(-t / .035))); return (np.sin(ph) * np.exp(-t / .13) + bp(rng.standard_normal(n), 2500, 7000) * np.exp(-t / .004) * .25) * .95
def snare():
    n = int(.3 * SR); t = tt(n); return bp(rng.standard_normal(n), 1500, 7000) * np.exp(-t / .07) * .55 + np.sin(2 * np.pi * 190 * t) * np.exp(-t / .05) * .4
def hat(open_=False):
    n = int((.3 if open_ else .06) * SR); t = tt(n); return hp(rng.standard_normal(n), 7500) * np.exp(-t / (.09 if open_ else .012)) * (.3 if open_ else .35)
def shaker(): n = int(.07 * SR); t = tt(n); return hp(rng.standard_normal(n), 4500) * np.exp(-t / .02) * .18
def mel_bell(m): return bell(mtof(m), int(1.8 * SR), partials=((1, 1, 1.0), (2.76, .5, .55), (5.4, .25, .3), (8.9, .12, .15)), g=.26)

mus = newbus(); send = newbus(); duckenv = np.ones(N); kicks = []
def sect(t):
    if t < SEG[1]: return "intro"
    if t < SEG[5]: return "verse"
    if t < SEG[6]: return "build"
    if t < SEG[9]: return "drop"
    if t < SEG[10]: return "drop2"
    if t < SEG[11]: return "peak"
    if t < SEG[12]: return "calm"
    if t < SEG[13]: return "break"
    return "outro"
DRUMS = {"verse", "build", "drop", "drop2", "peak", "outro"}
nbars = int((TOTAL + 2) / BAR) + 1
mel_seq = [76, 79, 72, 74, 76, 79, 84, 83, 81, 79, 76, 72]   # motif de cloches
bell_i = 0
for b in range(-1, nbars):
    t0 = OFF + b * BAR; ci = b % 4; root, chord = CH[ci]; sc = sect(t0 + .01)
    # nappe
    for m in chord[:3]:
        l, r = pad_note(m, BAR); amp = .17 if sc in ("intro", "calm", "break") else .13
        place(mus, l, t0, -.55, amp); place(mus, r, t0, .55, amp); place(send, l, t0, -.3, amp * .5); place(send, r, t0, .3, amp * .5)
    # basse
    if sc not in ("intro", "break"):
        for ob, dl in ((0, 1.4), (2.5, .45), (3, .5)):
            m = root + (12 if ob == 2.5 else 0); place(mus, bass_note(m, dl * BEAT), t0 + ob * BEAT, 0, .62 if sc != "calm" else .4)
    # arpège
    if sc in ("verse", "build", "drop", "drop2", "peak", "calm", "outro"):
        pat = [0, 1, 2, 1, 3, 2, 1, 2]
        for k in range(8):
            m = chord[pat[k]] + 12; p = pluck(m, .3); pan = -.4 if k % 2 == 0 else .4; g = (.2 if sc == "calm" else .26) * (1.15 if k % 4 == 0 else 1)
            place(mus, p, t0 + k * BEAT / 2, pan, g); place(send, p, t0 + k * BEAT / 2, pan, g * .6)
            for dly, dg in ((BEAT * .75, .32), (BEAT * 1.5, .16)): place(mus, p, t0 + k * BEAT / 2 + dly, -pan, g * dg)
    # cloches (hiver)
    if sc in ("intro", "drop", "drop2", "peak", "outro", "calm") and b % 2 == 0:
        for k, off in enumerate((0, 1.5, 2.5, 3.0)) if sc != "intro" else enumerate((0, 2.0)):
            m = mel_seq[(bell_i + k) % len(mel_seq)]; bl = mel_bell(m); place(mus, bl, t0 + off * BEAT, .25 * (1 if k % 2 else -1), .5); place(send, bl, t0 + off * BEAT, 0, .9)
        bell_i += 2
    # batterie
    if sc in DRUMS:
        for k in range(4):
            tk = t0 + k * BEAT; kk = kick(); place(mus, kk, tk, 0, .75 if sc in ("drop", "drop2", "peak", "outro") else .55); kicks.append(tk)
            place(mus, hat(), tk + BEAT / 2, .2, .5)
            if sc in ("build", "drop", "drop2", "peak", "outro"):
                if k % 2 == 1:
                    place(mus, snare(), tk, 0, .6); place(mus, sfx_clap(), tk, .1, .5); place(send, snare(), tk, 0, .25)
        if sc in ("build", "drop", "drop2", "peak"):
            for k in range(8): place(mus, shaker(), t0 + k * BEAT / 2 + BEAT / 4, -.25, 1.0)
        if sc in ("peak", "outro") and b % 2 == 1: place(mus, hat(True), t0 + 3.5 * BEAT, .3, .6)
    if sc == "break":   # battement lent
        for k in (0, 2): place(mus, kick(), t0 + k * BEAT, 0, .35); kicks.append(t0 + k * BEAT)
# sidechain
for tk in kicks:
    i = int(tk * SR); e = min(N, i + int(.28 * SR))
    if e > i: duckenv[i:e] = np.minimum(duckenv[i:e], 1 - .55 * np.exp(-tt(e - i) / .09))
# transitions : risers + impacts
for end, ln in ((SEG[6], BAR * 2), (SEG[13], BAR)):
    place(mus, sweep_noise(ln, 300, 7500, 1.4, "rise"), end - ln, 0, .5)
for ti in (SEG[6], SEG[10], SEG[13]):
    place(mus, sfx_thud() * 1.3, ti, 0, .8); place(mus, sweep_noise(1.2, 6000, 400, 1.0, "fall"), ti, 0, .35)
# final : accord tenu + fondu
tend = SEG[13] + V["segs"][13]["dur"] + .35
for m in (48, 55, 60, 64, 67, 72):
    l, r = pad_note(m, 2.6); place(mus, l, tend - .05, -.4, .13); place(mus, r, tend - .05, .4, .13); place(send, l, tend - .05, -.2, .1)
place(mus, mel_bell(84), tend, 0, .55); place(send, mel_bell(84), tend, 0, 1.0)
mus *= duckenv

# ---------------------------------------------------------------- bruitages calés
fx = newbus()
zones = [s["z"] for s in tl["shots"]]
for i, s in enumerate(tl["shots"]):
    t0, t1 = s["t0"], s["t1"]
    if i > 0:
        zc = zones[i] != zones[i - 1]; w = sweep_noise(.42 if zc else .3, 500, 4200, 1.1, "swell"); place(fx, w, t0 - .2, (-.5 if i % 2 else .5), .6 if zc else .38)
    for e in s["txt"]:
        k = KIND.get(e["k"])
        if k: place(fx, SFX[k](), t0 + e["t"], rng.uniform(-.2, .2), GAIN[k])
    for ev in s["sfx"]:
        t, k = ev[0], ev[1]
        if k == "riser": place(fx, sweep_noise(ev[2], 400, 8000, 1.3, "rise"), t0 + t, 0, .55); continue
        place(fx, SFX[k](), t0 + t, rng.uniform(-.3, .3), GAIN.get(k, .7))
    for j, (t, surf) in enumerate(s["steps"]):
        k = "step_snow" if surf == "snow" else "step_wood"
        y = sfx_step_snow() if surf == "snow" else sfx_step_wood(); place(fx, y, t0 + t, .12 * (1 if j % 2 else -1), GAIN[k] * rng.uniform(.8, 1.1))
    if s["z"] == "street":
        w = wind(t1 - t0 + .9); w *= np.minimum(1, tt(len(w)) / .45) * np.clip((len(w) / SR - tt(len(w))) / .45, 0, 1); place(fx, w, t0 - .45, 0, .16)
# ambiance intérieur discrète (souffle de pièce)
for s in tl["shots"]:
    if s["z"] in ("thrift", "home"):
        n = int((s["t1"] - s["t0"] + .6) * SR); rt = lp(rng.standard_normal(n), 300, 2) * .035; rt *= np.minimum(1, tt(n) / .3) * np.clip(((n / SR) - tt(n)) / .3, 0, 1); place(fx, rt, s["t0"] - .3, 0, 1.0)

# ---------------------------------------------------------------- voix : chaîne de mastering
vp = os.path.join(B, "voice_proc.wav")
chain = "highpass=f=85,equalizer=f=250:t=q:w=1.2:g=-1.5,equalizer=f=3600:t=q:w=1.0:g=2.5,equalizer=f=9500:t=q:w=1.5:g=-2,deesser=i=0.35:m=0.5:f=0.5:s=o,acompressor=threshold=-21dB:ratio=3.2:attack=6:release=140:makeup=4,aresample=44100,alimiter=limit=0.95"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(B, "voice.wav"), "-af", chain, "-ac", "1", vp], check=True)
with wave.open(vp) as w: va = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
voice = np.zeros(N); voice[: min(N, len(va))] = va[:N]
# petite réverbération de pièce sur la voix
ir_n = int(.32 * SR); ir = rng.standard_normal(ir_n) * np.exp(-6.9 * tt(ir_n) / .3); ir = lp(ir, 4500); ir[: int(.012 * SR)] = 0; ir /= np.abs(ir).sum() * .35
vwet = signal.fftconvolve(voice, ir)[:N]
voice_m = voice + vwet * .1
# ducking selon l'enveloppe de la voix
env = np.abs(voice); env = signal.lfilter([1 - np.exp(-1 / (.04 * SR))], [1, -np.exp(-1 / (.04 * SR))], env)
act = np.clip((env - .01) / .03, 0, 1)
rel = np.exp(-1 / (.32 * SR)); atk = np.exp(-1 / (.03 * SR)); sm = np.zeros(N); c = 0.0
for i in range(0, N):
    a = act[i]; c = a + (c - a) * (atk if a > c else rel); sm[i] = c
duck_m = 1 - .58 * sm; duck_f = 1 - .22 * sm

# ---------------------------------------------------------------- reverb (cloches, nappe, étincelles)
def hall(rt=1.7):
    n = int(rt * 1.2 * SR); out = []
    for k in range(2):
        x = rng.standard_normal(n) * np.exp(-6.9 * tt(n) / rt); x = lp(x, 5200); x[: int(.02 * SR)] *= np.linspace(0, 1, int(.02 * SR)); out.append(x / np.sqrt((x ** 2).sum()))
    return out
irs = hall(); wet = np.stack([signal.fftconvolve(send[c], irs[c])[:N] for c in range(2)]) * 3.0

# ---------------------------------------------------------------- mixage
mix = np.zeros((2, N))
for c in range(2):
    mix[c] = mus[c] * duck_m * .55 + wet[c] * duck_m * .45 + fx[c] * duck_f * .8 + voice_m * 1.0
fo = int(1.3 * SR); fi = int((TOTAL - 1.3) * SR); fade = np.ones(N); fade[fi:fi + fo] = np.linspace(1, 0, fo) ** 1.5; fade[fi + fo:] = 0; mix *= fade
mix = np.tanh(mix * 1.15) / 1.15
mix = mix[:, : int(TOTAL * SR)]
pk = np.abs(mix).max(); print("crête avant normalisation:", round(float(pk), 3))
raw = os.path.join(B, "mix.wav")
with wave.open(raw, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix.T, -1, 1) * 32767 * .95).astype("<i2").tobytes())
# normalisation loudnorm en deux passes (-14 LUFS, pic -1,5 dB)
def run(args): return subprocess.run(args, capture_output=True, text=True)
r1 = run(["ffmpeg", "-hide_banner", "-i", raw, "-af", "loudnorm=I=-14:TP=-1.5:LRA=9:print_format=json", "-f", "null", "-"])
js = json.loads(r1.stderr[r1.stderr.rindex("{"): r1.stderr.rindex("}") + 1])
ln = f"loudnorm=I=-14:TP=-1.5:LRA=9:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:measured_thresh={js['input_thresh']}:offset={js['target_offset']}"
out = os.path.join(B, "audio.m4a")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", ln + ",alimiter=limit=0.89", "-ar", "48000", "-c:a", "aac", "-b:a", "256k", out], check=True)
print("mesuré avant :", js["input_i"], "LUFS ; pic", js["input_tp"], "dBTP -> audio.m4a")
