#!/usr/bin/env python3
"""Storyboard v24 : le dropshipping expliqué en 1 schéma (vendredi 27/11/2026). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.58, 5.8], [0, 1.55, 0]), C([0, 1.55, 5.2], [0, 1.55, 0]))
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
# 1. accroche
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('schéma'), 'explain', 'open'), (say('stock'), 'open', 'explain'), (say('pièges'), 'explain', 'wide')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='parcel', at=say('vendre'), pos=[-.5, 2.5, 0], s=.5, spin=.5, rot=[.3, 0, 0], float=.02),
          dict(type='tag', text='30 €', at=say('stock'), pos=[.5, 2.5, 0], s=.62, rot=[0, -.3, .1], float=.02, color='#FF6A13', w=.84)],
  text=[dict(k='kicker', s='E-COMMERCE · DROPSHIPPING', at=.3, y=250), dict(k='title', s='VENDRE\n*SANS STOCK*', at=say('vendre'), y=720, size=108, out=dict(say='Comment', off=-.1)),
        dict(k='kicker', s='COMMENT ÇA MARCHE', at=say('Comment'), y=640, size=46), dict(k='kicker', s='LES PIÈGES À CONNAÎTRE', at=say('pièges'), y=735, size=46)]))
# 2. le schéma
shots.append(dict(id='flow', lines=[1, 2, 3], theme='dark', cut='wipe', cam=cam(C([0, 1.6, 5.9], [0, 1.58, 0]), C([0, 1.55, 5.1], [0, 1.58, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('client'), 'open', 'explain'), (say('Toi'), 'explain', 'open'), (say('Un', 1), 'open', 'explain'), (say('Deux'), 'explain', 'open'), (say('Trois'), 'open', 'wide'))),
  blocks=[dict(type='flow', at=.1, pos=[0, 2.22, .1], s=.78, lu=520, nodes=[dict(label='Client', icon='user', x=0, y=.42, lab='right', at=say('client')), dict(label='Ta boutique', icon='shop', x=-.5, y=-.25, at=say('boutique')), dict(label='Fournisseur', icon='box', x=.5, y=-.25, at=say('fournisseur'))],
          links=[dict(a=0, b=1, label='1 · paie', bend=.1, at=say('Un', 1)), dict(a=1, b=2, label='2 · tu paies', bend=.1, inside=True, at=say('Deux')), dict(a=2, b=0, label='3 · colis', bend=.1, color='#F4F1EA', at=say('Trois'))])],
  text=[dict(k='kicker', s='LE SCHÉMA', at=.2, y=250, out=say('client'))]))
# 3. la marge
shots.append(dict(id='margin', lines=[4], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('paiement'), 'open', 'explain'), (say('retours'), 'wide', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('TA MARGE'), dict(t='kv', k='Prix de vente', v='+', size=50), dict(t='kv', k='Prix du fournisseur', v='−', size=50), dict(t='kv', k='Frais de paiement', v='−', at=say('paiement'), size=50), dict(t='kv', k='Publicité', v='−', at=say('publicité'), size=50), dict(t='kv', k='Retours', v='−', at=say('retours'), size=50), dict(t='div'), dict(t='h2', s='= ta *marge*', at=dict(end=1.1))], at=.1, w=1.15)]))
# 4-6. les trois types de fournisseurs
shots.append(dict(id='sup1', lines=[5, 6], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Un'), 'open', 'explain'), (say('délais'), 'explain', 'wide'))),
  blocks=[dict(type='word3d', text='ALIEXPRESS', at=say('AliExpress'), pos=[0, 2.62, 0], unit=.0006),
          card([0, 2.08, .1], [tag('PLATEFORMES MONDIALES'), item('Prix *bas*', say('bas')), item('Vérifie les *délais* vers la France', say('délais'), 'warn'), dict(t='src', s='AliExpress · CJ Dropshipping')], at=say('Un'), w=1.12)],
  text=[dict(k='kicker', s='OÙ TROUVER DES FOURNISSEURS ?', at=.2, y=250, out=say('Un'))]))
shots.append(dict(id='sup2', lines=[7], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'open', 'explain'), (say('Europe'), 'explain', 'open'), (say('compare'), 'wide', 'wide'))),
  blocks=[dict(type='word3d', text='BIGBUY', at=.1, pos=[0, 2.62, 0], unit=.0009),
          card([0, 2.08, .1], [tag('GROSSISTES EUROPÉENS'), item('Stock en *Europe*', say('Europe')), item('Compare *prix* et *délais*', say('compare')), dict(t='src', s='Exemple : BigBuy')], at=.1, w=1.12)]))
shots.append(dict(id='sup3', lines=[8], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'open'), (say('imprimé'), 'open', 'explain'), (say('après'), 'explain', 'wide'))),
  blocks=[dict(type='word3d', text='PRINTFUL', at=.1, pos=[0, 2.62, 0], unit=.0008),
          card([0, 2.08, .1], [tag('IMPRESSION À LA DEMANDE'), item('Imprimé et expédié *après* la commande', say('imprimé')), item('*Pas de stock* à gérer', say('après')), dict(t='src', s='Exemple : Printful')], at=.1, w=1.12)]))
# 7. l'échantillon
shots.append(dict(id='sample', lines=[9], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('échantillon'), 'open', 'explain'), (say('facture'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('AVANT DE VENDRE'), item('Commande un *échantillon*', say('échantillon')), item('Vérifie la *qualité*', say('qualité')), item('Le *délai* et l\'emballage', say('délai')), item('Demande une *facture*', say('facture'))], at=.1, w=1.15),
          dict(type='parcel', at=say('échantillon'), pos=[.66, 2.56, .45], s=.48, rot=[.35, -.5, 0], spin=0, float=.02)]))
# 8. douane 2026
shots.append(dict(id='customs', lines=[10], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('trois'), 'open', 'explain'), (say('catégorie'), 'explain', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('NOUVEAU EN 2026'), dict(t='big', s='3 € + 2 €', size=104, at=say('trois'), cap='douane + frais, par catégorie d\'article'), dict(t='p', s='Colis venus de hors Union européenne, jusqu\'à 150 €.', muted=True, at=say('hors')), dict(t='src', s='douane.gouv.fr')], at=.1, w=1.15)]))
# 9. règle numéro un
shots.append(dict(id='rule', lines=[11], theme='orange', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('toi'), 'open', 'open'), (say('responsable'), 'wide', 'wide')), expr=[dict(at=0, smile=.3, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('RÈGLE N°1'), dict(t='h1', s='C\'est *toi* le vendeur', at=say('toi'), size=70), dict(t='p', s='Colis perdu, produit défectueux : tu es *responsable*.', at=say('perdu')), dict(t='src', s='Source : DGCCRF, fiche dropshipping')], at=.1, w=1.15),
          dict(type='shield', at=say('responsable'), pos=[.62, 2.62, .4], s=.38, spin=0, rot=[0, -.4, 0], float=.02)]))
# 10. ce qu'il faut afficher
shots.append(dict(id='oblig', lines=[12, 13], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('délai'), 'open', 'explain'), (say('rétracter'), 'explain', 'open'), (say('mentions'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('SUR TA BOUTIQUE'), item('Le *délai de livraison*', say('délai')), dict(t='src', s='Sans date : 30 jours maximum', at=say('trente')), item('*14 jours* pour se rétracter', say('rétracter')), item('*Mentions légales* : identité, adresse, e-mail, Siret', say('mentions'))], at=.1, w=1.2)]))
# 11. exemple chiffré
shots.append(dict(id='example', lines=[14], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('douze'), 'open', 'explain'), (say('sept'), 'explain', 'open'))),
  blocks=[card([0, 2.3, .1], [tag('EXEMPLE (FICTIF)'), dict(t='bar', k='Vente', v='30 €', n=30, max=30, at=say('trente'), color='#F4F1EA'), dict(t='bar', k='Fournisseur', v='−12 €', n=12, max=30, at=say('douze'), color='#8E8E98'), dict(t='bar', k='Paiement', v='−1 €', n=1, max=30, at=say('Paiement'), color='#8E8E98'), dict(t='bar', k='Publicité', v='−10 €', n=10, max=30, at=say('dix'), color='#8E8E98'), dict(t='bar', k='Il reste', v='7 €', n=7, max=30, at=say('sept'))], at=.1, w=1.2),
          dict(type='tag', text='7 €', at=say('sept'), pos=[.52, 1.45, .4], s=.75, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.84)]))
# 12. la marge disparaît
shots.append(dict(id='warn', lines=[15], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('retour'), 'wide', 'wide')), expr=[dict(at=0, smile=.5), dict(at=say('retour'), smile=.2, brow=-.1, tilt=.5)]),
  blocks=[card([0, 2.3, .1], [tag('EXEMPLE, PAS UNE PROMESSE', fill='#0B0B0E', fg='#F4F1EA'), dict(t='h1', s='Un *retour*, un colis perdu :', at=say('retour'), size=62), dict(t='h1', s='la marge *disparaît*', at=say('disparaît'), size=62)], at=.1, w=1.15, theme='orange')]))
# 13. Vinted + statut
shots.append(dict(id='vinted', lines=[16, 17], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('interdit'), 'wide', 'wide'), (say('statut'), 'open', 'explain')), expr=[dict(at=0, smile=.4), dict(at=say('statut'), smile=.6)]),
  blocks=[card([0, 2.3, .1], [tag('SUR VINTED'), item('*Dropshipping* interdit', say('interdit'), 'cross'), item('Vendre un article que tu *n\'as pas*', say('vendre'), 'cross')], at=.1, w=1.15, out=dict(line=17, off=-.05)),
          card([0, 2.3, .1], [tag('SI TU VENDS RÉGULIÈREMENT'), item('Il te faut un *statut*', say('statut')), item('Par exemple : *micro-entrepreneur*', say('micro-entrepreneur'))], at=dict(line=17, off=-.05), w=1.15)]))
# 14. fin
shots.append(dict(id='outro', lines=[18], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('commentaire'), 'point_fwd', 'open'), (say('testerais'), 'heart', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='kicker', s='QUEL PRODUIT TU TESTERAIS ?', at=say('commentaire'), y=330, size=44), dict(k='note', s='Contenu éducatif · aucun gain garanti\nCe n\'est pas un conseil juridique ou fiscal', at=say('Rien'), y=430, size=30)]))
json.dump(dict(id='v24', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
