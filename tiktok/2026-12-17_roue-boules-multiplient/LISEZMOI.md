# La roue tourne, les boules se multiplient (17/12/2026)

C'est ta référence @nexusboxlab, **refaite à l'identique** (sans le texte écrit sur les bras) :
- fond noir, fin cercle blanc, **roue dentée au centre** ;
- **deux bras courbes** qui tournent en sens inverse. Leur vitesse a été mesurée image par image sur la vidéo d'origine, donc le « O » tombe aux mêmes endroits ;
- toutes les 2 secondes, les bras se rejoignent en « O », puis se croisent et **écrasent les boules** prises entre eux ;
- les boules écrasées se changent en lumière, puis une boule condensée fait « pop » ;
- **une masse de boules d'une nouvelle couleur** naît à la place.

Le déroulé :
- 1 boule bleue au départ, 4 jaunes au premier pop ;
- le cercle se remplit, jusqu'à plus de 2 000 boules ;
- à 41 s, **le cercle éclate** : les boules grossissent et débordent de l'écran ;
- au dernier pop, une grosse masse verte naît sous la roue et s'éloigne ;
- dernière image : les bras en « O » dans le vide.

Animation 100 % originale (vraie simulation physique), 60 images/s, **aucun texte à l'écran**.

**Le son : bruitages seulement, comme tu l'as demandé** (pas de musique), calqués sur la référence :
- petits clics de boules ;
- à chaque écrasement, un grondement et des craquements qui montent jusqu'au pop ;
- le « pop » : claquement sec + « bloop » ;
- des petites bulles quand les nouvelles boules naissent ;
- du verre qui se brise quand le cercle éclate.

Fichiers :
- `video_roue_a_publier.mp4` : publie-la telle quelle.
- `couverture.jpg` : la couverture.
- `description_a_coller.txt` : la description.

Conseil : active « Importer en HD » dans TikTok.

Fabrication :
1. Réglages dans `studio/videos/k01/press.json`.
2. Calcul : `node press_sim.mjs k01`.
3. Images : `press.html`.
4. Bruitages : `py/sfx_press.py k01`.
