#!/usr/bin/env python3
"""Storyboard v12 : les marques de vêtements qui se revendent le mieux sur Vinted (et comment repérer les vraies) — lundi 07/12/2026. Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.6, 5.9], [0, 1.57, 0]), C([0, 1.58, 5.5], [0, 1.57, 0]))
WIDE2 = cam(C([-.12, 1.6, 5.9], [0, 1.57, 0]), C([.1, 1.58, 5.5], [0, 1.57, 0]))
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
def ptag(text, at, pos, s=.5, rot=(0, 0, 0), color='#F4F1EA', **k):
    d = dict(type='tag', text=text, at=at, pos=pos, s=s, rot=list(rot), float=.03, color=color); d.update(k); return d
WHITE = '#F4F1EA'; OR = '#FF6A13'; GREY = '#8d8a92'
shots = []
# 1. accroche : trois vêtements de marque (génériques) autour de Claudia
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('marques'), 'explain', 'open'), (say('Vinted'), 'open', 'explain'), (say('top'), 'count1', 'open'), (say('prix'), 'open', 'explain'), (say('faux'), 'chin', 'wide')), expr=[dict(at=0, smile=.85, brow=.25)]),
  blocks=[dict(type='jeans', at=say('marques'), pos=[-.55, 2.5, 0], s=.62, rot=[0, .35, .06], float=.03),
          dict(type='sweater', at=say('vêtements'), pos=[.02, 2.66, -.1], s=.62, rot=[0, 0, 0], float=.03),
          dict(type='puffer', at=say('revendent'), pos=[.56, 2.48, 0], s=.62, spin=.25, float=.03),
          dict(type='magnifier', at=say('repérer'), pos=[.58, 1.2, .5], s=.5, rot=[0, -.3, .3], float=.03)],
  text=[dict(k='kicker', s='VINTED · TOP MARQUES', at=.3, y=250), dict(k='title', s="LES MARQUES\nQUI *SE REVENDENT*", at=say('top'), y=905, size=92)]))
# 2. d'où viennent les chiffres
shots.append(dict(id='sources', lines=[1], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('outils'), 'open', 'explain'), (say('ventes'), 'explain', 'open'), (say('relevés'), 'count1', 'explain'), (say('matin'), 'open', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('MES CHIFFRES'), item('*Ventes* suivies par un outil · fin août → fin oct. 2026', say('outils'), 'num', 1),
           item('*Favoris* : 152 504 annonces · 29/11 → 06/12', say('ventes'), 'num', 2), item('*Mes relevés* : annonces « très bon état » · 07/12', say('relevés'), 'num', 3),
           src('Outils tiers (pas un classement officiel Vinted) · sources en légende', say('matin'))], at=.1, w=1.18)]))
# 3. n°1 Levi's
shots.append(dict(id='levis', lines=[2, 3], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('Levis'), 'open', {'point': 'jn', 'off': [0, .1, .2]}), (say('dix'), 'count1', 'open'), (say('jean'), {'point': 'jn', 'off': [0, .1, .2]}, 'open'), (say('vingt'), 'open', 'wide')), expr=[dict(at=0, smile=.75, brow=.15)]),
  blocks=[dict(type='jeans', id='jn', at=say('Levis', 0, -.2), pos=[-.32, 1.28, .2], s=.82, rot=[0, .3, 0], float=.03),
          ptag('≈ 20 €', say('vingt'), [-.3, .82, .5], s=.42, rot=(0, .15, .05), color=OR)],
  text=[dict(k='kicker', s='N° 1 DES VENTES', at=.15, y=250), dict(k='title', s="*LEVI'S*", at=say('Levis'), y=430, size=120),
        dict(k='note', s='≈ 1 VENTE SUR 10 (ÉTUDE SUR 2 MOIS)', at=say('dix'), y=580, size=34),
        dict(k='note', s='Jean 501 · très bon état · prix du milieu affiché', at=say('vingt'), y=660, size=28)],
  sfx=[dict(at=say('dix'), k='ding', v=.5)]))
# 4. n°2 Ralph Lauren
shots.append(dict(id='ralph', lines=[4], theme='dark', cut='hard', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('Ralph'), {'point': 'sw', 'off': [0, .1, .2]}, 'open'), (say('pull'), 'open', 'explain'), (say('vingt-sept'), 'open', 'wide')), expr=[dict(at=0, smile=.75)]),
  blocks=[dict(type='sweater', id='sw', at=say('Ralph', 0, -.2), pos=[.32, 1.3, .2], s=.8, rot=[0, -.3, 0], float=.03),
          ptag('≈ 27 €', say('vingt-sept'), [.3, .84, .5], s=.42, rot=(0, -.15, -.05), color=OR)],
  text=[dict(k='kicker', s='N° 2', at=.15, y=250), dict(k='title', s="*RALPH\nLAUREN*", at=say('Ralph'), y=470, size=110),
        dict(k='note', s='Pull · très bon état · prix du milieu affiché', at=say('vingt-sept'), y=690, size=28)],
  sfx=[dict(at=say('vingt-sept'), k='ding', v=.5)]))
# 5. Tommy, Nike, Adidas : barres de prix
shots.append(dict(id='others', lines=[5, 6], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Tommy'), 'count1', 'explain'), (say('Nike'), 'open', 'explain'), (say('bas'), 'explain', 'wide'), (say('seize'), 'open', 'explain'), (say('douze'), 'explain', 'open'))),
  blocks=[dict(type='bars', at=.1, pos=[0, 1.8, .1], s=1, h=.5, bw=.2, gap=.22, max=27, anim='none', items=[
            dict(label="LEVI'S", v=20.5, val='20,50 €', color=WHITE, at=.15), dict(label='RALPH L.', v=27, val='27 €', color=WHITE, at=.35),
            dict(label='TOMMY', v=16.5, val='16,50 €', color=OR, at=say('seize')), dict(label='NIKE', v=12, val='12 €', color=OR, at=say('douze'))])],
  text=[dict(k='kicker', s='ENSUITE : TOMMY · NIKE · ADIDAS', at=say('Tommy'), y=250, size=40), dict(k='note', s='Beaucoup de ventes, prix plus bas', at=say('bas'), out=say('seize', 0, -.1), y=335, size=32),
        dict(k='note', s='Jean · pull · sweat — prix du milieu affiché · 07/12', at=say('seize'), y=335, size=28)],
  sfx=[dict(at=say('seize'), k='tick', v=.5), dict(at=say('douze'), k='tick', v=.5)]))
# 6. l'outdoor en hiver
shots.append(dict(id='outdoor', lines=[7], theme='dark', cut='flash', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('hiver'), 'open', 'explain'), (say('Columbia'), 'count1', 'explain'), (say('North'), 'explain', 'open'), (say('Carhartt'), 'open', 'wide')), expr=[dict(at=0, smile=.8, brow=.2)]),
  blocks=[dict(type='word3d', text='OUTDOOR', at=say('loutdoor'), pos=[0, 2.62, 0], unit=.00078),
          dict(type='sweater', at=say('Columbia'), pos=[-.56, 2.08, .1], s=.5, rot=[0, .35, 0], float=.03),
          dict(type='puffer', at=say('North'), pos=[0, 2.06, .05], s=.5, spin=.3, float=.03),
          dict(type='jeans', at=say('Carhartt'), pos=[.56, 2.08, .1], s=.45, rot=[0, -.35, 0], float=.03)],
  text=[dict(k='kicker', s='EN HIVER', at=.15, y=250), dict(k='note', s='COLUMBIA · THE NORTH FACE · CARHARTT', at=say('Columbia'), y=760, size=34)]))
# 7. Columbia, la plus mise en favori
shots.append(dict(id='fav', lines=[8], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Columbia'), 'open', 'explain'), (say('favori'), 'heart', 'heart'), (say('cent'), 'explain', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('LES FAVORIS · 29/11 → 06/12'), dict(t='big', s='N° 1', size=120, cap='des favoris cette semaine', at=say('Columbia')), dict(t='h2', s='*Columbia*', size=56, at=say('favori')),
           item('*152 504* annonces suivies (Vinted France)', say('cent')), src('Outil tiers fluf.io · favoris par semaine et par annonce', say('suivies'))], at=.1, w=1.18)],
  sfx=[dict(at=say('favori'), k='ding', v=.6)]))
# 8. prix outdoor
shots.append(dict(id='outprice', lines=[9, 10], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('polaire'), 'open', 'explain'), (say('doudoune'), 'explain', 'open'), (say('cent'), 'wide', 'open'), (say('veste'), 'open', 'explain'), (say('soixante-cinq'), 'explain', 'wide'))),
  blocks=[dict(type='bars', at=.1, pos=[0, 1.8, .1], s=1, h=.52, bw=.24, gap=.3, max=105, anim='none', items=[
            dict(label='COLUMBIA', v=18.7, val='≈ 19 €', color=WHITE, at=say('dix-neuf')), dict(label='NORTH FACE', v=105, val='105 €', color=OR, at=say('cent')),
            dict(label='CARHARTT', v=65, val='65 €', color=WHITE, at=say('soixante-cinq'))])],
  text=[dict(k='kicker', s='ANNONCES OBSERVÉES · 07/12', at=.15, y=250, size=40), dict(k='note', s='Polaire · doudoune · veste — prix du milieu, très bon état', at=say('polaire'), y=335, size=28)],
  sfx=[dict(at=say('cent'), k='ding', v=.5)]))
# 9. prudence
shots.append(dict(id='caution', lines=[11], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('affichés'), 'open', 'explain'), (say('ventes'), 'explain', 'wide'), (say('chère'), 'chin', 'open'), (say('faux'), 'wide', 'wide')), expr=[dict(at=0, smile=.35, brow=-.1, tilt=.4)]),
  blocks=[card([0, 2.32, .1], [tag('ATTENTION'), item('Prix *affichés* ≠ prix vendus', say('affichés'), 'warn'), item('Marque chère = *plus de faux*', say('chère'), 'warn'),
           src('Vinted : contrefaçon interdite · help/307', say('faux'))], at=.1, w=1.15, theme='dark'),
          dict(type='magnifier', at=say('faux'), pos=[.66, 1.25, .5], s=.5, rot=[0, -.3, .3], float=.03)],
  sfx=[dict(at=say('faux'), k='thud', v=.7)]))
# 10. vérif 1 : le prix
shots.append(dict(id='c1', lines=[12], theme='dark', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('faux'), 'chin', 'open'), (say('prix'), 'count1', 'explain'), (say('moins'), 'open', 'explain'), (say('Méfiance'), 'wide', 'wide'))),
  blocks=[ptag('26 €', say('autres', 0, -.1), [-.56, 2.16, 0], s=.56, rot=(0, .25, .06)), ptag('29 €', say('autres', 0, .1), [0, 2.22, 0], s=.56),
          ptag('24 €', say('autres', 0, .3), [.56, 2.16, 0], s=.56, rot=(0, -.25, -.06)), ptag('6 €', say('moins'), [.6, 1.7, .3], s=.6, rot=(0, -.2, -.05), color=OR)],
  text=[dict(k='kicker', s='REPÉRER UN FAUX · 1/4', at=.15, y=250), dict(k='title', s='LE *PRIX*', at=say('prix'), y=420, size=104),
        dict(k='note', s='EXEMPLE FICTIF · TROP BAS = MÉFIANCE', at=say('Méfiance'), y=850, size=30)],
  sfx=[dict(at=say('Méfiance'), k='thud', v=.6)]))
# 11. vérif 2 : les étiquettes
shots.append(dict(id='c2', lines=[13], theme='dark', cut='hard', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('étiquettes'), 'open', {'point': 'lb', 'off': [0, .1, .2]}), (say('Marque'), 'count1', 'explain'), (say('nettes'), 'open', 'wide'))),
  blocks=[dict(type='clothlabel', id='lb', at=say('étiquettes', 0, -.2), pos=[-.32, 1.3, .2], s=.95, rot=[0, .28, 0], float=.02, args=[dict(brand='MARQUE', size='M')]),
          dict(type='magnifier', at=say('nettes'), pos=[-.12, 1.1, .5], s=.38, rot=[0, .2, .3], float=.03)],
  text=[dict(k='kicker', s='REPÉRER UN FAUX · 2/4', at=.15, y=250), dict(k='title', s='LES\n*ÉTIQUETTES*', at=say('étiquettes'), y=450, size=96),
        dict(k='note', s='MARQUE · TAILLE · ENTRETIEN', at=say('Marque'), y=640, size=32), dict(k='note', s='Nettes et cohérentes', at=say('nettes'), y=710, size=30)]))
# 12. vérif 3 : les coutures (vrai vs suspect)
shots.append(dict(id='c3', lines=[14], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('coutures'), 'open', 'explain'), (say('serrés'), {'point': 'ok', 'off': [0, .15, .2]}, 'explain'), (say('Fils'), 'explain', {'point': 'ko', 'off': [0, .15, .2]}), (say('méfiance'), 'wide', 'wide'))),
  blocks=[dict(type='clothlabel', id='ok', at=say('serrés', 0, -.2), pos=[-.44, 2.24, 0], s=.92, rot=[0, .2, 0], float=.02, args=[dict(brand='MARQUE', size='M')]),
          dict(type='clothlabel', id='ko', at=say('Fils', 0, -.1), pos=[.44, 2.24, 0], s=.92, rot=[0, -.2, 0], float=.02, args=[dict(brand='MARQUE', size='M', fake=True)])],
  text=[dict(k='kicker', s='REPÉRER UN FAUX · 3/4 · LES COUTURES', at=.15, y=250, size=38),
        dict(k='note', s='✓ NET, SERRÉ, RÉGULIER', at=say('serrés'), y=790, size=30), dict(k='note', s='✗ FLOU, DE TRAVERS', at=say('travers'), y=860, size=30)],
  sfx=[dict(at=say('travers'), k='thud', v=.5)]))
# 13. piège : l'onglet rouge vide
shots.append(dict(id='tab', lines=[15], theme='dark', cut='flash', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('Levis'), {'point': 'tb', 'off': [0, .1, .2]}, 'open'), (say('vide'), 'open', 'explain'), (say('voulue'), 'explain', 'wide')), expr=[dict(at=0, smile=.7, brow=.2)]),
  blocks=[dict(type='redtab', id='tb', at=say('étiquette', 0, -.2), pos=[.32, 1.32, .2], s=.95, rot=[0, -.28, 0], float=.02)],
  text=[dict(k='kicker', s='PIÈGE À ÉVITER', at=.15, y=250), dict(k='title', s='ÉTIQUETTE\n*VIDE* ?', at=say('vide'), y=450, size=96),
        dict(k='note', s='Juste « ® » = voulu par la marque', at=say('voulue'), y=640, size=30), dict(k='note', s="Source : Levi Strauss & Co.", at=say('voulue'), y=705, size=26)],
  sfx=[dict(at=say('voulue'), k='ding', v=.5)]))
# 14. vérif 4 : le vendeur
shots.append(dict(id='c4', lines=[16], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('vendeur'), 'count1', 'explain'), (say('avis'), 'open', 'explain'), (say('photos'), 'explain', 'open'), (say('lappli'), 'point_fwd', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('REPÉRER UN FAUX · 4/4 · LE VENDEUR'), item('Ses *avis* et son historique', say('avis')), item('Ses *vraies photos* (étiquettes, détails)', say('photos')),
           item('Paiement *dans l\'appli*', say('paie')), item('Payer en dehors', say('lappli'), 'cross'), src('Guide officiel UK « spot fake fashion » · gov.uk', say('lappli'))], at=.1, w=1.18)]))
# 15. vérification Vinted + 48 h
shots.append(dict(id='verif', lines=[17, 18], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('créateur'), 'open', 'explain'), (say('experts'), 'explain', 'open'), (say('dix'), 'count1', 'explain'), (say('réception'), 'open', 'explain'), (say('quarante-huit'), 'count1', 'open'), (say('problème'), 'open', 'wide'))),
  blocks=[card([0, 2.36, .1], [tag('ARTICLES DE CRÉATEURS'), item('Vérification par des *experts*', say('créateur')), dict(t='big', s='10 €', num=10, suf=' €', size=120, cap='option payée par l\'acheteur', at=say('dix')),
           item('Échec = *remboursé*', say('lacheteur')), src('vinted.fr/item_verification · gratuit pour le vendeur', say('lacheteur'))], at=.1, w=1.15, s=.85, out=dict(line=18, off=-.05)),
          card([0, 2.36, .1], [tag('À LA RÉCEPTION'), dict(t='big', s='48 h', num=48, suf=' h', size=130, cap='pour signaler un problème', at=say('quarante-huit')),
           item('Photos nettes des étiquettes = *preuves*', say('signaler')), src('Vinted · guide gov.uk', say('problème'))], at=dict(line=18, off=-.05), w=1.15, s=.85),
          dict(type='shield', at=say('vérification'), pos=[.66, 1.25, .5], s=.32, rot=[0, -.4, 0], float=.02)],
  sfx=[dict(at=say('dix'), k='ding', v=.5), dict(at=say('quarante-huit'), k='ding', v=.5)]))
# 16. règle
shots.append(dict(id='rule', lines=[19, 20], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('contrefaçon'), 'wide', 'wide'), (say('douane'), 'open', 'explain'), (say('amende'), 'explain', 'open'), (say('revendre'), 'wide', 'wide'), (say('statut'), 'open', 'explain'), (say('Pro', 1), 'explain', 'open')), expr=[dict(at=0, smile=.4, brow=-.05, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('LA RÈGLE'), item('Contrefaçon *interdite* (vendre ou détenir)', say('contrefaçon'), 'cross'), item('Douane : *confiscation*', say('confisquer'), 'warn'),
           item('Amende : *1 à 2 fois* la valeur', say('amende'), 'warn'), item('Acheter pour revendre = *statut* + *Vinted Pro*', say('statut')),
           src('douane.gouv.fr · Vinted · pas un conseil juridique ou fiscal', say('statut'))], at=.1, w=1.18, theme='dark'),
          dict(type='shield', at=say('statut'), pos=[.66, 1.25, .5], s=.32, rot=[0, -.4, 0], float=.02)],
  sfx=[dict(at=say('interdite'), k='thud', v=.7)]))
# 17. récap + fin
shots.append(dict(id='outro', lines=[21], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.8], [0, 1.4, 0])),
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('marques'), 'count1', 'explain'), (say('hiver'), 'open', 'explain'), (say('vérifications'), 'explain', 'open'), (say('garanti'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  blocks=[dict(type='jeans', at=say('marques'), pos=[-.4, 1.62, .1], s=.42, rot=[0, .3, 0], float=.03),
          dict(type='puffer', at=say('hiver'), pos=[-.22, 1.12, .3], s=.38, spin=.3, float=.03)],
  text=[dict(k='kicker', s='MARQUES · OUTDOOR · 4 VÉRIFS', at=say('marques'), y=250, size=38),
        dict(k='note', s='Contenu éducatif · aucune vente garantie', at=say('garanti'), y=360, size=30), dict(k='kicker', s='TA MARQUE PRÉFÉRÉE ?', at=say('Ta'), y=520, size=44)]))
json.dump(dict(id='v12', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
