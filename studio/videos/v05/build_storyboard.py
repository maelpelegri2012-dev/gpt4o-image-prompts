#!/usr/bin/env python3
"""Storyboard v05 : trading, ce que montrent les chiffres officiels + s'entraîner sans risque (lundi 30/11/2026). Génère storyboard.json."""
import json, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.58, 5.8], [0, 1.55, 0]), C([0, 1.55, 5.2], [0, 1.55, 0]))
WIDE2 = cam(C([.15, 1.6, 5.6], [0, 1.56, 0]), C([-.1, 1.55, 5.1], [0, 1.56, 0]))
MED = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([.05, 1.46, 3.8], [0, 1.4, 0]))
MEDL = cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([-.05, 1.46, 3.8], [0, 1.4, 0]))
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
# instants des mots (pour les animations internes des objets 3D, en secondes relatives)
VOICE = json.load(open(os.path.join(HERE, 'build', 'voice.json')))
def nz(w):
    w = unicodedata.normalize('NFD', w.lower()); w = ''.join(c for c in w if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', w)
def wt(line, word, n=0):
    for w in VOICE['segs'][line]['words']:
        if nz(w['w']).startswith(nz(word)):
            if n == 0: return w['a']
            n -= 1
    raise KeyError((line, word))
shots = []
# 1. accroche : graphique en chandeliers + Claudia
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.5, 4.5], [0, 1.4, 0]), C([.05, 1.46, 3.9], [0, 1.4, 0])),
  pres=dict(show=True, x=.36, s=.95, ry=-.25, arms=arms((0, 'rest', 'open'), (say('chiffres'), 'explain', 'point_fwd'), (say('comment'), 'open', 'explain'), (say('euro'), 'explain', 'wide')), look=[dict(at=0, to='cam')], expr=[dict(at=0, smile=.8, brow=.25)]),
  blocks=[dict(type='candles', n=14, seed=11, trend='mix', w=1.3, h=.8, dt=.1, at=.05, pos=[-.27, 1.0, .3], s=.5, rot=[.05, .25, 0], float=.015)],
  text=[dict(k='kicker', s='TRADING · ÉDUCATION', at=.2, y=250), dict(k='title', s='LES CHIFFRES\n*OFFICIELS*', at=say('chiffres'), y=560, size=100),
        dict(k='kicker', s='+ S\'ENTRAÎNER SANS RISQUE', at=say('comment'), y=800, size=44)]))
# 2. mot n°1 : le CFD
shots.append(dict(id='cfd', lines=[1, 2], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('CFD'), 'point_up', 'explain'), (dict(line=2), 'open', 'explain'), (say('hausse'), 'explain', 'open'), (say('posseder'), 'wide', 'wide'))),
  blocks=[dict(type='word3d', text='CFD', at=say('CFD', 0, -.1), out=dict(line=2, off=-.05), pos=[0, 2.35, 0], unit=.0016),
          card([0, 2.3, .1], [tag('MOT N°1 · LE CFD'), item('Un *pari* sur la hausse ou la baisse d\'un prix', say('pari')), item('Tu ne *possèdes pas* l\'action ou la monnaie', say('posseder'), 'cross'), src('Définition : AMF', say('monnaie'))], at=dict(line=2, off=-.05), w=1.18)]))
# 3. l'étude AMF
shots.append(dict(id='study', lines=[3], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('lamf'), 'open', 'explain'), (say('quinze'), 'explain', 'open'))),
  blocks=[card([-.05, 2.3, .1], [tag('L\'ÉTUDE OFFICIELLE · AMF'), dict(t='big', s='14 799', num=14799, size=110, at=say('quinze'), cap='particuliers actifs en France · 2009-2012'), src('Forex et CFD · Observatoire de l\'épargne, oct. 2014', say('particuliers'))], at=say('quinze', 0, -.45), w=1.1),
          dict(type='magnifier', at=say('etudie'), pos=[.6, 1.55, .55], s=.36, rot=[0, -.4, 0], float=.02)]))
# 4. 89 % de perdants (barres 3D)
shots.append(dict(id='losers', lines=[4], theme='dark', cut='flash', cam=MEDL,
  pres=dict(show=True, x=-.34, s=.95, ry=.25, arms=arms((0, 'explain', 'rest'), (say('89'), 'point_fwd', 'explain'), (say('perdu'), 'open', 'explain')), look=[dict(at=0, to='cam')], expr=[dict(at=0, smile=.35, brow=-.05)]),
  blocks=[dict(type='bars', at=.05, pos=[.32, .7, .3], s=.62, h=1.1, bw=.3, max=100, items=[dict(label='Perdants', v=89, val='89 %', color='#FF6A13', at=say('89')), dict(label='Autres', v=11, val='11 %', color='#F4F1EA', at=say('perdu'))])],
  text=[dict(k='kicker', s='SUR 4 ANS · ÉTUDE AMF', at=.15, y=250), dict(k='title', s='*89 %*\nONT PERDU', at=say('89'), y=520, size=110)],
  sfx=[dict(at=say('perdu'), k='thud')]))
# 5. perte moyenne
shots.append(dict(id='avg', lines=[5], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('moyenne'), 'open', 'explain'), (say('etude'), 'explain', 'open')), expr=[dict(at=0, smile=.3)]),
  blocks=[card([0, 2.3, .1], [tag('PERTE MOYENNE PAR PERSONNE'), dict(t='big', s='≈ 10 900 €', num=10900, pre='≈ ', suf=' €', size=110, at=say('10'), cap='en 4 ans (médiane : 1 843 €)'), src('Étude de 2014 : un chiffre ancien, mais officiel', say('etude'))], at=say('moyenne', 0, -.3), w=1.18)]))
# 6. aujourd'hui : 7 à 8 sur 10
shots.append(dict(id='today', lines=[6, 7], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('courtier'), 'open', 'explain'), (say('pourcentage'), 'explain', 'open'), (dict(line=7), 'count1', 'explain'), (say('sept'), 'open', 'wide'))),
  blocks=[card([-.05, 2.3, .1], [tag('ET AUJOURD\'HUI ?'), item('Chaque courtier affiche son *% de clients perdants*', say('pourcentage'), 'warn'), dict(t='div', at=dict(line=7)), dict(t='big', s='7 à 8 sur 10', size=96, at=say('sept'), cap='clients perdants, en moyenne'), src('Source : AMF, fiche « Forex : attention danger » (2023)', say('clients', 1))], at=say('courtier', 0, -.3), w=1.12)]))
# 7. pourquoi : l'effet de levier
shots.append(dict(id='why', lines=[8], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.0, s=.95, arms=arms((0, 'open', 'open'), (say('cause'), 'explain', 'explain'), (say('levier'), 'wide', 'wide')), expr=[dict(at=0, brow=.3, smile=.4)]),
  blocks=[dict(type='word3d', text='LEVIER', at=say('levier', 0, -.15), pos=[0, 1.95, 0], unit=.00105, float=.02)],
  text=[dict(k='kicker', s='POURQUOI AUTANT DE PERTES ?', at=.15, y=250)]))
# 8. levier 20 : 100 € → 2 000 € (balance)
t_lev = wt(9, 'mets') - .2
shots.append(dict(id='lever', lines=[9], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('mets'), 'open', 'explain'), (say('deux'), 'explain', 'wide')), look=[dict(at=0, to='cam')]),
  blocks=[dict(type='lever', at=t_lev - VOICE['segs'][9]['start'] + .22, left='100 €', right='2 000 €', at2=wt(9, 'deux') - t_lev, tilt=-.13, len=1.5, pos=[0, 1.8, .1], s=.8, rot=[.1, 0, 0])],
  text=[dict(k='kicker', s='EXEMPLE FICTIF · LEVIER 20', at=.15, y=250)]))
# 9. le prix baisse de 5 %
shots.append(dict(id='drop', lines=[10], theme='dark', cut='hard', cam=MED,
  pres=dict(show=True, x=-.34, s=.95, ry=.25, arms=arms((0, 'explain', 'rest'), (say('baisse'), 'point_fwd', 'explain'), (say('perds'), 'open', 'explain'), (say('mise'), 'wide', 'wide')), look=[dict(at=0, to='cam')], expr=[dict(at=0, smile=.3, brow=-.05)]),
  blocks=[dict(type='candles', n=10, seed=3, trend='down', w=1.3, h=.8, dt=.09, at=.05, pos=[.26, 1.0, .3], s=.46, rot=[.05, -.25, 0], float=.015)],
  text=[dict(k='kicker', s='LE PRIX BAISSE DE 5 %', at=say('baisse'), y=250), dict(k='title', s='− 100 €\n= *TOUTE TA MISE*', at=say('perds'), y=540, size=96)],
  sfx=[dict(at=say('mise'), k='thud')]))
# 10. le levier multiplie aussi les pertes
shots.append(dict(id='mult', lines=[11], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('gains'), 'open', 'explain'), (say('pertes'), 'explain', 'wide'))),
  blocks=[card([-.05, 2.3, .1], [tag('L\'EFFET DE LEVIER'), dict(t='h1', s='× les *gains*', at=say('gains'), size=72), dict(t='h1', s='× les *pertes*', at=say('pertes'), size=72), src('« Un multiplicateur de gains ou de pertes » — AMF', say('pertes'))], at=say('gains', 0, -.45), w=1.05)]))
# 11. plafonds européens + solde jamais négatif
shots.append(dict(id='caps', lines=[12, 13], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trente'), 'count1', 'explain'), (say('cinq'), 'open', 'explain'), (say('deux'), 'explain', 'open'), (dict(line=13), 'open', 'open'), (say('negatif'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('PLAFONDS EN EUROPE · PARTICULIERS'), dict(t='bar', k='Grandes monnaies', v='× 30', n=30, max=30, at=say('trente'), color='#F4F1EA'), dict(t='bar', k='Actions', v='× 5', n=5, max=30, at=say('cinq')), dict(t='bar', k='Cryptos', v='× 2', n=2, max=30, at=say('deux')), src('ESMA 2018 · mesure AMF durable depuis 2019', say('cryptos'))], at=say('plafonne', 0, -.3), w=1.18, out=dict(line=13, off=-.05)),
          card([-.12, 2.3, .1], [tag('PROTECTION'), dict(t='h2', s='Ton compte ne peut *pas* passer *en négatif*', size=56), src('Ce n\'est pas le cas d\'un client « professionnel »')], at=dict(line=13, off=-.05), w=1.0),
          dict(type='shield', at=dict(line=13, off=.2), pos=[.58, 1.5, .55], s=.3, rot=[0, -.4, 0], float=.02)],
  sfx=[dict(at=say('negatif'), k='ding')]))
# 12. mot n°2 : le spread
shots.append(dict(id='spread', lines=[14], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('spread'), 'point_up', 'explain'), (say('dachat'), 'open', 'explain'), (say('vente'), 'explain', 'open'), (say('paies'), 'wide', 'wide'))),
  blocks=[card([-.05, 2.3, .1], [tag('MOT N°2 · LE SPREAD'), dict(t='p', s='L\'*écart* entre achat et vente', at=say('lecart'), size=44), dict(t='kv', k='Prix d\'achat', v='101 €', at=say('dachat'), size=52), dict(t='kv', k='Prix de vente', v='99 €', at=say('vente'), size=52), dict(t='div', at=say('paies')), dict(t='h2', s='*2 €* d\'écart, payés à chaque fois', at=say('paies'), size=54), src('Exemple de l\'AMF', say('fois'))], at=say('spread', 0, -.2), w=1.1),
          dict(type='tag', text='101 €', at=say('dachat'), pos=[.62, 1.6, .55], s=.42, rot=[0, -.3, .1], float=.03, color='#F4F1EA', w=.72),
          dict(type='tag', text='99 €', at=say('vente'), pos=[.62, 1.3, .55], s=.42, rot=[0, -.3, -.08], float=.03, color='#FF6A13', w=.72)]))
# 13. compte démo
shots.append(dict(id='demo', lines=[15], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=-.34, s=.95, ry=.25, arms=arms((0, 'open', 'rest'), (say('compte'), 'point_fwd', 'explain'), (say('gratuit'), 'explain', 'open'), (say('virtuel'), 'open', 'explain')), look=[dict(at=0, to='cam')], expr=[dict(at=0, smile=.85, brow=.2)]),
  blocks=[dict(type='laptop', args=[dict(screen='trade', title='COMPTE DÉMO', balance='10 000 € (virtuel)')], at=.1, pos=[.24, .98, .35], s=.52, rot=[.12, -.5, 0], spin=0, float=.02),
          card([.26, 1.76, .2], [tag('S\'ENTRAÎNER'), item('*Gratuit*', say('gratuit')), item('Argent *virtuel*', say('virtuel'))], at=say('gratuit', 0, -.4), w=.62, s=.72)],
  text=[dict(k='kicker', s='SANS RISQUER UN EURO', at=.15, y=250)],
  sfx=[dict(at=say('virtuel'), k='ding')]))
# 14. le carnet d'essais
shots.append(dict(id='journal', lines=[16], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('pourquoi'), 'count1', 'explain'), (say('sors'), 'open', 'explain'), (say('appris'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('TON CARNET D\'ESSAIS'), item('Pourquoi j\'*entre*', say('pourquoi'), 'num', 1), item('Où je *sors*', say('sors'), 'num', 2), item('Ce que j\'ai *appris*', say('appris'), 'num', 3)], at=say('essai', 0, -.3), w=1.12)]))
# 15. limite de la démo
shots.append(dict(id='limit', lines=[17], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('peur'), 'open', 'explain'), (say('reel'), 'explain', 'open'), (say('dur'), 'wide', 'wide')), expr=[dict(at=0, smile=.4), dict(at=say('reel'), smile=.25, brow=-.1, tilt=.4)]),
  blocks=[card([-.05, 2.3, .1], [tag('LA LIMITE DE LA DÉMO'), item('Ni *peur*, ni vraie *pression*', say('peur'), 'cross'), item('Argent réel : *plus dur*', say('reel'), 'warn'), src('Les gains en démo ne prouvent rien', say('dur'))], at=say('demo', 0, -.3), w=1.1)]))
# 16. vérifier un site
shots.append(dict(id='verify', lines=[18], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('verifie'), 'point_fwd', 'explain'), (say('regafi'), 'count1', 'explain'), (say('listes'), 'open', 'explain'))),
  blocks=[card([0, 2.3, .1], [tag('AVANT TOUT SITE · VÉRIFIE'), item('Son nom sur *regafi.fr*', say('regafi'), 'num', 1), item('Absent des *listes noires AMF*', say('listes'), 'num', 2), src('Un doute ? AMF Epargne Info Service : 01 53 45 62 00', say('noires'))], at=say('nom', 0, -.3), w=1.18),
          dict(type='magnifier', at=say('regafi'), pos=[.6, 1.5, .55], s=.34, rot=[0, .5, 0], float=.02)]))
# 17. arnaques : fuis
shots.append(dict(id='scams', lines=[19], theme='orange', cut='flash', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('signaux'), 'count1', 'explain'), (say('gains'), 'open', 'explain'), (say('fuis'), 'wide', 'wide')), expr=[dict(at=0, smile=.25, brow=-.15)]),
  blocks=[card([-.05, 2.3, .1], [tag('FUIS', fill='#0B0B0E', fg='#F4F1EA'), item('Signaux *payants*', say('signaux'), 'cross'), item('Gains *garantis*', say('gains'), 'cross'), item('Formation *miracle*', say('formation'), 'cross'), src('Pub pour certains CFD et le Forex : interdite en France', say('fuis'))], at=.1, w=1.1, theme='orange')],
  sfx=[dict(at=say('fuis'), k='thud')]))
# 18. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('mot'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.5), dict(at=say('mot'), smile=.85, brow=.15)]),
  text=[dict(k='kicker', s='QUEL MOT DU TRADING ?', at=say('mot'), y=330, size=46), dict(k='note', s='Contenu éducatif · pas un conseil en investissement\nAucun gain garanti · non affilié à un courtier', at=.3, y=430, size=30)]))
json.dump(dict(id='v05', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
