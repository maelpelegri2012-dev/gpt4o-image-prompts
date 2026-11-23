#!/usr/bin/env python3
"""Les 7 reels de la semaine. Usage : python3 reels.py lundi mardi ...  (sans argument : tous)"""
import math, os, sys
from PIL import Image, ImageDraw
from engine import (W, H, F, Theme, Scene, Reel, hook, item, ending, para, pill, big_emoji, layer, put,
                    ap, ease, pop, lerp, num, rlen)

DARK = (20, 18, 24)

def badge_title(img, lt, th, label, title, acc):
    s = pop(lt / .45)
    if s > .05: pill(img, W / 2, 290, label, F(54), acc, DARK, scale=s)
    para(img, 450, title, F(76), th.text, alpha=ap(lt, .2), maxw=W - 130)

def countdown(img, lt, th, start=1.0):
    for k in range(3):
        a0 = start + k
        if a0 <= lt < a0 + 1:
            pill(img, W / 2, 1480, str(3 - k), F(110), th.acc[k % 4], DARK, scale=max(.4, pop((lt - a0) / .35)), padx=50, pady=20)
    if start <= lt < start + 3: para(img, 1340, "Réponds dans ta tête…", F(46, "Bold"), th.muted, alpha=ap(lt, start, .3), dy=0)
TICKS = [(1.0, "tick"), (2.0, "tick"), (3.0, "tick"), (4.4, "ding")]

# =================== LUNDI : cerveau ===================
def cars(img, lt, t, th):
    big_emoji(img, "🚗", W / 2, 930, 280 * max(.05, pop((lt - .5) / .5)), ap(lt, .5, .3))
    spots = [(240, 760), (840, 800), (200, 1110), (880, 1090), (380, 640), (700, 640), (540, 1180)]
    for i, (x, y) in enumerate(spots):
        s0 = 2.0 + i * .35
        if lt > s0: big_emoji(img, "🚗", x, y, 110 * pop((lt - s0) / .4))

def blindspot(img, lt, t, th):
    s = pop(lt / .45)
    if s > .05: pill(img, W / 2, 290, "N°1", F(54), th.acc[1], DARK, scale=s)
    para(img, 440, "TEST : trouve ton point aveugle", F(74), th.text, alpha=ap(lt, .2))
    steps = ["1. Ferme ton œil GAUCHE", "2. Fixe la croix avec l'œil droit", "3. Approche lentement ton téléphone"]
    for i, s_ in enumerate(steps):
        para(img, 630 + i * 92, s_, F(44, "Bold"), th.text if lt < 9.5 else th.muted, alpha=ap(lt, .8 + i * 1.6), dy=0)
    a = ap(lt, .6)
    if a > 0:
        lay = layer(); d = ImageDraw.Draw(lay)
        cx, cy = 220, 1100
        d.rectangle((cx - 50, cy - 9, cx + 50, cy + 9), fill=(255, 255, 255)); d.rectangle((cx - 9, cy - 50, cx + 9, cy + 50), fill=(255, 255, 255))
        d.ellipse((860 - 52, cy - 52, 860 + 52, cy + 52), fill=(255, 70, 90))
        put(img, lay, a)
    if lt > 9.5: pill(img, W / 2, 1420, "Le rond a disparu ? 🤯", F(56), th.acc[1], DARK, scale=max(.4, pop((lt - 9.5) / .5)))
    para(img, 1610, "C'est ton point aveugle : à cet endroit, ton œil ne voit RIEN.", F(46, "Bold"), th.text, alpha=ap(lt, 10.5))

LUNDI = Reel("1_lundi_cerveau", "JOUR 1/7 • TON CERVEAU",
    Theme((16, 12, 38), (40, 16, 64), [(180, 130, 255), (80, 220, 255), (255, 110, 180), (255, 210, 90)]),
    [hook([(520, "Ton cerveau te ment", 92, "Black", "text", 0),
           (680, "tous les jours.", 104, "Black", "acc0", .5, "big"),
           (950, "Voici 6 preuves 👇", 70, "Bold", "text", 1.5),
           (1200, "Le n°1, tu vas le tester en direct 👁️", 46, "Black", "acc1", 2.6, "pill")]),
     item(6, "L'effet de la porte", "🚪", "Tu entres dans une pièce… et tu oublies pourquoi. Passer une porte, c'est comme changer de chapitre : ton cerveau range le souvenir d'avant.",
          "Ce n'est pas toi, c'est la porte 😅", dur=10, note="Recherches de Gabriel Radvansky (Univ. de Notre-Dame)"),
     item(5, "Les vibrations fantômes", "📳", "Tu sens ton téléphone vibrer… alors que tu n'as rien reçu. Ton cerveau guette tellement les notifs qu'il en invente.",
          "9 étudiants sur 10 l'ont déjà ressenti", anim="shake", note="Étude Drouin et al. (2012)"),
     item(4, "Tu le vois partout", cars, "Tu remarques une voiture, un mot, une marque… et d'un coup tu le vois partout. Il n'y en a pas plus : ton cerveau le repère, c'est tout.",
          "L'illusion de fréquence", dur=10),
     item(3, "Le mot sur le bout de la langue", "👅", "Tu connais la réponse… mais impossible de la sortir. Ton cerveau a trouvé le sens du mot, mais pas encore le son.",
          "Ça arrive à presque tout le monde", tease=True),
     item(2, "Chaque œil a un trou", "👁️", "Là où le nerf optique sort de l'œil, il n'y a aucun capteur de lumière. Ton cerveau invente l'image qui manque.",
          "Et tu ne l'as jamais remarqué"),
     Scene(14, blindspot, events=[(.6, "pop"), (9.5, "ding")]),
     ending("Lequel t'arrive le plus souvent ?", "6 pièges des magasins pour te faire dépenser plus 🛒")],
    bpm=98, seed=1)

# =================== MARDI : magasins ===================
def prices(img, lt, t, th):
    para(img, 790, "10,00 €", F(120), th.muted, alpha=ap(lt, .5), dy=0)
    s = pop((lt - 1.0) / .5)
    if s > .05:
        f = F(170 * s); para(img, 1060, "9,99 €", f, th.acc[1], dy=0)
        if lt > 2.6:
            x0 = W / 2 - rlen("9,99 €", f) / 2; w9 = f.getlength("9")
            lay = layer(); ImageDraw.Draw(lay).ellipse((x0 - 30, 1060 - 120, x0 + w9 + 30, 1060 + 110), outline=th.acc[2], width=10)
            put(img, lay, ap(lt, 2.6))

def popcorn(img, lt, t, th):
    data = [("Petit", "3 €", 150, 230), ("Moyen", "6,50 €", 220, 540), ("Grand", "7 €", 270, 850)]
    for i, (lab, pr, sz, x) in enumerate(data):
        s0 = .5 + i * .35; a = ap(lt, s0)
        if a <= 0: continue
        big_emoji(img, "🍿", x, 1080 - sz * pop((lt - s0) / .5) / 2, sz * max(.05, pop((lt - s0) / .5)))
        lay = layer(); d = ImageDraw.Draw(lay)
        d.text((x, 1145), pr, font=F(60), fill=th.text, anchor="mm"); d.text((x, 700), lab, font=F(44, "Bold"), fill=th.muted, anchor="mm")
        put(img, lay, a)
    if lt > 2.8:
        k = pop((lt - 2.8) / .4)
        st = Image.new("RGBA", (420, 140), (0, 0, 0, 0)); d = ImageDraw.Draw(st)
        d.rounded_rectangle((6, 6, 414, 134), 20, outline=(255, 70, 70), width=10)
        d.text((210, 70), "LEURRE", font=F(80), fill=(255, 70, 70), anchor="mm")
        st = st.rotate(-14, expand=True, resample=Image.BICUBIC)
        st = st.resize((max(1, int(st.width * k)), max(1, int(st.height * k))))
        img.alpha_composite(st, (int(540 - st.width / 2), int(960 - st.height / 2)))
    para(img, 1225, "(exemple)", F(32, "Medium"), th.muted, alpha=ap(lt, .8), dy=0)

MARDI = Reel("2_mardi_magasins", "JOUR 2/7 • MAGASINS",
    Theme((10, 26, 20), (20, 50, 36), [(120, 230, 120), (255, 214, 80), (255, 120, 90), (110, 200, 255)]),
    [hook([(540, "Les magasins", 104, "Black", "text", 0),
           (680, "te manipulent.", 110, "Black", "acc0", .5, "big"),
           (900, "Et tu ne t'en rends même pas compte.", 60, "Bold", "muted", 1.4),
           (1060, "6 techniques 👇", 72, "Black", "text", 2.0),
           (1260, "La n°1 est la plus vicieuse 😈", 46, "Black", "acc1", 2.8, "pill")]),
     item(6, "Le prix en 9", prices, "Ton cerveau lit surtout le premier chiffre : 9,99 € paraît bien moins cher que 10 €.",
          "1 seul centime d'écart"),
     item(5, "Le pain et le lait au fond", "🥖🥛", "Les produits que tout le monde achète sont souvent tout au fond. Pour les atteindre, tu traverses tout le magasin.",
          "Et le panier se remplit en chemin"),
     item(4, "À hauteur des yeux", "👀", "Les produits qui rapportent le plus sont souvent placés pile à hauteur des yeux. Les moins chers ? Tout en bas.",
          "Baisse les yeux 👇"),
     item(3, "La musique lente", "🎵", "Dans un supermarché, avec une musique lente, les clients marchaient moins vite… et le magasin vendait 38 % de plus qu'avec une musique rapide.",
          "+38 % de ventes 😳", dur=10, note="Étude Milliman (1982)", anim="beat", tease=True),
     item(2, "Le chariot géant", "🛒", "Dans un énorme chariot à moitié vide, tu as l'impression de ne presque rien acheter… alors tu le remplis.",
          "Prends un panier 🧺"),
     item(1, "L'offre leurre", popcorn, "Le moyen est là pour que le grand paraisse une super affaire. Avec une offre leurre, une expérience a fait passer le choix le plus cher de 32 % à 84 %.",
          "Le moyen ne sert à rien 🤡", dur=11, note="Expérience de l'économiste Dan Ariely"),
     ending("Tu t'es déjà fait avoir par laquelle ?", "6 faits sur l'espace qui donnent le vertige 🚀")],
    bpm=104, seed=2, prog=[(196.0, 246.9, 293.7), (220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (261.6, 329.6, 392.0)])

# =================== MERCREDI : espace ===================
def venus(img, lt, t, th):
    a = ap(lt, .5)
    if a <= 0: return
    lay = layer(); d = ImageDraw.Draw(lay)
    r = 150 * max(.05, pop((lt - .5) / .5)); cx, cy = W / 2, 790
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(232, 196, 130))
    for k in range(-2, 3):
        yy = cy + k * r * .32
        d.chord((cx - r, yy - r * .12, cx + r, yy + r * .12), 0, 360, fill=(215, 170, 105))
    d.text((cx, cy + r + 40), "Vénus", font=F(40, "Bold"), fill=th.muted, anchor="mm")
    for i, (lab, v, col) in enumerate([("1 jour", 243, th.acc[1]), ("1 an", 225, th.acc[0])]):
        y = 1080 + i * 110; k = ease((lt - 1.4 - i * .5) / 1.2)
        d.text((90, y), lab, font=F(46), fill=th.text, anchor="lm")
        d.rounded_rectangle((260, y - 32, 260 + 640 * v / 243 * k, y + 32), 32, fill=col)
        if k > .9: d.text((270 + 640 * v / 243 * k, y), f"{v} j", font=F(40), fill=th.text, anchor="lm")
    put(img, lay, a)

PLANETS = [("Mercure", 4879, (170, 170, 170)), ("Vénus", 12104, (232, 196, 130)), ("Mars", 6779, (220, 100, 70)),
           ("Jupiter", 139820, (214, 170, 120)), ("Saturne", 116460, (230, 205, 140)), ("Uranus", 50724, (140, 215, 230)),
           ("Neptune", 49244, (80, 120, 230))]
def planets(img, lt, t, th):
    a = ap(lt, .4)
    if a <= 0: return
    lay = layer(); d = ImageDraw.Draw(lay)
    x0, x1, cy = 60, 1020, 960; sc = (x1 - x0) / 405500
    re, rm = 12742 * sc / 2, 3474 * sc / 2
    d.line([(x0, 700), (x1, 700)], fill=th.muted, width=4)
    for x in (x0, x1): d.line([(x, 680), (x, 720)], fill=th.muted, width=4)
    d.text((W / 2, 655), "405 500 km : la Lune au plus loin", font=F(36, "Bold"), fill=th.muted, anchor="mm")
    d.ellipse((x0, cy - re, x0 + 2 * re, cy + re), fill=(70, 140, 240))
    d.ellipse((x1 - 2 * rm, cy - rm, x1, cy + rm), fill=(225, 225, 225))
    d.text((x0 + re, cy + 70), "Terre", font=F(32, "Bold"), fill=th.text, anchor="mm")
    d.text((x1 - rm, cy + 70), "Lune", font=F(32, "Bold"), fill=th.text, anchor="mm")
    x = x0 + 2 * re
    for i, (name, dia, col) in enumerate(PLANETS):
        r = dia * sc / 2; k = ease((lt - .9 - i * .35) / .5)
        if k > 0:
            yy = cy - 300 * (1 - k)
            d.ellipse((x, yy - r, x + 2 * r, yy + r), fill=col)
            if dia > 40000: d.text((x + r, cy + r + 40), name, font=F(28, "Bold"), fill=th.muted, anchor="mm")
        x += 2 * r
    put(img, lay, a)

def voyager(img, lt, t, th):
    a = ap(lt, .5)
    if a <= 0: return
    big_emoji(img, "🌍", 140, 880, 100, a)
    k = ease((lt - .5) / 7.5); sx = lerp(330, 860, k)
    lay = layer(); d = ImageDraw.Draw(lay)
    for x in range(200, int(sx) - 90, 40): d.line([(x, 880), (x + 20, 880)], fill=th.muted, width=5)
    put(img, lay, a)
    big_emoji(img, "🛰️", sx, 880 + 10 * math.sin(t * 2), 200 * max(.05, pop((lt - .5) / .5)), a)
    c = ease((lt - 1.2) / 2.5)
    para(img, 1120, f"{num(25_900_000_000 * c)} km", F(80), th.acc[1], alpha=ap(lt, 1.2), dy=0)

MERCREDI = Reel("3_mercredi_espace", "JOUR 3/7 • ESPACE",
    Theme((4, 6, 22), (14, 18, 52), [(120, 170, 255), (255, 200, 90), (200, 130, 255), (90, 230, 210)], stars=True),
    [hook([(540, "6 faits sur l'espace", 96, "Black", "text", 0),
           (700, "qui donnent le vertige 🌌", 80, "Black", "acc0", .5, "big"),
           (1000, "Prépare-toi à te sentir tout petit 👇", 56, "Bold", "muted", 1.5),
           (1220, "Le n°1 vient tout juste d'arriver 🛰️", 46, "Black", "acc1", 2.5, "pill")]),
     item(6, "Le Soleil que tu vois a 8 minutes de retard", "☀️", "Sa lumière met environ 8 min 20 s pour arriver jusqu'à toi. Tu vois toujours le Soleil… dans le passé.",
          "⏳ 8 min 20 s"),
     item(5, "Sur Vénus, un jour dure plus qu'un an", venus, "Vénus tourne sur elle-même en 243 jours… mais fait le tour du Soleil en seulement 225.",
          "Un jour > une année 🤯", dur=10),
     item(4, "Toutes les planètes tiennent entre la Terre et la Lune", planets, "Quand la Lune est au plus loin, tu peux aligner les 7 autres planètes du système solaire entre la Terre et elle.",
          "Et il reste de la place 😮", dur=10),
     item(3, "Une cuillère de plusieurs milliards de tonnes", "🥄", "Une cuillère à café de matière d'étoile à neutrons pèserait des milliards de tonnes. Plus que toute l'humanité réunie.",
          "1 cuillère > 8 milliards d'humains", tease=True),
     item(2, "Les traces de pas sur la Lune", "👣", "Sur la Lune, pas de vent ni de pluie : les traces des astronautes de 1969 peuvent rester là des millions d'années.",
          "Elles sont toujours là 👣"),
     item(1, "Voyager 1 vient de battre un record", voyager, "Lancée en 1977, la sonde est devenue le 18 novembre 2026 le premier objet humain à 1 jour-lumière de la Terre.",
          "Un message met 24 h à l'atteindre 📡", dur=10, note="Source : NASA"),
     ending("Lequel t'a le plus retourné le cerveau ?", "Ton corps fait des trucs de fou sans te demander 🫀")],
    bpm=92, seed=3, prog=[(174.6, 220.0, 261.6), (196.0, 246.9, 293.7), (220.0, 261.6, 329.6), (164.8, 207.7, 246.9)],
    mel=[523.3, 587.3, 659.3, 784.0, 880.0, 784.0, 659.3, 587.3])

# =================== JEUDI : corps ===================
def bones(img, lt, t, th):
    big_emoji(img, "🦴", W / 2, 850 + 12 * math.sin(t * 2.4), 250 * max(.05, pop((lt - .5) / .5)), ap(lt, .5))
    v = lerp(300, 206, ease((lt - 1.6) / 2.2))
    para(img, 1120, f"{int(v)} os", F(110), th.acc[1] if v < 207 else th.text, alpha=ap(lt, 1.0), dy=0)

def heart(img, lt, t, th):
    sz = 250 * max(.05, pop((lt - .5) / .5)) * (1 + .08 * max(0, math.sin(lt * 7.5)) ** 8)
    big_emoji(img, "🫀", W / 2, 840, sz, ap(lt, .5))
    v = 100000 * ease((lt - 1.2) / 2.8)
    para(img, 1120, f"{num(v)} / jour", F(96), th.acc[0], alpha=ap(lt, 1.0), dy=0)

def vessels(img, lt, t, th):
    big_emoji(img, "🌍", W / 2, 930, 230 * max(.05, pop((lt - .5) / .5)), ap(lt, .5))
    k = ease((lt - 1.2) / 3.2)
    if k > 0:
        lay = layer(); d = ImageDraw.Draw(lay)
        tot = 2.5 * 2 * math.pi * k; pts = []
        for i in range(int(400 * k) + 2):
            th_ = tot * i / (int(400 * k) + 1)
            r = 175 + 22 * th_ / (2 * math.pi)
            pts.append((W / 2 + r * math.cos(th_ - math.pi / 2), 930 + r * math.sin(th_ - math.pi / 2)))
        d.line(pts, fill=th.acc[0], width=12, joint="curve")
        put(img, lay)

def nose(img, lt, t, th):
    big_emoji(img, "👃", W / 2, 900, 300 * max(.05, pop((lt - .5) / .5)), ap(lt, .5))
    if lt > 2.5:
        lay = layer(); d = ImageDraw.Draw(lay)
        k = ease((lt - 2.5) / .6)
        d.line([(330, 1100), (330 + 420 * k, 700)], fill=(255, 80, 90), width=18)
        put(img, lay, 1 - ap(lt, 5.5))

JEUDI = Reel("4_jeudi_corps", "JOUR 4/7 • CORPS HUMAIN",
    Theme((30, 8, 14), (62, 16, 30), [(255, 95, 115), (255, 175, 120), (120, 210, 255), (255, 220, 120)]),
    [hook([(520, "Ton corps fait des trucs de fou", 92, "Black", "text", 0),
           (760, "sans te demander ton avis.", 70, "Black", "acc0", .6),
           (980, "6 preuves 👇", 72, "Bold", "text", 1.4),
           (1220, "Le n°1, teste-le tout de suite 👃", 46, "Black", "acc1", 2.4, "pill")]),
     item(6, "Tu es plus grand le matin", "📏", "Environ 1 cm de plus au réveil : la nuit, les disques entre tes vertèbres se regonflent. La journée, ils se tassent.",
          "+1 cm le matin ☀️"),
     item(5, "Bébé, tu avais environ 300 os", bones, "Adulte, il t'en reste 206 : beaucoup se sont soudés entre eux pendant que tu grandissais.",
          "300 → 206"),
     item(4, "Ton cœur bat 100 000 fois par jour", heart, "Sans pause, sans que tu y penses. Ça fait plus de 2,5 milliards de battements dans une vie.",
          "Respect au cœur 🫡"),
     item(3, "Tes vaisseaux font 2 fois le tour de la Terre", vessels, "Mis bout à bout, tes vaisseaux sanguins mesureraient environ 100 000 km. Le tour de la Terre ? 40 000 km.",
          "≈ 2,5 tours de la Terre 🌍", tease=True),
     item(2, "Ton intestin se refait une peau neuve", "🔄", "Les cellules qui tapissent ton intestin s'usent très vite : elles sont remplacées environ tous les 3 à 5 jours.",
          "Tous les 3 à 5 jours"),
     item(1, "Ton cerveau efface ton nez", nose, "Ton nez est TOUJOURS dans ton champ de vision… mais ton cerveau le gomme de l'image pour que tu ne le voies plus.",
          "Ferme un œil : il réapparaît 👃", dur=10),
     ending("Tu as fait le test du nez ?", "6 animaux avec de vrais super-pouvoirs 🐙")],
    bpm=100, seed=4, prog=[(220.0, 277.2, 329.6), (246.9, 293.7, 370.0), (196.0, 246.9, 293.7), (220.0, 277.2, 329.6)])

# =================== VENDREDI : animaux ===================
VENDREDI = Reel("5_vendredi_animaux", "JOUR 5/7 • ANIMAUX",
    Theme((4, 28, 32), (10, 52, 54), [(255, 150, 70), (80, 230, 200), (255, 220, 100), (150, 200, 255)]),
    [hook([(540, "Ces animaux ont", 96, "Black", "text", 0),
           (700, "de vrais super-pouvoirs", 90, "Black", "acc0", .5, "big"),
           (980, "6 preuves 👇", 72, "Bold", "text", 1.4),
           (1210, "Le n°1 a survécu dans l'espace 🚀", 46, "Black", "acc1", 2.4, "pill")]),
     item(6, "La pieuvre a 3 cœurs", "🐙", "Et son sang est bleu : il transporte l'oxygène grâce au cuivre, et pas au fer comme le tien.",
          "3 cœurs 💙💙💙"),
     item(5, "Les corbeaux n'oublient jamais un visage", "🐦", "Des chercheurs masqués ont capturé des corbeaux. Des années plus tard, les corbeaux criaient encore en voyant ce masque… et d'autres corbeaux aussi.",
          "Ne fâche jamais un corbeau 😅", dur=10, note="Recherches de John Marzluff (Univ. de Washington)"),
     item(4, "Le coup de poing de la crevette-mante", "🦐", "Elle frappe à environ 80 km/h, assez fort pour casser la vitre d'un aquarium.",
          "👊 80 km/h", anim="shake"),
     item(3, "Le requin qui peut vivre 400 ans", "🦈", "Le requin du Groenland est le vertébré qui vit le plus longtemps. Le plus vieux étudié serait né avant la Révolution française.",
          "Né avant 1789 🤯", dur=10, note="Âge estimé entre 272 et 512 ans (étude de 2016)", tease=True),
     item(2, "Les loutres se tiennent la main", "🦦", "Pour dormir sur l'eau sans dériver, les loutres de mer se tiennent parfois par la patte ou s'enroulent dans des algues.",
          "Trop mignon 😍"),
     item(1, "Le tardigrade a survécu dans l'espace", "🦠", "Il mesure moins d'1 mm. Il résiste au froid extrême, au manque d'eau… et en 2007, il a survécu au vide de l'espace.",
          "Presque indestructible 💪", dur=10),
     ending("Quel super-pouvoir tu voudrais avoir ?", "Les 6 pires décisions de l'histoire 💸")],
    bpm=108, seed=5, prog=[(261.6, 329.6, 392.0), (293.7, 349.2, 440.0), (220.0, 261.6, 329.6), (196.0, 246.9, 293.7)])

# =================== SAMEDI : pires décisions ===================
def pizza(img, lt, t, th):
    big_emoji(img, "🍕🍕", W / 2, 850 + 12 * math.sin(t * 2.4), 230 * max(.05, pop((lt - .5) / .5)), ap(lt, .5))
    v = 10000 * ease((lt - 1.2) / 2.0)
    para(img, 1120, f"= {num(v)} bitcoins", F(88), th.acc[0], alpha=ap(lt, 1.0), dy=0)

SAMEDI = Reel("6_samedi_pires_decisions", "JOUR 6/7 • PIRES DÉCISIONS",
    Theme((24, 18, 8), (48, 30, 12), [(255, 200, 70), (255, 100, 80), (140, 220, 140), (120, 180, 255)]),
    [hook([(520, "Ils auraient pu devenir riches…", 84, "Black", "text", 0),
           (720, "Ils ont dit NON.", 112, "Black", "acc0", .7, "big"),
           (960, "Les 6 pires décisions de l'histoire 👇", 60, "Bold", "text", 1.6),
           (1200, "La n°1 fait vraiment mal 💀", 46, "Black", "acc1", 2.6, "pill")]),
     item(6, "Ils ont refusé les Beatles", "🎸", "En 1962, la maison de disques Decca auditionne les Beatles… et dit non. Ils deviendront le groupe le plus vendu de l'histoire.",
          "Oups 🙈", dur=10),
     item(5, "Une sonde perdue à cause d'une unité", "🚀", "1999 : une équipe calcule en unités anglaises, l'autre en système métrique. Résultat : la sonde Mars Climate Orbiter est perdue.",
          "125 millions de $ envolés 💸", dur=10),
     item(4, "Kodak a inventé… sa propre fin", "📸", "En 1975, un ingénieur de Kodak invente l'appareil photo numérique. Kodak préfère protéger ses pellicules… et fait faillite en 2012.",
          "Faillite en 2012 📉", dur=10),
     item(3, "Blockbuster a refusé Netflix", "📼", "En 2000, Netflix propose de se vendre pour 50 millions de dollars. Blockbuster refuse. Aujourd'hui, Netflix vaut des centaines de milliards.",
          "50 M$… refusé 😬", dur=10, tease=True),
     item(2, "Il a vendu 10 % d'Apple pour 800 $", "🍎", "Ronald Wayne, le 3e cofondateur d'Apple, revend ses parts en 1976, 12 jours seulement après la création de l'entreprise.",
          "800 $ 💀"),
     item(1, "2 pizzas à 10 000 bitcoins", pizza, "Le 22 mai 2010, Laszlo Hanyecz paie 2 pizzas avec 10 000 bitcoins. Aujourd'hui, ils vaudraient des centaines de millions d'euros.",
          "Les pizzas les plus chères du monde", dur=10, note="Le 22 mai est devenu le « Bitcoin Pizza Day »"),
     ending("Laquelle t'aurait le plus rendu fou ?", "5 tests qui vont tromper ton cerveau 👁️")],
    bpm=96, seed=6, prog=[(220.0, 261.6, 329.6), (196.0, 233.1, 293.7), (174.6, 220.0, 261.6), (164.8, 207.7, 246.9)])

# =================== DIMANCHE : illusions ===================
def t_muller(img, lt, t, th):
    badge_title(img, lt, th, "TEST 1/5", "Quelle ligne est la plus longue ?", th.acc[0])
    a = ap(lt, .4)
    lay = layer(); d = ImageDraw.Draw(lay)
    for y, out_, lab in ((820, True, "A"), (1120, False, "B")):
        d.line([(300, y), (780, y)], fill=th.text, width=12)
        for x, sgn in ((300, -1), (780, 1)):
            dx = 75 * sgn if out_ else -75 * sgn
            for dy in (-75, 75): d.line([(x, y), (x + dx, y + dy)], fill=th.text, width=12)
        d.text((110, y), lab, font=F(70), fill=th.acc[1], anchor="mm")
    if lt > 4.4:
        k = ease((lt - 4.4) / .5)
        for x in (300, 780):
            for y in range(700, int(700 + 540 * k), 36): d.line([(x, y), (x, y + 18)], fill=th.acc[0], width=7)
    put(img, lay, a)
    countdown(img, lt, th)
    if lt > 4.4: pill(img, W / 2, 1480, "Elles font la MÊME taille 🤯", F(56), th.acc[0], DARK, scale=max(.4, pop((lt - 4.4) / .5)))
    para(img, 1640, "Les flèches trompent ton cerveau sur la longueur.", F(46, "Bold"), th.text, alpha=ap(lt, 5.4))

def t_ebb(img, lt, t, th):
    badge_title(img, lt, th, "TEST 2/5", "Quel rond orange est le plus grand ?", th.acc[1])
    a = ap(lt, .4); k = ease((lt - 4.6) / .8)
    lay = layer(); d = ImageDraw.Draw(lay)
    ring = int(255 * (1 - ap(lt, 4.4, .4)))
    if ring > 0:
        for i in range(6):
            an = i * math.pi / 3; x, y = 290 + 215 * math.cos(an), 950 + 215 * math.sin(an)
            d.ellipse((x - 105, y - 105, x + 105, y + 105), fill=(150, 150, 165, ring))
        for i in range(8):
            an = i * math.pi / 4; x, y = 800 + 100 * math.cos(an), 950 + 100 * math.sin(an)
            d.ellipse((x - 28, y - 28, x + 28, y + 28), fill=(150, 150, 165, ring))
    for cx in (lerp(290, 470, k), lerp(800, 610, k)):
        d.ellipse((cx - 62, 950 - 62, cx + 62, 950 + 62), fill=(255, 150, 50))
    put(img, lay, a)
    countdown(img, lt, th)
    if lt > 4.4: pill(img, W / 2, 1480, "Ils sont IDENTIQUES 🤯", F(56), th.acc[1], DARK, scale=max(.4, pop((lt - 4.4) / .5)))
    para(img, 1640, "Entouré de grands ronds, il paraît petit. Entouré de petits, il paraît grand.", F(46, "Bold"), th.text, alpha=ap(lt, 5.4))

def t_grey(img, lt, t, th):
    badge_title(img, lt, th, "TEST 3/5", "Ces 2 carrés sont-ils de la même couleur ?", th.acc[2])
    a = ap(lt, .4)
    lay = layer()
    g = Image.linear_gradient("L").rotate(90, expand=True).transpose(Image.FLIP_LEFT_RIGHT).resize((920, 480))
    lay.paste(Image.merge("RGBA", (g, g, g, Image.new("L", g.size, 255))), (80, 710))
    d = ImageDraw.Draw(lay); gray = (128, 128, 128)
    for cx in (300, 780): d.rectangle((cx - 80, 870, cx + 80, 1030), fill=gray)
    if lt > 4.4:
        k = ease((lt - 4.4) / .6)
        d.rectangle((300, 925, 300 + 480 * k, 975), fill=gray)
    put(img, lay, a)
    countdown(img, lt, th)
    if lt > 4.4: pill(img, W / 2, 1480, "C'est EXACTEMENT le même gris 🤯", F(52), th.acc[2], DARK, scale=max(.4, pop((lt - 4.4) / .5)))
    para(img, 1640, "Ton cerveau juge chaque couleur en la comparant à ce qu'il y a autour.", F(46, "Bold"), th.text, alpha=ap(lt, 5.4))

COL = {"R": (240, 70, 70), "B": (70, 140, 255), "V": (60, 200, 110), "J": (250, 210, 60)}
WORDS = [("ROUGE", "B"), ("VERT", "R"), ("BLEU", "J"), ("JAUNE", "V"), ("ROUGE", "V"), ("BLEU", "R"), ("VERT", "J"), ("JAUNE", "B"), ("BLEU", "V")]
def t_stroop(img, lt, t, th):
    badge_title(img, lt, th, "TEST 4/5", "Dis la COULEUR à voix haute, pas le mot !", th.acc[3])
    a = ap(lt, .8)
    lay = layer(); d = ImageDraw.Draw(lay)
    for i, (w, c) in enumerate(WORDS):
        d.text((220 + (i % 3) * 320, 760 + (i // 3) * 190), w, font=F(80), fill=COL[c], anchor="mm")
    k = max(0, min(1, (lt - 1.0) / 7.0))
    d.rounded_rectangle((140, 1290, 940, 1320), 15, fill=(255, 255, 255, 40))
    d.rounded_rectangle((140, 1290, 140 + 800 * (1 - k), 1320), 15, fill=th.acc[3])
    put(img, lay, a)
    if lt > 8.2: pill(img, W / 2, 1480, "Dur, hein ? 😵", F(58), th.acc[3], DARK, scale=max(.4, pop((lt - 8.2) / .5)))
    para(img, 1640, "Lire est automatique : ton cerveau lit le mot avant de nommer la couleur.", F(46, "Bold"), th.text, alpha=ap(lt, 9.0))

def heart_pts(cx, cy, s):
    return [(cx + s * 16 * math.sin(u) ** 3, cy - s * (13 * math.cos(u) - 5 * math.cos(2 * u) - 2 * math.cos(3 * u) - math.cos(4 * u)))
            for u in [i * 2 * math.pi / 200 for i in range(200)]]
def t_after_intro(img, lt, t, th):
    badge_title(img, lt, th, "TEST 5/5", "Le plus fou pour la fin 🤯", th.acc[1])
    para(img, 820, "Fixe le point noir au centre pendant 15 secondes.", F(62), th.text, alpha=ap(lt, .6))
    para(img, 1080, "Ne cligne pas des yeux 👁️", F(52, "Bold"), th.acc[1], alpha=ap(lt, 1.6))
def t_stare(img, lt, t, th):
    d = ImageDraw.Draw(img); d.rectangle((0, 0, W, H), fill=(0, 0, 0))
    d.polygon(heart_pts(W / 2, 980, 24), fill=(0, 230, 230))
    d.ellipse((W / 2 - 14, 950 - 14, W / 2 + 14, 950 + 14), fill=(0, 0, 0))
    d.text((W / 2, 320), "Fixe le point noir…", font=F(50, "Bold"), fill=(200, 200, 200), anchor="mm")
    d.text((W / 2, 1600), str(max(1, 15 - int(lt))), font=F(90), fill=(200, 200, 200), anchor="mm")
def t_reveal(img, lt, t, th):
    d = ImageDraw.Draw(img); d.rectangle((0, 0, W, H), fill=(238, 238, 238))
    d.ellipse((W / 2 - 14, 950 - 14, W / 2 + 14, 950 + 14), fill=(0, 0, 0))
    if lt > 1.2: para(img, 330, "Tu vois un cœur ROUGE ? 🤯", F(74), (30, 30, 30), alpha=ap(lt, 1.2), dy=0)
    para(img, 1600, "Tes yeux fatigués par le cyan voient sa couleur opposée : c'est une image rémanente.", F(46, "Bold"), (70, 70, 70), alpha=ap(lt, 3.0), dy=0)

def s(dur, fn, ev=(), badge=True):
    sc = Scene(dur, fn, events=ev, badge=badge); return sc
DIMANCHE = Reel("7_dimanche_illusions", "JOUR 7/7 • ILLUSIONS",
    Theme((12, 12, 16), (32, 30, 40), [(90, 200, 255), (255, 120, 170), (255, 220, 90), (120, 230, 150)]),
    [hook([(540, "Ce reel va tromper", 96, "Black", "text", 0),
           (690, "ton cerveau.", 112, "Black", "acc0", .5, "big"),
           (940, "5 tests. Compte tes points 🧠", 62, "Bold", "text", 1.4),
           (1180, "Essaie de pas te faire avoir 👀", 46, "Black", "acc1", 2.4, "pill")]),
     s(9.5, t_muller, [(.4, "pop")] + TICKS), s(9.5, t_ebb, [(.4, "pop")] + TICKS), s(9.5, t_grey, [(.4, "pop")] + TICKS),
     s(12, t_stroop, [(.8, "pop"), (8.2, "ding")]),
     s(4.5, t_after_intro, [(.4, "pop")]), s(15, t_stare, badge=False), s(7, t_reveal, [(1.2, "ding")], badge=False),
     ending("Combien de tests t'ont eu ? Note-toi sur 5 👇", "Une nouvelle semaine de reels commence 🔥")],
    bpm=94, seed=7, prog=[(220.0, 261.6, 329.6), (174.6, 220.0, 261.6), (196.0, 246.9, 293.7), (164.8, 207.7, 246.9)])
# pas de fondu entre la fixation et la révélation
DIMANCHE.scenes[6].nofade = True

ALL = {"lundi": LUNDI, "mardi": MARDI, "mercredi": MERCREDI, "jeudi": JEUDI, "vendredi": VENDREDI, "samedi": SAMEDI, "dimanche": DIMANCHE}

if __name__ == "__main__":
    keys = sys.argv[1:] or list(ALL)
    here = os.path.dirname(os.path.abspath(__file__))
    for k in keys:
        r = ALL[k]; out = os.path.join(here, f"{r.key}.mp4")
        r.build(out); print(f"OK {k}: {r.dur:.1f} s -> {out}", flush=True)
