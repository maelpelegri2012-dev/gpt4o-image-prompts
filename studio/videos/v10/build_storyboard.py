#!/usr/bin/env python3
"""Storyboard v10 : les fournisseurs en dropshipping (AliExpress, Europe, impression à la demande) — samedi 05/12/2026. Génère storyboard.json."""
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
def fam_title(n, s, word, size=92):
    return [dict(k='kicker', s=f'FAMILLE {n}/3', at=.15, y=250), dict(k='title', s=s, at=say(word), y=470, size=size, out=dict(end=.15))]
shots = []
# 1. accroche : les 3 familles en objets
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('fournisseurs'), 'count1', 'open'), (say('AliExpress'), 'open', 'explain'), (say('lEurope'), 'explain', 'open'), (say('limpression'), 'wide', 'wide'), (say('Voici'), 'explain', 'open')), expr=[dict(at=0, smile=.75, brow=.1)]),
  blocks=[dict(type='parcel', at=say('AliExpress', 0, -.1), pos=[-.55, 2.28, 0], s=.62, rot=[.25, .5, 0], float=.02, spin=.25),
          dict(type='tag', text='EUROPE', w=.9, at=say('lEurope', 0, -.1), pos=[0, 2.55, -.1], s=.62, rot=[0, 0, .06], float=.03),
          dict(type='tshirt', at=say('limpression', 0, -.1), pos=[.56, 2.42, 0], s=.62, rot=[0, -.3, .05], float=.025)],
  text=[dict(k='kicker', s='DROPSHIPPING', at=.3, y=250), dict(k='title', s="OÙ TROUVER\nTES *FOURNISSEURS*", at=say('fournisseurs'), y=885, size=92)]))
# 2. la règle : schéma de flux
shots.append(dict(id='rule', lines=[1, 2], theme='dark', cut='wipe', cam=cam(C([0, 1.6, 5.9], [0, 1.58, 0]), C([0, 1.55, 5.2], [0, 1.58, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('fournisseur'), 'open', 'explain'), (say('toi'), 'open', 'explain'), (say('responsable'), 'explain', 'open'), (say('Colis'), 'open', 'explain'), (say('gérer'), 'wide', 'wide'), (say('pas'), 'explain', 'open'))),
  blocks=[dict(type='flow', at=.1, out=dict(line=2, off=-.1), pos=[0, 2.12, .1], s=.74, lu=520, nodes=[dict(label='Client', icon='user', x=0, y=.42, lab='right', at=say('règle')), dict(label='Toi (vendeur)', icon='shop', x=-.52, y=-.25, at=say('toi')), dict(label='Fournisseur', icon='box', x=.52, y=-.25, at=say('fournisseur'))],
          links=[dict(a=1, b=2, label='commande', bend=.1, inside=True, at=say('toi', 0, .2)), dict(a=2, b=0, label='expédie', bend=.1, color='#F4F1EA', at=say('expédie')), dict(a=1, b=0, label='responsable', bend=.1, at=say('responsable'))]),
          card([0, 2.32, .1], [tag('TOI = LE RESPONSABLE'), item('Colis en *retard*', say('retard'), 'warn'), item('Colis *cassé*', say('cassé'), 'warn'), item('C\'est *toi* qui gères avec le client', say('gérer'), 'dot'),
           src('DGCCRF · fiche « Dropshipping : comment respecter la réglementation ? »', say('fournisseur', 1))], at=dict(line=2, off=-.1), w=1.15)],
  text=[dict(k='kicker', s='LA RÈGLE · DGCCRF', at=.2, y=250, out=say('fournisseur', 0, -.2))],
  sfx=[dict(at=say('gérer'), k='thud', v=.5)]))
# 3. famille 1 : plateformes chinoises
shots.append(dict(id='f1', lines=[3], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('plateformes'), 'open', {'point': 'pc', 'off': [0, .1, .2]}), (say('AliExpress'), 'explain', 'open'))),
  blocks=[dict(type='parcel', id='pc', at=say('Famille', 0, -.1), pos=[-.27, 1.0, .2], s=.72, rot=[.15, .55, 0], float=.02),
          dict(type='tag', text='HORS UE', w=.9, at=say('chinoises'), pos=[-.25, 1.38, .3], s=.42, rot=[0, .3, .05], float=.03)],
  text=fam_title(1, "PLATEFORMES\n*CHINOISES*", 'plateformes') + [dict(k='note', s='EX. : ALIEXPRESS · CJ DROPSHIPPING', at=say('AliExpress', 0, -.2), y=640, size=34)]))
shots.append(dict(id='f1pm', lines=[4], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('choix'), 'open', 'explain'), (say('prix'), 'explain', 'open'), (say('moins'), 'chin', 'explain'), (say('délais'), 'open', 'wide'), (say('qualité'), 'explain', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('FAMILLE 1 · LE BILAN'), item('Énormément de *choix*', say('choix')), item('Des *prix* bas', say('prix')), dict(t='div', at=say('moins')),
           item('Délais *variables* (vérifie l\'estimation)', say('délais'), 'cross'), item('Qualité *inégale*', say('qualité'), 'cross')], at=.1, w=1.15)]))
# 4. la douane 2026
t_bar = wt(6, 'tshirt')
shots.append(dict(id='douane', lines=[5, 6], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('2026'), 'count1', 'explain'), (say('trois'), 'open', 'explain'), (say('deux'), 'explain', 'open'), (say('catégorie'), 'chin', 'open'), (say('Exemple'), 'explain', 'explain'), (say('cinq'), 'wide', 'wide'), (say('marge'), 'open', 'explain'))),
  blocks=[card([0, 2.38, .1], [tag('PETITS COLIS HORS UE · 2026'), dict(t='kv', k='Droit (depuis le 01/07)', v='3 €', at=say('trois'), size=46), dict(t='kv', k='Frais (depuis le 01/11)', v='+ 2 €', at=say('deux'), size=46),
           dict(t='p', s='par *catégorie d\'article*', at=say('catégorie'), size=42), src('douane.gouv.fr · « Petits colis : ce qui change »', say('catégorie'))], at=say('depuis', 0, -.3), w=1.18, s=.95, out=dict(line=6, off=-.05)),
          dict(type='bars', at=dict(line=6, off=-.05), pos=[.08, 2.0, .1], s=.62, max=25, h=1.05, bw=.3, items=[dict(label='T-SHIRT', v=20, val='20 €', color='#F4F1EA', at=say('tshirt')), dict(label='DROIT', v=3, base=20, val='+3 €', at=say('cinq')), dict(label='FRAIS', v=2, base=23, val='+2 €', at=say('cinq', 0, .4))]),
          dict(type='tshirt', at=say('tshirt', 0, -.2), pos=[-.6, 1.05, .45], s=.42, rot=[0, .35, 0], float=.02)],
  text=[dict(k='kicker', s='EXEMPLE OFFICIEL DE LA DOUANE', at=dict(line=6), y=250, size=40), dict(k='note', s='= 5 € EN PLUS · À METTRE DANS TA MARGE', at=say('marge', 0, -.3), y=360, size=34)],
  sfx=[dict(at=say('cinq'), k='ding', v=.5)]))
# 5. famille 2 : stock en Europe (carte)
shots.append(dict(id='f2', lines=[7], theme='dark', cut='flash', cam=cam(C([0, 3, 5.3], [0, .25, .3], 34), C([0, 2.7, 4.6], [0, .25, .3], 34)),
  pres=dict(show=False),
  blocks=[dict(type='pins', at=.05, pos=[0, 0, .5], s=1.05, r=.9, lu=1000, items=[dict(label='Stock en Europe', x=0, z=-.45, at=say('stock')), dict(label='BigBuy · Espagne', x=-.42, z=.35, at=say('BigBuy')), dict(label='CJ · entrepôts UE', x=.4, z=.15, at=say('entrepôts'))])],
  text=[dict(k='kicker', s='FAMILLE 2/3 · STOCK EN EUROPE', at=.15, y=250, size=42)]))
shots.append(dict(id='f2pm', lines=[8], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('livraison'), 'open', 'explain'), (say('moins'), 'chin', 'explain'), (say('chers'), 'explain', 'open'), (say('abonnement'), 'wide', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('FAMILLE 2 · LE BILAN'), item('Livraison plus *rapide*', say('livraison')), item('Pas de colis hors UE à dédouaner', say('rapide')), dict(t='div', at=say('moins')),
           item('Produits plus *chers*', say('chers'), 'cross'), item('Souvent un *abonnement* (vérifie le tarif)', say('abonnement'), 'cross')], at=.1, w=1.15)]))
# 6. famille 3 : impression à la demande
shots.append(dict(id='f3', lines=[9], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('limpression'), {'point': 'ts', 'off': [0, .1, .2]}, 'open'), (say('Printful'), 'open', 'explain'))),
  blocks=[dict(type='tshirt', id='ts', at=say('Famille', 0, -.1), pos=[.27, 1.3, .2], s=.78, rot=[0, -.3, 0], float=.02)],
  text=fam_title(3, "IMPRESSION\nÀ LA *DEMANDE*", 'limpression', 88) + [dict(k='note', s='EX. : PRINTFUL · PRINTIFY · GELATO', at=say('Printful', 0, -.2), y=640, size=34)]))
shots.append(dict(id='pod', lines=[10], theme='dark', cut='hard', cam=cam(C([0, 1.6, 5.9], [0, 1.58, 0]), C([0, 1.55, 5.3], [0, 1.58, 0])),
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('design'), 'open', 'explain'), (say('impriment'), 'explain', 'open'), (say('tshirts'), 'open', 'explain'), (say('mugs'), 'explain', 'open'), (say('Zéro'), 'wide', 'wide'))),
  blocks=[dict(type='flow', at=.1, pos=[0, 2.3, .1], s=.74, lu=520, nodes=[dict(label='Ton design', icon='laptop', x=-.62, y=0, lab='down', at=say('crées')), dict(label='Imprimeur', icon='box', x=0, y=0, lab='down', at=say('impriment')), dict(label='Client', icon='user', x=.62, y=0, lab='down', at=say('commande'))],
          links=[dict(a=0, b=1, label='envoi', bend=.35, at=say('impriment', 0, .1)), dict(a=1, b=2, label='colis', bend=.35, at=say('commande', 0, .1))]),
          dict(type='tshirt', at=say('tshirts'), pos=[-.5, 1.12, .45], s=.38, rot=[0, .4, 0], float=.025), dict(type='mug', at=say('mugs'), pos=[.48, .95, .45], s=1.0, rot=[0, -.5, 0], float=.025)],
  text=[dict(k='note', s='ZÉRO STOCK', at=say('Zéro'), y=250, size=40)]))
shots.append(dict(id='pf', lines=[11], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('fabrication'), 'open', 'explain'), (say('deux'), 'count1', 'explain'), (say('livraison'), 'explain', 'open'))),
  blocks=[card([0, 2.38, .1], [tag('PRINTFUL · CENTRE D\'AIDE'), dict(t='big', s='2 à 5 j', size=130, cap='ouvrés de fabrication, en moyenne', at=say('deux')),
           dict(t='p', s='*+ le temps de livraison*', at=say('livraison'), size=44), src('help.printful.com · consulté le 05/12/2026', say('livraison'))], at=.1, w=1.18, s=.95)],
  sfx=[dict(at=say('deux'), k='ding', v=.5)]))
shots.append(dict(id='ip', lines=[12], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('logo'), 'open', 'explain'), (say('personnage'), 'explain', 'open'), (say('marque'), 'wide', 'wide'), (say('contrefaçon'), 'chin', 'explain')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('INTERDIT SUR TES DESIGNS'), item('Le *logo* d\'une marque', say('logo'), 'cross'), item('Un *personnage* connu', say('personnage'), 'cross'), item('Une *marque* qui n\'est pas à toi', say('marque'), 'cross'),
           dict(t='p', s='= de la *contrefaçon*', at=say('contrefaçon'), size=46)], at=.1, w=1.15, theme='dark')],
  sfx=[dict(at=say('contrefaçon'), k='thud', v=.7)]))
# 7. comparer + commande test
shots.append(dict(id='crit', lines=[13], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('quatre'), 'count1', 'explain'), (say('délai'), 'open', 'explain'), (say('qualité'), 'explain', 'open'), (say('prix'), 'open', 'explain'), (say('retours'), 'explain', 'wide')), expr=[dict(at=0, smile=.8, brow=.2)]),
  blocks=[card([0, 2.32, .1], [tag('COMPARER · 4 CRITÈRES'), item('Le délai *réel*', say('délai'), 'num', 1), item('La *qualité*', say('qualité'), 'num', 2), item('Le prix *total livré*', say('prix'), 'num', 3), item('Les *retours*', say('retours'), 'num', 4)], at=say('quatre', 0, -.2), w=1.15),
          dict(type='magnifier', at=say('comparer'), pos=[.55, 1.2, .45], s=.45, rot=[0, -.3, .3], float=.03)]))
shots.append(dict(id='test', lines=[14], theme='dark', cut='hard', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('commande'), {'point': 'pt', 'off': [0, .1, .2]}, 'open'), (say('Note'), 'count1', 'explain'), (say('ouvre'), 'open', 'explain'), (say('photos'), 'explain', 'open'))),
  blocks=[dict(type='parcel', id='pt', at=say('Puis', 0, -.1), pos=[.27, .98, .2], s=.7, rot=[.15, -.55, 0], float=.02),
          dict(type='magnifier', at=say('ouvre'), pos=[.3, 1.32, .45], s=.32, rot=[0, -.3, .3], float=.03)],
  text=[dict(k='kicker', s='ÉTAPE CLÉ', at=.15, y=250), dict(k='title', s="LA COMMANDE\n*TEST*", at=say('commande'), y=470, size=92, out=dict(end=.15)),
        dict(k='note', s='DÉLAI NOTÉ · COLIS OUVERT · TES PHOTOS', at=say('Note', 0, -.1), y=640, size=34)],
  sfx=[dict(at=say('ouvre'), k='pop', v=.5)]))
shots.append(dict(id='ret', lines=[15], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('écrit'), 'open', 'explain'), (say('retours'), 'explain', 'open'), (say('jours'), 'count1', 'explain'))),
  blocks=[card([0, 2.38, .1], [tag('À DEMANDER PAR ÉCRIT'), item('Qui gère les *retours* ?', say('gère'), 'num', 1), item('En combien de *jours* ?', say('combien'), 'num', 2),
           dict(t='p', s='Ton client a *14 jours* pour se rétracter', at=say('jours', 0, -.2), size=40), src('service-public.fr · droit de rétractation', say('jours', 0, -.2))], at=.1, w=1.18, s=.95)]))
# 8. la loi
shots.append(dict(id='law', lines=[16], theme='dark', cut='wipe', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('loi'), 'open', 'explain'), (say('délai'), 'explain', 'open'), (say('trente'), 'count1', 'explain'))),
  blocks=[card([0, 2.32, .1], [tag('LA LOI · DÉLAI DE LIVRAISON'), dict(t='p', s='Affiche ton *vrai délai*', at=say('vrai'), size=48), dict(t='big', s='30 jours', size=120, cap='maximum sans date annoncée', at=say('trente')),
           src('Code de la consommation, art. L216-1', say('maximum'))], at=.1, w=1.15)],
  sfx=[dict(at=say('trente'), k='ding', v=.5)]))
shots.append(dict(id='gpsr', lines=[17], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('décembre'), 'count1', 'explain'), (say('fabricant'), 'open', 'explain'), (say('hors'), 'explain', 'open'), (say('responsable'), 'open', 'wide'))),
  blocks=[card([0, 2.38, .1], [tag('FICHE PRODUIT · DEPUIS LE 13/12/2024'), item('Le *fabricant* : nom + adresses', say('fabricant')), item('Hors UE : une *personne responsable* dans l\'UE', say('responsable')),
           item('Photo, type, *identifiant* du produit', say('lUnion')), item('Les *avertissements* de sécurité', say('lUnion', 0, .4)), src('Règlement (UE) 2023/988 « GPSR », art. 19', say('lUnion', 0, .4))], at=say('décembre', 0, -.3), w=1.18, s=.95)]))
shots.append(dict(id='ce', lines=[18], theme='dark', cut='hard', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('Jouets'), 'open', 'explain'), (say('certificats'), 'open', {'point': 'sh', 'off': [0, .1, .2]}), (say('RappelConso'), 'explain', 'open'))),
  blocks=[dict(type='shield', id='sh', at=say('Jouets', 0, -.1), pos=[-.33, 1.3, .2], s=.5, rot=[0, .4, 0], float=.02)],
  text=[dict(k='kicker', s='JOUETS · ÉLECTRONIQUE', at=.15, y=250), dict(k='title', s="CERTIFICATS\n*CE*", at=say('certificats'), y=470, size=96, out=dict(end=.15)),
        dict(k='note', s='+ VÉRIFIE RAPPEL.CONSO.GOUV.FR', at=say('vérifie', 0, -.1), y=640, size=34)],
  sfx=[dict(at=say('certificats'), k='ding', v=.4)]))
shots.append(dict(id='grey', lines=[19], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('fuis'), 'chin', 'explain'), (say('sousdéclarer'), 'open', 'wide'), (say('bloqués'), 'wide', 'wide'), (say('illégal'), 'explain', 'open')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag('SIGNAL D\'ALERTE'), item('« On *sous-déclare* la valeur du colis »', say('proposent'), 'cross'), item('Colis *bloqués* en douane', say('bloqués'), 'warn'), item('Et c\'est *illégal*', say('illégal'), 'warn'),
           src('Mise en garde publiée aussi par CJ (02/07/2026)', say('illégal'))], at=.1, w=1.15, theme='dark')],
  sfx=[dict(at=say('bloqués'), k='thud', v=.7)]))
# 9. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.8], [0, 1.4, 0])),
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('conseil'), 'open', 'explain'), (say('Toi'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  blocks=[dict(type='parcel', at=.05, pos=[-.4, .9, -.2], s=.45, rot=[.15, .5, 0], float=.02), dict(type='tshirt', at=.25, pos=[-.25, 1.62, .1], s=.45, rot=[0, .35, 0], float=.025), dict(type='mug', at=.45, pos=[-.3, .98, .4], s=.9, rot=[0, -.4, 0], float=.02)],
  text=[dict(k='kicker', s='CHINE · EUROPE · IMPRESSION À LA DEMANDE', at=.2, y=250, size=32),
        dict(k='note', s='Contenu éducatif · pas un conseil juridique · non affilié', at=say('conseil'), y=360, size=30), dict(k='kicker', s='QUELLE FAMILLE TU CHOISIS ?', at=say('Toi'), y=520, size=42)]))
json.dump(dict(id='v10', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
