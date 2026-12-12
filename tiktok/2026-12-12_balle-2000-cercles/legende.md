# « La balle peut-elle sortir des 2000 cercles ? » — 12/12/2026

Vidéo « satisfying » dans le style de la vidéo envoyée par l'utilisateur (compte minigames_satisfying : balle lumineuse, 2000 cercles qui tournent, compteur au centre, fond Terre de nuit + Lune + Voie lactée).

## Fichiers
- `video_balle_2000_cercles.mp4` : 1080×1920, **60 images/s**, 37,7 s, avec musique (−14 LUFS, prêt pour TikTok).
- `video_sans_musique_pour_son_tiktok.mp4` : même vidéo avec seulement les bruitages (rebonds, cliquetis, final). À utiliser si tu veux poser un **son tendance directement dans TikTok** : TikTok rattache alors la vidéo à la page du son, ce qui aide la portée.
- `couverture_balle_2000_cercles.jpg` : couverture (compteur à 2000 + question).
- `apercu_leger.mp4` : aperçu 720p.
- `description_a_coller.txt` : texte de la publication (avec le crédit musique obligatoire).

## Déroulé (calé sur la musique, 110 BPM)
- 0 s : la musique démarre **directement sur le refrain**, à plein volume dès la première image ; question en haut « La balle peut-elle sortir des 2000 cercles ? » (jusqu'à 3,3 s).
- 0,2 s → 3 s : première cascade très rapide (2000 → 1770) pour accrocher.
- Ensuite, des cascades de 100 à 200 cercles qui partent sur les temps forts, avec de courtes pauses où la balle rebondit et frôle le trou (suspense). Les cercles changent de sens de rotation à chaque phrase musicale.
- 28 s → 35 s : les 10 derniers cercles, un par un, la rotation accélère ; dernier cercle seul pendant ~1,4 s.
- 34,96 s : la balle sort du dernier cercle **pile sur le dernier accord** : flash, onde de choc, « ELLE EST SORTIE ! », compteur à 0.

## Droits
- Animation : 100 % originale (simulation calculée image par image dans le moteur `studio/rings.html`), pas d'images reprises de la vidéo de référence.
- Fond : image générée en local (SDXL DreamShaper, gratuite).
- Musique : « Newer Wave », Kevin MacLeod (incompetech.com), licence CC BY 4.0 → **le crédit doit rester dans la description**.
- Bruitages : synthétisés (py/mix_rings.py).

## Pour la version suivante
- Musique fournie par l'utilisateur : `python3 py/mix_rings.py b01 --music <fichier> --at <début en s>` (puis re-caler le plan des cascades dans `videos/b01/rings.json` sur ses temps forts si besoin).
- Réglages faciles : nombre de cercles (`N`), vitesse de rotation (`omega`), taille de la balle (`ballR`), largeur des trous (`gapW`), texte d'accroche (`hook`), plan des cascades (`plan` : [temps de départ, temps d'arrêt, nombre de cercles]).
