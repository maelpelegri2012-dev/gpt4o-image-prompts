#!/usr/bin/env python3
"""Storyboard v03 : ouvrir une boutique Shopify, les étapes et le vrai coût (samedi 28/11/2026). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.58, 5.8], [0, 1.55, 0]), C([0, 1.55, 5.2], [0, 1.55, 0]))
WIDE2 = cam(C([.15, 1.6, 5.6], [0, 1.56, 0]), C([-.1, 1.55, 5.1], [0, 1.56, 0]))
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
def step(n, s): return dict(k='kicker', s=f'ÉTAPE {n} / 6 · {s}', at=.15, y=250)
shots = []
# 1. accroche : l'ordinateur avec la boutique
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.5, 4.5], [0, 1.4, 0]), C([.05, 1.46, 3.9], [0, 1.4, 0])),
  pres=dict(show=True, x=.36, s=.95, ry=-.25, arms=arms((0, 'rest', 'open'), (say('Shopify'), 'explain', 'point_fwd'), (say('coûte'), 'open', 'explain')), look=[dict(at=0, to='cam')], expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='laptop', args=[dict(title='MA BOUTIQUE', price='24 €')], at=.1, pos=[-.32, 1.02, .35], s=.62, rot=[.12, .45, 0], spin=0, float=.02),
          ],
  text=[dict(k='kicker', s='E-COMMERCE · SHOPIFY', at=.2, y=250), dict(k='title', s='OUVRIR TA\n*BOUTIQUE*', at=say('boutique'), y=560, size=104),
        dict(k='kicker', s='6 ÉTAPES + LE VRAI COÛT', at=say('six'), y=800, size=44)]))
# 2. statut
shots.append(dict(id='status', lines=[1], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('professionnelle'), 'open', 'explain'), (say('statut'), 'explain', 'open'), (say('micro-entrepreneur'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('AVANT DE COMMENCER'), item('Vendre en ligne = activité *professionnelle*', say('professionnelle')), item('Il te faut un *statut*', say('statut')), item('Exemple : *micro-entrepreneur*', say('micro-entrepreneur')), dict(t='src', s='Source : service-public.gouv.fr')], at=say('professionnelle', 0, -.4), w=1.18)]))
# 3. étape 1 : compte + essai
shots.append(dict(id='s1', lines=[2, 3], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trois'), 'count1', 'explain'), (say('carte'), 'open', 'explain'), (say('Ensuite'), 'explain', 'open'), (say('euro'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('ÉTAPE 1/6 · LE COMPTE'), dict(t='big', s='3 jours', size=110, at=say('trois'), cap='d\'essai gratuit, sans carte bancaire'), dict(t='div', at=say('Ensuite')), item('Puis *1 € / mois* pendant 3 mois', say('euro')), dict(t='src', s='Offre du moment · shopify.com/fr', at=say('pendant'))], at=say('trois', 0, -.4), w=1.15)]))
# 4. étape 2 : thème
shots.append(dict(id='s2', lines=[4], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'open'), (say('thème'), 'open', 'explain'), (say('Dawn'), 'explain', 'wide'))),
  blocks=[dict(type='word3d', text='THÈME', at=say('thème'), pos=[0, 2.62, 0], unit=.0012),
          card([0, 2.08, .1], [tag('ÉTAPE 2/6 · LE DESIGN'), dict(t='big', s='24', num=24, size=96, at=say('vingt-quatre'), cap='thèmes gratuits'), item('Exemples : *Dawn*, *Horizon*', say('Dawn'))], at=say('vingt-quatre', 0, -.2), w=1.05)]))
# 5. étape 3 : produits (plan moyen avec l'ordinateur)
shots.append(dict(id='s3', lines=[5], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=-.34, s=.95, ry=.25, arms=arms((0, 'open', 'rest'), (say('produits'), 'point_fwd', 'explain'), (say('titre'), 'explain', 'open'), (say('prix'), 'open', 'explain')), look=[dict(at=0, to='cam')]),
  blocks=[dict(type='laptop', args=[dict(title='MES PRODUITS', price='24 € TTC')], at=.1, pos=[.3, .98, .35], s=.55, rot=[.12, -.45, 0], spin=0, float=.02),
          card([.28, 1.9, .2], [tag('ÉTAPE 3/6'), item('De *vraies photos*', say('photos')), item('Un *titre clair*', say('titre')), item('Prix *TTC*', say('prix'))], at=say('photos', 0, -.1), w=.62, s=.8)]))
# 6. étape 4 : paiement (schéma)
shots.append(dict(id='s4', lines=[6], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('paiement'), 'open', 'explain'), (say('Payments'), 'explain', 'open'), (say('carte'), 'wide', 'wide'))),
  blocks=[dict(type='flow', at=.1, pos=[0, 2.22, .1], s=.76, lu=520, nodes=[dict(label='Client', icon='user', x=-.64, y=.1, lab='down', at=say('paiement')), dict(label='Paiement', icon='lock', x=0, y=.1, lab='down', at=say('Payments')), dict(label='Boutique', icon='shop', x=.64, y=.1, lab='down', at=say('carte'))],
          links=[dict(a=0, b=1, label='carte', bend=.15, at=say('Payments')), dict(a=1, b=2, label='argent', bend=.15, at=say('carte'))])],
  text=[step(4, 'LE PAIEMENT')]))
# 7. étape 5 : livraison
shots.append(dict(id='s5', lines=[7], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'open'), (say('livraison'), 'open', 'explain'), (say('délai'), 'explain', 'wide'))),
  blocks=[card([-.12, 2.3, .1], [tag('ÉTAPE 5/6 · LA LIVRAISON'), item('Fixe tes *tarifs*', say('tarifs')), item('Affiche un *délai clair*', say('délai')), dict(t='src', s='Sans date : 30 jours maximum (Code de la consommation)', at=say('clair'))], at=.1, w=1.0),
          dict(type='parcel', at=say('livraison'), pos=[.6, 1.25, .55], s=.42, rot=[.35, -.5, 0], spin=.4, float=.02)]))
# 8. étape 6 : pages légales
shots.append(dict(id='s6', lines=[8, 9], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Mentions'), 'count1', 'explain'), (say('confidentialité'), 'open', 'explain'), (say('cookies'), 'explain', 'open'), (say('modèles'), 'open', 'wide'), (say('relis-les'), 'point_fwd', 'explain'))),
  blocks=[card([0, 2.3, .1], [tag('ÉTAPE 6/6 · PAGES LÉGALES'), item('*Mentions légales*', say('Mentions'), 'num', 1), item('*Conditions* de vente', say('conditions'), 'num', 2), item('*Confidentialité*', say('confidentialité'), 'num', 3), item('*Retours* : 14 jours', say('retours'), 'num', 4), item('*Cookies*', say('cookies'), 'num', 5)], at=say('Mentions', 0, -.4), w=1.12, out=dict(line=9, off=-.05)),
          card([0, 2.3, .1], [tag('MODÈLES SHOPIFY'), dict(t='h2', s='Utiles, mais *pas* un conseil juridique', at=say('juridique'), size=56), item('*Relis-les* et adapte-les', say('relis-les'), 'warn')], at=dict(line=9, off=-.05), w=1.12),
          dict(type='shield', at=dict(line=9), pos=[.55, 1.5, .55], s=.3, spin=0, rot=[0, -.4, 0], float=.02)]))
# 9. commande test
shots.append(dict(id='test', lines=[10], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commande'), 'open', 'explain'), (say('test'), 'explain', 'open'), (say('marche'), 'wide', 'wide'))),
  blocks=[card([-.1, 2.3, .1], [tag('AVANT D\'OUVRIR'), item('Une commande en *mode test*', say('test')), item('Tu n\'es *pas débité*', say('vérifier')), dict(t='src', s='Aide Shopify : commandes test')], at=say('commande', 0, -.3), w=1.0),
          dict(type='magnifier', at=say('test'), pos=[.55, 1.6, .55], s=.36, spin=0, rot=[0, .5, 0], float=.02)],
  sfx=[dict(at=say('marche'), k='ding')]))
# 10. le vrai coût : forfait
shots.append(dict(id='cost', lines=[11], theme='dark', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('coût'), 'open', 'open'), (say('trente-six'), 'explain', 'open'), (say('vingt-sept'), 'open', 'explain'))),
  blocks=[card([0, 2.3, .1], [tag('LE VRAI COÛT · FORFAIT BASIC'), dict(t='bar', k='Paiement mensuel', v='36 € / mois', n=36, max=36, at=say('trente-six'), color='#F4F1EA'), dict(t='bar', k='Paiement annuel', v='27 € / mois', n=27, max=36, at=say('vingt-sept')), dict(t='src', s='Shopify France · relevé fin novembre 2026', at=say('annuel'))], at=say('forfait', 0, -.2), w=1.18)]))
# 11. frais de paiement
shots.append(dict(id='fees', lines=[12], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('carte'), 'open', 'explain'), (say('plus'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('À CHAQUE PAIEMENT PAR CARTE'), dict(t='big', s='1,5 % + 0,25 €', size=84, at=say('virgule'), cap='carte européenne · forfait Basic'), dict(t='src', s='Autre prestataire : + 2 %', at=say('centimes'))], at=say('carte', 0, -.3), w=1.18),
          dict(type='coins', args=[4], at=say('centimes'), pos=[.5, 1.5, .55], s=.6, spin=.6, float=.02)]))
# 12. domaine + applis
shots.append(dict(id='extras', lines=[13, 14], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('domaine'), 'open', 'explain'), (say('applis'), 'explain', 'wide'), (say('Commence'), 'point_fwd', 'explain'))),
  blocks=[card([0, 2.3, .1], [tag('LES PETITS COÛTS'), item('Domaine : dès *9 $ / an*', say('neuf')), dict(t='src', s='selon l\'extension · sous-domaine gratuit inclus', at=say('lextension')), item('*Applis* : souvent payantes chaque mois', say('applis'), 'warn'), item('Commence *sans*', say('Commence'))], at=say('domaine', 0, -.3), w=1.18)]))
# 13. exemple sur un an
shots.append(dict(id='year', lines=[15], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trois'), 'count1', 'explain'), (say('neuf'), 'open', 'explain'), (say('Total'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('EXEMPLE · 1ʳᵉ ANNÉE, MENSUEL'), dict(t='bar', k='Mois 1 à 3', v='3 €', n=3, max=327, at=say('trois'), color='#8E8E98'), dict(t='bar', k='Mois 4 à 12', v='324 €', n=324, max=327, at=say('neuf'), color='#8E8E98'), dict(t='div', at=say('Total')), dict(t='big', s='327 €', num=327, suf=' €', size=100, at=say('Total'), cap='sans domaine, produits, pub ni applis')], at=say('trois', 0, -.4), w=1.18)],
  sfx=[dict(at=say('Total'), k='cash')]))
# 14. une vente
shots.append(dict(id='sale', lines=[16], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'open'), (say('quarante'), 'open', 'explain'), (say('centimes'), 'explain', 'open'))),
  blocks=[card([-.1, 2.3, .1], [tag('EXEMPLE · UNE VENTE'), dict(t='kv', k='Vente', v='40 €', at=say('quarante'), size=52), dict(t='kv', k='Frais carte', v='− 0,85 €', at=say('centimes'), size=52), dict(t='src', s='1,5 % de 40 € + 0,25 €', at=say('centimes'))], at=say('quarante', 0, -.3), w=1.0),
          dict(type='tag', text='40 €', at=say('quarante'), pos=[.5, 1.55, .55], s=.5, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.72)]))
# 15. prix à vérifier + rien n'est garanti
shots.append(dict(id='warn', lines=[17, 18], theme='orange', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vérifie'), 'point_fwd', 'explain'), (say('boutique'), 'open', 'open'), (say('visiteurs'), 'wide', 'wide')), expr=[dict(at=0, smile=.4), dict(at=dict(line=18), smile=.3, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('À VÉRIFIER', fill='#0B0B0E', fg='#F4F1EA'), dict(t='h2', s='Prix relevés fin *novembre 2026*', size=56), item('Vérifie la page *tarifs* de Shopify France', say('tarifs'))], at=.1, w=1.15, theme='orange', out=dict(line=18, off=-.05)),
          card([0, 2.3, .1], [tag('RIEN N\'EST GARANTI', fill='#0B0B0E', fg='#F4F1EA'), dict(t='h1', s='Sans *visiteurs*,', at=say('visiteurs'), size=66), dict(t='h1', s='pas de *ventes*', at=say('ventes'), size=66)], at=dict(line=18, off=-.05), w=1.15, theme='orange')],
  sfx=[dict(at=dict(line=18), k='thud')]))
# 16. fin
shots.append(dict(id='outro', lines=[19], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commentaire'), 'point_fwd', 'open'), (say('vendre'), 'heart', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='kicker', s='TU VENDRAIS QUOI ?', at=say('commentaire'), y=330, size=46), dict(k='note', s='Contenu éducatif · aucun gain garanti\nNon affilié à Shopify · pas un conseil juridique', at=.3, y=430, size=30)]))
json.dump(dict(id='v03', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
