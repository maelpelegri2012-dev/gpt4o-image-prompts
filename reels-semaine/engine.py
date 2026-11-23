"""Moteur commun des reels verticaux (1080x1920) : texte animé, emojis, fond, musique."""
import math, os, re, subprocess, wave
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H, FPS = 1080, 1920, 30
FD = "/usr/share/fonts/opentype/inter/"
EF = ImageFont.truetype("/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf", 109)

@lru_cache(None)
def F(size, w="Black"): return ImageFont.truetype(f"{FD}InterDisplay-{w}.otf", int(size))

def ease(t): t = max(0.0, min(1.0, t)); return 1 - (1 - t) ** 3
def pop(t):
    t = max(0.0, min(1.0, t)); c = 1.70158
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
def ap(lt, s, d=0.4): return ease((lt - s) / d)
def lerp(a, b, k): return a + (b - a) * k

# ---------- texte + emojis ----------
def is_emoji(c):
    o = ord(c)
    return o >= 0x1F000 or 0x2600 <= o <= 0x27BF or 0x2300 <= o <= 0x23FF or o in (0x2B50, 0x2B55)

@lru_cache(4096)
def emoji(c, size):
    im = Image.new("RGBA", (160, 160), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((10, 10), c, font=EF, embedded_color=True)
    im = im.crop(im.getbbox()); r = size / im.height
    return im.resize((max(1, int(im.width * r)), max(1, int(size))), Image.LANCZOS)

def runs(s):
    s = s.replace("️", ""); out, cur = [], ""
    for c in s:
        if is_emoji(c):
            if cur: out.append(("t", cur)); cur = ""
            out.append(("e", c))
        else: cur += c
    if cur: out.append(("t", cur))
    return out
def rlen(s, f): return sum(f.getlength(v) if k == "t" else f.size * 1.12 for k, v in runs(s))
def nbsp(s):
    s = re.sub(r"(?<=\d) (?=\d)", "\u00a0", s)
    return re.sub(r" (?=[?!:;€%»]|[\U0001F000-\U0001FFFF\u2600-\u27BF])", "\u00a0", s)
def rwrap(s, f, maxw):
    s = nbsp(s); lines, cur = [], ""
    for w in s.split(" "):
        t = (cur + " " + w).strip()
        if rlen(t, f) <= maxw or not cur: cur = t
        else: lines.append(cur); cur = w
    return lines + [cur]
def rdraw(img, x, y, s, f, fill, center=False):
    d = ImageDraw.Draw(img)
    if center: x -= rlen(s, f) / 2
    for k, v in runs(s):
        if k == "t": d.text((x, y), v, font=f, fill=fill, anchor="la"); x += f.getlength(v)
        else:
            img.alpha_composite(emoji(v, int(f.size * .95)), (int(x + f.size * .06), int(y + f.size * .12))); x += f.size * 1.12

def layer(): return Image.new("RGBA", (W, H), (0, 0, 0, 0))
def fade(lay, a):
    if a < 1: lay.putalpha(lay.split()[3].point(lambda v: int(v * max(0, a))))
def put(img, lay, a=1.0):
    if a <= 0: return
    fade(lay, a); img.alpha_composite(lay)

def para(img, cy, s, f, fill, alpha=1.0, maxw=W - 150, lh=1.18, dy=24):
    if alpha <= 0: return
    lay = layer(); ls = rwrap(s, f, maxw)
    y = cy - len(ls) * f.size * lh / 2 + dy * (1 - alpha)
    for i, l in enumerate(ls): rdraw(lay, W / 2, y + i * f.size * lh, l, f, fill, center=True)
    put(img, lay, alpha)

def pill(img, cx, cy, s, f, fill, txt, alpha=1.0, padx=40, pady=22, scale=1.0, outline=None):
    if alpha <= 0: return
    if scale != 1.0: f = F(max(8, f.size * scale), "Black")
    lay = layer(); d = ImageDraw.Draw(lay)
    w = rlen(s, f) + 2 * padx; h = f.size + 2 * pady
    d.rounded_rectangle((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), h / 2, fill=fill, outline=outline, width=4 if outline else 0)
    rdraw(lay, cx, cy - f.size * .62, s, f, txt, center=True); put(img, lay, alpha)

def big_emoji(img, s, cx, cy, size, alpha=1.0, gap=1.05):
    if alpha <= 0 or size < 6: return
    chars = [v for k, v in runs(s) if k == "e"]
    ims = [emoji(c, int(size)) for c in chars]
    tw = sum(i.width for i in ims) + (len(ims) - 1) * size * (gap - 1)
    x = cx - tw / 2
    for e in ims:
        if alpha < 1: e = e.copy(); fade(e, alpha)
        img.alpha_composite(e, (int(x), int(cy - e.height / 2))); x += e.width + size * (gap - 1)

def num(n): return f"{int(n):,}".replace(",", " ")

# ---------- thème + fond ----------
class Theme:
    def __init__(self, top, bot, acc, text=(250, 246, 240), muted=(170, 168, 185), stars=False):
        self.top, self.bot, self.acc, self.text, self.muted, self.stars = top, bot, acc, text, muted, stars
        yy = np.linspace(0, 1, H)[:, None, None]
        self.grad = ((np.array(top) * (1 - yy) + np.array(bot) * yy) * np.ones((1, W, 1))).astype(np.int16)
        rng = np.random.default_rng(11)
        self.st = [(rng.uniform(0, W), rng.uniform(0, H), rng.uniform(1, 3.2), rng.uniform(0, 6)) for _ in range(170)]
    def bg(self, t):
        l = Image.new("RGB", (W // 4, H // 4)); d = ImageDraw.Draw(l)
        for i, c in enumerate(self.acc[:4]):
            cx = W / 8 + math.sin(t * .33 + i * 1.7) * W / 7 + (i % 2) * W / 8
            cy = H / 8 + math.cos(t * .26 + i * 2.1) * H / 6 + (i // 2) * H / 10
            d.ellipse([cx - 62, cy - 62, cx + 62, cy + 62], fill=tuple(int(v * .24) for v in c))
        l = l.filter(ImageFilter.GaussianBlur(40)).resize((W, H))
        img = Image.fromarray(np.clip(self.grad + np.asarray(l, np.int16), 0, 255).astype(np.uint8)).convert("RGBA")
        if self.stars:
            d = ImageDraw.Draw(img)
            for x, y, r, ph in self.st:
                b = int(150 + 105 * (0.5 + 0.5 * math.sin(t * 2 + ph)))
                d.ellipse((x - r, y - r, x + r, y + r), fill=(b, b, min(255, b + 20)))
        return img

# ---------- scènes ----------
class Scene:
    def __init__(self, dur, draw, events=(), badge=True):
        self.dur, self.draw, self.events, self.badge = dur, draw, list(events), badge

def hook(lines, dur=5.0, events=()):
    """lines: (y, texte, taille, graisse, couleur|'acc0', début, 'pill'?)"""
    def draw(img, lt, t, th):
        for ln in lines:
            y, s, size, wt, col, st = ln[:6]
            col = th.acc[int(col[3:])] if isinstance(col, str) and col.startswith("acc") else (th.text if col == "text" else th.muted if col == "muted" else col)
            a = 1.0 if st == 0 else ap(lt, st, .35)
            if len(ln) > 6 and ln[6] == "pill":
                pill(img, W / 2, y, s, F(size, wt), col, (20, 18, 24), alpha=a, scale=max(.4, pop((lt - st) / .5)) if st else 1)
            elif len(ln) > 6 and ln[6] == "big":
                if lt >= st: para(img, y, s, F(size * max(.3, pop((lt - st) / .5)), wt), col, alpha=1 if st == 0 else min(1, a * 2), dy=0)
            else:
                para(img, y, s, F(size, wt), col, alpha=a)
    return Scene(dur, draw, events=[(0, "boom")] + list(events))

def item(n, title, visual, body, punch=None, dur=9.0, note=None, anim="float", tease=False):
    """visual : chaîne d'emojis ou fonction(img, lt, t, th)."""
    def draw(img, lt, t, th):
        acc = th.acc[n % len(th.acc)]
        s = pop((lt - 0.0) / .45)
        if s > .05: pill(img, W / 2, 290, f"N°{n}", F(54), acc, (20, 18, 24), scale=s)
        para(img, 465, title, F(76), th.text, alpha=ap(lt, .2), maxw=W - 130)
        if callable(visual):
            visual(img, lt, t, th)
        else:
            a = ap(lt, .5, .3); sz = 330 * max(.05, pop((lt - .5) / .55))
            cx, cy = W / 2, 930
            if anim == "float": cy += 16 * math.sin(t * 2.4)
            elif anim == "shake" and (lt % 1.4) < .5: cx += 14 * math.sin(lt * 80)
            elif anim == "beat": sz *= 1 + .07 * max(0, math.sin(lt * 7.5)) ** 8
            big_emoji(img, visual, cx, cy, sz, a)
        para(img, 1390, body, F(50, "Bold"), th.text, alpha=ap(lt, 1.3), maxw=W - 140)
        if punch:
            k = (lt - 4.6) / .5
            if k > 0: pill(img, W / 2, 1665, punch, F(50), acc, (20, 18, 24), scale=max(.4, pop(k)))
        if tease and lt > 5.8:
            pill(img, W / 2, 1775, "Reste jusqu'au n°1 👀", F(36, "Bold"), (255, 255, 255, 40), th.text, alpha=ap(lt, 5.8), padx=28, pady=14)
        if note: para(img, 1790 if not tease else 1830, note, F(30, "Medium"), th.muted, alpha=ap(lt, 1.3), dy=0)
    ev = [(.5, "pop")] + ([(4.6, "ding")] if punch else [])
    return Scene(dur, draw, events=ev)

def ending(question, demain, dur=7.0):
    def draw(img, lt, t, th):
        para(img, 520, question, F(80), th.text, alpha=ap(lt, 0))
        pill(img, W / 2, 790, "Réponds en commentaire 👇", F(50), th.acc[0], (20, 18, 24), alpha=ap(lt, .6))
        a = ap(lt, 1.4)
        if a > 0:
            lay = layer(); d = ImageDraw.Draw(lay)
            d.rounded_rectangle((90, 1000, W - 90, 1380), 44, fill=(255, 255, 255, 22), outline=th.acc[1], width=5)
            d.text((W / 2, 1075), "DEMAIN", font=F(40), fill=th.acc[1], anchor="mm")
            ls = rwrap(demain, F(58), W - 300)
            for i, l in enumerate(ls): rdraw(lay, W / 2, 1150 + i * 70 - (len(ls) - 2) * 35, l, F(58), th.text, center=True)
            put(img, lay, a)
        para(img, 1560, "Abonne-toi pour ne rien rater 🔔", F(56), th.text, alpha=ap(lt, 2.4))
    return Scene(dur, draw, events=[(1.4, "ding")])

# ---------- reel ----------
class Reel:
    def __init__(self, key, badge, theme, scenes, bpm=100, prog=None, mel=None, seed=1):
        self.key, self.badge, self.th, self.scenes = key, badge, theme, scenes
        self.bpm, self.seed = bpm, seed
        self.prog = prog or [(220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (261.6, 329.6, 392.0), (196.0, 246.9, 293.7)]
        self.mel = mel or [659.3, 587.3, 523.3, 587.3, 659.3, 784.0, 659.3, 523.3]
        self.starts, acc = [], 0.0
        for s in scenes: self.starts.append(acc); acc += s.dur
        self.dur = acc

    def render(self, t):
        th = self.th; img = th.bg(t)
        for st, sc in zip(self.starts, self.scenes):
            if st <= t < st + sc.dur:
                lt = t - st; lay = layer()
                sc.draw(lay, lt, t, th)
                if sc.badge:
                    pill(lay, W / 2, 140, self.badge, F(34, "Bold"), (255, 255, 255, 26), th.muted, padx=26, pady=12)
                fo = 1 if getattr(sc, 'nofade', False) else min(1, (st + sc.dur - t) / .28)
                put(img, lay, fo)
                break
        ImageDraw.Draw(img).rectangle((0, 0, W * t / self.dur, 12), fill=th.acc[0])
        return img.convert("RGB")

    def audio(self, path):
        sr = 44100; n = int(sr * self.dur); out = np.zeros(n); rng = np.random.default_rng(self.seed)
        def add(sig, t, g=1.0):
            a = int(t * sr); e = min(n, a + len(sig))
            if 0 <= a < n: out[a:e] += sig[:e - a] * g
        beat = 60 / self.bpm
        tt = np.arange(int(sr * .35)) / sr
        kick = np.sin(2 * np.pi * (48 + 110 * np.exp(-tt * 32)) * tt) * np.exp(-tt * 9)
        ht = np.arange(int(sr * .04)) / sr; hat = rng.uniform(-1, 1, len(ht)) * np.exp(-ht * 110) * .16
        ct = np.arange(int(sr * .15)) / sr; snap = rng.uniform(-1, 1, len(ct)) * np.exp(-ct * 35) * .3
        for b in range(int(self.dur / beat) + 1):
            t0 = b * beat; ch = self.prog[(b // 4) % len(self.prog)]
            add(kick, t0, .45); add(hat, t0 + beat / 2)
            if b % 2: add(snap, t0)
            bt = np.arange(int(beat * sr)) / sr
            add(sum(np.sin(2 * np.pi * f * bt) for f in ch) * .022 * np.exp(-bt * 1.4), t0)
            add(np.sin(2 * np.pi * ch[0] / 2 * bt) * .1 * np.exp(-bt * 3), t0)
            if b % 2 == 0 and b >= 8:
                mt = np.arange(int(beat * .45 * sr)) / sr
                add(np.sin(2 * np.pi * self.mel[(b // 2) % len(self.mel)] * mt) * np.exp(-mt * 9) * .055, t0)
        wt = np.arange(int(sr * .5)) / sr; wh = rng.uniform(-1, 1, len(wt)) * np.sin(np.pi * wt / .5) ** 2 * .2
        pt = np.arange(int(sr * .09)) / sr
        sfx = {
            "pop": np.sin(2 * np.pi * (500 + 4000 * pt) * pt) * np.exp(-pt * 30) * .35,
            "ding": sum(np.sin(2 * np.pi * f * np.arange(int(sr * .6)) / sr) * np.exp(-np.arange(int(sr * .6)) / sr * 6) for f in (1318.5, 1975.5)) * .16,
            "tick": rng.uniform(-1, 1, int(sr * .02)) * np.exp(-np.arange(int(sr * .02)) / sr * 300) * .5,
            "boom": np.sin(2 * np.pi * (40 + 60 * np.exp(-np.arange(int(sr * .7)) / sr * 8)) * np.arange(int(sr * .7)) / sr) * np.exp(-np.arange(int(sr * .7)) / sr * 4) * .8,
        }
        for st, sc in zip(self.starts, self.scenes):
            if st > 0: add(wh, st - .25)
            for et, kind in sc.events: add(sfx[kind], st + et)
        f = int(sr * 1.0); out[:int(sr * .05)] *= np.linspace(0, 1, int(sr * .05)); out[-f:] *= np.linspace(1, 0, f)
        out = out / np.max(np.abs(out)) * .85
        with wave.open(path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())

    def build(self, out):
        wav = out[:-4] + ".wav"; self.audio(wav)
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                              "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                              "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out],
                             stdin=subprocess.PIPE)
        for i in range(int(round(self.dur * FPS))): p.stdin.write(self.render(i / FPS).tobytes())
        p.stdin.close(); p.wait(); os.remove(wav)
