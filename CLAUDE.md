# Préférences permanentes de l'utilisateur (compte TikTok « Claudia | Business en ligne »)

Le moteur vidéo est dans `studio/` (mode d'emploi : `studio/docs/PLAYBOOK.md`, formats spéciaux : `studio/docs/STORY_MODE.md`). Sauvegarde du moteur à jour : Artifact privé https://claude.ai/artifact/CYecaQPzUsVhrqfhzDB4xX (le relire avant de republier).

## Vidéos « pub de lancement » (format Kliro, 09/12/2026)
**Règle de l'utilisateur (09/12/2026)** : « tu dois faire des vidéos comme ça quand je te le demande, mais reste sur un thème comme celui ». À chaque demande de vidéo « comme ça » (pub de lancement d'appli ou de site, « comme Kliro », « pareil sur une appli »…) : refaire **ce format** (fond blanc minimaliste façon Apple/SaaS, texte animé mot à mot avec mots-clés en italique serif, notifications qui flottent, interface qui se remplit toute seule, logo qui se dessine, accroche « Claude sait pas faire de bonnes vidéos » au début, ≈ 28 s, bruitages seulement, versions FR + EN, couverture + légende) et **rester dans le même thème** : une appli ou un outil **inventé** pour le business en ligne, comme Kliro (revente d'occasion, e-commerce/boutique, dropshipping, stock et marges, colis et expéditions, statut micro-entrepreneur et factures, apprendre le trading sans conseil ni signaux…), cohérent avec le compte « Claudia | Business en ligne ». Toujours fictif (pastille « Application concept »), aucune vraie marque, aucune promesse de gains. Par défaut une nouvelle appli (nouveau nom, logo adapté : `logoMark` dessine un K, à changer selon le nom) ; reprendre Kliro si l'utilisateur le demande. Uniquement sur demande : jamais pour la vidéo quotidienne.
Moteur : `studio/promo.html` + `studio/js/promo.js` ; exemple complet : `studio/videos/p01` (EN) et `studio/videos/p01fr` (FR) ; livraison type : `tiktok/2026-12-09_promo-kliro/`.

## « Histoires immersives » historiques en personnages 3D (11/12/2026)
**Règles de l'utilisateur (11/12/2026, « PROJET : HISTOIRE IMMERSIVE AI » + « MODULE PERSONNAGES 3D »)** : pour ces vidéos (« si tu étais… », histoire vraie vécue de l'intérieur) :
- ≈ 60 s en 9:16 : ACCROCHE 0–3 s, IMMERSION 3–15 s, TENSION 15–40 s, RÉVÉLATION 40–53 s, CONCLUSION 53–60 s (phrase forte + question en commentaire) ; narration française de 120 à 150 mots, phrases courtes, à la 2ᵉ personne ; sous-titres animés avec mots-clés en couleur ; ambiance et bruitages discrets.
- **Fiabilité** : ne jamais inventer d'événement présenté comme vrai ; recherche documentaire sur des sources fiables, écrites dans `research.md` et dans la légende ; séparer faits et reconstitution (pastille « RECONSTITUTION ») ; respecter les droits d'auteur ; aucune vraie image choquante, aucun visage ni nom de vraie victime.
- **Personnages 3D de qualité professionnelle**, semi-réalistes, rendu de film d'animation haut de gamme (visages expressifs, peau, cheveux et tissus détaillés, lumière volumétrique, proportions crédibles). Avant chaque vidéo : une **fiche d'identité** par personnage (`personnages.md` : identité, âge, visage, coiffure, yeux, morphologie, vêtements, accessoires, personnalité) et une **image de référence** réutilisée dans toutes les scènes ; jamais de changement de visage, de vêtements ou de morphologie sans raison dans l'histoire ; caméra variée (plans subjectifs, de dos, gros plans, plans larges, travellings) ; décors et costumes fidèles à l'époque.
- **Budget** : le compte SYZEL est à 0 crédit (offre gratuite) et l'utilisateur **ne peut pas racheter de jetons** (11/12/2026) → ne pas lancer de génération payante ni afficher les formules ; utiliser la chaîne **gratuite et locale** décrite dans `studio/docs/STORY_MODE.md` (§ « court-métrage 2,5D ») : images SDXL sur le processeur + profondeur + moteur `studio/film.html` / `studio/js/film.js`. Exemple complet : `studio/videos/h01` (vol United 93), livraison type : `tiktok/2026-12-11_histoire-vol93/`.
- **Retour de l'utilisateur (12/12/2026)** : voix off d'**homme**, naturelle et prenante (pas la voix Piper) → Qwen3-TTS en local, gratuit (`py/tts_qwen.py`, voix de référence `voix/qwen_homme_fr.wav`) ; montage **rapide qui enchaîne**, 3 premières secondes **addictives** (accroche choc dès la 1ʳᵉ image) ; coller exactement au sujet demandé (vol 175 = le passager voit la tour brûler puis son avion vire vers la 2ᵉ, pas le Pentagone). Exemple : `studio/videos/h02`, livraison `tiktok/2026-12-12_histoire-vol175/`. L'utilisateur veut à terme 3 vidéos de ce type par jour sur les sujets qui marchent : mêmes sujets et même format, mais textes écrits par nous (jamais de copie mot à mot d'autres vidéos) ; tâche planifiée à créer seulement après sa validation de h02.
- Uniquement sur demande ; la série quotidienne automatique (business) garde son moteur actuel tant que l'utilisateur ne demande pas autre chose.

## Vidéos « satisfying » balle et cercles (12/12/2026)
Demande de l'utilisateur : refaire « exactement dans ce style » une vidéo du compte minigames_satisfying (balle qui sort de 2000 cercles), en **plus rapide et addictif**, la **chanson bien audible dès le début**, « bien, professionnel ». Il fournira ensuite sa musique et ses corrections. Moteur `studio/rings.html` + `studio/js/rings.js`, son `studio/py/mix_rings.py`, mode d'emploi `studio/docs/STORY_MODE.md` § « balle et cercles », exemple `studio/videos/b01`, livraison `tiktok/2026-12-12_balle-2000-cercles/` (avec une version sans musique). Musiques libres seulement (crédit dans la description), animation 100 % originale. v2 calée sur son son TikTok « There's absolutely not… » (No Wind Resistance! sped up) à partir de son enregistrement d'écran : `studio/videos/b02`, livraison `tiktok/2026-12-12_balle-2000-cercles/v2_son_no_wind_resistance/` (il pose le son dans TikTok depuis 0:00 sur la version sans musique). **v3 (retour de l'utilisateur)** : **aucun texte à l'écran** (ni accroche ni « ELLE EST SORTIE ! »), et **la musique est fortement baissée (−22 dB) chaque fois que la balle est coincée et rebondit, puis revient à fond quand elle ressort** (musique donc intégrée, à publier sans ajouter le son) : `studio/videos/b03`, livraison `tiktok/2026-12-12_balle-2000-cercles/v3_sans_texte_son_coupe/`. Garder ces deux règles pour les prochaines vidéos de ce type. **16/12/2026 (retours de l'utilisateur)** :
- **Toujours le mode fluide** : `flow: smooth`, `spiral`, environ 70 cercles/s, 60 i/s. « Plus c'est fluide, plus ça fait de vues. »
- **Vue large au début, puis le cercle grossit à mesure que le nombre augmente** (`zoom.by: count`), avec un **compteur qui monte**.
- **Balles colorées qui se multiplient quand elles se touchent**, et explosion finale. « Fais des trucs stylés. »
- Quand il envoie un enregistrement d'écran avec un son, **prendre le son en entier, du début à la fin**, sauf s'il indique un autre point de départ.

Exemple : `studio/videos/b05`, livraison `tiktok/2026-12-16_balle-cercles-fluide/`. Il va envoyer d'autres vidéos et sons : refaire le même style pour chacun.

**16/12/2026 (soir)** : l'utilisateur envoie des **liens TikTok de référence** (« comme ça », « dans ce style ») puis un **enregistrement d'écran du son** (« UTILISE TOUTE LA MUSIQUE DE A A Z »).
- Une vidéo par référence, **dans le style de cette référence** : couleurs, compteur, effets et fin.
- Toujours **originale et fluide** (60 i/s), sans texte.
- Le son de l'enregistrement est **pris en entier, du début à la fin**.
- Formats déjà prêts :
  - `theme: mono` : cercles blancs, halo arc-en-ciel (`studio/videos/b06`) ;
  - `theme: gold` : anneaux dorés et visualiseur final (`studio/videos/b07`) ;
  - balle qui rebondit, grossit et laisse une traînée en tube, où chaque rebond fait avancer la chanson (`studio/bounce.html`, `studio/videos/c01`).
- Livraisons : `tiktok/2026-12-16_balle-1000-cercles-arc-en-ciel/`, `tiktok/2026-12-16_balle-1400-anneaux-or/`, `tiktok/2026-12-16_balle-rebond-stolen-dance/`.
- Les références se téléchargent avec `yt-dlp`, **pour analyse seulement** ; ne pas reprendre leur son, attendre l'enregistrement d'écran de l'utilisateur.

**17/12/2026** : « aller fait des vidéos » sans nouvelle référence → nouvelle série dans les 4 formats, avec les sons déjà envoyés par l'utilisateur (chacun pris en entier) : `b08` (or + son du 16/12), `b09` (blanc arc-en-ciel + No Wind Resistance, dernière sortie sur le drop), `c02` (balle qui rebondit + No Wind Resistance), `b10` (fluide + Stolen Dance). Livraisons `tiktok/2026-12-17_…`. Même réflexe la prochaine fois : varier les couples style/son, sans attendre de nouvelle consigne.

**17/12/2026 (après-midi)** : 5 liens de référence + « fais la même chose avec les musiques que je t'ai données ». Une vidéo originale par référence, dans son style, avec les sons déjà envoyés (chacun en entier) :
- `b11` : anneaux verts, `theme: tint`, avec Stolen Dance ;
- `b12` : 4 900 anneaux orange, avec No Wind Resistance ;
- `m01` : « mâchoire », 6 000 billes et deux bras qui tournent. **L'utilisateur a demandé des bruitages seulement, sans musique.** Moteur `jaw.html` ;
- `d01` : « 5 anneaux avant le drop », avec le son du 16/12. Le son s'ouvre anneau après anneau grâce aux couches séparées par Demucs, et la vidéo boucle. Moteur `drop.html` ;
- `g01` : « Creuse ! », 4 bonshommes qui creusent, sur No Wind Resistance. Les étiquettes sont remplacées par des icônes (pas de texte) ; le rouge perce sur le drop. Moteur `dig.html`.

Livraisons `tiktok/2026-12-17_…`. Pour les formats « histoire » (bonshommes), garder la règle **sans texte** : les rôles passent par des icônes et la description.

**Limite** : depuis le 17/12, `yt-dlp` ne télécharge plus les liens TikTok (erreur 10231). Ne pas contourner par le lecteur intégré. On analyse les références avec les données publiques (couverture, description, durée) via Firecrawl ou le fournisseur `influencers-club`, puis on demande à l'utilisateur un enregistrement d'écran si un détail manque.

**17/12/2026 (soir), règle prioritaire de l'utilisateur** : il n'a pas aimé les vidéos faites sans voir la référence en mouvement (« fais exactement comme dans la vidéo, commence pas par un truc que toi tu veux faire »).
- Pour chaque vidéo qu'il envoie : **refaire la même chose que la vidéo** (même concept, même mise en page, même déroulé, mêmes effets, même rythme). Seuls des détails peuvent changer : nombre de boules, d'anneaux, etc. **Aucune idée perso**, aucune « interprétation ». Les éléments propres au créateur restent exclus : pseudo, logo, textes.
- **Ne jamais commencer une vidéo d'après une simple couverture** : il faut voir la vidéo en mouvement. Les liens TikTok ne se téléchargent plus, donc il faut un **fichier vidéo** (enregistrement d'écran) envoyé par l'utilisateur ; tant qu'il n'est pas là, ne rien produire.
- Musique : à notre choix, mais **un son tendance sur TikTok**. On ne télécharge pas de musique protégée : on propose le son et il l'envoie en enregistrement d'écran pour caler la vidéo. Le conseiller aussi d'ajouter le son officiel dans TikTok au moment de publier, pour profiter de la page du son.
- Qualité « qui perce » : propre, fluide, 60 i/s. On reste focus sur la référence.


