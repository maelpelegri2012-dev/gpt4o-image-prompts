# PLAYBOOK — produire la vidéo TikTok du jour (série « Claudia | Business en ligne »)

Tu es une session autonome. Objectif : **une vidéo 3D de ~100-120 s, soignée, plus sa légende TikTok**, livrée à l'utilisateur dans ses fichiers (SendUserFile) avec une notification. Langue : **français**, mots simples.
Lis aussi `docs/STORYBOARD.md` (format des plans), `docs/COMPLIANCE.md` (règles anti-bannissement) et `docs/CALENDAR.json` (sujet du jour).
**Autre format, uniquement sur demande de l'utilisateur** : les histoires 3D muettes (personnages en blocs, sans voix ni musique, bruitages seulement) → `docs/STORY_MODE.md` (première : `videos/s01` « Qui vole les briques du mur ? », livrée le 28/11/2026). Ne pas l'utiliser pour la vidéo quotidienne.
**Autre format, uniquement sur demande** : les « pubs de lancement » d'applis concept (fond blanc, texte animé, interface qui se remplit ; première : `videos/p01` / `p01fr` « Kliro », 09/12/2026) → `docs/STORY_MODE.md`, section « pub de lancement ». L'utilisateur veut ce format **quand il le demande**, toujours sur un thème proche de Kliro (appli inventée pour le business en ligne : revente, e-commerce, dropshipping, stock/marges, micro-entreprise…). Jamais pour la vidéo quotidienne.

## 0. Ce que veut l'utilisateur (non négociable)
- Compte TikTok « Claudia | Business en ligne » : astuces business **Vinted (achat-revente) • Trading • E-com • Shopify • Dropshipping**.
- Public : débutants qui comprennent peu et veulent gagner de l'argent → **expliquer COMMENT faire**, étape par étape, avec des mots simples, des exemples concrets (marques, produits, où trouver, où sont les fournisseurs, comment vérifier le prix).
- **Ne pas se faire bannir** : aucune promesse de gains, pas de « devenir riche vite », pas de conseil en investissement, dire clairement les risques et les règles (voir COMPLIANCE.md).
- Style : **3D**, noir / blanc / **un seul accent orange**, police propre (Inter Display), **une présentatrice qui parle (Claudia)**, plusieurs plans, **schémas**, beaux effets, voix off + bruitages, **SANS musique** (demande de l'utilisateur le 26/11/2026 : « Enlever juste la musique » ; ne la remets que s'il le redemande). Original, soigné, rigoureux.
- Critiques passées à ne JAMAIS refaire : personnages moches, 3D mal faite, manque de rigueur, un seul article au lieu de **plusieurs exemples de marques/niches**, contenu flou. Chaque vidéo doit contenir **des faits vérifiés avec sources**.
- Chaque jour : 1 vidéo + 1 fichier légende (description + hashtags + mentions + sources + réglages TikTok) + notification.

## 1. Démarrage (machine neuve)
1. Le moteur est sauvegardé dans un **Artifact privé** (URL dans ton prompt, sinon `Artifact action=list`). Liste ses fichiers : `Artifact action=list scope=files url=<URL>` ; puis lis-les tous d'un coup **sans `out_dir`** : `Artifact action=read url=<URL> paths=[<tous les chemins listés sauf index.html>]` (max 256 chemins par appel). Les fichiers sont enregistrés dans le dossier de l'Artifact du répertoire scratchpad (le résultat indique lequel) : copie-les avec `mkdir -p /home/user/studio && cp -a <ce dossier>/. /home/user/studio/`. N'utilise JAMAIS `out_dir=/home/user/studio` (ni un `out_dir` hors du scratchpad) : l'outil demande alors une approbation que personne ne peut donner dans une session planifiée, qui reste bloquée (cas du 30/11).
2. `cd /home/user/studio && bash bootstrap.sh` (copie `engine_index.html` → `index.html`, installe three, piper, whisper, scipy, télécharge la voix Piper, copie les polices Inter Display du système).
3. Si l'Artifact est introuvable : dis-le dans le message final ; essaie le dépôt GitHub (`studio/` sur la branche `claude/nfc-cards-marketing-video-rb8m35` du dépôt `maelpelegri2012-dev/gpt4o-image-prompts`, lecture via `mcp__github__get_file_contents`).
4. Le dossier de la vidéo du jour : `videos/<id>/` avec `<id>` = `vNN` (NN = numéro dans CALENDAR.json, ex. `v02`). Travaille dans `/home/user/studio`.

## 2. Choisir le sujet
- Lis `docs/CALENDAR.json` ; prends l'entrée dont `date` = date du jour (Europe/Paris). Si `status` = delivered, prends la suivante non livrée.
- Si un jour a été manqué, produis d'abord le jour manqué le plus ancien **seulement si** il reste du temps ; sinon fais celui du jour et signale le retard.

## 3. Recherche (obligatoire, sérieuse — 30 à 40 % du travail)
- Outils : dans une session planifiée **les connecteurs MCP (Firecrawl, GitHub…) ne sont pas disponibles**. Utilise `WebSearch` (mode `extended` pour les faits difficiles ou récents) et `WebFetch` (outils intégrés ; charge-les avec `ToolSearch select:WebSearch,WebFetch` s'ils sont différés) ; pour les pages rendues en JavaScript (Vinted, boutiques…) : `node fetch_page.cjs <url> [max_caractères]` (Chromium, texte de la page). Sources officielles d'abord : pages d'aide des plateformes, DGCCRF, AMF, URSSAF/service-public, Shopify, Apple… Si tu disposes de Firecrawl (`mcp__Firecrawl__*`), tu peux l'utiliser en plus.
- Minimum **8 sources**, dont ≥ 3 officielles. Vérifie **les chiffres et règles à la date du jour** (tarifs, seuils, règles de plateforme). Note chaque fait dans `videos/<id>/research.md` : fait · valeur · URL · date de consultation.
- Pour les prix : observe de vraies annonces (Vinted/Leboncoin/eBay…) et dis « annonces observées », jamais « prix de vente garanti ».
- Cherche **des exemples concrets** (3 à 5) : marques/produits/outils, où les trouver, comment vérifier, où sont les fournisseurs, quels pièges.
- Écarte tout ce qui est promesse, scandale non vérifié, marque citée sans source, conseil financier personnalisé.

## 4. Écriture du script (`videos/<id>/script.json`)
Format : `{"length_scale":0.95,"lead":0.35,"tail":1.9,"lines":[{"s":"texte affiché","tts":"texte lu (facultatif)","gap":0.3}, …]}`
- **Accroche** (ligne 0) : une promesse concrète et honnête en < 3 s (« 3 niches… », « Voici comment… »). Pas de « tu vas devenir riche ».
- Structure type (≈ 18-22 lignes, 100-120 s) : accroche → méthode en 3 étapes → 3 exemples/blocs « où / comment / piège » → calcul chiffré (exemple **étiqueté exemple**) → règle légale/risque → récap + question en commentaire.
- Phrases courtes (≤ 20 mots), vocabulaire simple, tutoiement. Un **chiffre ou fait par phrase** maximum.
- Chaque ligne = un plan ou un sous-bloc : coupe les phrases longues en deux lignes (les plans suivent les lignes).
- **TTS** : écris les nombres en toutes lettres dans `tts` ; respelle les noms de marque difficiles seulement dans `tts` (Vinn-ted, Naïke, Èrpodz, Légo, Apeule, Brik-Linque, Émaouss, Le bon coin, sèt…). Vérifie après `align.py` que la plupart des mots sont appariés (« n/n mots appariés »).
- Dernière ligne : question à poser en commentaire + rappel « rien n'est garanti ».

## 5. Storyboard (`videos/<id>/build_storyboard.py` → `storyboard.json`)
- Copie `videos/v01/build_storyboard.py` comme modèle (helpers `cam`, `say`, `arms`, `card`, `tag`, `item`) et adapte.
- Un plan par ligne (ou 2 lignes courtes). Alterne : plan « produit héros » (3D + mot extrudé + kicker), plan « schéma » (carte ou 3D : barres, carte à punaises, bouclier…), plan « calcul », plan « règle » (thème orange), plan final. **Toujours** : la présentatrice visible sauf plan de carte/map.
- Cales **chaque élément sur un mot** (`say('mot')`, `n=1` pour la 2ᵉ occurrence). Les mots Whisper mal reconnus : utilise un mot voisin.
- Zones de sécurité TikTok : rien d'important au-dessus de y=180 px ni sous y=1450 px ; sous-titres à y≈1385 ; colonne droite x>940 réservée aux icônes.
- Vérifie visuellement : `node snap.cjs <id> <dossier_sortie> auto '.2,.55,.9'` puis fais une planche-contact (PIL) et **regarde les images** ; corrige chevauchements, textes coupés, objets hors cadre, bras devant le visage.
- **Pas de musique** : `videos/<id>/music.json` = `{"music_gain": 0}` (défaut ; la voix et les bruitages restent). Ne réactive la musique (`music_gain` 1.0, `bpm`, `mus` par plan) que si l'utilisateur le redemande.

## 6. Production
`./run_video.sh <id>` fait : voix (Piper) → alignement Whisper → synchro labiale → rendu des images (≈ 0,5 s/image, ≈ 30 min pour 118 s) → bande-son → MP4 → QA.
- Lance le rendu en arrière-plan (`nohup … &`) et surveille le log ; ne mets pas de `sleep` long inutile.
- QA obligatoire : `python3 py/qa.py <id> audio` doit afficher **QA OK** (images complètes, pas de noir, pas de saut, WER voix < 0,30). Regarde 8 images du MP4 final (planche-contact) avant livraison.
- Couverture : `node snap.cjs <id> <dossier> <t>` sur un instant avec titre visible → `couverture_<id>.png`.

## 7. Légende (`videos/<id>/legende.md`) — modèle : `videos/v01/legende.md`
Contenu : description TikTok prête à coller (accroche, 3 puces, avertissement, question), 8-10 hashtags, mentions (indépendant, non affilié, voix de synthèse CC BY 4.0, bruitages générés, aucune musique), sources avec URL, **réglages TikTok** (étiquette « contenu généré par IA » activée, « contenu promotionnel » si lien/affiliation, commentaires), horaire conseillé.

## 8. Livraison (ordre)
1. `python3 py/deliver.py <id> <slug-court> --out <répertoire de travail principal de la session>` crée `tiktok/<date>_video-NN/` (MP4, aperçu léger, couverture, légende, `description_a_coller_NN.txt`). Puis `SendUserFile` (status `proactive`, display `attach`) avec **4 fichiers** : le MP4, `couverture_NN.png`, `description_a_coller_NN.txt`, `legende_NN.md` (l'aperçu léger seulement si le MP4 est refusé comme trop lourd).
2. `PushNotification` (« Vidéo du jour prête : <titre> ») — message court, utile.
3. Mets à jour `docs/CALENDAR.json` (`status: delivered`) et **republie le moteur** dans l'Artifact (même URL) pour que le prochain jour reparte de l'état à jour : `python3 py/artifact_files.py` imprime le dictionnaire `files` ; puis `Artifact action=publish url=<URL> file_path=/home/user/studio/engine_page.html root=/home/user/studio files=<dictionnaire>` (les .py/.sh/.cjs sont publiés en `text/plain`). Ne republie jamais frames/, build/, mp4, polices, voix.
4. (Optionnel, seulement si les outils `mcp__github__*` existent dans ta session) pousser les fichiers texte modifiés vers la branche `claude/nfc-cards-marketing-video-rb8m35` (dépôt `maelpelegri2012-dev/gpt4o-image-prompts`, dossier `studio/`). Sinon ignore.
5. Message final : 5 lignes max (sujet, durée, ce qui a été vérifié, avertissements, prochain sujet).

## 9. Dépannage rapide
- Rendu trop lent : `RS=1.25` ; `WORKERS=3`. Image noire : relancer `node render.cjs <id> 4` (reprend les images manquantes).
- Mot introuvable (`console.warn mot introuvable`) : change le mot de repère `say(...)`.
- Texte de carte trop long : réduis `size`, coupe en deux lignes ou augmente `w` (≤ 1.25 en plan large).
- Voix qui prononce mal : respelle dans `tts`.
- Aucun push git : normal (403) ; la sauvegarde = Artifact privé.
- `ModuleNotFoundError numpy` ou `cannot import _imaging` : `python3 -m pip install -q --ignore-installed piper-tts faster-whisper scipy numpy pillow` (le pip par défaut peut viser un autre Python ; corrigé dans bootstrap.sh le 27/11).
- Mots repères : utiliser la forme sans apostrophe (`dacheter`, `lemballage`, `lacheteur`).
- `ValueError: operands could not be broadcast` dans audio.py (coupe `flash`) : corrigé le 28/11 (`_addpad`).
