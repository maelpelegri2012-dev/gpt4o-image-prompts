#!/usr/bin/env python3
"""Storyboard de la vidéo 2 : la méthode des 3 prix (achat, annonces, prix réellement payé). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.58, 5.8], [0, 1.55, 0]), C([0, 1.55, 5.2], [0, 1.55, 0]))
WIDE2 = cam(C([-.15, 1.6, 5.6], [0, 1.55, 0]), C([.12, 1.56, 5.15], [0, 1.55, 0]))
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
shots = []
# 1. accroche : trois étiquettes 3D
shots.append(dict(id='hook', lines=[0, 1], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('dacheter'), 'explain', 'open'), (say('test'), 'open', 'explain'), (say('trois'), 'open', 'wide'), (dict(line=1), 'explain', 'low'), (say('reste'), 'open', 'explain')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='tag', text='ACHAT', at=say('méthode'), pos=[-.56, 2.5, 0], s=.62, rot=[0, .25, .12], float=.025, color='#F4F1EA', w=.9),
          dict(type='tag', text='ANNONCES', at=say('trois'), pos=[0, 2.72, 0], s=.62, rot=[0, 0, -.05], float=.025, color='#F4F1EA', w=1.15),
          dict(type='tag', text='VENDU', at=say('prix'), pos=[.56, 2.5, 0], s=.62, rot=[0, -.25, -.12], float=.025, color='#FF6A13', w=.9)],
  text=[dict(k='kicker', s='ACHAT-REVENTE · VINTED', at=.3, y=250), dict(k='title', s='LA MÉTHODE\nDES *3 PRIX*', at=say('méthode'), y=760, size=104, out=dict(line=1, off=-.1)),
        dict(k='kicker', s='ÇA VA PARTIR ?', at=say('chances'), y=700, size=46), dict(k='kicker', s='IL TE RESTE COMBIEN ?', at=say('reste'), y=800, size=46)]))
# 2. les 3 prix : schéma en flux
shots.append(dict(id='three', lines=[2], theme='light', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('dachat'), 'open', 'explain'), (say('annonces'), 'explain', 'open'), (say('réellement'), 'open', 'wide'))),
  blocks=[dict(type='flow', at=.05, pos=[0, 2.3, .1], s=.95, lu=800, anim='none',
               nodes=[dict(label='1 · Achat', icon='euro', x=-.52, y=0, at=say('dachat')), dict(label='2 · Annonces', icon='phone', x=0, y=0, at=say('annonces')), dict(label='3 · Vendu', icon='tag', x=.52, y=0, at=say('réellement'))],
               links=[dict(a=0, b=1, at=say('annonces', 0, .2)), dict(a=1, b=2, at=say('réellement', 0, .2))])],
  text=[dict(k='kicker', s='LES 3 PRIX', at=.2, y=250)]))
# 3. prix 1 : où acheter (carte à punaises)
shots.append(dict(id='p1_where', lines=[3], theme='dark', cut='wipe', cam=cam(C([0, 3.3, 6.0], [0, -.05, .3], 34), C([.1, 2.9, 5.4], [0, -.1, .3], 34)),
  pres=dict(show=False),
  blocks=[dict(type='pins', at=.05, pos=[0, 0, .5], s=1.05, r=.9, lu=720, items=[dict(label='Vide-grenier', x=-.42, z=.28, at=say('vide-grenier')), dict(label='Ressourcerie', x=.38, z=.3, at=say('ressourcerie')), dict(label='Leboncoin', x=0, z=-.42, at=say('Leboncoin'))]),
          dict(type='coins', args=[4], at=say('dachat'), pos=[.58, .05, .45], s=.6, float=0, anim='rise')],
  text=[dict(k='kicker', s='PRIX N°1 · TON PRIX D\'ACHAT', at=.2, y=250)]))
shots.append(dict(id='p1_note', lines=[4], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trajet'), 'open', 'explain'), (say('base'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('NOTE TOUT'), dict(t='kv', k='Prix payé', v='5 €', at=say('Note-le'), size=52), dict(t='kv', k='Trajet', v='+ ?', at=say('trajet'), size=52), dict(t='div'), dict(t='h2', s='= ton *coût de départ*', at=say('base'))], at=.1, w=1.15)]))
# 4. prix 2 : les annonces
shots.append(dict(id='p2_hero', lines=[5], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=.34, s=.95, ry=-.2, arms=arms((0, 'rest', 'open'), (say('annonces'), 'explain', 'point_fwd'), (say('Tape'), 'open', 'explain')), look=[dict(at=0, to='cam')]),
  blocks=[dict(type='magnifier', at=.1, pos=[-.32, 1.2, .4], s=.75, spin=0, rot=[0, .4, .1], float=.03),
          dict(type='word3d', text='ANNONCES', at=.15, pos=[0, 2.0, 0], unit=.00068)],
  text=[dict(k='kicker', s='PRIX N°2', at=.2, y=250), dict(k='note', s='Nom exact · taille · état', at=say('exact'), y=1180, size=40)]))
shots.append(dict(id='p2_three', lines=[6], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('nombre'), 'open', 'explain'), (say('milieu'), 'explain', 'open'), (say('favoris'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('REGARDE 3 CHOSES'), item('Le *nombre* d\'annonces', say('nombre'), 'num', 1), item('Le prix du *milieu*', say('milieu'), 'num', 2), item('Les *favoris*', say('favoris'), 'num', 3)], at=.1, w=1.2)]))
shots.append(dict(id='p2_mid', lines=[7], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('concurrence'), 'wide', 'wide'), (say('Vise'), 'point_fwd', 'explain'), (say('cher'), 'open', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('VISE LE MILIEU'), dict(t='h2', s='Beaucoup d\'annonces = *concurrence*', at=say('concurrence')), dict(t='range', min=0, max=100, med=45, lo='le - cher', hi='le + cher', medl='ICI', at=say('Vise')), dict(t='p', s='Pas le prix le plus haut.', muted=True, at=say('cher'))], at=.1, w=1.2, id='rng')]))
shots.append(dict(id='p2_fav', lines=[8], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('semaines'), 'chin', 'explain'), (say('trop'), 'open', 'wide')), expr=[dict(at=0, smile=.6), dict(at=say('trop'), smile=.25, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('SIGNAL À LIRE'), dict(t='kv', k='Favoris', v='beaucoup', at=say('favoris'), size=50), dict(t='kv', k='En ligne', v='longtemps', at=say('semaines'), size=50), dict(t='div'), item('Prix sûrement *trop haut*', say('trop'), 'warn')], at=.1, w=1.2)]))
# 5. prix 3 : réellement payé
shots.append(dict(id='p3_hero', lines=[9], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=-.30, s=.95, ry=.2, arms=arms((0, 'open', 'rest'), (say('payé'), 'point_fwd', 'explain'), (say('annonce'), 'explain', 'open'))),
  blocks=[dict(type='tag', text='VENDU', at=.1, pos=[.36, 1.3, .4], s=.85, rot=[0, -.35, .1], spin=0, float=.03, color='#FF6A13', w=.9),
          dict(type='word3d', text='VRAI PRIX', at=.15, pos=[0, 2.0, 0], unit=.00068)],
  text=[dict(k='kicker', s='PRIX N°3', at=.2, y=250), dict(k='note', s='Une annonce ≠ une vente', at=say('annonce'), y=1180, size=42)]))
shots.append(dict(id='p3_ebay', lines=[10], theme='light', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('coche'), 'open', 'explain'), (say('vraiment'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('EBAY · RECHERCHE'), item('Ventes *réussies*', say('Ventes')), dict(t='p', s='= les prix *vraiment payés*', at=say('vraiment')), dict(t='src', s='Recherche avancée · Ventes réussies', at=say('vraiment'))], at=.1, w=1.15, theme='light'),
          dict(type='magnifier', at=say('Ventes'), pos=[.62, 2.62, .4], s=.42, spin=0, rot=[0, -.5, 0], float=.02)]))
# 6. trois exemples
shots.append(dict(id='ex_intro', lines=[11], theme='dark', cut='wipe', cam=cam(C([0, 1.7, 5.9], [0, 1.65, 0]), C([0, 1.68, 5.4], [0, 1.65, 0])),
  pres=dict(show=True, arms=arms((0, 'open', 'open'), (say('exemples'), 'wide', 'wide'))),
  blocks=[dict(type='jeans', at=.1, pos=[-.6, 2.4, 0], s=.55, spin=.2, float=.02), dict(type='gamebox', at=.35, pos=[0, 2.45, 0], s=.72, spin=-.12, float=.02),
          dict(type='puffer', at=.6, pos=[.6, 2.4, 0], s=.7, spin=.2, float=.02)],
  text=[dict(k='kicker', s='3 EXEMPLES · VINTED · 27/11', at=.2, y=250)]))
def ex(id, line, prop, ps, y, cards, kick):
    return dict(id=id, lines=[line], theme='dark', cut='hard' if id != 'ex_jean' else 'wipe', cam=WIDE2,
      pres=dict(show=True, x=.3, ry=-.15, arms=arms((0, 'explain', 'open'), (dict(frac=.3), 'point_fwd', 'explain'), (dict(frac=.65), 'explain', 'open'))),
      blocks=[dict(type=prop, at=.1, pos=[-.55, y, .35], s=ps, spin=.15, rot=[0, .25, 0], float=.025)] + cards)
shots.append(ex('ex_jean', 12, 'jeans', .72, 1.55, [card([0, 2.38, .1], [tag('N°1 · JEAN LEVI\'S 501'), dict(t='big', s='500+', num=500, suf='+', size=110, at=say('cinq'), cap='annonces vues'), dict(t='big', s='≈ 23 €', size=96, at=say('vingt-trois'), cap='prix du milieu · annonces vues', color='#F4F1EA')], at=.1, w=1.1)], 'EXEMPLE N°1'))
shots.append(ex('ex_mario', 13, 'gamebox', .95, 1.25, [card([0, 2.38, .1], [tag('N°2 · JEU MARIO KART 8 DELUXE'), dict(t='big', s='30–34 €', size=104, at=say('trente'), cap='la plupart des annonces vues', color='#F4F1EA'), dict(t='pill', s='Prix serré → achète bas', at=say('serré'))], at=.1, w=1.1)], 'EXEMPLE N°2'))
shots.append(ex('ex_nuptse', 14, 'puffer', .95, 1.2, [card([0, 2.38, .1], [tag('N°3 · DOUDOUNE NUPTSE'), dict(t='big', s='≈ 125 €', size=110, at=say('cent'), cap='prix du milieu · annonces vues', color='#F4F1EA')], at=.1, w=1.1, out=say('attention', 0, -.1)),
      card([0, 2.38, .1], [tag('ATTENTION', fill='#F4F1EA', fg='#0B0B0E'), item('*Contrefaçons*', say('contrefaçons'), 'cross'), item('Vérifie les *étiquettes*', say('étiquettes'), 'warn')], at=say('attention', 0, -.1), w=1.1, theme='orange')], 'EXEMPLE N°3'))
# 7. calcul
shots.append(dict(id='who', lines=[15], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('lacheteur'), 'open', 'explain'), (say('Toi'), 'point_fwd', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('SUR VINTED, QUI PAIE ?'), dict(t='kv', k='Le port', v='acheteur', at=say('port'), size=50), dict(t='kv', k='Frais Vinted', v='acheteur', at=say('frais'), size=50), dict(t='kv', k='Emballage', v='toi', at=say('Toi'), size=50)], at=.1, w=1.2),
          dict(type='parcel', at=say('lemballage'), pos=[.58, 1.15, .45], s=.55, rot=[.25, -.4, 0], spin=.4, float=.03)]))
shots.append(dict(id='example', lines=[16, 17], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vingt'), 'open', 'explain'), (say('quatorze'), 'explain', 'open'), (say('promesse'), 'wide', 'wide'), (say('temps'), 'open', 'explain'), (say('envoi'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('EXEMPLE FICTIF'), dict(t='bar', k='Vente', v='20 €', n=20, max=20, at=say('vendu'), color='#F4F1EA'), dict(t='bar', k='Achat', v='−5 €', n=5, max=20, at=say('cinq'), color='#8E8E98'), dict(t='bar', k='Emballage', v='−0,50 €', n=.5, max=20, at=say('emballage'), color='#8E8E98'), dict(t='bar', k='Il reste', v='14,50 €', n=14.5, max=20, at=say('quatorze')), dict(t='src', s='Un exemple, pas une promesse · hors temps et trajets', at=say('promesse'))], at=.1, w=1.2, out=say('compte', 0, -.1)),
          card([0, 2.3, .1], [tag('TON TEMPS COMPTE'), item('Photos', say('photos'), 'dot'), item('Annonce', say('annonce'), 'dot'), item('Envoi', say('envoi'), 'dot')], at=say('compte', 0, -.1), w=1.1),
          dict(type='tag', text='14,50 €', at=say('quatorze'), pos=[.55, 1.45, .4], s=.7, spin=0, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.95, out=say('compte', 0, -.1))]))
# 8. règles
shots.append(dict(id='rule1', lines=[18], theme='orange', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('professionnelle'), 'open', 'open'), (say('statut'), 'explain', 'open')), expr=[dict(at=0, smile=.3, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('RÈGLE VINTED'), dict(t='h1', s='Revendre *régulièrement* = activité *pro*', at=say('acheter'), size=60), dict(t='div'), item('Un *statut* (ex. micro-entrepreneur)', say('statut')), item('Un compte *Vinted Pro*', say('Pro'))], at=.1, w=1.2)]))
shots.append(dict(id='rule2', lines=[19], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trente'), 'open', 'explain'), (say('deux'), 'explain', 'open'), (say('transmet'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('DAC7 · IMPÔTS'), dict(t='big', s='30 ventes', size=96, at=say('trente'), cap='ou', color='#F4F1EA'), dict(t='big', s='2 000 €', size=96, at=say('deux'), cap='dans l\'année'), dict(t='p', s='→ Vinted transmet tes ventes au fisc', at=say('transmet'))], at=.1, w=1.15),
          dict(type='shield', at=say('transmet'), pos=[.62, 2.62, .4], s=.36, spin=0, rot=[0, -.4, 0], float=.02)]))
# 9. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commentaire'), 'point_fwd', 'open'), (say('trois'), 'heart', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='kicker', s='QUEL ARTICLE TU TESTES ?', at=say('commentaire'), y=330, size=44), dict(k='note', s='Contenu éducatif · aucun gain garanti\nCe n\'est pas un conseil juridique ou fiscal', at=.3, y=430, size=30)]))
for sh in shots: sh['mus'] = 'groove'
json.dump(dict(id='v02', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
