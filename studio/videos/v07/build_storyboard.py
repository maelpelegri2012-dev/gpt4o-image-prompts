#!/usr/bin/env python3
"""Storyboard v07 : trouver un produit à vendre en ligne, 4 filtres (mercredi 02/12/2026). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.6, 5.9], [0, 1.57, 0]), C([0, 1.58, 5.5], [0, 1.57, 0]))
TALL = cam(C([0, 1.62, 6.15], [0, 1.6, 0]), C([0, 1.6, 5.9], [0, 1.6, 0]))
TALL2 = cam(C([.15, 1.62, 6.15], [0, 1.6, 0]), C([-.1, 1.6, 5.9], [0, 1.6, 0]))
PT = dict(show=True, s=.9)
MED = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([.05, 1.46, 3.8], [0, 1.4, 0]))
def say(w, n=0, off=0): return dict(say=w, n=n, off=off)
def arms(*b): return [dict(at=x[0], R=x[1], L=x[2]) for x in b]
def card(pos, rows, at=0.1, w=1.2, theme='dark', out=None, id=None, float=.02, **k):
    d = dict(type='card', at=at, pos=pos, w=w, theme=theme, rows=rows, float=float)
    if out is not None: d['out'] = out
    if id: d['id'] = id
    d.update(k); return d
tag = lambda s, **k: dict(t='tag', s=s, **k)
item = lambda s, at=None, icon='check', n=None, **k: dict(t='item', s=s, icon=icon, **({'at': at} if at else {}), **({'n': n} if n else {}), **k)
def f_title(n, s, word):
    return [dict(k='kicker', s=f'FILTRE {n}/4', at=.15, y=250), dict(k='title', s=s, at=say(word), y=520, size=96, out=dict(end=.15))]
shots = []
# 1. accroche
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('produit'), 'explain', 'open'), (say('quatre'), 'count1', 'open'), (say('euro'), 'open', 'wide')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='laptop', at=say('Trouver'), pos=[-.42, 2.4, 0], s=.5, rot=[.15, .45, 0], float=.02, args=[dict(title='MA BOUTIQUE', price='29 €')]),
          dict(type='magnifier', at=say('produit'), pos=[.52, 2.48, .1], s=.42, rot=[0, -.4, .3], float=.02)],
  text=[dict(k='kicker', s='E-COMMERCE · DÉBUTANTS', at=.3, y=250), dict(k='title', s='TROUVER\nUN PRODUIT :\n*4 FILTRES*', at=say('quatre'), y=740, size=92, out=dict(say='avant', off=-.05)),
        dict(k='title', s='AVANT DE DÉPENSER\n*UN SEUL EURO*', at=say('avant'), y=760, size=92)]))
# 2. filtre 1 : demande
shots.append(dict(id='f1', lines=[1], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('demande'), 'open', {'point': 'f1m', 'off': [0, .1, .2]}), (say('cherchent'), 'chin', 'open')), expr=[dict(at=0, smile=.6, brow=.1, tilt=.3)]),
  blocks=[dict(type='magnifier', id='f1m', at=say('demande'), pos=[-.32, 1.2, .2], s=.55, spin=.4, float=.03),
          dict(type='tag', text='?', at=say('cherchent'), pos=[-.36, 1.62, .3], s=.46, rot=[0, .3, .1], float=.03, color='#FF6A13', w=.6)],
  text=f_title(1, 'LA *DEMANDE*', 'demande')))
shots.append(dict(id='f1trends', lines=[2], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Tape'), 'open', 'explain'), (say('France'), 'explain', 'open'), (say('cinq'), 'open', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('GOOGLE TRENDS · GRATUIT'), item('Tape le *nom du produit*', say('Tape')), item('Pays : *France*', say('France')), item('Période : *5 ans*', say('cinq')),
           dict(t='src', s='trends.google.fr · échelle de 0 à 100 (pas des ventes)', at=say('années'))], at=.1, w=1.15, s=.85)]))
BST = [70, 76, 72, 79, 74]; BPK = [9, 12, 100, 14, 8]
shots.append(dict(id='f1curve', lines=[3], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('stable'), {'point': 'bA', 'off': [0, .1, .25]}, 'explain'), (say('pic'), 'explain', {'point': 'bB', 'off': [0, .1, .25]}), (say('mode'), 'wide', 'wide'))),
  blocks=[dict(type='bars', id='bA', at=say('courbe', 0, -.1), pos=[-.4, 1.98, .1], s=.55, h=.95, bw=.14, gap=.08, max=100, items=[dict(label=str(i + 1), v=v, val=str(v), color='#F4F1EA', at=say('stable', 0, i * .12)) for i, v in enumerate(BST)]),
          dict(type='bars', id='bB', at=say('seul', 0, -.1), pos=[.4, 1.98, .1], s=.55, h=.95, bw=.14, gap=.08, max=100, items=[dict(label=str(i + 1), v=v, val=str(v), color='#FF6A13' if v == 100 else '#8E8E98', at=say('pic', 0, i * .12)) for i, v in enumerate(BPK)])],
  text=[dict(k='note', s='✓ COURBE STABLE = BON SIGNE', at=say('bon'), y=215, size=34, out=dict(say='Un', off=-.05)), dict(k='note', s='✗ UN SEUL PIC = SOUVENT UNE MODE', at=say('pic'), y=215, size=34),
        dict(k='note', s='Illustration (indice 0-100, années 1 à 5)', at=say('courbe'), y=290, size=24)]))
shots.append(dict(id='f1season', lines=[4], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('saison'), 'open', 'explain'), (say('août'), 'explain', 'open'), (say('rentrée'), 'open', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('REGARDE LA SAISON'), dict(t='p', s='Exemple : la *boîte à lunch*', at=say('boîte'), size=44), dict(t='big', s='AOÛT', size=120, at=say('août'), cap='pic de recherches, avant la rentrée', color='#FF6A13'),
           dict(t='src', s='Source : Shopify France, d\'après Google Trends', at=say('rentrée'))], at=.1, w=1.15)],
  sfx=[dict(at=say('août'), k='ding', v=.6)]))
shots.append(dict(id='f1tiktok', lines=[5], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('TikTok'), 'open', 'explain'), (say('produits'), 'explain', 'open'), (say('pays'), 'open', 'explain'), (say('catégorie'), 'explain', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('TIKTOK CREATIVE CENTER'), item('Onglet *Top Products*', say('Creative')), item('Les produits vus *dans les pubs*', say('pubs')), item('Filtre par *pays*', say('pays')), item('Et par *catégorie*', say('catégorie')),
           dict(t='src', s='Gratuit · sur ordinateur · non affilié', at=say('catégorie'))], at=.1, w=1.15, s=.85)]))
# 3. filtre 2 : concurrence
shots.append(dict(id='f2', lines=[6], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('concurrence'), {'point': 'f2s', 'off': [0, .1, .2]}, 'open'), (say('déjà'), 'wide', 'wide')), expr=[dict(at=0, smile=.5, brow=0, tilt=.3)]),
  blocks=[dict(type='laptop', id='f2s', at=say('concurrence'), pos=[.32, 1.05, .2], s=.42, rot=[.2, -.5, 0], float=.03, args=[dict(title='CONCURRENT', price='27 €')])],
  text=f_title(2, 'LA *CONCURRENCE*', 'concurrence')))
shots.append(dict(id='f2market', lines=[7, 8], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Amazon'), 'open', 'explain'), (say('vendeurs'), 'explain', 'open'), (say('avis'), 'open', 'explain'), (say('Lis'), 'chin', 'open'), (say('déçoit'), 'wide', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('CHERCHE-LE SUR'), dict(t='h2', s='Amazon · Etsy · AliExpress', at=say('Amazon'), size=50), dict(t='div'), item('Combien de *vendeurs* ?', say('vendeurs'), 'num', 1), item('À quel *prix* ?', say('prix'), 'num', 2), item('Avec quels *avis* ?', say('avis'), 'num', 3),
           dict(t='src', s='Exemples de places de marché · non affilié')], at=.1, w=1.15, s=.85, out=dict(line=8, off=-.05)),
          card([0, 2.36, .1], [tag('LIS LES AVIS ★1 ET ★2'), dict(t='h2', s='Ils disent ce qui *déçoit*', at=say('déçoit'), size=56), item('« Cassé à l\'arrivée »', say('étoiles'), 'warn'), item('« Taille trop petite »', say('étoiles', 0, .5), 'warn'), item('« Livraison trop longue »', say('étoiles', 0, 1.0), 'warn'),
           dict(t='src', s='Exemples d\'avis types')], at=dict(line=8, off=-.05), w=1.15, s=.85)]))
shots.append(dict(id='f2ads', lines=[9, 10], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Bibliothèque'), 'open', 'explain'), (say('pubs'), 'explain', 'open'), (say('Beaucoup'), 'open', 'explain'), (say('demande'), 'explain', 'open'), (say('bataille'), 'wide', 'wide')),
            expr=[dict(at=0, smile=.7), dict(at=say('bataille'), smile=.4, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.36, .1], [tag('BIBLIOTHÈQUE PUBLICITAIRE META'), item('Tape le *produit*', say('tape')), item('Tu vois les *pubs en cours*', say('cours')), dict(t='div', at=say('Beaucoup')),
           item('Beaucoup de pubs = de la *demande*', say('demande'), 'check'), item('… mais une vraie *bataille*', say('bataille'), 'warn'), dict(t='src', s='facebook.com/ads/library · gratuit', at=say('cours'))], at=.1, w=1.15, s=.85)],
  sfx=[dict(at=say('bataille'), k='thud', v=.6)]))
# 4. filtre 3 : marge
shots.append(dict(id='f3', lines=[11], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('marge'), 'open', {'point': 'f3c', 'off': [0, .1, .2]}), (say('frais'), 'wide', 'wide'))),
  blocks=[dict(type='coins', id='f3c', args=[6], at=say('marge'), pos=[-.32, 1.2, .2], s=.6, spin=.3, float=.03)],
  text=f_title(3, 'LA *MARGE*', 'marge')))
shots.append(dict(id='f3calc', lines=[12, 13], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Produit'), 'open', 'explain'), (say('Livraison'), 'explain', 'open'), (say('Publicité'), 'open', 'explain'), (say('reste'), 'explain', 'open'), (say('promesse'), 'open', 'wide')),
            expr=[dict(at=0, smile=.6), dict(at=say('reste'), smile=.75, brow=.1)]),
  blocks=[card([0, 2.36, .1], [tag('EXEMPLE (FICTIF)'), dict(t='bar', k='Vente', v='29 €', n=29, max=29, at=say('vendu'), color='#F4F1EA'), dict(t='bar', k='Produit', v='−8 €', n=8, max=29, at=say('Produit'), color='#8E8E98'),
           dict(t='bar', k='Livraison', v='−5 €', n=5, max=29, at=say('Livraison'), color='#8E8E98'), dict(t='bar', k='Paiement', v='−1 €', n=1, max=29, at=say('Paiement'), color='#8E8E98'),
           dict(t='bar', k='Publicité', v='−10 €', n=10, max=29, at=say('Publicité'), color='#8E8E98'), dict(t='bar', k='Il reste', v='5 €', n=5, max=29, at=say('reste')), dict(t='src', s='Avant TVA et cotisations · pas une promesse', at=say('TVA'))], at=.1, w=1.2, s=.85),
          dict(type='tag', text='5 €', at=say('reste'), pos=[.42, 1.25, .5], s=.55, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.84)],
  sfx=[dict(at=say('calcul'), k='ding', v=.6)]))
# 5. filtre 4 : SAV
shots.append(dict(id='f4', lines=[14], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('SAV'), {'point': 'f4p', 'off': [0, .1, .2]}, 'open'), (say('problèmes'), 'chin', 'open'), (say('vente'), 'wide', 'wide')), expr=[dict(at=0, smile=.4, brow=-.05, tilt=.3)]),
  blocks=[dict(type='parcel', id='f4p', at=say('SAV'), pos=[.32, 1.08, .2], s=.5, spin=.4, rot=[.3, 0, 0], float=.03),
          dict(type='tag', text='RETOUR', at=say('problèmes'), pos=[.36, 1.56, .3], s=.42, rot=[0, -.3, -.1], float=.03, color='#FF6A13', w=1.1)],
  text=[dict(k='kicker', s='FILTRE 4/4', at=.15, y=250), dict(k='title', s='LE *SAV*', at=say('SAV'), y=520, size=110, out=dict(end=.15)), dict(k='note', s='Service après-vente : retours, casse, réclamations', at=say('Combien'), y=700, size=30)]))
shots.append(dict(id='f4avoid', lines=[15], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('tailles'), 'open', 'explain'), (say('fragile'), 'explain', 'open'), (say('lourd'), 'open', 'explain'), (say('retours'), 'wide', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('AU DÉBUT, ÉVITE'), item('Les *tailles* (vêtements, chaussures)', say('tailles'), 'cross'), item('Le *fragile* (verre, céramique)', say('fragile'), 'cross'), item('Le *lourd* et l\'encombrant', say('lourd'), 'cross'),
           dict(t='div', at=say('retours')), dict(t='p', s='Plus de *retours*, de *casse*, de *frais*', at=say('retours'), size=40)], at=.1, w=1.15)]))
shots.append(dict(id='f4reg', lines=[16, 17], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('réglementés'), 'wide', 'wide'), (say('cosmétiques'), 'open', 'explain'), (say('électriques'), 'explain', 'open'), (say('cosmétique'), 'open', 'explain'), (say('personne'), 'explain', 'open'), (say('portail'), 'open', 'wide')),
            expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag('PRODUITS RÉGLEMENTÉS'), item('Cosmétiques', say('cosmétiques'), 'warn'), item('Jouets', say('jouets'), 'warn'), item('Appareils électriques', say('électriques'), 'warn'), item('Compléments alimentaires', say('compléments'), 'warn')],
           at=.1, w=1.15, theme='dark', out=dict(line=17, off=-.05)),
          card([0, 2.32, .1], [tag('EXEMPLE : UN COSMÉTIQUE'), item('Une *personne responsable*', say('personne')), item('Une déclaration sur le portail européen *CPNP*', say('portail')), dict(t='src', s='DGCCRF · règlement (CE) 1223/2009', at=say('portail'))],
           at=dict(line=17, off=-.05), w=1.15, theme='dark')],
  sfx=[dict(at=say('réglementés'), k='thud', v=.7)]))
shots.append(dict(id='f4gpsr', lines=[18], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('décembre'), 'open', 'explain'), (say('fabricant'), 'explain', 'open'), (say('sécurité'), 'open', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('DEPUIS LE 13 DÉCEMBRE 2024'), dict(t='h2', s='Sur ta *fiche produit* :', at=say('fiche'), size=54), item('Le *fabricant* (nom, adresse)', say('fabricant')), item('Les *consignes de sécurité*', say('consignes')),
           dict(t='src', s='Règlement (UE) 2023/988 · sécurité générale des produits', at=say('sécurité'))], at=.1, w=1.15),
          dict(type='shield', at=say('sécurité'), pos=[.62, 1.25, .5], s=.32, spin=0, rot=[0, -.4, 0], float=.02)]))
# 6. récap : l'entonnoir
shots.append(dict(id='recap', lines=[19], theme='dark', cut='wipe', cam=TALL,
  pres=dict(PT, x=.0, arms=arms((0, 'explain', 'explain'), (say('demande'), 'count1', 'explain'), (say('marge'), 'explain', 'open'), (say('filtre'), 'open', 'explain'), (say('suivant'), 'open', 'wide')), expr=[dict(at=0, smile=.8, brow=.2)]),
  blocks=[dict(type='funnel', at=.05, pos=[-.25, 1.8, .1], s=1.0, h=.8, r=.34, rb=.13, lu=820, period=2.6, cubes=9, endLabel='À TESTER', tEnd=say('passe'), anim='none',
               items=[dict(label='DEMANDE', at=say('demande')), dict(label='CONCURRENCE', at=say('concurrence')), dict(label='MARGE', at=say('marge')), dict(label='SAV', at=say('SAV'))])],
  sfx=[dict(at=say('passe'), k='ding', v=.6)]))
# 7. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('statut'), 'open', 'explain'), (say('Quel'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='note', s='Vente régulière = statut (ex. micro-entrepreneur)\nContenu éducatif · aucun gain garanti', at=.2, y=430, size=30), dict(k='kicker', s='QUEL PRODUIT VEUX-TU TESTER ?', at=say('Quel'), y=330, size=42)]))
json.dump(dict(id='v07', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
