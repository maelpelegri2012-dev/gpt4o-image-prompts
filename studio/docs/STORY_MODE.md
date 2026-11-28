# MODE HISTOIRE — vidéos 3D muettes (personnages « blocs », bruitages seulement)

Demande de l'utilisateur (28/11/2026) : « une vidéo avec les mêmes plans, personnages… sans son, juste avec les bruitages, **sans voix ni musique**, sur une histoire qu'on veut regarder jusqu'au bout » (style de la vidéo TikTok de référence : personnages en blocs façon jeu vidéo, mur de briques, village médiéval, plans de cinéma). Première histoire : `videos/s01` — « Qui vole les briques du mur ? » (≈ 86 s). Le début commence par le texte « Dans cette ville… » (demande de l'utilisateur).

## Fichiers
- `story.html` + `js/story.js` : lecteur (rendu pur en fonction du temps : `frameAt(t)`, `pngAt(t)`, `timeline()`). Charge `/videos/<v>/story.js`.
- `js/blocky.js` : personnages (humain à membres 2 segments, visages dessinés, chapeaux amovibles, objets en main), souris, chat, poses (`POSES`), pistes (`evalTrack`).
- `js/stage.js` : décor (village, mur de briques en instances + briques « héros », haie, mini-village de maisons-briques, boutique de souris, ciel, étoiles, nuages, lumières, météo ; `PRESETS` dawn/morning/day/dusk/night/rain).
- `js/storylib.js` : aide d'écriture (`createStory()` → `S.person/mouse/cat`, `S.at`, `S.go`, `S.turn`, `S.pose`, `S.face`, `S.hold`, `S.hat`, `S.thing`, `S.shot`, `S.env`, `S.bubble`, `S.text`, `S.fade`, `S.flash`, `S.sfx`, `S.bed`…).
- `videos/<v>/cast.js` (distribution) et `videos/<v>/story.js` (chorégraphie, `export default S.ST`). `videos/s00/story.js` = banc d'essai (visages, poses, village).
- `py/sfx_story.py` : bande-son de bruitages (pas, briques, souris, miaulement, orage, pluie, oiseaux, grillons…) à partir de `build/timeline.json` ; `py/qa_story.py` : contrôle qualité.

## Chaîne de production
```
cd /home/user/studio
PAGE=story.html RS=1 node snap.cjs <v> /chemin/scratch auto '.5'        # une image par plan (planche-contact à regarder !)
PAGE=story.html RS=1 node snap.cjs <v> /chemin/scratch 12.3 45.6          # images précises
PAGE=story.html RS=1 node render.cjs <v> 4                                # rendu (≈ 0,9 s/image au total ; 4 processus ; reprend les images manquantes)
python3 py/sfx_story.py <v>                                               # build/audio.m4a (timeline.json est écrit par render.cjs/snap.cjs)
./assemble.sh <v>                                                         # MP4 1080×1920 + aperçu léger
python3 py/qa_story.py <v>                                                # images complètes, pas de noir, pas de saut
```
Pour changer des plans déjà rendus : supprimer les `frames/fNNNNN.jpg` concernés (n = t×30) puis relancer `render.cjs`.

## Règles de cadrage (portrait 9:16)
La largeur visible est petite : `largeur ≈ 0,41 × distance` pour f = 40° (0,5 × d pour f = 50°). Un visage en gros plan demande ≥ 2 m de distance ; un groupe de 5 personnes demande ≈ 6–7 m. Pour suivre un personnage qui marche, utiliser une caméra « suiveuse » : `p: T('bastien',[dx,dy,dz]), l: T('bastien',[…])` (fonction du temps).
Ne jamais mettre d'élément important au-dessus de y = 180 px ni sous y = 1450 px (interface TikTok).

## Bruitages (SFX seulement, jamais de voix)
`S.sfx(t, 'nom', {v, at: 'acteur' | [x,y,z]})` : volume et panoramique calculés par la distance à la caméra. Pas des personnages et du chat : automatiques. Bulles (`S.bubble`) : « pop » automatique. Ambiances : `S.bed(t0, t1, 'birds'|'crickets'|'wind'|'rain'|'skitter', volume)`.
Noms disponibles : voir `SFX` dans `py/sfx_story.py`. Éviter tout son qui ressemble à une voix humaine (cris, rires, « chut »).

## Légende
Modèle : `videos/s01/legende.md` (description à coller, réglages TikTok : étiquette « contenu généré par l'IA » activée ; mention « sans voix ni musique, bruitages générés »).
