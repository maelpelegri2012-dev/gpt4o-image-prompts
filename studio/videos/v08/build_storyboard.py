#!/usr/bin/env python3
"""Storyboard v08 : l'annonce Vinted qui se vend — photos, titre, description, prix (jeudi 03/12/2026). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.6, 5.9], [0, 1.57, 0]), C([0, 1.58, 5.5], [0, 1.57, 0]))
TALL = cam(C([0, 1.62, 6.15], [0, 1.6, 0]), C([0, 1.6, 5.9], [0, 1.6, 0]))
TALL2 = cam(C([.15, 1.62, 6.15], [0, 1.6, 0]), C([-.1, 1.6, 5.9], [0, 1.6, 0]))
PT = dict(show=True, s=.9)
MED = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([.05, 1.46, 3.8], [0, 1.4, 0]))
MEDR = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([-.05, 1.46, 3.8], [0, 1.4, 0]))
def say(w, n=0, off=0): return dict(say=w, n=n, off=off)
def arms(*b): return [dict(at=x[0], R=x[1], L=x[2]) for x in b]
def card(pos, rows, at=0.1, w=1.2, theme='dark', out=None, id=None, float=.02, **k):
    d = dict(type='card', at=at, pos=pos, w=w, theme=theme, rows=rows, float=float)
    if out is not None: d['out'] = out
    if id: d['id'] = id
    d.update(k); return d
tag = lambda s, **k: dict(t='tag', s=s, **k)
item = lambda s, at=None, icon='check', n=None, **k: dict(t='item', s=s, icon=icon, **({'at': at} if at else {}), **({'n': n} if n else {}), **k)
src = lambda s, at=None: dict(t='src', s=s, **({'at': at} if at else {}))
def p_title(n, s, word, size=96):
    return [dict(k='kicker', s=f'POINT {n}/4', at=.15, y=250), dict(k='title', s=s, at=say(word), y=470, size=size, out=dict(end=.15))]
def ph(at, items, pos, s=1.0, rot=(0, 0, 0), id='ph', **k):
    d = dict(type='phone', id=id, at=at, pos=pos, s=s, rot=list(rot), float=.02, items=items); d.update(k); return d
shots = []
# 1. accroche : le téléphone avec l'annonce, les 4 zones surlignées au mot
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('annonce'), 'explain', 'open'), (say('checklist'), 'count1', 'open'), (say('photos'), 'open', 'explain'), (say('prix'), 'open', 'wide')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[ph(say('annonce'), [dict(k='photo', at=say('photos')), dict(k='title', at=say('titre')), dict(k='desc', at=say('description')), dict(k='price', at=say('prix'))], [-.45, 2.52, 0], s=1.0, rot=(0, .32, .04)),
          dict(type='sweater', at=say('Vinted'), pos=[.42, 2.56, .1], s=.78, rot=[0, -.35, -.08], float=.03)],
  text=[dict(k='kicker', s='VINTED · CHECKLIST', at=.3, y=250), dict(k='title', s="L'ANNONCE\nQUI *SE VEND*", at=say('checklist'), y=885, size=96)]))
# 2. point 1 : photos
shots.append(dict(id='p1', lines=[1], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('photos'), 'open', {'point': 'ph', 'off': [0, .1, .2]}), (say('vingt'), 'count1', 'open')), expr=[dict(at=0, smile=.7, brow=.15)]),
  blocks=[ph(say('photos', 0, -.2), [dict(k='photo', at=say('photos'))], [-.33, 1.32, .2], s=1.05, rot=(0, .25, 0)),
          dict(type='tag', text='20 MAX', at=say('vingt'), pos=[-.36, 1.04, .45], s=.4, rot=[0, .1, .06], float=.03, color='#FF6A13', w=1.0)],
  text=p_title(1, 'LES *PHOTOS*', 'photos')))
shots.append(dict(id='p1first', lines=[2, 3], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Première'), 'count1', 'explain'), (say('entier'), 'open', 'explain'), (say('collage'), 'explain', 'wide'), (say('Lumière'), 'open', 'explain'), (say('flash'), 'explain', 'open'), (say('cintre'), 'open', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('PHOTO N° 1'), item("L'article *en entier*", say('entier')), item('*De face*', say('face')), item('Pas de collage', say('collage'), 'cross')], at=.1, w=1.15, out=dict(line=3, off=-.05)),
          card([0, 2.32, .1], [tag('LA LUMIÈRE'), item('*Lumière du jour*', say('Lumière')), item('Fond *clair*', say('fond')), item('Ni flash, ni filtre', say('flash'), 'cross'), item('Sur un *cintre* ou *à plat*', say('cintre')),
           src('Conseils officiels Vinted (aide) · 03/12/2026', say('plat'))], at=dict(line=3, off=-.05), w=1.15)]))
shots.append(dict(id='p1order', lines=[4, 5], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('dos'), 'open', 'explain'), (say('gros'), 'explain', 'open'), (say('taille'), 'open', 'explain'), (say('marque', 1), 'explain', 'open'), (say('trois'), 'count1', 'explain'), (say('preuve'), 'open', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag("L'ORDRE DES PHOTOS"), item('Devant, en entier', .1, 'num', 1), item('Le *dos*', say('dos'), 'num', 2), item('Étiquette de *marque*', say('Étiquette'), 'num', 3), item('Étiquette de *taille*', say('taille'), 'num', 4), item('Les *coutures*', say('coutures'), 'num', 5)],
           at=.1, w=1.15, s=.85, out=dict(line=5, off=-.05)),
          card([0, 2.36, .1], [tag('MARQUE CONNUE'), dict(t='big', s='3+', num=3, suf='+', size=130, cap='gros plans de détails minimum', at=say('trois')), item("Et la *preuve d'achat* si tu l'as", say('preuve')),
           src('vinted.fr/help/601 · sinon annonce masquée possible', say('preuve'))], at=dict(line=5, off=-.05), w=1.15, s=.85),
          dict(type='magnifier', at=say('gros'), pos=[.68, 1.25, .4], s=.5, rot=[0, -.3, .3], float=.03)],
  sfx=[dict(at=say('trois'), k='ding', v=.6)]))
shots.append(dict(id='p1defect', lines=[6], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('défaut'), 'wide', 'wide'), (say('caches'), 'chin', 'open'), (say('retour'), 'open', 'wide')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag('MONTRE CHAQUE DÉFAUT'), item('Une tache', say('défaut'), 'warn'), item('Un trou, un accroc', say('défaut', 0, .4), 'warn'), item('Des bouloches', say('défaut', 0, .8), 'warn'), dict(t='div', at=say('caches')),
           dict(t='p', s="Caché = l'acheteur peut demander *un retour*", at=say('retour'), size=40)], at=.1, w=1.15, theme='dark')],
  sfx=[dict(at=say('retour'), k='thud', v=.7)]))
# 3. point 2 : titre
shots.append(dict(id='p2', lines=[7], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('titre'), {'point': 'ph', 'off': [0, .1, .2]}, 'open'), (say('Marque'), 'count1', 'explain'), (say('taille'), 'open', 'wide')), expr=[dict(at=0, smile=.7)]),
  blocks=[ph(say('titre', 0, -.3), [dict(k='title', at=say('titre'))], [.33, 1.32, .2], s=1.05, rot=(0, -.25, 0))],
  text=p_title(2, 'LE *TITRE*', 'titre') + [dict(k='note', s='MARQUE + TYPE + COULEUR + TAILLE', at=say('Marque'), y=600, size=34)]))
shots.append(dict(id='p2ex', lines=[8, 9], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('pull'), 'open', 'explain'), (say('joli'), 'explain', 'wide'), (say('jean'), 'open', 'explain'), (say('jeu'), 'explain', 'open'), (say('complet'), 'open', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('EXEMPLE DE TITRE'), item('Pull *Ralph Lauren* bleu marine, col rond, M', say('pull')), item('« Très joli pull »', say('joli'), 'cross'), src('Vinted : évite « beau », « joli », « super »', say('joli'))],
           at=.1, w=1.18, s=.85, out=dict(line=9, off=-.05)),
          card([0, 2.36, .1], [tag('MÊME MÉTHODE'), item("Jean *Levi's 501* · W32", say('jean')), item('*Mario Kart 8 Deluxe* · Switch · complet', say('jeu')), src('Exemples de formulation · marques citées à titre informatif, non affilié', say('complet'))],
           at=dict(line=9, off=-.05), w=1.18, s=.85),
          dict(type='sweater', at=say('pull'), out=dict(line=9, off=-.05), pos=[-.58, 1.15, .3], s=.48, rot=[0, .3, 0], float=.03),
          dict(type='jeans', at=say('jean'), pos=[-.66, 1.25, .4], s=.5, rot=[0, .3, 0], float=.03),
          dict(type='gamebox', at=say('jeu'), pos=[.54, 1.1, .2], s=.58, rot=[0, -.35, .05], float=.03)]))
# 4. point 3 : description + état
shots.append(dict(id='p3', lines=[10], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('description'), 'open', {'point': 'ph', 'off': [0, .1, .2]}), (say('letat'), 'wide', 'open'))),
  blocks=[ph(say('description', 0, -.3), [dict(k='desc', at=say('description'))], [-.33, 1.32, .2], s=1.05, rot=(0, .25, 0))],
  text=p_title(3, "DESCRIPTION\n+ *ÉTAT*", 'description', 88)))
shots.append(dict(id='p3desc', lines=[11], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('mesures'), 'open', 'explain'), (say('matière'), 'explain', 'open'), (say('retouches'), 'open', 'explain'), (say('défauts'), 'wide', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('DANS LA DESCRIPTION'), item('Les *mesures à plat* (ex. aisselle à aisselle)', say('mesures')), item('La *matière*', say('matière')), item('Les *retouches*', say('retouches')), item('*Tous* les défauts', say('défauts')),
           src('vinted.fr/help/49', say('défauts'))], at=.1, w=1.18)]))
STATES = ['Neuf', 'Comme neuf', 'Très bon état', 'Bon état', 'Satisfaisant']
shots.append(dict(id='p3state', lines=[12], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('honnêtement'), 'chin', 'open'), (say('doute'), 'open', 'explain'), (say('dessous'), 'explain', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag("LES ÉTATS SUR VINTED")] + [item(s if i != 3 else '*' + s + '* ← si tu hésites avec « très bon »', dict(say='letat', off=.15 * i), 'num', i + 1) if i != 3 else
           item('*Bon état* ← dans le doute, descends d\'un cran', say('doute'), 'num', 4) for i, s in enumerate(STATES)] + [src('vinted.fr/help/50 · « À réparer » : électronique', say('dessous'))], at=.1, w=1.18, s=.85)],
  sfx=[dict(at=say('dessous'), k='ding', v=.5)]))
shots.append(dict(id='p3brand', lines=[13], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Attention'), 'wide', 'wide'), (say('seule'), 'count1', 'explain'), (say('hashtags'), 'explain', 'open'), (say('masquer'), 'open', 'wide')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag('UNE SEULE MARQUE'), item('La marque choisie dans le champ *Marque*', say('seule')), item('#autremarque dans la description', say('hashtags'), 'cross'), dict(t='div', at=say('masquer')),
           dict(t='p', s='Risque : annonce *masquée* ou *supprimée*', at=say('masquer'), size=40), src('Règles du catalogue Vinted · help/49 et help/62', say('masquer'))], at=.1, w=1.15, theme='dark')],
  sfx=[dict(at=say('masquer'), k='thud', v=.7)]))
# 5. point 4 : prix
shots.append(dict(id='p4', lines=[14], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('prix'), {'point': 'ph', 'off': [0, .1, .2]}, 'open'), (say('même'), 'count1', 'explain'), (say('état'), 'open', 'wide'))),
  blocks=[ph(say('prix', 0, -.3), [dict(k='price', at=say('prix'))], [.33, 1.32, .2], s=1.05, rot=(0, -.25, 0)),
          ],
  text=p_title(4, 'LE *PRIX*', 'prix') + [dict(k='note', s='MÊME ARTICLE · MÊME TAILLE · MÊME ÉTAT', at=say('même'), y=600, size=34)]))
shots.append(dict(id='p4data', lines=[15, 16], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('pull'), 'open', 'explain'), (say('milieu'), 'explain', 'open'), (say('vingt'), 'open', 'wide'), (say('bon', 1), 'explain', 'open'), (say('change'), 'wide', 'wide')),
            expr=[dict(at=0, smile=.7), dict(at=say('change'), smile=.8, brow=.2)]),
  blocks=[card([0, 2.36, .1], [tag('ANNONCES OBSERVÉES · 03/12/2026'), dict(t='h2', s='Pull Ralph Lauren', at=say('pull'), size=52),
           dict(t='bar', k='Très bon état', v='26 €', n=26, max=26, at=say('vingt'), color='#F4F1EA'), dict(t='bar', k='Bon état', v='20 €', n=20, max=26, at=say('vingt', 1)),
           src('Prix du milieu (médiane) des annonces de la 1re page Vinted · pas des ventes', say('change'))], at=.1, w=1.2, s=.85)],
  sfx=[dict(at=say('vingt'), k='ding', v=.5), dict(at=say('vingt', 1), k='ding', v=.5)]))
shots.append(dict(id='p4three', lines=[17], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trois'), 'count1', 'explain'), (say('milieu'), 'open', 'explain'), (say('affichés'), 'explain', 'open'), (say('garanties'), 'wide', 'wide'))),
  blocks=[dict(type='tag', text='22 €', at=say('annonces', 0, -.1), pos=[-.55, 2.3, 0], s=.62, rot=[0, .25, .06], float=.03, color='#F4F1EA'),
          dict(type='tag', text='26 €', at=say('annonces', 0, .15), pos=[0, 2.42, 0], s=.62, rot=[0, 0, 0], float=.03, color='#F4F1EA', out=say('milieu')),
          dict(type='tag', text='26 €', at=say('milieu'), pos=[0, 2.42, .05], s=.72, rot=[0, 0, 0], float=.03, color='#FF6A13'),
          dict(type='tag', text='30 €', at=say('annonces', 0, .4), pos=[.55, 2.3, 0], s=.62, rot=[0, -.25, -.06], float=.03, color='#F4F1EA')],
  text=[dict(k='note', s='EXEMPLE : 3 ANNONCES COMPARABLES', at=say('trois'), y=230, size=34), dict(k='note', s='TOI : AU MILIEU', at=say('milieu'), y=740, size=40),
        dict(k='note', s='Prix affichés ≠ ventes garanties', at=say('affichés'), y=830, size=30)],
  sfx=[dict(at=say('milieu'), k='ding', v=.6)]))
shots.append(dict(id='bonus', lines=[18], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vite'), 'open', 'explain'), (say('offre'), 'explain', 'open'), (say('favori'), 'heart', 'heart')), expr=[dict(at=0, smile=.85, brow=.2)]),
  blocks=[card([0, 2.32, .1], [tag('BONUS'), item('Réponds *vite* aux messages', say('vite')), item('Fais une *offre* aux personnes qui ont mis l\'article *en favori*', say('offre')), src('Conseils Vinted : help/57', say('favori'))], at=.1, w=1.15)]))
# 6. règle
shots.append(dict(id='rule', lines=[19], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('compte'), 'open', 'explain'), (say('affaires'), 'explain', 'open'), (say('revendre'), 'wide', 'wide'), (say('statut'), 'open', 'explain'), (say('Pro', 1), 'explain', 'open')), expr=[dict(at=0, smile=.45, brow=-.05, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('LA RÈGLE'), item('Compte normal = *tes affaires*', say('affaires')), item('Acheter pour revendre = *activité pro*', say('revendre'), 'warn'), item('→ un *statut* (ex. micro-entreprise) + *Vinted Pro*', say('statut')),
           src("Vinted : vente commerciale · pas un conseil juridique ou fiscal", say('statut'))], at=.1, w=1.18, theme='dark'),
          dict(type='shield', at=say('statut'), pos=[.66, 1.25, .5], s=.32, rot=[0, -.4, 0], float=.02)],
  sfx=[dict(at=say('revendre'), k='thud', v=.6)]))
# 7. récap + fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.8], [0, 1.4, 0])),
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('photos'), 'count1', {'point': 'ph', 'off': [0, .1, .2]}), (say('garanti'), 'open', 'explain'), (say('Quel'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  blocks=[ph(.05, [dict(k='photo', at=say('photos')), dict(k='title', at=say('titre')), dict(k='desc', at=say('description')), dict(k='price', at=say('prix'))], [-.33, 1.32, .2], s=1.05, rot=(0, .25, 0))],
  text=[dict(k='kicker', s='PHOTOS · TITRE · DESCRIPTION · PRIX', at=say('photos'), y=250, size=34),
        dict(k='note', s='Contenu éducatif · aucune vente garantie', at=say('garanti'), y=360, size=30), dict(k='kicker', s='QUEL ARTICLE VEUX-TU VENDRE ?', at=say('Quel'), y=520, size=42)]))
json.dump(dict(id='v08', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
