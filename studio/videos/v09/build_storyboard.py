#!/usr/bin/env python3
"""Storyboard v09 : 5 pièges du trading à éviter (et comment vérifier un intermédiaire) — vendredi 04/12/2026. Génère storyboard.json."""
import json, os, re, unicodedata
HERE = os.path.dirname(os.path.abspath(__file__))
VOICE = json.load(open(os.path.join(HERE, 'build', 'voice.json')))
def nz(w):
    w = unicodedata.normalize('NFD', w.lower()); w = ''.join(c for c in w if unicodedata.category(c) != 'Mn'); return re.sub(r'[^a-z0-9]', '', w)
def wt(line, word, n=0):
    for w in VOICE['segs'][line]['words']:
        if nz(w['w']).startswith(nz(word)):
            if n == 0: return w['a']
            n -= 1
    raise KeyError((line, word))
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
    return [dict(k='kicker', s=f'PIÈGE {n}/5', at=.15, y=250), dict(k='title', s=s, at=say(word), y=470, size=size, out=dict(end=.15))]
def ph(at, items, pos, s=1.0, rot=(0, 0, 0), id='ph', **k):
    d = dict(type='phone', id=id, screen='scam', at=at, pos=pos, s=s, rot=list(rot), float=.02, items=items); d.update(k); return d
def reg(at, pos, s=.52, rot=(.12, -.5, 0), **o):
    return dict(type='laptop', args=[dict(screen='registry', **o)], at=at, pos=pos, s=s, rot=list(rot), spin=0, float=.02)
shots = []
# 1. accroche : graphique qui chute + faux post « trading miracle »
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('pièges'), 'count1', 'open'), (say('vident'), 'wide', 'wide'), (say('vérifier'), 'explain', 'open'), (say('minutes'), 'open', 'explain')), expr=[dict(at=0, smile=.7, brow=.1)]),
  blocks=[dict(type='candles', n=12, seed=5, trend='down', w=1.3, h=.8, dt=.12, at=.05, pos=[.38, 2.3, 0], s=.55, rot=[.05, -.3, 0], float=.015),
          ph(say('trading'), [dict(k='title', at=say('vident'))], [-.45, 2.5, 0], s=.95, rot=(0, .32, .04)),
          dict(type='magnifier', at=say('vérifier'), pos=[.55, 1.6, .5], s=.42, rot=[0, -.3, .3], float=.03)],
  text=[dict(k='kicker', s='TRADING · ÉDUCATIF', at=.3, y=250), dict(k='title', s="5 PIÈGES\nDU *TRADING*", at=say('pièges'), y=885, size=100)]))
# 2. piège 1 : promesses de gains rapides
shots.append(dict(id='p1', lines=[1], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('promesses'), 'open', {'point': 'ph', 'off': [0, .1, .2]}), (say('risque'), 'wide', 'open')), expr=[dict(at=0, smile=.5, brow=-.05, tilt=.3)]),
  blocks=[ph(say('Piège', 0, -.1), [dict(k='photo', at=say('promesses')), dict(k='title', at=say('gains'))], [-.33, 1.32, .2], s=1.05, rot=(0, .25, 0))],
  text=p_title(1, 'GAINS *RAPIDES*', 'promesses') + [dict(k='note', s='« SANS RISQUE » = SIGNAL D\'ALERTE', at=say('risque'), y=600, size=34)]))
shots.append(dict(id='p1press', lines=[2, 3], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('alerté'), 'open', 'explain'), (say('articles'), 'explain', 'open'), (say('célébrités'), 'open', 'explain'), (say('témoignages'), 'explain', 'wide'), (say('plateforme'), 'chin', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('ALERTE AMF · 19/08/2026'), item('Faux *articles de presse* (copie de vrais médias)', say('articles'), 'warn'), item('Fausses déclarations de *célébrités*', say('célébrités'), 'warn'),
           item('Faux *témoignages* d\'épargnants', say('témoignages'), 'warn'), item('Plateforme « pilotée par *l\'IA* »', say('plateforme'), 'warn'),
           src('amf-france.org · communiqué du 19/08/2026', say('pilotée'))], at=say('faux', 0, -.3), w=1.18, s=.88)],
  sfx=[dict(at=say('alerté'), k='thud', v=.5)]))
# 3. piège 2 : signaux et formations miracles
shots.append(dict(id='p2', lines=[4], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('signaux'), {'point': 'ph', 'off': [0, .1, .2]}, 'open'), (say('formations'), 'open', 'wide')), expr=[dict(at=0, smile=.6)]),
  blocks=[ph(say('Piège', 0, -.1), [dict(k='desc', at=say('signaux')), dict(k='price', at=say('miracles'))], [.33, 1.32, .2], s=1.05, rot=(0, -.25, 0))],
  text=p_title(2, "SIGNAUX &\n*FORMATIONS*", 'signaux', 88)))
shots.append(dict(id='p2pyr', lines=[5, 6], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Copier'), 'count1', 'explain'), (say('encaisser'), 'open', 'wide'), (say('pyramide'), 'explain', 'open'), (say('rappel'), 'chin', 'explain'), (say('heures'), 'open', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('« COPIER, COLLER, ENCAISSER »'), item('Un *pack de formation* à quelques centaines d\'euros', say('slogan')), item('Pour être payé : *recruter* d\'autres acheteurs', say('vendues'), 'warn'),
           dict(t='p', s='= une structure *pyramidale*', at=say('pyramide'), size=44), src('AMF · communiqué du 22/06/2020', say('pyramide'))], at=say('slogan', 0, -.3), w=1.18, s=.85, out=dict(line=6, off=-.05)),
          card([0, 2.36, .1], [tag("LE RAPPEL DE L'AMF"), dict(t='h2', s="On ne devient pas trader\nen *quelques heures*", at=say('devient'), size=56)], at=dict(line=6, off=-.05), w=1.18, s=.85),
          dict(type='coins', args=[6], at=say('encaisser'), out=dict(line=6, off=-.05), pos=[.62, 1.05, .4], s=.5, float=.02)],
  text=[dict(k='kicker', s='« COPIER, COLLER, ENCAISSER »', at=say('Copier'), y=250, size=40, out=say('slogan', 0, -.3))],
  sfx=[dict(at=say('pyramide'), k='thud', v=.6)]))
# 4. piège 3 : effet de levier
t_lev = wt(7, 'multiplie') - .2
shots.append(dict(id='p3', lines=[7], theme='dark', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('levier'), 'open', 'explain'), (say('gains'), 'explain', 'open'), (say('pertes'), 'wide', 'wide')), expr=[dict(at=0, smile=.5, brow=0), dict(at=say('pertes'), smile=.3, brow=-.1, tilt=.3)]),
  blocks=[dict(type='lever', at=t_lev - VOICE['segs'][7]['start'] + .22, left='GAINS ×', right='PERTES ×', at2=wt(7, 'pertes') - t_lev, tilt=-.13, len=1.5, pos=[0, 1.95, .1], s=.75, rot=[.1, 0, 0])],
  text=[dict(k='kicker', s='PIÈGE 3/5', at=.15, y=250), dict(k='title', s="L'EFFET\nDE *LEVIER*", at=say('levier'), y=440, size=92, out=say('multiplie', 0, -.1))]))
shots.append(dict(id='p3num', lines=[8], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('CFD'), 'open', 'explain'), (say('sept'), 'count1', 'explain'), (say('perdent'), 'wide', 'wide'), (say('selon'), 'explain', 'open'))),
  blocks=[card([0, 2.38, .1], [tag('CFD · CHIFFRE AMF'), dict(t='big', s='7 à 8 / 10', size=130, cap='clients perdent de l\'argent', at=say('sept')),
           src('Moyenne affichée par les courtiers · AMF, « Forex : attention danger ! » (2023)', say('selon'))], at=.1, w=1.18, s=.85),
          dict(type='candles', n=10, seed=3, trend='down', w=1.3, h=.8, dt=.09, at=say('perdent', 0, -.3), pos=[.5, 1.0, .35], s=.42, rot=[.05, -.3, 0], float=.015)],
  sfx=[dict(at=say('sept'), k='ding', v=.5)]))
# 5. piège 4 : copy-trading (schéma de flux)
shots.append(dict(id='p4', lines=[9], theme='dark', cut='flash', cam=cam(C([0, 1.6, 5.9], [0, 1.58, 0]), C([0, 1.55, 5.2], [0, 1.58, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('quatre'), 'count1', 'explain'), (say('copier'), 'open', 'explain'), (say('autre'), 'explain', 'open'))),
  blocks=[dict(type='flow', at=.1, pos=[0, 2.28, .1], s=.74, lu=520, nodes=[dict(label='Un trader', icon='chart', x=-.62, y=0, lab='down', at=say('copy', 0, .1)), dict(label='Plateforme', icon='laptop', x=0, y=0, lab='down', at=say('copier')), dict(label='Toi', icon='user', x=.62, y=0, lab='down', at=say('automatiquement'))],
          links=[dict(a=0, b=1, label='ordres', bend=.35, at=say('copier', 0, .2)), dict(a=1, b=2, label='copiés', bend=.35, at=say('automatiquement', 0, .2))])],
  text=[dict(k='kicker', s='PIÈGE 4/5 · LE COPY-TRADING', at=.15, y=250, out=say('copier', 0, -.1))]))
shots.append(dict(id='p4risk', lines=[10], theme='orange', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commissions'), 'open', 'explain'), (say('opérations'), 'explain', 'open'), (say('pertes'), 'wide', 'wide')), expr=[dict(at=0, smile=.4, brow=-.05, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('CE QU\'ON NE TE DIT PAS'), item('Le trader peut toucher des *commissions* sur tes opérations', say('commissions'), 'warn'), item('Ses pertes deviennent *les tiennes*', say('pertes'), 'warn'),
           item('N\'engage que l\'argent que tu peux perdre', say('tiennes'), 'dot'), src('AMF (interview INC, 12/12/2024)', say('tiennes'))], at=.1, w=1.18, s=.88, theme='dark')],
  sfx=[dict(at=say('pertes'), k='thud', v=.6)]))
# 6. piège 5 : sites non autorisés / usurpation
shots.append(dict(id='p5', lines=[11], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('sites'), {'point': 'lp', 'off': [0, .1, .2]}, 'open'), (say('faux'), 'chin', 'explain'), (say('lettre'), 'open', 'wide'))),
  blocks=[dict(reg(say('Piège', 0, -.1), [.2, .98, .35], rot=(.12, -.4, 0), query='banque-exernple.fr', result='AUCUN RÉSULTAT', sub='Nom introuvable dans le registre', ok=False, status='INTROUVABLE', foot='Illustration · noms fictifs'), id='lp')],
  text=p_title(5, "SITES NON\n*AUTORISÉS*", 'sites', 88) + [dict(k='note', s='banque-exemple.fr ≠ banque-exernple.fr', at=say('lettre', 0, -.3), y=640, size=34)],
  sfx=[dict(at=say('lettre'), k='thud', v=.5)]))
shots.append(dict(id='p5bl', lines=[12], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('janvier'), 'open', 'explain'), (say('ajouté'), 'explain', 'open'), (say('93'), 'count1', 'explain'), (say('noires'), 'open', 'wide'))),
  blocks=[card([0, 2.38, .1], [tag('LISTES NOIRES · JANV. → OCT. 2026'), dict(t='big', s='93', num=93, size=150, cap='sites ajoutés par l\'AMF et l\'ACPR', at=say('93')),
           dict(t='bar', k='Forex', v='57', n=57, max=57, at=say('listes'), color='#F4F1EA'), dict(t='bar', k='Dérivés sur crypto', v='36', n=36, max=57, at=say('noires')),
           src('ACPR / AMF · communiqué du 22/10/2026 · listes non exhaustives', say('noires'))], at=say('ajouté', 0, -.3), w=1.18, s=.85)],
  sfx=[dict(at=say('93'), k='ding', v=.6)]))
# 7. arnaque sur l'arnaque
shots.append(dict(id='recov', lines=[13, 14], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('faux'), 'chin', 'explain'), (say('récupérer'), 'open', 'wide'), (say('demande'), 'wide', 'wide'), (say('épargnants'), 'explain', 'open')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag("L'ARNAQUE SUR L'ARNAQUE"), item('Un *faux agent de l\'AMF* t\'appelle', say('agent'), 'warn'), item('« Je récupère ton argent perdu »', say('récupérer'), 'cross'), dict(t='div', at=say('demande')),
           dict(t='p', s="L'AMF ne demande *jamais* d'argent", at=say('demande'), size=44), src('AMF · communiqué du 12/01/2023', say('épargnants'))], at=.1, w=1.15, theme='dark'),
          dict(type='shield', at=say('demande'), pos=[.66, 1.25, .5], s=.32, rot=[0, -.4, 0], float=.02)],
  sfx=[dict(at=say('demande'), k='thud', v=.7)]))
# 8. comment vérifier : 4 étapes
shots.append(dict(id='v1', lines=[15], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vérifier'), 'open', 'explain'), (say('Un'), 'count1', 'explain'), (say('raison'), 'explain', 'open'), (say('mentions'), 'open', 'wide')), expr=[dict(at=0, smile=.8, brow=.2)]),
  blocks=[card([0, 2.32, .1], [tag('VÉRIFIER UN SITE · ÉTAPE 1/4'), item('Ouvre les *mentions légales*', say('Un', 0, .1), 'num', 1), item('Note la *raison sociale* (le nom officiel de la société)', say('raison')),
           dict(t='p', s='Souvent différente du nom du site', at=say('légales'), size=36, muted=True)], at=say('Un', 0, -.25), w=1.15),
          dict(type='magnifier', at=say('trouve'), pos=[.66, 1.25, .45], s=.45, rot=[0, -.3, .3], float=.03)],
  sfx=[dict(at=say('raison'), k='ding', v=.4)]))
shots.append(dict(id='v2', lines=[16], theme='dark', cut='hard', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('tape'), 'open', {'point': 'lp2', 'off': [0, .1, .2]}), (say('conseiller'), 'count1', 'explain'), (say('inscrit'), 'open', 'wide'))),
  blocks=[dict(reg(say('Deux', 0, -.1), [-.3, .98, .35], rot=(.12, .45, 0), title='REGISTRE REGAFI', query='Raison sociale', result='SOCIÉTÉ EXEMPLE SA', sub='Prestataire de services d\'investissement', ok=True, status='✓ AUTORISÉ'), id='lp2')],
  text=[dict(k='kicker', s='ÉTAPE 2/4', at=.15, y=250), dict(k='title', s="REGAFI\n+ *ORIAS*", at=say('registre'), y=470, size=96, out=dict(end=.15)),
        dict(k='note', s='CONSEILLER : « INSCRIT » SUR L\'ORIAS', at=say('conseiller'), y=640, size=34)],
  sfx=[dict(at=say('inscrit'), k='ding', v=.5)]))
shots.append(dict(id='v3', lines=[17], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Trois'), 'count1', 'explain'), (say('listes'), 'open', 'explain'), (say('Absent'), 'wide', 'wide'), (say('autorisé'), 'explain', 'open'))),
  blocks=[card([0, 2.36, .1], [tag('ÉTAPE 3/4'), item('Les *listes noires* de l\'AMF', say('listes'), 'num', 3), item('Absent de la liste *≠ autorisé*', say('Absent'), 'warn'),
           dict(t='p', s='Les listes ne sont *pas exhaustives*', at=say('autorisé'), size=38), src('amf-france.org · listes noires et mises en garde', say('autorisé'))], at=say('listes', 0, -.3), w=1.18, s=.85)],
  sfx=[dict(at=say('Absent'), k='thud', v=.5)]))
shots.append(dict(id='v4', lines=[18], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Quatre'), 'count1', 'explain'), (say('doute'), 'chin', 'open'), (say('Appelle'), 'open', 'explain'))),
  blocks=[card([0, 2.32, .1], [tag('ÉTAPE 4/4 · UN DOUTE ?'), dict(t='h2', s='AMF Épargne *Info Service*', at=say('Appelle'), size=54), dict(t='big', s='01 53 45 62 00', size=74, at=say('Info')),
           src('Numéro officiel indiqué par amf-france.org (màj 27/07/2026)', say('Service'))], at=say('doute', 0, -.2), w=1.18)],
  sfx=[dict(at=say('Info'), k='ding', v=.5)]))
# 9. alerte rouge
shots.append(dict(id='red', lines=[19], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('inconnu'), 'open', 'explain'), (say('presse'), 'explain', 'open'), (say('virement'), 'wide', 'wide')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('ALERTE ROUGE'), item('Un *inconnu* te contacte', say('inconnu'), 'warn'), item('On te *presse* de décider', say('presse'), 'warn'), item('Virement vers un *compte à l\'étranger*', say('virement'), 'warn'),
           src('Signaux d\'alerte listés par l\'AMF', say('letranger'))], at=say('inconnu', 0, -.3), w=1.15, theme='dark')],
  sfx=[dict(at=say('virement'), k='thud', v=.7)]))
# 10. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.8], [0, 1.4, 0])),
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('conseil'), 'open', 'explain'), (say('Quel'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  blocks=[dict(type='shield', at=.05, pos=[-.33, 1.3, .2], s=.45, rot=[0, .4, 0], float=.02)],
  text=[dict(k='kicker', s='PROMESSES · SIGNAUX · LEVIER · COPIE · FAUX SITES', at=.2, y=250, size=30),
        dict(k='note', s='Contenu éducatif · pas un conseil en investissement', at=say('conseil'), y=360, size=30), dict(k='kicker', s='QUEL PIÈGE AS-TU DÉJÀ CROISÉ ?', at=say('Quel'), y=520, size=42)]))
json.dump(dict(id='v09', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
