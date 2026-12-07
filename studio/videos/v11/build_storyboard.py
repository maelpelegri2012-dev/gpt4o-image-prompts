#!/usr/bin/env python3
"""Storyboard v11 : micro-entrepreneur en 5 minutes (inscription, plafonds 2026, cotisations, TVA) — dimanche 06/12/2026. Génère storyboard.json."""
import json, os
HERE = os.path.dirname(os.path.abspath(__file__))
def cam(a, b=None, ease='io', shake=.004): return dict(a=a, b=b or a, ease=ease, shake=shake)
def C(p, l, f=32): return dict(p=p, l=l, f=f)
WIDE = cam(C([0, 1.6, 5.9], [0, 1.57, 0]), C([0, 1.58, 5.5], [0, 1.57, 0]))
WIDE2 = cam(C([0, 1.6, 5.9], [0, 1.58, 0]), C([0, 1.55, 5.2], [0, 1.58, 0]))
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
def doc(at, pos, s=.6, rot=(0, 0, 0), id=None, **o):
    d = dict(type='doc', args=[o], at=at, pos=pos, s=s, rot=list(rot), float=.02)
    if id: d['id'] = id
    return d
def step_title(n, s, word, size=92):
    return [dict(k='kicker', s=f'ÉTAPE {n}/4', at=.15, y=250), dict(k='title', s=s, at=say(word), y=470, size=size, out=dict(end=.15))]
shots = []
# 1. accroche
shots.append(dict(id='hook', lines=[0], theme='dark', cam=cam(C([0, 1.82, 5.9], [0, 1.80, 0]), C([0, 1.78, 5.3], [0, 1.78, 0])),
  pres=dict(show=True, arms=arms((0, 'rest', 'rest'), (say('cinq'), 'count1', 'open'), (say('linscription'), 'open', 'explain'), (say('seuils'), 'explain', 'open'), (say('cotisations'), 'open', 'explain'), (say('TVA'), 'wide', 'wide'), (say('Version'), 'explain', 'open')), expr=[dict(at=0, smile=.8, brow=.15)]),
  blocks=[doc(say('linscription', 0, -.1), [-.58, 2.32, 0], s=.62, rot=(0, .35, .06), title='MICRO-ENTREPRISE', lines=['Nom, prénom', 'Adresse', 'Activité : vente', 'Début d\'activité'], stamp='SIRET'),
          dict(type='tag', text='2026', w=.72, at=say('seuils', 0, -.1), pos=[0, 2.6, -.1], s=.6, rot=[0, 0, .06], float=.03),
          dict(type='coins', args=[5], at=say('cotisations', 0, -.1), pos=[.56, 2.1, 0], s=.62, rot=[.2, 0, 0], float=.02, spin=.4),
          dict(type='tag', text='TVA', w=.56, at=say('TVA', 0, -.1), pos=[.5, 2.68, -.05], s=.5, rot=[0, -.2, -.06], float=.03, color='#FF6A13')],
  text=[dict(k='kicker', s='STATUT · LES BASES', at=.3, y=250), dict(k='title', s="MICRO-ENTREPRENEUR\nEN *5 MINUTES*", at=say('cinq'), y=885, size=84)]))
# 2. pourquoi
shots.append(dict(id='why', lines=[1], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('achètes'), 'open', 'explain'), (say('régulièrement'), 'explain', 'open'), (say('commerciale'), 'chin', 'explain'), (say('statut'), 'wide', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('POURQUOI UN STATUT ?'), item('Tu achètes pour *revendre*', say('achètes')), item('De façon *régulière*', say('régulièrement')),
           item('= une activité *commerciale*', say('commerciale'), 'warn'), item('Il te faut un *statut* (ex. micro-entrepreneur)', say('statut'), 'dot')], at=.1, w=1.15),
          dict(type='parcel', at=say('revendre'), pos=[-.62, .9, .45], s=.5, rot=[.15, .5, 0], float=.02)]))
# 3. Vinted Pro
shots.append(dict(id='vpro', lines=[2], theme='dark', cut='flash', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('Vinted'), 'open', {'point': 'ph', 'off': [0, .1, .2]}), (say('compte'), 'explain', 'open'), (say('SIRET'), 'count1', 'explain'))),
  blocks=[dict(type='phone', id='ph', at=say('Vinted', 0, -.15), pos=[-.33, 1.32, .2], s=1.05, rot=[0, .25, 0], float=.02, items=[dict(k='title', at=say('pro')), dict(k='price', at=say('SIRET'))], t1='Pull en maille', t2='bleu marine · occasion', meta='Vendeur Pro · SIRET')],
  text=[dict(k='kicker', s='VINTED', at=.15, y=250), dict(k='title', s="COMPTE\n*VINTED PRO*", at=say('compte'), y=470, size=92, out=dict(end=.15)),
        dict(k='note', s='= UN NUMÉRO SIRET OBLIGATOIRE', at=say('SIRET', 0, -.2), y=640, size=34)],
  sfx=[dict(at=say('SIRET'), k='ding', v=.4)]))
# 4. étape 1 : le guichet unique
shots.append(dict(id='s1', lines=[3], theme='dark', cut='wipe', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('linscription'), 'count1', 'open'), (say('ligne'), {'point': 'lp', 'off': [0, .1, .2]}, 'open'), (say('formalites'), 'open', 'explain'))),
  blocks=[dict(type='laptop', id='lp', args=[dict(screen='registry', title='GUICHET UNIQUE', query='Créer ma micro-entreprise', result='MICRO-ENTREPRISE', sub='Activité : vente de marchandises', status='GRATUIT', foot='Illustration · formalites.entreprises.gouv.fr')],
           at=say('ligne', 0, -.2), pos=[.22, .98, .35], s=.52, rot=[.12, -.4, 0], spin=0, float=.02)],
  text=step_title(1, "L'*INSCRIPTION*", 'linscription', 96) + [dict(k='note', s='FORMALITES.ENTREPRISES.GOUV.FR', at=say('guichet', 0, -.1), y=640, size=36)]))
shots.append(dict(id='free', lines=[4], theme='orange', cut='flash', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('gratuit'), 'open', 'explain'), (say('payer'), 'chin', 'explain'), (say('officiel'), 'wide', 'wide')), expr=[dict(at=0, smile=.4, brow=-.05, tilt=.3)]),
  blocks=[card([0, 2.32, .1], [tag('ATTENTION AUX FAUX SITES'), item('Inscription en micro : *gratuite*', say('gratuit')), item('Un site te fait *payer* ?', say('payer'), 'cross'),
           item('= ce n\'est *pas* le site officiel', say('officiel'), 'warn'), item('Vérifie l\'adresse : elle finit par *.gouv.fr*', say('officiel', 0, .5), 'dot'),
           src('service-public.fr (F36746) · DGCCRF « faux sites administratifs »', say('officiel', 0, .5))], at=.1, w=1.15, theme='dark')],
  sfx=[dict(at=say('payer'), k='thud', v=.6)]))
shots.append(dict(id='docs', lines=[5], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('didentité'), 'count1', 'explain'), (say('justificatif'), 'open', 'explain'), (say('déclaration'), 'explain', 'open'), (say('noncondamnation'), 'open', 'wide'))),
  blocks=[card([0, 2.34, .1], [tag('À PRÉPARER'), item('Ta *pièce d\'identité*', say('didentité'), 'num', 1), item('Un *justificatif de domicile* (facture eau, gaz…)', say('justificatif'), 'num', 2),
           item('Une *déclaration sur l\'honneur* de non-condamnation', say('déclaration'), 'num', 3)], at=.1, w=1.18),
          doc(say('Prépare'), [-.62, 1.02, .45], s=.55, rot=(0, .4, .05), title='PIÈCES', lines=['Pièce d\'identité', 'Justificatif de domicile', 'Déclaration sur l\'honneur', 'Signature'], stamp='PRÊT')]))
shots.append(dict(id='siret', lines=[6], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('inscrit'), 'open', 'explain'), (say('SIRET'), 'count1', 'explain'), (say('compte'), 'explain', 'open'), (say('simple'), 'wide', 'wide'))),
  blocks=[dict(type='flow', at=.1, pos=[0, 2.3, .1], s=.76, lu=520, nodes=[dict(label='Inscription', icon='laptop', x=-.64, y=0, lab='down', at=say('inscrit')), dict(label='N° SIRET', icon='tag', x=0, y=0, lab='down', at=say('SIRET')), dict(label='Compte séparé', icon='euro', x=.64, y=0, lab='down', at=say('compte'))],
          links=[dict(a=0, b=1, label='ensuite', bend=.35, at=say('reçois')), dict(a=1, b=2, label='conseillé', bend=.35, at=say('Ouvre'))])],
  text=[dict(k='note', s='COMPTE DÉDIÉ OBLIGATOIRE SI CA > 10 000 € 2 ANS DE SUITE', at=say('séparé', 0, .2), y=250, size=28)]))
# 5. étape 2 : plafonds 2026
shots.append(dict(id='s2', lines=[7, 8], theme='dark', cut='wipe', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('plafonds'), 'count1', 'explain'), (say('marchandises'), 'open', 'explain'), (say('203'), 'wide', 'wide'), (say('prestations'), 'explain', 'open'), (say('83'), 'open', 'explain'))),
  blocks=[dict(type='bars', at=.1, pos=[0, 1.8, .1], s=.7, max=210000, h=.92, bw=.36, gap=.3, items=[dict(label='VENTE', v=203100, val='203 100 €', at=say('203')), dict(label='SERVICES', v=83600, val='83 600 €', color='#F4F1EA', at=say('83'))])],
  text=[dict(k='kicker', s='ÉTAPE 2/4 · PLAFONDS 2026', at=.15, y=250, size=42), dict(k='note', s='CHIFFRE D\'AFFAIRES PAR AN · SERVICE-PUBLIC.FR (VÉRIFIÉ LE 21/02/2026)', at=say('chiffre'), y=360, size=26)],
  sfx=[dict(at=say('203'), k='ding', v=.45)]))
shots.append(dict(id='ca', lines=[9], theme='dark', cut='hard', cam=WIDE,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Attention'), 'chin', 'explain'), (say('bénéfice'), 'open', 'explain'), (say('tout'), 'wide', 'wide'))),
  blocks=[card([0, 2.32, .1], [tag('ATTENTION'), item('Chiffre d\'affaires ≠ *bénéfice*', say('bénéfice'), 'cross'), item('CA = *tout l\'argent encaissé*', say('tout')),
           dict(t='kv', k='Ex. : 10 ventes à 30 €', v='CA = 300 €', at=say('encaissé'), size=40)], at=.1, w=1.15)],
  sfx=[dict(at=say('bénéfice'), k='thud', v=.5)]))
# 6. étape 3 : cotisations
shots.append(dict(id='s3', lines=[10], theme='dark', cut='wipe', cam=MEDR,
  pres=dict(show=True, x=-.34, arms=arms((0, 'explain', 'explain'), (say('cotisations'), 'count1', 'open'), (say('marchandises'), 'open', {'point': 'cn', 'off': [0, .1, .2]}), (say('encaisses'), 'explain', 'open'))),
  blocks=[dict(type='coins', id='cn', args=[6], at=say('cotisations', 0, -.1), pos=[.3, .92, .3], s=.75, rot=[.2, 0, 0], float=.02, spin=.35)],
  text=step_title(3, 'COTISATIONS\n*12,3 %*', 'cotisations', 104) + [dict(k='note', s='DU CA ENCAISSÉ · VENTE DE MARCHANDISES', at=say('123', 0, -.1), y=660, size=34)],
  sfx=[dict(at=say('123'), k='ding', v=.45)]))
shots.append(dict(id='ex', lines=[11], theme='dark', cut='hard', cam=TALL,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('Exemple'), 'count1', 'explain'), (say('encaisses'), 'open', 'explain'), (say('paies'), 'explain', 'open'), (say('marge'), 'chin', 'explain'))),
  blocks=[dict(type='bars', at=.1, pos=[0, 1.8, .1], s=.7, max=1000, h=.84, bw=.36, gap=.3, items=[dict(label='ENCAISSÉ', v=1000, val='1 000 €', color='#F4F1EA', at=say('1')), dict(label='COTISATIONS', v=123, val='≈ 123 €', at=say('123'))])],
  text=[dict(k='kicker', s='EXEMPLE CHIFFRÉ · FICTIF', at=.15, y=250), dict(k='note', s='12,3 % + 0,1 % FORMATION PRO · HORS AIDE ACRE', at=say('123', 0, .2), y=360, size=28)],
  sfx=[dict(at=say('123'), k='cash', v=.5)]))
shots.append(dict(id='decl', lines=[12, 13], theme='dark', cut='hard', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('mois'), 'count1', 'explain'), (say('trimestre'), 'open', 'explain'), (say('lUrssaf'), 'explain', 'open'), (say('zéro'), 'wide', 'wide'), (say('pénalité'), 'chin', 'explain'), (say('oubliée'), 'explain', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('DÉCLARER SON CA'), item('Chaque *mois* ou chaque *trimestre* (au choix)', say('mois')), item('Sur *autoentrepreneur.urssaf.fr*', say('lUrssaf'))], at=.1, w=1.15, out=dict(line=13, off=-.1)),
          card([0, 2.32, .1], [tag('MÊME À 0 € !', fill='#FF6A13'), dict(t='big', s='≈ 60 €', size=120, cap='de pénalité par déclaration oubliée', at=say('60')), src('justice.fr · urssaf : 1,5 % du plafond mensuel de la Sécu', say('déclaration'))], at=dict(line=13, off=-.1), w=1.15)],
  sfx=[dict(at=say('zéro'), k='thud', v=.6), dict(at=say('60'), k='ding', v=.4)]))
# 7. étape 4 : TVA
shots.append(dict(id='s4', lines=[14], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('TVA'), 'count1', 'explain'), (say('franchise'), 'open', {'point': 'fa', 'off': [0, .1, .2]}), (say('factures'), 'explain', 'open'))),
  blocks=[doc(say('franchise', 0, -.2), [-.32, 1.3, .2], s=.95, rot=(0, .3, 0), id='fa', title='FACTURE N° 001', lines=['Article : jean d\'occasion', 'Prix : 25 €', 'Total à payer : 25 €', 'TVA non applicable, art. 293 B du CGI'], stamp='SANS TVA', stampSize=40, foot='Exemple fictif')],
  text=step_title(4, 'FRANCHISE\nDE *TVA*', 'TVA', 96) + [dict(k='note', s='MENTION : « TVA NON APPLICABLE, ART. 293 B DU CGI »', at=say('factures', 0, -.1), y=640, size=28)]))
shots.append(dict(id='tva', lines=[15, 16], theme='dark', cut='hard', cam=TALL2,
  pres=dict(PT, arms=arms((0, 'explain', 'explain'), (say('seuil'), 'count1', 'explain'), (say('85'), 'open', 'explain'), (say('93'), 'explain', 'open'), (say('dépasses'), 'chin', 'explain'), (say('jour'), 'wide', 'wide'))),
  blocks=[dict(type='bars', at=.1, out=dict(line=16, off=-.1), pos=[0, 1.8, .1], s=.7, max=100000, h=.92, bw=.36, gap=.3, items=[dict(label='SEUIL', v=85000, val='85 000 €', color='#F4F1EA', at=say('85')), dict(label='MAJORÉ', v=93500, val='93 500 €', at=say('93'))]),
          card([0, 2.38, .1], [tag('SEUIL MAJORÉ DÉPASSÉ'), dict(t='p', s='TVA due *dès le jour* du dépassement', at=say('jour'), size=46), dict(t='p', s='Seuil de base dépassé : TVA au 1er janvier suivant', muted=True, size=34, at=say('dépassement')),
           src('service-public.fr (F21746) · seuils 2026 inchangés', say('dépassement'))], at=dict(line=16, off=-.1), w=1.18, s=.95)],
  text=[dict(k='kicker', s='FRANCHISE DE TVA 2026 · VENTE', at=.15, y=250, size=42, out=dict(line=16, off=-.1))],
  sfx=[dict(at=say('jour'), k='thud', v=.6)]))
# 8. registres
shots.append(dict(id='reg', lines=[17], theme='dark', cut='wipe', cam=MED,
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('registres'), 'count1', {'point': 'r1', 'off': [0, .1, .2]}), (say('achats'), 'open', 'explain'), (say('dix'), 'explain', 'open'))),
  blocks=[doc(say('registres', 0, -.2), [-.42, 1.38, .15], s=.78, rot=(0, .3, .05), id='r1', title='LIVRE DES RECETTES', titleSize=34, lines=['Date', 'Client / plateforme', 'Montant encaissé', 'Mode de paiement']),
          doc(say('achats', 0, -.15), [-.2, 1.12, .35], s=.78, rot=(0, .2, -.06), title='REGISTRE DES ACHATS', titleSize=34, lines=['Date', 'Fournisseur', 'Montant payé', 'N° de facture'], stamp='10 ANS')],
  text=[dict(k='kicker', s='À TENIR', at=.15, y=250), dict(k='title', s="DEUX\n*REGISTRES*", at=say('registres'), y=470, size=96, out=dict(end=.15)),
        dict(k='note', s='GARDE TES FACTURES · 10 ANS', at=say('Garde', 0, -.1), y=640, size=34)],
  sfx=[dict(at=say('dix'), k='ding', v=.4)]))
# 9. DAC7
shots.append(dict(id='dac7', lines=[18, 19], theme='dark', cut='wipe', cam=WIDE2,
  pres=dict(show=True, arms=arms((0, 'explain', 'explain'), (say('Vinted'), 'open', 'explain'), (say('impôts'), 'explain', 'open'), (say('trente'), 'count1', 'explain'), (say('2'), 'open', 'explain'), (say('impôt'), 'chin', 'explain'), (say('propres'), 'open', 'wide'), (say('imposable'), 'explain', 'open'))),
  blocks=[card([0, 2.32, .1], [tag('VINTED → IMPÔTS (DAC7)'), dict(t='big', s='30 ventes', size=116, cap='ou 2 000 € dans l\'année civile', at=say('trente')), src('vinted.fr/help · « DAC7 : ce qu\'il faut savoir »', say('2'))], at=say('Bon', 0, .2), w=1.15, out=dict(line=19, off=-.1)),
          card([0, 2.32, .1], [tag('CE QUE ÇA VEUT DIRE'), item('Ce n\'est *pas* un impôt automatique', say('impôt')), item('Vendre *tes propres affaires* : en général non imposable', say('propres')),
           item('Achat-revente régulier = une *activité* à déclarer', say('imposable'), 'warn')], at=dict(line=19, off=-.1), w=1.15)]))
# 10. fin
shots.append(dict(id='outro', lines=[20], theme='dark', cut='wipe', cam=cam(C([0, 1.5, 4.3], [0, 1.4, 0]), C([0, 1.5, 3.8], [0, 1.4, 0])),
  pres=dict(show=True, x=.34, arms=arms((0, 'explain', 'explain'), (say('conseil'), 'open', 'explain'), (say('vérifie'), 'explain', 'open'), (say('Tu'), 'open', 'explain'), (say('commentaire'), 'point_fwd', 'open')), expr=[dict(at=0, smile=.85, brow=.15)]),
  blocks=[doc(.05, [-.36, 1.38, -.1], s=.6, rot=(0, .35, .06), title='MICRO-ENTREPRISE', lines=['Nom, prénom', 'Adresse', 'Activité : vente', 'Début d\'activité'], stamp='SIRET'),
          dict(type='coins', args=[4], at=.3, pos=[-.3, .92, .4], s=.6, rot=[.2, 0, 0], float=.02, spin=.3)],
  text=[dict(k='kicker', s='INSCRIPTION · PLAFONDS · COTISATIONS · TVA', at=.2, y=250, size=30),
        dict(k='note', s='Contenu éducatif · pas un conseil fiscal ou juridique · vérifie sur urssaf.fr', at=say('conseil'), y=360, size=28), dict(k='kicker', s='TU AS DÉJÀ TON SIRET ?', at=say('Tu'), y=520, size=42)]))
json.dump(dict(id='v11', fadeIn=.2, fadeOut=.5, shots=shots), open(os.path.join(HERE, 'storyboard.json'), 'w'), ensure_ascii=False, indent=1)
print(len(shots), 'plans')
