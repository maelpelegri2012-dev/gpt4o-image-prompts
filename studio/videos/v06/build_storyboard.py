#!/usr/bin/env python3
"""Storyboard v06 : dropshipping, les 5 erreurs de débutant + checklist (mardi 01/12/2026). Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.6, 5.9], [0, 1.57, 0]), C([0, 1.58, 5.5], [0, 1.57, 0]))
TALL = cam(C([0, 1.62, 6.15], [0, 1.6, 0]), C([0, 1.6, 5.9], [0, 1.6, 0]))
PT = dict(show=True, s=.9)
WIDE2 = cam(C([.15, 1.62, 6.15], [0, 1.6, 0]), C([-.1, 1.6, 5.9], [0, 1.6, 0]))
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
def err_title(n, s, word):
    return [dict(k='kicker', s=f'ERREUR {n}/5', at=.15, y=250), dict(k='title', s=s, at=say(word), y=520, size=84, out=dict(end=.15))]
shots = []
# 1. accroche
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('erreurs'), 'count1', 'open'), (say('checklist'), 'explain', 'open'), (say('boutique'), 'open', 'wide')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='laptop', at=say('Dropshipping'), pos=[-.4, 2.4, 0], s=.52, rot=[.15, .45, 0], float=.02, args=[dict(title='MA BOUTIQUE', price='25 €')]),
          dict(type='parcel', at=say('cher'), pos=[.55, 2.45, 0], s=.5, spin=.5, rot=[.3, 0, 0], float=.02)],
  text=[dict(k='kicker', s='DROPSHIPPING · DÉBUTANTS', at=.3, y=250), dict(k='title', s='LES *5 ERREURS*\nQUI COÛTENT CHER', at=say('cinq'), y=760, size=92, out=dict(say='checklist', off=-.1)),
        dict(k='title', s='+ LA *CHECKLIST*\nAVANT DE LANCER', at=say('checklist'), y=760, size=92)]))
# 2. le chiffre DGCCRF
shots.append(dict(id='stat', lines=[1, 2], theme='dark', cut='wipe', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('contrôlé'), 'open', 'explain'), (say('moitié'), 'explain', 'wide'), (say('Voici'), 'point_up', 'open'))),
  blocks=[card([0, 2.33, .1], [tag('CONTRÔLES DGCCRF · 2023'), dict(t='big', s='251', num=251, size=120, at=say('251'), cap='sites de dropshipping contrôlés'), dict(t='div'),
           dict(t='big', s='141', num=141, size=120, at=say('moitié'), cap='avec des manquements', color='#FF6A13'), dict(t='src', s='Source : DGCCRF, enquête dropshipping', at=say('moitié'))], at=.1, w=1.15, s=.85),
          dict(type='magnifier', at=say('contrôlé'), pos=[.66, 2.66, .45], s=.4, rot=[0, -.4, .3], spin=0, float=.02)]))
# 3. erreur 1 : produit jamais vu
shots.append(dict(id='e1', lines=[3], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('produit'), 'open', {'point': 'e1box', 'off': [0, .1, .2]}), (say('jamais'), 'wide', 'wide')), expr=[dict(at=0, smile=.5, brow=-.05, tilt=.3)]),
  blocks=[dict(type='parcel', id='e1box', at=say('vendre'), pos=[-.32, 1.08, .2], s=.5, spin=.4, rot=[.3, 0, 0], float=.03),
          dict(type='tag', text='?', at=say('jamais'), pos=[-.36, 1.56, .3], s=.46, rot=[0, .3, .1], float=.03, color='#FF6A13', w=.6)],
  text=err_title(1, 'VENDRE UN PRODUIT\n*JAMAIS VU*', 'vendre')))
shots.append(dict(id='e1sample', lines=[4], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('échantillon'), 'open', 'explain'), (say('qualité'), 'explain', 'open'), (say('délai', off=1.3), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('LA SOLUTION'), item('Commande un *échantillon* chez toi', say('échantillon')), item('Vérifie la *qualité*', say('qualité')), item('Le *délai réel*', say('délai')), item('Et l\'*emballage*', say('délai', off=1.3))], at=.1, w=1.15),
          dict(type='parcel', at=say('échantillon'), pos=[.66, 2.6, .45], s=.42, rot=[.35, -.5, 0], spin=0, float=.02)]))
shots.append(dict(id='e1sup', lines=[5], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('AliExpress'), 'open', 'explain'), (say('CJ'), 'explain', 'open'), (say('BigBuy'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('COMPARE AU MOINS 3 FOURNISSEURS'), dict(t='kv', k='AliExpress', v='monde', at=say('AliExpress'), size=50), dict(t='kv', k='CJ Dropshipping', v='monde', at=say('CJ'), size=50), dict(t='kv', k='BigBuy', v='Europe', at=say('BigBuy'), size=50),
           dict(t='div'), dict(t='p', s='Compare *prix*, *délais* et *retours*.', at=say('Europe'), size=40), dict(t='src', s='Exemples · non affilié')], at=.1, w=1.15)]))
# 4. erreur 2 : produit dangereux
shots.append(dict(id='e2', lines=[6], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('dangereux'), {'point': 'e2s', 'off': [0, .1, .2]}, 'open'), (say('conforme'), 'wide', 'wide')), expr=[dict(at=0, smile=.3, brow=-.1, tilt=.4)]),
  blocks=[dict(type='shield', id='e2s', at=say('dangereux'), pos=[.32, 1.45, .2], s=.5, spin=.3, float=.03)],
  text=err_title(2, 'UN PRODUIT\n*DANGEREUX*', 'produit')))
shots.append(dict(id='e2toys', lines=[7], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('70'), 'open', 'explain'), (say('9'), 'explain', 'wide'))),
  blocks=[card([0, 2.33, .1], [tag('JOUETS VENDUS EN LIGNE'), dict(t='big', s='70', num=70, size=96, at=say('70'), cap='jouets testés'), dict(t='div'),
           dict(t='big', s='9 sur 10', size=104, at=say('9'), cap='non conformes', color='#FF6A13'), dict(t='src', s='Source : DGCCRF, enquête 2025')], at=.1, w=1.15, s=.85),
          dict(type='lego', at=say('jouets'), pos=[.6, 1.5, .5], s=.3, rot=[.2, -.5, 0], spin=.4, float=.02)]))
shots.append(dict(id='e2fix', lines=[8], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('jouets'), 'open', 'explain'), (say('Sinon'), 'explain', 'open'), (say('RappelConso'), 'open', 'wide'))),
  blocks=[card([0, 2.33, .1], [tag('AU DÉBUT, ÉVITE'), item('Jouets', say('jouets'), 'cross'), item('Chargeurs', say('chargeurs'), 'cross'), item('Cosmétiques', say('cosmétiques'), 'cross'), dict(t='div', at=say('Sinon')),
           item('Demande les *certificats CE*', say('certificats'), 'check'), item('Vérifie *RappelConso*', say('RappelConso'), 'check')], at=.1, w=1.15, s=.85)]))
# 5. erreur 3 : délai caché
shots.append(dict(id='e3', lines=[9], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('cacher'), 'open', 'chin'), (say('livraison'), 'wide', 'wide')), expr=[dict(at=0, smile=.4, brow=-.05, tilt=.3)]),
  blocks=[dict(type='parcel', at=say('délai'), pos=[-.32, 1.08, .2], s=.5, spin=.4, rot=[.3, 0, 0], float=.03),
          dict(type='tag', text='30 j ?', at=say('livraison'), pos=[-.36, 1.56, .3], s=.46, rot=[0, .3, .1], float=.03, color='#FF6A13', w=.84)],
  text=err_title(3, 'CACHER\nLE *VRAI DÉLAI*', 'cacher')))
shots.append(dict(id='e3fix', lines=[10], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('réel'), 'open', 'explain'), (say('loi'), 'explain', 'open'), (say('maximum'), 'open', 'wide'))),
  blocks=[card([0, 2.3, .1], [tag('SUR TA BOUTIQUE'), item('Affiche le *délai réel*', say('réel')), dict(t='div', at=say('Sans')), dict(t='p', s='Sans date annoncée :', at=say('Sans'), size=42, muted=True),
           dict(t='big', s='30 jours', size=110, at=say('trente'), cap='maximum, selon la loi', color='#FF6A13'), dict(t='src', s='Code de la consommation, art. L216-1')], at=.1, w=1.15)]))
# 6. erreur 4 : la marge
shots.append(dict(id='e4', lines=[11], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('oublier'), 'chin', 'open'), (say('marge'), 'wide', 'wide'))),
  blocks=[dict(type='coins', args=[6], at=say('frais'), pos=[.32, 1.2, .2], s=.6, spin=.3, float=.03)],
  text=err_title(4, 'OUBLIER\nDES *FRAIS*', 'oublier')))
shots.append(dict(id='e4calc', lines=[12, 13], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Fournisseur'), 'open', 'explain'), (say('Douane'), 'explain', 'open'), (say('Publicité'), 'open', 'explain'), (say('reste'), 'explain', 'open'), (say('retour'), 'wide', 'wide')),
            expr=[dict(at=0, smile=.6), dict(at=say('retour'), smile=.2, brow=-.1, tilt=.5)]),
  blocks=[card([0, 2.33, .1], [tag('EXEMPLE (FICTIF)'), dict(t='bar', k='Vente', v='25 €', n=25, max=25, at=say('vendu'), color='#F4F1EA'), dict(t='bar', k='Fournisseur', v='−9 €', n=9, max=25, at=say('Fournisseur'), color='#8E8E98'),
           dict(t='bar', k='Douane + frais', v='−5 €', n=5, max=25, at=say('Douane'), color='#8E8E98'), dict(t='bar', k='Paiement', v='−1 €', n=1, max=25, at=say('Paiement'), color='#8E8E98'),
           dict(t='bar', k='Publicité', v='−8 €', n=8, max=25, at=say('Publicité'), color='#8E8E98'), dict(t='bar', k='Il reste', v='2 €', n=2, max=25, at=say('reste')), dict(t='src', s='Avant TVA et cotisations · pas une promesse', at=say('TVA'))], at=.1, w=1.2, s=.85),
          dict(type='tag', text='2 €', at=say('reste'), pos=[.4, 1.25, .5], s=.55, rot=[0, -.3, .1], float=.03, color='#FF6A13', w=.84)],
  sfx=[dict(at=say('retour'), k='thud', v=.8)]))
# 7. erreur 5 : tricher
shots.append(dict(id='e5', lines=[14], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('tricher'), 'wide', 'wide'), (say('avis'), 'open', 'explain'), (say('stock'), 'explain', 'open')), expr=[dict(at=0, smile=.3, brow=-.15, tilt=.4)]),
  blocks=[card([0, 2.3, .1], [tag('ERREUR 5/5', fill='#0B0B0E', fg='#F4F1EA'), dict(t='h1', s='*Tricher* pour vendre', at=say('tricher'), size=70), item('Faux avis', say('avis'), 'cross'), item('Fausses promos', say('promos'), 'cross'), item('Faux « stock limité »', say('stock'), 'cross')], at=.1, w=1.15, theme='orange')]))
shots.append(dict(id='e5law', lines=[15, 16], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('trompeuse'), 'open', 'explain'), (say('prison'), 'wide', 'wide'), (say('barré'), 'explain', 'open'), (say('trente'), 'open', 'explain'))),
  blocks=[card([0, 2.33, .1], [tag('LA LOI'), dict(t='p', s='Faux avis = pratique commerciale *trompeuse*', at=say('trompeuse'), size=42), dict(t='big', s='2 ans', size=90, at=say('deux'), cap='de prison (maximum)'), dict(t='big', s='300 000 €', size=90, at=say('300'), cap='d\'amende (maximum)', color='#FF6A13'), dict(t='src', s='Source : DGCCRF')], at=.1, w=1.15, s=.85, out=dict(line=16, off=-.05)),
          card([0, 2.33, .1], [tag('PRIX BARRÉ'), dict(t='h2', s='Il part du prix *le plus bas*', at=say('bas'), size=58), dict(t='big', s='30 jours', size=110, at=say('trente'), cap='précédant la réduction', color='#FF6A13'), dict(t='src', s='Code de la consommation, art. L112-1-1')], at=dict(line=16, off=-.05), w=1.15, s=.85),
          dict(type='shield', at=say('prison'), pos=[.66, 2.62, .45], s=.34, spin=0, rot=[0, -.4, 0], float=.02, out=dict(line=16, off=-.05))],
  sfx=[dict(at=say('prison'), k='thud', v=.8)]))
# 8. checklist
shots.append(dict(id='check', lines=[17, 18], theme='dark', cut='wipe', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('échantillon'), 'count1', 'explain'), (say('conforme'), 'explain', 'open'), (say('Mentions'), 'open', 'explain'), (say('quatorze'), 'explain', 'open'), (say('marge'), 'open', 'wide')),
            expr=[dict(at=0, smile=.8, brow=.2)]),
  blocks=[card([0, 2.33, .1], [tag('LA CHECKLIST AVANT DE LANCER'), item('Échantillon reçu + facture', say('échantillon')), item('Produit conforme (CE)', say('conforme')), item('Délai réel affiché', say('affiché')),
           item('Mentions légales + CGV', say('Mentions')), item('Rétractation 14 jours', say('quatorze')), item('Marge avec *tous* les frais', say('marge'))], at=.1, w=1.2, s=.85)],
  sfx=[dict(at=say('frais'), k='ding', v=.7)]))
# 9. statut
shots.append(dict(id='status', lines=[19], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('statut'), 'open', 'explain'), (say('micro-entrepreneur'), 'explain', 'open')), expr=[dict(at=0, smile=.7)]),
  blocks=[card([0, 2.3, .1], [tag('SI TU VENDS RÉGULIÈREMENT'), item('Il te faut un *statut*', say('statut')), item('Exemple : *micro-entrepreneur*', say('micro-entrepreneur')), dict(t='src', s='Vérifie sur urssaf.fr et service-public.fr', at=say('micro-entrepreneur'))], at=.1, w=1.15)]))
# 10. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.7], [0, 1.4, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Quelle'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  text=[dict(k='note', s='Contenu éducatif · aucun gain garanti\nCe n\'est pas un conseil juridique ou fiscal', at=.2, y=430, size=30), dict(k='kicker', s='QUELLE ERREUR AS-TU DÉJÀ FAITE ?', at=say('Quelle'), y=330, size=42)]))
json.dump(dict(id='v06', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
