# DON'T PRESS THE BUTTON — prototype v0.1

Jeu Roblox de survie multijoueur. Un bouton rouge géant trône au milieu d'une
ville. Quand un joueur appuie dessus, une catastrophe tirée au sort se déclenche :
il faut survivre pour gagner des pièces.

**Contenu de la v0.1**

- Une petite ville : routes, place centrale, 8 bâtiments avec fenêtres, échelles
  et toits, lampadaires, éclairage réaliste.
- Un bouton rouge géant (touche **E**, ou appui long sur mobile).
- Un compte à rebours de 15 secondes avant chaque catastrophe.
- 3 catastrophes : **météorites**, **inondation**, **séisme**.
- Des dégâts et la détection des survivants.
- 10 pièces pour chaque survivant (pas encore sauvegardées).
- Une interface : catastrophe, conseil, temps restant et pièces.

La boutique (achats à 9 Robux) arrivera en v0.2, une fois les manches testées.

---

## 1. Les 3 scripts et leur emplacement

| Fichier | Type d'objet dans Studio | Emplacement dans Explorer |
|---|---|---|
| [`CityGenerator.server.lua`](ServerScriptService/CityGenerator.server.lua) | **Script** | `ServerScriptService` |
| [`RoundManager.server.lua`](ServerScriptService/RoundManager.server.lua) | **Script** | `ServerScriptService` |
| [`GameUI.client.lua`](StarterPlayer/StarterPlayerScripts/GameUI.client.lua) | **LocalScript** ⚠️ | `StarterPlayer` > `StarterPlayerScripts` |

> ⚠️ `GameUI` doit être un **LocalScript**. Si c'est un Script normal,
> l'interface ne s'affichera jamais.

Dans Studio, le nom de l'objet ne contient pas l'extension : appelle-les
simplement `CityGenerator`, `RoundManager` et `GameUI`.

## 2. Installation dans Roblox Studio (sur PC ou Mac)

1. Ouvre Roblox Studio, clique sur **New**, puis choisis **Baseplate**.
2. Onglet **View** : active **Explorer** et **Properties**.
3. Dans Explorer, ouvre `Workspace` et supprime `Baseplate` (la ville a son propre sol).
4. Clic droit sur `ServerScriptService` > **Insert Object** > **Script**.
   Renomme-le `CityGenerator`, efface le code par défaut, colle le contenu du fichier.
5. Pareil pour `RoundManager` (un deuxième **Script** dans `ServerScriptService`).
6. Ouvre `StarterPlayer`. Clic droit sur `StarterPlayerScripts` > **Insert Object** >
   **LocalScript**. Renomme-le `GameUI` et colle le contenu du fichier.
7. **File** > **Save to Roblox** pour ne rien perdre.

**Astuce pour copier depuis GitHub :** ouvre le fichier, clique sur le bouton
**Raw** (ou sur l'icône « copier »), sélectionne tout, copie, puis colle dans Studio.

## 3. La caméra (troisième personne)

Dans Explorer, clique sur `StarterPlayer`, puis règle dans **Properties** :

| Propriété | Valeur |
|---|---|
| `CameraMode` | `Classic` |
| `CameraMaxZoomDistance` | `60` (assez loin pour voir arriver les météorites) |
| `EnableMouseLockOption` | coché (permet le Shift Lock sur PC) |

Tu conserves ainsi la caméra classique de Roblox en troisième personne.

## 4. Tester

**Seul :**

1. Clique sur **Play**.
2. La fenêtre **Output** (onglet View) doit afficher `CITY GENERATOR: READY`
   puis `ROUND MANAGER: READY`.
3. Approche-toi du bouton rouge et appuie sur **E**.
4. Lis la catastrophe annoncée, mets-toi à l'abri pendant le compte à rebours.
5. Survis jusqu'à la fin : tu dois recevoir 10 pièces.

**À plusieurs :** onglet **Test** > **Server & Clients** > choisis 2 à 4 joueurs >
**Start**. Vérifie que tout le monde voit la même catastrophe et que seuls les
survivants reçoivent des pièces.

### Checklist de validation

- [ ] La ville apparaît (routes, bâtiments, échelles jaunes, lampadaires, bouton).
- [ ] Le bouton affiche « PRESS THE BUTTON » quand on s'en approche.
- [ ] Après l'appui, le bouton devient rouge foncé et ne peut plus être pressé.
- [ ] Le compte à rebours part de 15 et annonce la catastrophe.
- [ ] **Météorites** : des cercles rouges apparaissent, puis les météorites explosent dessus.
- [ ] **Inondation** : l'eau monte, on perd de la vie la tête sous l'eau, on est
      en sécurité sur un toit (monter par l'échelle jaune).
- [ ] **Séisme** : la caméra tremble, des gravats tombent autour des bâtiments.
- [ ] Un joueur mort pendant la manche ne gagne rien.
- [ ] Les survivants gagnent exactement 10 pièces (classement + interface).
- [ ] La carte est nettoyée et le bouton redevient rouge vif après la manche.
- [ ] Appuyer à plusieurs en même temps ne lance qu'une seule manche.
- [ ] L'interface reste lisible sur un écran de téléphone
      (dans Studio : onglet **Test** > **Device** pour simuler un mobile).

## 5. Les réglages faciles

En haut de `RoundManager`, tu peux modifier :

| Réglage | Valeur | Effet |
|---|---|---|
| `COUNTDOWN_TIME` | `15` | secondes pour se mettre à l'abri |
| `INTERMISSION_TIME` | `8` | pause avant que le bouton soit de nouveau disponible |
| `SURVIVOR_REWARD` | `10` | pièces par survivant |
| `FLOOD_LEVEL` | `16` | hauteur de l'eau (le toit le plus bas est à 26) |

La durée, les dégâts et la fréquence de chaque catastrophe sont dans sa propre
fonction (`startMeteors`, `startFlood`, `startEarthquake`).

## 6. Ajouter une nouvelle catastrophe

1. Dans `RoundManager`, écris une fonction `startMaCatastrophe(ctx)`.
   Mets tout ce que tu crées dans `ctx.Folder` (c'est nettoyé à la fin) et
   arrête tes boucles quand `ctx.Active` devient `false`.
2. Si besoin, écris une fonction `stopMaCatastrophe(ctx)` pour l'effet de fin.
3. Ajoute une ligne dans le tableau `DISASTERS` :

```lua
{
	Name = "TORNADO",
	Hint = "Hide behind a building!",
	Duration = 25,
	Start = startTornado,
	Stop = stopTornado, -- facultatif
},
```

## 7. Ce qui a été corrigé par rapport au plan d'origine

- **RoundManager écrit en entier** : le « Code 2 » manquait.
- **4 bâtiments étaient posés au milieu des routes** : ils ont été décalés sur le côté.
- **Échelles ajoutées** : sans elles, impossible de monter sur un toit, donc
  impossible de survivre à l'inondation.
- **Lampadaires ajoutés** : ils étaient annoncés mais absents du code.
- **Fenêtres sur les quatre façades** : la dernière rangée de fenêtres
  dépassait du toit.
- **La ville n'est placée dans le jeu qu'une fois terminée**, et RoundManager
  l'attend : l'ordre de démarrage des scripts ne peut plus casser le bouton.
- **L'interface lit l'état du jeu via des attributs** (dossier
  `ReplicatedStorage > GameState`, créé automatiquement) : un joueur qui arrive en
  pleine manche voit tout de suite le bon message. L'ancien GameUI affichait
  « SURVIVE! » même pendant l'attente.
- **Un seul appui compte** : un verrou empêche deux manches simultanées, et la
  carte est nettoyée même si une catastrophe plante.
- **Emoji des pièces** : 🪙 remplacé par 💰, mieux pris en charge.

## 8. Prochaine étape : la v0.2 (boutique)

- Pistolet, vie supplémentaire, revive et bouclier à 9 Robux.
- Vérification des achats côté serveur (`ProcessReceipt`).
- Sauvegarde des pièces et des objets (DataStore).
- Interface de boutique animée, avec effets sonores.

Le jeu restera entièrement jouable gratuitement : les achats seront facultatifs.
