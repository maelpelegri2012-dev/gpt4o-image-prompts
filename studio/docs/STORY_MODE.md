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

## Mode raconté : voix off + sous-titres dynamiques + ville (vidéo `s02` « Dans cette ville… plus tu doro, plus tu es riche », 29/11/2026)
- **Voix** : `videos/<v>/script.json` (comme la série) → `python3 py/tts.py <v> && python3 py/align.py <v>` (Piper + Whisper : `build/voice.json` avec l'instant de chaque mot). Le fichier `story.js` appelle `S.useVoice()` et lit `/videos/<v>/build/voice.json` : `cue(ligne, 'mot', n)` donne l'instant d'un mot, `t0(i)`/`t1(i)` le début/fin d'une ligne → tous les plans, bulles, bruitages et textes sont calés sur la voix.
- **Sous-titres** : automatiques (mot par mot, mot courant en orange, y = 1385) dès que `S.useVoice()` est appelé. Écrire les guillemets collés aux mots dans `script.json` (`«Alors,»`, `longtemps?»`).
- **Décor ville** : `S.useCity()` → `buildCity` (`js/stage.js`) : rue avec maisons à balcons face à face (`sacha` à gauche, `lea` à droite ; balcons à x = ±2,75, y = 1,68 ; porte de Léa ouvrable : `S.doorAngle(t, rad)`), banque au bout de la rue (comptoir, balance, panneau), lampadaires, camionnette. Fenêtres allumées : `S.lit(id, t, 0|1)` / `S.litDefault(id, v)` (ids `sacha`, `lea`, `L0…L4`, `R0…R4`).
- **Objets** (`S.thing(nom, genre)`) : `coin`, `card` (carte bancaire), `note` (billet), `box`, `scale` (balance : tilt = rotation z), plus `brick`, `cap`, `leaf` du village. Objets tenus : `S.hold(acteur, t, 'card'|'box'|'trowel'|'lantern'|'loaf')`, vibration de la carte : `S.buzz(t0, t1)`.
- **Habillage** : compteur « doro » (`S.hud(t, 'SACHA', de, vers, {slot, flash, gain})`, `S.hudHide(t)`), gros titres (`S.text(t0, t1, 'TU *DORO*,\nOU…', 'card', {y, size})`), pluie de pièces (`S.fx(t0, t1, 'coinrain', {n})`), bulles `coin`/`heart`/`!`…, éclairs `S.flash`, lumière chaude locale `S.bankLight(t0, t1, [x,y,z], intensité)`.
- **Visages/personnages en plus** : visages `shy`, `love`, `wink` ; options `longHair`, `bun`, `glasses`, `tie`, pose `lean` (penché sur une haie/un balcon), `shh`.
- **Audio** : `python3 py/sfx_story.py <v>` détecte `build/voice.wav` : voix traitée (EQ, compresseur, réverbération légère), bruitages et ambiances abaissés automatiquement sous la voix, normalisation −14 LUFS ; sans voix : −16 LUFS. Nouveaux bruitages : `coin coins cha_ching card_buzz door_creak door_close box_drop heartbeat lamp_click scale_tip knock paper_flutter swoon`.
- **Couverture sans sous-titres** : `videos/s02cover/story.js` (importe l'histoire et met `ST.voice = false`) puis `PAGE=story.html RS=1.5 node snap.cjs s02cover <dossier> <t>`. Débogage vue de dessus : `videos/s02dbg/story.js`.
- Cadrage : en portrait la largeur visible vaut ≈ 0,41 × la distance (f = 40°) ; viser les têtes (≈ y 1,0 m pour un personnage au sol, y 2,6 m sur un balcon).

## Voix fournie par l'utilisateur (ElevenLabs, enregistrement…) — recalage de l'histoire (30/11/2026)
Cas : l'histoire `s02` a été écrite et rendue sur la voix Piper, puis l'utilisateur a fourni sa propre voix (un seul mp3 d'une prise, ex. ElevenLabs « Nolan »).
1. `python3 py/align_full.py <v> <fichier audio> [lead=0.45] [tail=2.5]` : transcrit tout le fichier (Whisper), apparie chaque mot de `script.json` (tolère « doro » entendu « dourots »), écrit `build/voice.json` (`source: "voix fournie"`, instant de chaque mot, `total` = lead + voix + tail) et `build/voice.wav` (silence de tête + voix + silence de fin). La voix Piper est conservée en `build/voice_piper.json` / `voice_piper.wav` (= « temps d'écriture »).
2. `videos/<v>/story.js` reste écrit sur la voix de référence (`voice_piper.json`) ; chaque `cue(ligne, 'mot')` enregistre un repère [instant réel, instant d'écriture] et `S.warp(repères, {lo:.8, hi:1.3})` (fin du fichier) recale tout le reste (plans, bruitages, bulles, HUD, fondus) sur la nouvelle voix : moindres carrés sous contrainte de vitesse (`js/warp.js` : `relax` puis interpolation monotone C1 `makeWarp`). `S.total()` reçoit la durée RÉELLE. Le lecteur évalue l'histoire en temps d'écriture `u = toStory(t)`, mais les sous-titres en temps réel ; `timeline()` convertit bruitages, pas, ambiances et plans en temps réel.
3. Écart de calage restant (voix sans pause là où la référence en avait) : au pire ≈ 0,5 s en début de ligne, jamais sur un mot-repère. Pour le réduire : élargir `wide`/`wlo`/`whi` dans `S.warp` ou retoucher quelques temps absolus.
4. Tout le rendu est à refaire (les images contiennent les sous-titres) : supprimer `frames/*.jpg`, `PAGE=story.html RS=1 node render.cjs <v> 4`, puis `python3 py/sfx_story.py <v>` (voix « fournie » : traitement léger, niveau de parole ramené à RMS 0,22 — variable `VOICE_RMS`), `./assemble.sh <v>`, `python3 py/qa_story.py <v>`, `python3 py/deliver_story.py <v> <slug> --dir <dossier> --cover <png> --cover-name couverture_xxx.png`.
5. Sous-titres : le groupe affiché est le dernier groupe de mots commencé (parole continue : pas de recouvrement), le mot courant en orange (`t >= a && t < b`).

## Mode « décors-maquettes » en noir et blanc, voix anglaise (vidéo `s03` « The real War Dogs », 01/12/2026)
Format demandé par l'utilisateur à partir d'un TikTok modèle (« The real Wolf of Wall Street », 60 s : en-tête blanc + nom en doré + sous-titres dynamiques, image noir et blanc) : « la même chose avec le film War Dogs, en anglais, noir et blanc ».
- **Décors** : `S.useSets()` → `buildSets` (`js/sets.js`) : entrepôt (`WH`, enseigne changeable `S.sign(t, 'ALBANIA')`, `''` = masquée), chambre (`ROOM`, bureau + portable), Pentagone vu d'en haut (`PENT`), tribunal (`COURT`), cellule (`CELL`), salon (`HOME`), studio de musique (`STUDIO`) ; chaque décor est posé à une abscisse différente (SETS) et ouvert côté caméra ; ambiances `noir noirday noirhard noirsoft noirtop` (`S.env`). Objets : `S.thing(nom, 'crate', v)` (v : 0 « MADE IN CHINA », 1 « ALBANIA », 2 « AMMO »), `cash`, `doc`.
- **Look** : `S.look({ mono: true, accent: '#f2c14e', accent2: '#f2c14e' })` → l'image 3D passe par un filtre `grayscale + contraste` ; textes/sous-titres gardent l'accent doré (modèle).
- **Habillage** : textes `S.text(t0, t1, txt, style, {y, size, rot})` styles `card` (cartes « *mot* » doré), `day` (pastille d'année), `stamp` (tampon qui claque), `paper` (une de journal « TITRE|sous-titre »), `screen` (fenêtre web « TITRE|ligne;ligne;ligne »), `lower` (bandeau « NOM|rôle ») ; pastilles au-dessus d'un personnage : `S.tag(t, dur, acteur, 'NOM|rôle', taille)` ; compteur `S.hud(t, label, de, vers, {prefix:'$', sep:true, unit:'', w:690})` ; bulle `note`.
- **Personnages** : casque (`hat:'helmet'`), objets tenus `gavel paper guitar`, poses `sitType salute strum bars handsUp`.
- **Voix anglaise** : `script.json` → `"voice":"en_US-ryan-high","lang":"en"` ; `python3 py/tts.py s03 && python3 py/align.py s03` (Whisper en ; mots à début identique répartis) ; voix à télécharger une fois dans `voices/` (https://huggingface.co/rhasspy/piper-voices). Nouveaux bruitages `stamp gavel clang pluck`, ambiances `roomtone drone`, `SFX_GAIN=1.4 python3 py/sfx_story.py s03`.
- **Couverture** : `videos/s03cover/story.js` (plan resserré sans texte, `COVER=1 PAGE=story.html RS=1.5 node snap.cjs s03cover <dossier> 100.5`) puis composition PIL : en-tête blanc, nom doré (dégradé, ajusté à la largeur), ligne de contexte.

## Mode « montage en relief » : vraies photos libres détourées en 2,5D, montage très rapide (vidéo `r01` « The real Wolf of Wall Street », 07/12/2026)
Demande : « pas de 3D, plutôt du relief sur les personnages, montage extrêmement dynamique, avec des extraits ». Pas d'extraits de film (droit d'auteur) : photos **libres** de Wikimedia Commons (domaine public, CC0, CC BY ; éviter CC BY‑SA qui imposerait la même licence à la vidéo), créditées en fin de vidéo (style `small`) et dans la légende. L'utilisateur peut envoyer ses propres clips à intégrer.
- Sources : `videos/<v>/src/*.jpg` + `src/credits.json` ; préparation : `assets.json` ({src, crop, minh, maxh, relief, subject:false, keep, stroke}) puis `python3 py/relief_prep.py <v> [nom…]` → `img/<nom>_bg.jpg` (fond comblé), `_fg.png` (sujet détouré rembg), `_depth.png` (volume), `_shadow.png`. `img/` est régénérable (ignoré par git). Vérifier le détourage sur une planche (sujet sur fond rouge).
- Plan de montage : `videos/<v>/montage.js` (module) → {total, voice, mono, accent, assets, shots:[{t0, a, from/to:{x,y,z,ry,rx,roll}, ease, in:'whip'|'cut', dir, contrast, bright, shake} | {kind:'chart', p0, p1}], punch, glitch, flashes, texts (slam/count/name/stamp/kicker/small), sfx, beds, fades, cover:{t, a, f, top, title, sub}}. x,y = centre visé (fraction de la photo), z = zoom (1 = la photo remplit la hauteur ; portrait : rester entre 1 et 1,6 pour un visage), ry/rx = orbite (parallaxe du relief).
- Rythme : une coupe toutes les 1–2 s, calée sur les mots (`build/voice.json`) ; chiffres en compteurs, dates en « slam », verdicts en tampons ; le whoosh des transitions éclair est ajouté automatiquement.
- Commandes : `PAGE=montage.html RS=1 node snap.cjs <v> <dir> auto .55` (planche d'un plan sur deux), `PAGE=montage.html RS=1.5 node render.cjs <v> 4` (~4 min pour 57 s), `python3 py/sfx_story.py <v>`, `CRF=20 TUNE=film MAXRATE=12M ./assemble.sh <v>` (le grain fait exploser le débit sinon : 220 Mo → 77 Mo), `py/qa_story.py` (les « sauts hors coupes » viennent des flashs/zooms voulus), couverture : `COVER=1 PAGE=montage.html node snap.cjs <v> <dir> <t>`.
- Bruitages ajoutés : boom, riser (à placer 1 s avant l'impact), shutter, glitch, ring, hit, tick. Ambiance : drone grave sans mélodie (pas de musique).
- Wikimedia limite fortement les requêtes (HTTP 429) : une requête API groupée, puis téléchargements espacés de 90 s avec reprise.
- Les photos sources (`src/*.jpg|png`) ne sont pas dans la sauvegarde Artifact (seulement dans git) : pour refaire le rendu ailleurs, retélécharger chaque page de `src/credits.json` puis relancer `relief_prep.py`.

## Mode « pub de lancement » : appli concept, fond blanc, texte animé, interface qui se remplit (vidéos `p01` / `p01fr` « Kliro », 09/12/2026)
Demande : « fais pareil sur l'application ou le site de ton choix » à partir d'un TikTok viral (pub de lancement style Apple/SaaS, précédée de l'accroche « claude can't make good videos »). On reprend le **format**, jamais les images, le son ou les textes de l'original ; l'appli est **inventée** (Kliro, assistant IA pour revendeurs) et la fin le dit (« Concept app »). Pas de vraie marque, pas de vraie plateforme.
- Moteur : `promo.html` → `js/promo.js` (Canvas 2D pur, déterministe en t, aucun three.js à l'écran) ; contenu et langue : `videos/<v>/promo.js` (`name`, `hook` {sticker, lines}, `chips`, `s1`, `words`, `s3`, `goal`, `tasks`, `cards` ×3 (research/list/price), `dash`, `s9`, `s10a/b`, `end`, `cover`). Texte riche : `*mots*` = italique Instrument Serif.
- Scènes (≈ 28 s) : accroche terminal filmé + autocollant → phrase + notifications flottantes floues → 4 mots rapides → question → logo qui se dessine → saisie d'un objectif + clic → plan de tâches coché → 3 cartes en carrousel (grand mot en bas) → tableau de bord à compteurs → 2 slogans → logo + slogan + pastille « concept ».
- Polices : `fonts/Inter-var.woff2`, `fonts/InstrumentSerif-*.woff2` (OFL, versionnées, voir `fonts/LICENCES.txt`) + Inter Display (.otf de bootstrap). `serve.cjs` sert le type `font/woff2`.
- Commandes : `PAGE=promo.html RS=1 node snap.cjs <v> <dir> auto .5`, `PAGE=promo.html RS=1 node render.cjs <v> 4` (~2 min), `python3 py/sfx_story.py <v>` (bruitages seuls, −16 LUFS), `CRF=19 TUNE=animation MAXRATE=14M ./assemble.sh <v>` (≈ 3 Mo), `py/qa_story.py` (les 7 « sauts » vers 3 s = plongée + flash voulus), couverture : `COVER=1 PAGE=promo.html node snap.cjs <v> <dir> 5.2` (autocollant en étiquette noire, lisible sur fond blanc).
- Piège : sur fond blanc, un texte blanc à gros contour noir (style TikTok) devient illisible avec Inter serré → étiquette noire arrondie à la place (`sticker(y, k, true)`).
- Pas de musique dans le fichier : la légende conseille d'ajouter le son tendance dans TikTok à ~30 % (impacts à 10,7 s et 25,9 s).
