#!/usr/bin/env python3
"""Storyboard de la vidéo 1 : niches Vinted (Lego, cagoules Nike, AirPods). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.58, 5.8], [0, 1.55, 0]), C([0, 1.55, 5.2], [0, 1.55, 0]))
MED = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([.05, 1.46, 3.8], [0, 1.4, 0]))
def say(w, n=0, off=0): return dict(say=w, n=n, off=off)
def arms(*b): return [dict(at=x[0], R=x[1], L=x[2]) for x in b]
def card(pos, rows, at=0.1, w=1.2, theme='dark', out=None, id=None, float=.02, **k):
    d = dict(type='card', at=at, pos=pos, w=w, theme=theme, rows=rows, float=float); 
    if out is not None: d['out'] = out
    if id: d['id'] = id
    d.update(k); return d
tag = lambda s, **k: dict(t='tag', s=s, **k)
item = lambda s, at=None, icon='check', n=None, **k: dict(t='item', s=s, icon=icon, **({'at': at} if at else {}), **({'n': n} if n else {}), **k)
shots = []
# 1. accroche
shots.append(dict(id='hook', lines=[0, 1], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('Lego'), 'explain', 'open'), (say('cagoules'), 'open', 'explain'), (say('AirPods'), 'explain', 'open'), (say('trois'), 'open', 'wide'), (dict(line=1), 'explain', 'low')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='lego', at=say('Lego'), pos=[-.55, 2.62, 0], s=.40, spin=.6, rot=[.3, 0, .05], float=.02),
          dict(type='balaclava', at=say('cagoules'), pos=[0, 2.66, 0], s=.50, spin=-.5, float=.02),
          dict(type='airpods', at=say('AirPods'), pos=[.55, 2.45, 0], s=.62, spin=.5, rot=[.2, 0, 0], float=.02)],
  text=[dict(k='kicker', s='ACHAT-REVENTE · VINTED', at=.3, y=250), dict(k='title', s='3 NICHES\n*SIMPLES*', at=say('trois'), y=720, size=108, out=dict(line=1, off=-.1)),
        dict(k='kicker', s='OÙ ACHETER', at=say('acheter'), y=640, size=46), dict(k='kicker', s='QUEL PRIX', at=say('prix'), y=735, size=46), dict(k='kicker', s='QUEL PIÈGE', at=say('piège'), y=830, size=46)]))
# 2. méthode
shots.append(dict(id='method', lines=[2], theme='light', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Un'), 'open', 'explain'), (say('Deux'), 'explain', 'open'), (say('Trois', 1), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('LA MÉTHODE'), item('Trouver où *acheter*', say('Un'), 'num', 1), item('Vérifier le *prix* de revente', say('Deux'), 'num', 2), item('Calculer ce qu\'il *reste*', say('Trois', 1), 'num', 3)], id='steps')]))
# 3. Lego
shots.append(dict(id='lego_hero', lines=[3], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=.34, s=.95, ry=-.2, arms=arms((0, 'rest', 'open'), (say('Lego'), 'explain', 'point_fwd')), look=[dict(at=0, to='cam')]),
  blocks=[dict(type='lego', at=.1, pos=[-.30, 1.25, .4], s=.36, spin=.7, rot=[.28, 0, .05], float=.03),
          dict(type='word3d', text='LEGO', at=.15, pos=[0, 2.0, 0], unit=.0013)],
  text=[dict(k='kicker', s='NICHE N°1', at=.2, y=250)]))
shots.append(dict(id='lego_where', lines=[4], theme='dark', cut='hard', cam=cam(C([0, 3.3, 6.0], [0, -.05, .3], 34), C([.1, 2.9, 5.4], [0, -.1, .3], 34)),
  pres=dict(show=False),
  blocks=[dict(type='pins', at=.05, pos=[0, 0, .5], s=1.05, r=.9, lu=1000, items=[dict(label='Vide-greniers', x=-.4, z=.3, at=say('Vide-greniers')), dict(label='Emmaüs', x=.4, z=.3, at=say('Emmaüs')), dict(label='Ressourceries', x=-.25, z=-.4, at=say('ressourceries')), dict(label='Leboncoin', x=.3, z=-.4, at=say('Leboncoin'))])],
  text=[dict(k='kicker', s='OÙ LES TROUVER ?', at=.2, y=250)]))
shots.append(dict(id='lego_check', lines=[5], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('complet'), 'open', 'explain'), (say('prix'), 'explain', 'open'), (say('réelles'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('AVANT D\'ACHETER'), item('Set *complet*', say('complet')), item('Avec sa *notice*', say('notice'))], at=.1, w=1.15, out=say('prix', 0, -.05)),
          card([0, 2.3, .1], [tag('POUR LE PRIX'), item('Ventes *réelles*', say('réelles')), dict(t='src', s='BrickLink · 6 derniers mois'), item('Pas seulement les *annonces*', say('annonces'), 'cross')], at=say('prix', 0, -.05), w=1.15),
          dict(type='magnifier', at=say('réelles'), pos=[.6, 2.62, .4], s=.42, spin=0, rot=[0, .5, 0], float=.02)]))
shots.append(dict(id='lego_price', lines=[6], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('soixante'), dict(point='rng', off=[-.55, -.5, 0]), 'explain'), (say('Compare'), 'open', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('VINTED · ANNONCES VUES'), dict(t='h2', s='Sets Lego : annonces vues'), dict(t='range', min=2, max=62, med=13.5, lo='2 €', hi='62 €+', medl='≈ 13 €', at=say('euros')), dict(t='p', s='Prix d\'annonce, pas prix de vente.', muted=True, at=say('Compare'))], at=.1, w=1.2, id='rng')]))
# 4. cagoules
shots.append(dict(id='cag_hero', lines=[7], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=-.30, s=.95, ry=.2, arms=arms((0, 'open', 'rest'), (say('cagoules'), 'point_fwd', 'explain'))),
  blocks=[dict(type='balaclava', at=.1, pos=[.32, 1.3, .4], s=.5, spin=-.6, float=.03), dict(type='word3d', text='CAGOULES', at=.15, pos=[0, 2.0, 0], unit=.00068)],
  text=[dict(k='kicker', s='NICHE N°2', at=.2, y=250)]))
shots.append(dict(id='cag_stats', lines=[8], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('beaucoup'), 'wide', 'wide'), (say('dix'), 'open', 'explain'))),
  blocks=[card([0, 2.55, .1], [dict(t='big', s='500+', num=500, suf='+', size=120, at=say('cinq'), cap='annonces « cagoule Nike »')], at=.1, w=1.0, theme='dark'),
          card([0, 2.03, .1], [dict(t='big', s='10–15 €', size=96, at=say('dix'), cap='prix vus, en occasion', color='#F4F1EA')], at=say('Prix'), w=1.0, theme='dark')]))
shots.append(dict(id='cag_margin', lines=[9], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('petite'), 'wide', 'wide'), (say('lot'), 'open', 'explain'))),
  blocks=[card([0, 2.3, .1], [tag('LA RÈGLE'), dict(t='h1', s='Acheter *en lot*', at=say('lot'), size=70), item('*Quelques €* pièce', say('euros')), item('Ressourcerie', say('ressourcerie')), item('Dépôt-vente', say('dépôt-vente'))], at=.1, w=1.15)]))
# 5. AirPods
shots.append(dict(id='air_hero', lines=[10], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=.34, s=.95, ry=-.2, arms=arms((0, 'rest', 'open'), (say('AirPods'), 'explain', 'point_fwd'))),
  blocks=[dict(type='airpods', at=.1, pos=[-.30, .95, .4], s=.7, spin=.5, rot=[.3, 0, 0], float=.03), dict(type='word3d', text='AIRPODS', at=.15, pos=[0, 2.0, 0], unit=.00075)],
  text=[dict(k='kicker', s='NICHE N°3', at=.2, y=250)]))
shots.append(dict(id='air_risk', lines=[11], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('risques'), 'wide', 'wide')), expr=[dict(at=0, smile=.7), dict(at=say('risques'), smile=.2, brow=-.1, tilt=.5)]),
  blocks=[card([0, 2.4, .1], [tag('VINTED · ANNONCES VUES'), dict(t='big', s='≈ 60 €', size=130, at=say('soixante'), cap='médiane · AirPods Pro 2')], at=.1, w=1.05, out=say('risques', 0, -.1)),
          card([0, 2.3, .1], [tag('RISQUES'), item('*Fausses* AirPods', say('fausses'), 'cross'), item('Objets *volés*', say('volés'), 'cross')], at=say('risques', 0, -.1), w=1.1, theme='orange')]))
shots.append(dict(id='air_rules', lines=[12], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('facture'), 'open', 'explain'), (say('numéro'), 'explain', 'open'), (say('test'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('TROIS RÈGLES'), item('La *facture*', say('facture'), 'num', 1), item('Le *numéro de série*', say('numéro'), 'num', 2), dict(t='src', s='À vérifier sur checkcoverage.apple.com', at=say('site')), item('Le *test du son*', say('test'), 'num', 3)], at=.1, w=1.2),
          dict(type='shield', at=say('facture'), pos=[.62, 2.62, .4], s=.38, spin=0, rot=[0, -.4, 0], float=.02)]))
# 6. marge
shots.append(dict(id='formula', lines=[13], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vente'), 'open', 'explain'), (say('emballage'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('LE CALCUL'), dict(t='kv', k='Prix de vente', v='+', at=say('vente'), size=52), dict(t='kv', k='Prix d\'achat', v='−', at=say('dachat'), size=52), dict(t='kv', k='Emballage', v='−', at=say('emballage'), size=52), dict(t='div'), dict(t='h2', s='= ce qu\'il te *reste*', at=dict(end=1.5))], at=.1, w=1.15)]))
shots.append(dict(id='example', lines=[14], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trente-cinq'), 'open', 'explain'), (say('vingt-quatre'), 'explain', 'open'), (say('promesse'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('EXEMPLE'), dict(t='bar', k='Vente', v='60 €', n=60, max=60, at=say('soixante'), color='#F4F1EA'), dict(t='bar', k='Achat', v='−35 €', n=35, max=60, at=say('trente-cinq'), color='#8E8E98'), dict(t='bar', k='Emballage', v='−1 €', n=1, max=60, at=say('emballage'), color='#8E8E98'), dict(t='bar', k='Il reste', v='24 €', n=24, max=60, at=say('vingt-quatre')), dict(t='src', s='Exemple chiffré, pas une promesse', at=say('promesse'))], at=.1, w=1.2),
          dict(type='tag', text='24 €', at=say('vingt-quatre'), pos=[.52, 1.45, .4], s=.75, spin=0, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.84)]))
# 7. règles Vinted
shots.append(dict(id='rule1', lines=[15], theme='orange', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('importante'), 'open', 'open')), expr=[dict(at=0, smile=.3, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('RÈGLE VINTED'), dict(t='h1', s='Acheter pour revendre *régulièrement*', at=say('acheter'), size=64), dict(t='div'), dict(t='h1', s='= activité *professionnelle*', at=say('activité'), size=64)], at=.1, w=1.15)]))
shots.append(dict(id='rule2', lines=[16], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('micro-entrepreneur'), 'open', 'explain'), (say('Sinon'), 'explain', 'wide')), expr=[dict(at=0, smile=.4, brow=0)]),
  blocks=[card([0, 2.3, .1], [tag('EN FRANCE'), item('*Micro-entrepreneur* (par exemple)', say('micro-entrepreneur')), item('Compte *Vinted Pro*', say('Pro')), item('Sinon : compte *bloqué*', say('bloqué'), 'warn')], at=.1, w=1.2)]))
shots.append(dict(id='rule3', lines=[17], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('gros'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('INTERDIT SUR VINTED', fill='#F4F1EA', fg='#0B0B0E'), dict(t='h1', s='Neufs achetés *en gros* pour revendre', at=say('neufs'), size=64)], at=.1, w=1.15, theme='orange'),
          dict(type='parcel', at=say('gros'), pos=[.5, 1.2, .4], s=.55, rot=[.25, -.4, 0], spin=.4, float=.03)]))
# 8. fin
shots.append(dict(id='outro', lines=[18], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commentaire'), 'point_fwd', 'open'), (say('premier'), 'heart', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='kicker', s='QUELLE NICHE TU TESTES ?', at=say('commentaire'), y=330, size=44), dict(k='note', s='Contenu éducatif · aucun gain garanti\nCe n\'est pas un conseil juridique ou fiscal', at=say('Rien'), y=430, size=30)]))
MUS = dict(hook='calm', method='groove', lego_hero='groove', lego_where='groove', lego_check='groove', lego_price='groove', cag_hero='groove', cag_stats='groove', cag_margin='groove', air_hero='drop', air_risk='groove', air_rules='groove', formula='groove', example='groove', rule1='serious', rule2='serious', rule3='serious', outro='outro')
for sh in shots: sh['mus'] = MUS.get(sh['id'], 'groove')
json.dump(dict(id='v01', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
