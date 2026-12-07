# Format du storyboard (Studio v2)

Fichier : `videos/<id>/storyboard.json`, généré par `videos/<id>/build_storyboard.py` (modèle : `videos/v01/`).
Un **plan** (shot) = une ou plusieurs lignes de voix (`lines`). Le plan commence 0,22 s avant sa première ligne et finit au début du plan suivant.

```jsonc
{ "id":"v02", "fadeIn":0.2, "fadeOut":0.5, "shots":[ { …plan… } ] }
```

## Plan
| champ | rôle |
|---|---|
| `id` | nom du plan |
| `lines` | indices des lignes de `script.json` (ex. `[3,4]`) |
| `theme` | `dark` (défaut), `light`, `orange` |
| `cut` | transition d'entrée : `wipe` (bande orange, défaut), `hard`, `flash` |
| `mus` | section musicale (`calm`, `groove`, `drop`, `serious`, `outro`) — ignorée tant que `music_gain` = 0 (pas de musique par défaut) |
| `cam` | `{a:{p:[x,y,z], l:[x,y,z], f:fov}, b:{…}, ease:"io"|"out"|"lin", shake:0.004}` (a→b sur la durée du plan) |
| `pres` | présentatrice (voir plus bas) |
| `blocks` | objets 3D et cartes |
| `text` | textes 2D (kicker, title, note, flash) |
| `sfx` | `[{at, k, v}]` bruitages supplémentaires (`pop tick whoosh flash ding thud click cash riser…`) |

## Repères temporels (`at`, `out`)
- nombre → secondes depuis le début du plan ;
- `{"say":"mot","n":0,"off":0,"edge":"a"|"b"}` → au mot (n = occurrence, 0 = première dans le plan) ; la comparaison ignore casse, accents, ponctuation ; `say("Deux")` trouve « Deux : » ;
- `{"line":4,"off":0}` → début de la ligne 4 ; `{"frac":0.5}` ; `{"end":1.5}` = 1,5 s avant la fin du plan.

## Caméra — repères pour l'écran 1080×1920 (fov 32)
- Plan large : `p=[0,1.58,5.8] l=[0,1.55,0]` → cadre 1,87 m de large × 3,3 m de haut ; la présentatrice (1,76 m) occupe le bas ; **bande haute libre pour une carte** : y monde 1,9 → 2,75 (≈ 0,85 m de haut max).
- Plan moyen : `p=[0,1.5,4.3] l=[0,1.4,0]` → 1,39 m de large : produit héros à gauche/droite (x=±0,3) + présentatrice décalée (x=∓0,34).
- Vue de dessus (carte à punaises) : `p=[0,3,5.3] l=[0,.25,.3] f=34`.
- Conversion : hauteur visible = 2·d·tan(fov/2) ; 1 px = hauteur/1920.

## Présentatrice `pres`
`{"show":true,"x":0,"z":0,"s":1,"ry":0, "arms":[{"at":…,"R":pose,"L":pose}], "look":[{"at":…,"to":"cam"|"left"|"right"|[x,y,z]|"id_bloc"}], "expr":[{"at":…,"smile":0.8,"brow":0.2,"tilt":0.4}], "ring":true}`
- Poses : `rest low explain open wide point_fwd point_up chin heart wave count1` ; ou `{"point":"id_bloc","off":[dx,dy,dz]}` (pointe vers un bloc ; `off` écarte le bras du visage) ; ou un dict `{t:[x,y,z],palm:[…],curl,point,base:"open"}` (x en repère « bras droit », miroir automatique).
- R = bras droit du personnage (côté gauche de l'écran), L = bras gauche. Changer de pose toutes les 2-3 s (mouvement vivant).
- `show:false` pour un plan graphique sans présentatrice (voix off).

## Blocs (`blocks`)
Champs communs : `type, at, out, pos:[x,y,z], rot, s (échelle), spin (rad/s), float (amplitude), anim ("pop"|"rise"|"none"), id, sfx, mute`.
- `card` : panneau d'interface. `w` (1.0-1.25 en plan large), `theme` (dark/light/orange), `rows` = liste de lignes :
  - `{"t":"tag","s":"LA MÉTHODE","fill":…,"fg":…}` pastille orange ;
  - `{"t":"h1"|"h2"|"p"|"src","s":"texte avec *mot orange*","size":…,"muted":true,"align":"center"}` ;
  - `{"t":"item","icon":"check|cross|warn|dot|num","n":1,"s":"…"}` ; 
  - `{"t":"big","s":"500+","num":500,"suf":"+","pre":"","cap":"légende","size":120,"color":"#F4F1EA"}` (compteur animé si `num`) ;
  - `{"t":"kv","k":"Prix de vente","v":"+"}` ; `{"t":"bar","k":"Vente","v":"60 €","n":60,"max":60,"color":"…"}` ;
  - `{"t":"range","min":2,"max":62,"med":13.5,"lo":"2 €","hi":"62 €","medl":"≈ 13 €"}` ; `{"t":"pill","s":"…"}` ; `{"t":"div"}` ; `{"t":"gap","h":24}`.
  - Chaque ligne accepte `at` (repère) ; sans `at`, elles apparaissent en cascade.
- Objets 3D : `lego`, `airpods`, `balaclava`, `jeans`, `gamebox`, `puffer` (doudoune), `parcel`, `coins` (`args:[n]`), `shield`, `magnifier`, `pedestal`, `tag` (`text:"24 €"`, `color`), `laptop` (ordinateur avec boutique générique à l'écran, `args:[{title:"MA BOUTIQUE",price:"24 €"}]`, ajouté le 28/11), `candles` (graphique en chandeliers 3D générique : `n`, `seed`, `trend` up/down/mix, `w`, `h`, `dt` ; ajouté le 30/11), `lever` (balance « effet de levier » : `left`, `right`, `at2` = instant de bascule en s depuis l'apparition, `tilt`, `len` ; 30/11), `laptop` avec `args:[{screen:'trade',title,balance}]` (écran « compte démo » ; 30/11), `word3d` (`text`, `unit` ≈ 1,1/largeur px ; ex. LEGO 0.0013, CAGOULES 0.00068), `bars` (`items:[{label,v,val,color,base,at}]`, `max`, `h`, `bw`), `pins` (`items:[{label,x,z,at}]`, `r`, `lu`).
- `funnel` : entonnoir 3D « filtres » (ajouté le 02/12, v07) : `{"type":"funnel","pos":[-.25,1.8,.1],"s":1,"h":.8,"r":.34,"rb":.13,"lu":820,"items":[{"label":"DEMANDE","at":say(..)},…],"tEnd":say(..),"endLabel":"À TESTER","anim":"none"}` : anneaux numérotés qui apparaissent au mot, petits cubes « produits » éjectés par chaque filtre actif, le dernier cube (orange) passe tout.
- `phone` (ajouté le 03/12, v08) : smartphone avec une annonce générique (photo, titre, description, prix) ; `items:[{k:'photo'|'title'|'desc'|'price', at:say(..)}]` = cadre orange qui glisse d'une zone à l'autre au mot ; textes optionnels `t1`, `t2`, `meta`, `desc` (liste), `price`. Plan moyen : `pos:[-.33,1.32,.2], s:1.05`. `sweater` : pull en maille (bleu marine, sans marque). `phone` avec `screen:'scam'` (04/12, v09) : faux post « trading miracle » fictif (zones photo=gain, title=promesse, desc=signaux/formation, price=bouton) ; `laptop` avec `args:[{screen:'registry', title, query, result, sub, ok, status, foot}]` : recherche dans un registre (résultat AUTORISÉ / INTROUVABLE), noms fictifs.
- `tshirt` / `mug` (ajoutés le 05/12, v10 « impression à la demande ») : t-shirt blanc avec design générique « MON DESIGN » (`args:[{color, text}]`), mug blanc à bande orange à motifs. Ex. `dict(type='tshirt', pos=[.27,1.3,.2], s=.78)` en plan moyen ; `dict(type='mug', pos=[.48,.95,.45], s=1)` en plan large. `tag` accepte `w` (ex. `w=.9` pour « EUROPE »).
- `doc` (ajouté le 06/12, v11) : document papier générique (pile de feuilles, en-tête noir, lignes, tampon orange) : `dict(type='doc', args=[{title:'FACTURE N° 001', lines:[…4 lignes], stamp:'SANS TVA', stampSize:40, titleSize:34, foot:'Exemple fictif'}], pos=[-.32,1.3,.2], s=.95)` en plan moyen ; s≈.55-.6 en plan large.
- `clothlabel` / `redtab` (ajoutés le 07/12, v12) : étiquettes de vêtement génériques (marque tissée « MARQUE » + étiquette taille/matière/entretien) `dict(type='clothlabel', args=[{brand:'MARQUE', size:'M', fake:False}], pos=[-.32,1.3,.2], s=.95)` en plan moyen ; `fake:True` = texte flou, de travers, coutures irrégulières (comparaison vrai/suspect, s≈.9 à x=±.44, y=2.24 en plan large) ; `redtab` = morceau de denim avec onglet rouge « ® » (`args:[{text:'®'}]`).
- `flow` : schéma de flux animé (pictogrammes reliés par des flèches avec point qui circule) : `{"type":"flow","pos":[0,2.22,.1],"s":.78,"lu":520,"nodes":[{"label":"Client","icon":"user","x":0,"y":.42,"lab":"right","at":say(..)}, …],"links":[{"a":0,"b":1,"label":"1 · paie","bend":.1,"inside":true,"color":"#F4F1EA","at":say(..)}]}` ; icônes : `user shop box euro truck phone laptop chart lock tag` ; `lab` = position de l'étiquette du nœud (`up down left right`). Dans la bande haute d'un plan large : s ≈ 0,75-0,8, centre y ≈ 2,2 (modèle : `videos/v24/`).
- Ajouter un objet : fonction dans `js/props.js` (toon + `ol` = contour) puis l'utiliser par son nom dans `type`. Pas de logos de marques : formes génériques + texte.

## Textes 2D (`text`)
`kicker` (pastille orange, y≈250), `title` (gros titre, `*accent*`, `\n`), `note` (petit texte sur pastille sombre), `flash`. Champs : `s, at, out, y, size, theme`.
Sous-titres : automatiques (mot par mot, mot courant en orange, y=1385).

## Bruitages automatiques
whoosh à chaque coupe `wipe`, pop à chaque bloc, tick à chaque texte ; ajouter `sfx` pour des accents (`ding` sur un résultat, `cash`, `thud` sur un avertissement).

## Contrôle
`node snap.cjs <id> <sortie> auto '.2,.55,.9'` (3 images par plan) ; `node snap.cjs <id> <sortie> 12.4 33.0` (instants précis). Variable `RS=1.5` pour la qualité finale (défaut 1 pour aller vite).
