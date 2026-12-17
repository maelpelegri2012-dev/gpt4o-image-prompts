# La mâchoire : 6000 billes (17/12/2026)

Style de ta référence @thehypnoball (« La mâchoire ») :
- un grand cercle rempli de **6000 petites billes**, sur fond noir ;
- **deux bras métalliques** tournent autour du centre et **se referment comme une mâchoire** ;
- les billes changent de couleur selon leur vitesse : lavande au repos, puis bleu, cyan, vert et jaune quand elles volent.

Le déroulé :
- dès la 1ʳᵉ seconde, les bras plongent dans le tas de billes ;
- la mâchoire claque 10 fois ;
- le sens de rotation s'inverse 2 fois ;
- tout accélère jusqu'à 26 s ;
- puis la mâchoire se ferme, les bras s'arrêtent et les billes retombent.

C'est une vraie simulation physique, calculée image par image. Animation originale, en 60 images/s, **aucun texte à l'écran** (pas de logo sur les bras).

**Le son : bruitages seulement, comme tu l'as demandé** (pas de musique). Ils sont calculés d'après la simulation :
- un petit clic de bille à chaque choc ;
- des clics plus graves contre la paroi ;
- le raclement des bras ;
- un claquement métallique à chaque morsure ;
- un gros choc quand le sens s'inverse.

Fichiers :
- `video_machoire_a_publier.mp4` : publie-la telle quelle.
- `couverture.jpg` : la couverture.
- `description_a_coller.txt` : la description.

Conseil : active « Importer en HD » dans TikTok.

Fabrication :
1. Réglages dans `studio/videos/m01/jaw.json`.
2. Calcul : `node jaw_sim.mjs m01`.
3. Images : `jaw.html`.
4. Bruitages : `py/sfx_jaw.py m01`.
