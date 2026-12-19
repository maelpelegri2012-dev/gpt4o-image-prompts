# DON'T PRESS THE BUTTON — v0.2 (boutique)

Jeu Roblox de survie multijoueur. Un bouton rouge géant trône au milieu d'une
ville. Quand un joueur appuie dessus, une catastrophe tirée au sort se déclenche :
il faut survivre pour gagner des pièces, puis les dépenser dans la boutique.

---

## 📱 Tout faire depuis ton téléphone

Roblox Studio n'existe pas sur iPhone. On ne l'utilise donc pas :

- **Claude** construit le jeu, crée les produits de la boutique, publie le jeu
  sur ton compte et lance des tests automatiques dans un serveur Roblox, grâce à
  l'API officielle de Roblox (**Open Cloud**).
- **Toi**, tu fais deux réglages une seule fois sur le site Roblox (dans Safari),
  puis tu joues et tu testes dans l'**app Roblox** de ton iPhone.

### Étape 1 — Trouver les deux numéros de ton jeu (une seule fois)

1. Dans Safari, ouvre <https://create.roblox.com/dashboard/creations> et connecte-toi.
2. Touche ton expérience. Chaque compte en a normalement une, créée automatiquement
   (souvent « Place de *ton pseudo* »). Si la liste est vide, dis-le à Claude.
3. Regarde l'adresse de la page : `.../experiences/`**`1234567890`**`/overview`.
   Ce nombre est le **Universe ID**.
4. Dans le menu, ouvre **Places**, puis touche la place de départ :
   `.../places/`**`9876543210`**`/configure`. Ce nombre est le **Place ID**.
5. Envoie les deux nombres à Claude. Ce ne sont pas des secrets.

### Étape 2 — Créer une clé API (une seule fois)

La clé permet à Claude de publier **uniquement sur cette expérience**.

1. Ouvre ce lien : il pré-remplit les bonnes permissions.
   [Créer la clé API](https://create.roblox.com/dashboard/credentials?prefill=1&scope=universe%3A%3Apublish&scope=universe-places%3A%3Awrite&scope=universe.place.luau-execution-session%3A%3Aread%2Cwrite&scope=developer-product%3A%3Aread%2Cwrite&scope=game-pass%3A%3Aread%2Cwrite)
2. Donne un nom à la clé, par exemple `Claude - Dont Press The Button`.
3. Pour chaque ligne, choisis **ton expérience** (et seulement elle).
4. Vérifie la liste des permissions :

   | Système | Opérations | Pourquoi |
   |---|---|---|
   | `universe` | publish | publier le jeu |
   | `universe-places` | write | enregistrer les versions |
   | `universe.place.luau-execution-session` | read, write | tests automatiques |
   | `developer-product` | read, write | créer les objets à 9 Robux |
   | `game-pass` | read, write | créer les passes |

5. Laisse « Restrict IP addresses » **décoché**. Mets une date d'expiration
   (par exemple dans 30 jours).
6. Touche **Save & Generate key** et copie la clé.
7. **Ne colle jamais la clé dans la conversation.** Claude ouvre un formulaire
   sécurisé : la clé est enregistrée dans ton environnement Claude, et Claude ne
   la voit jamais. Tu peux la supprimer à tout moment sur la même page Roblox.

### Étape 3 — Claude publie et teste

Claude lance `python3 tools/roblox.py deploy`. Cette commande :

1. crée les 3 Developer Products et les 2 Game Passes à 9 Robux (s'ils n'existent pas) ;
2. construit le jeu et le publie sur ton expérience ;
3. lance les tests automatiques dans un serveur Roblox et affiche le résultat.

### Étape 4 — Tu testes sur ton iPhone

Ouvre `https://www.roblox.com/games/<Place ID>` dans Safari, puis touche **Jouer** :
le jeu s'ouvre dans l'app Roblox. Tant que l'expérience est privée, toi seul peux y jouer.

- [ ] La ville apparaît avec le bouton rouge, et la barre de gauche (🛒 SHOP, 💊, 🛡️, ❤️).
- [ ] Appuie longuement sur le bouton rouge : le compte à rebours démarre.
- [ ] Les trois catastrophes fonctionnent : météorites, inondation, séisme.
- [ ] Si tu survis, tu gagnes 10 pièces (affichées en haut à droite et dans la boutique).
- [ ] La boutique s'ouvre et se ferme, et on peut faire défiler les objets.
- [ ] Achat **avec des pièces** : le compteur de l'objet augmente.
- [ ] Touche 💊 après avoir perdu de la vie : tu es soigné.
- [ ] Touche 🛡️ : une bulle te protège 8 secondes.
- [ ] Quitte le jeu puis reviens : tes pièces et tes objets sont toujours là.
- [ ] Boutons **R$** : la fenêtre d'achat Roblox s'ouvre. Touche **Annuler**.

> ⚠️ Dans ton propre jeu publié, un achat en Robux est **réel**, même pour toi :
> annule la fenêtre, sauf si tu veux vraiment l'acheter.

Avant de rendre le jeu public et de vendre des objets, vérifie avec un parent les
conditions de Roblox : questionnaire de maturité, paramètres de l'expérience,
règles de monétisation.

---

## 🛒 La boutique

Tout s'achète **avec des Robux ou avec les pièces gagnées en jeu**, sauf les
deux passes. Le jeu reste entièrement jouable gratuitement.

| Objet | Type Roblox | Pièces | Robux | Effet |
|---|---|---|---|---|
| 💊 Medkit | Developer Product | 25 | 9 | Rend toute la vie |
| 🛡️ Shield | Developer Product | 40 | 9 | Invincible pendant 8 secondes |
| ❤️ Second Chance | Developer Product | 60 | 9 | Sauve automatiquement d'un coup mortel |
| ⚡ Meteor Blaster | Game Pass | — | 9 | Détruit la météorite ou le débris le plus proche (protège tout le monde) |
| 💰 2x Coins | Game Pass | — | 9 | Pièces doublées à chaque survie |

- Les noms, descriptions et prix sont dans `src/ReplicatedStorage/ShopItems.json`.
- Les numéros Roblox des produits sont dans `src/ReplicatedStorage/ProductIds.json`
  (rempli automatiquement par `tools/roblox.py products`).
- Le **Meteor Blaster** n'est pas une arme contre les joueurs : il vise
  automatiquement ce qui tombe du ciel. Un simple appui suffit, même sur téléphone.

**Sécurité des achats** : tout est vérifié par le serveur. Chaque achat en Robux
est enregistré avec son numéro de reçu. Il n'est donc jamais donné deux fois.
Si la sauvegarde échoue, l'achat est annulé, puis Roblox le redonne plus tard :
le joueur ne perd jamais ses Robux.

## 💾 Sauvegardes

Sont sauvegardés : les pièces, les objets, le nombre de manches jouées et de
survies, et les derniers reçus d'achat. La sauvegarde se fait toutes les
90 secondes, quand le joueur quitte et quand le serveur s'arrête. Si le
chargement échoue, le joueur est prévenu, et on n'écrase jamais ses anciennes données.

---

## 🗂️ Organisation du projet

```
default.project.json        description du jeu pour Rojo (+ réglages caméra et lumière)
deploy.json                 Universe ID et Place ID
src/
  ReplicatedStorage/
    ShopItems.json          objets de la boutique (textes, prix)
    ProductIds.json         numéros Roblox des produits
    ShopConfig.lua          lecture de la boutique (serveur + joueurs)
    Remotes.lua             communication joueurs <-> serveur
  ServerScriptService/
    Main.server.lua         démarre tout dans le bon ordre
    Modules/
      CityGenerator.lua     la ville
      DataManager.lua       sauvegardes
      DamageService.lua     dégâts, bouclier, seconde chance
      DisasterManager.lua   les catastrophes
      RoundManager.lua      les manches et les récompenses
      ShopManager.lua       achats, reçus, passes, Meteor Blaster
  StarterPlayer/StarterPlayerScripts/
    GameUI.client.lua       bandeau, compte à rebours, pièces, tremblement
    ShopUI.client.lua       boutique, barre d'objets, notifications
tests/smoke.luau            tests automatiques (exécutés dans un serveur Roblox)
tools/roblox.py             build, produits, publication, tests
```

**Réglages faciles** : `RoundManager.Settings` (compte à rebours, pause,
récompense) et le haut de `DisasterManager` (zone, hauteur de l'eau).

**Ajouter une catastrophe** : écris ses fonctions `start(ctx)` et `stop(ctx)` dans
`DisasterManager`, puis ajoute une ligne dans `DisasterManager.List`.

**Avec un ordinateur un jour ?** `python3 tools/roblox.py build` crée
`build/DontPressTheButton.rbxlx`, un fichier qui s'ouvre directement dans Roblox Studio.

## ✅ Vérifié avant publication

- Les 12 fichiers Luau compilent avec le compilateur officiel Luau, et l'analyseur ne
  signale que les noms propres à Roblox (`game`, `Instance`…).
- Rojo construit bien le jeu : 1 Script, 2 LocalScripts, 10 ModuleScripts, avec la
  caméra en troisième personne et l'éclairage `Future`.
- Les tests de `tests/smoke.luau` (ville, reçus d'achat, pièces, bouclier, une manche
  de chaque catastrophe, double appui) tournent dans un vrai serveur Roblox dès que
  la clé API est en place.

## 🔜 Prochaines idées (v0.3)

- 4 nouvelles catastrophes : tornade, explosion, sol qui s'effondre, monstre.
- Sons et musique.
- Miniature, icône et description pour la publication.
