# J.A.R.V.I.S. — Just A Rather Very Intelligent System

Assistant personnel IA en français, avec une interface holographique façon laboratoire :
réacteur central animé, commande vocale, mémoire persistante, gestion des tâches, recherche web
et moteurs IA interchangeables (Claude, OpenAI ou **OpenJarvis** en local).

## Démarrage rapide

```bash
cd jarvis
cp .env.example .env        # puis renseignez au moins une clé (voir ci-dessous)
npm install
npm run dev                 # interface : http://localhost:5173 · API : http://127.0.0.1:8787
```

En production : `npm run build && npm start`, puis ouvrez http://127.0.0.1:8787.

## Utiliser JARVIS sur iPhone

Le serveur tourne sur votre ordinateur, et l'iPhone l'ouvre comme une application.
Le micro de Safari exige une adresse **https** : le plus simple est [Tailscale](https://tailscale.com) (gratuit, privé).

1. Dans `.env`, définissez `JARVIS_ACCESS_TOKEN` (un mot secret long), puis lancez `npm run build && npm start`.
2. Installez Tailscale sur l'ordinateur et l'iPhone (même compte), puis lancez `tailscale serve --bg 8787` sur l'ordinateur.
3. Sur l'iPhone, ouvrez dans Safari l'adresse `https://…ts.net` affichée par Tailscale.
4. Bouton Partager › **Sur l'écran d'accueil** : JARVIS s'ouvre alors en plein écran avec son icône.
5. Au premier lancement, JARVIS demande le jeton d'accès. Il est mémorisé sur l'iPhone.

Sans Tailscale, `cloudflared tunnel --url http://localhost:8787` crée une adresse https temporaire **publique** : le jeton est alors indispensable.



Les clés vivent **uniquement** dans `jarvis/.env`, lu par le serveur. Le navigateur ne les voit jamais.

| Moteur | Configuration | Remarques |
|---|---|---|
| **Claude** (par défaut) | `ANTHROPIC_API_KEY` | Recherche web intégrée, outils, réflexion adaptative. Modèle par défaut `claude-opus-5-5`. |
| **OpenAI** | `OPENAI_API_KEY` | Toute API compatible OpenAI (`OPENAI_BASE_URL`). |
| **OpenJarvis** (local, gratuit) | Installez [OpenJarvis](https://github.com/open-jarvis/OpenJarvis), puis lancez `jarvis serve` | Tout reste sur votre machine. JARVIS utilise son API compatible OpenAI sur le port 8000. |

On change de moteur à chaud dans **SETTINGS**. Pour ajouter un fournisseur, il suffit d'une entrée
dans `server/src/providers/index.ts`.

### Installer OpenJarvis (optionnel)

L'installeur télécharge tout seul Python (via uv), Ollama et un petit modèle de départ (environ 3 minutes).

```bash
curl -fsSL https://open-jarvis.github.io/OpenJarvis/install.sh | bash   # macOS · Linux · WSL2
```
```powershell
irm https://open-jarvis.github.io/OpenJarvis/install.ps1 | iex          # Windows (PowerShell)
```

Vous pouvez lire le script avant de l'exécuter ([guide officiel](https://open-jarvis.github.io/OpenJarvis/getting-started/install/#review-before-you-run)).
Vérifiez l'installation avec `jarvis doctor`, puis lancez l'API dont JARVIS a besoin :

```bash
jarvis serve        # API compatible OpenAI sur http://127.0.0.1:8000/v1 — laissez ce terminal ouvert
```

Mettez ensuite `AI_PROVIDER=openjarvis` dans `.env`, ou choisissez « OpenJarvis (local) » dans SETTINGS.
Le modèle de départ est petit : pour un meilleur français, installez un modèle plus capable
(au moins 16 Go de mémoire), par exemple `~/.openjarvis/.scripts/pull-model.sh qwen3.5:9b`.
Certains modèles locaux ne savent pas utiliser les outils : JARVIS répond alors quand même,
mais ne crée plus de tâches ni de souvenirs tout seul.

### Voix OpenJarvis : Whisper + Kokoro, en local

OpenJarvis fournit aussi la voix, sans clé et sans envoyer l'audio sur Internet :
- **Transcription** (Whisper) : marche aussi dans Firefox. L'écoute s'arrête seule après un court silence.
- **Synthèse** (Kokoro) : voix plus naturelle que celle du navigateur. JARVIS utilise la voix française `ff_siwis`.

Ces modules sont des options d'OpenJarvis (`speech` pour Whisper, `voice` pour Kokoro). On les
installe dans l'environnement Python créé par l'installeur (macOS / Linux) :

```bash
brew install espeak-ng                 # macOS ; sous Linux : sudo apt install espeak-ng (nécessaire à Kokoro pour le français)
source ~/.openjarvis/.venv/bin/activate
cd ~/.openjarvis/src
uv pip install -e ".[speech,voice]"
```

Sous Windows, les chemins diffèrent : suivez le [guide Windows d'OpenJarvis](https://open-jarvis.github.io/OpenJarvis/getting-started/windows-native/).

Dans `~/.openjarvis/config.toml`, section `[speech]`, gardez `tts_backend = "kokoro"` (valeur par défaut).
Relancez `jarvis serve`, puis dans **SETTINGS › Voix**, choisissez « OpenJarvis » pour la synthèse
et/ou la reconnaissance. SYSTEM indique si chaque service répond. En cas de panne, JARVIS repasse
automatiquement sur la voix du navigateur.
Le mot d'activation « Jarvis » reste géré par le navigateur (Chrome, Edge, Safari).

## Modules

| Module | Rôle |
|---|---|
| **Accueil** | Réacteur animé (veille / écoute / analyse / réponse), horloge, date, état de l'IA, notifications, priorités, historique. |
| **AI Chat** | Conversation en continu (streaming), contexte conservé, historique des conversations. |
| **Voice** | Micro en français, transcription en direct, réponse vocale, mot d'activation « Jarvis ». Voix du navigateur ou d'OpenJarvis. |
| **Tasks** | Tâches, rappels datés (annoncés à voix haute à l'échéance) et objectifs, avec progression. |
| **Memory** | Ce que JARVIS a le droit de retenir. Ajout, recherche, oubli, interrupteur global. |
| **Web Intel** | Recherche directe (DuckDuckGo + Wikipédia, ou Tavily) et analyse IA sourcée. |
| **Command** | Actions autorisées : briefing du jour, veille tech, plan d'objectifs, export des données, purge… |
| **System** | Diagnostic : serveur, moteurs IA, micro, synthèse vocale. |
| **Settings** | Moteur et modèle IA, nom d'appel, voix (choix, vitesse, hauteur), couleurs, particules. |

JARVIS agit par des **outils** côté serveur : créer, lister et terminer des tâches, mémoriser,
chercher sur le web et lire l'heure. Toute suppression passe par une **fenêtre de confirmation**.

## Voix

Par défaut, la voix utilise la Web Speech API du navigateur (aucune clé requise). Elle peut aussi passer par OpenJarvis (voir plus haut).
- **Reconnaissance** : Chrome, Edge ou Safari. Le micro exige `localhost` ou `https://`.
- **Synthèse** : JARVIS choisit automatiquement la meilleure voix française installée.
  Sur macOS, installez « Thomas (Amélioré) » dans Réglages › Accessibilité › Contenu énoncé pour une voix plus naturelle.

## Sécurité

- Clés API uniquement côté serveur (`.env`), jamais renvoyées au navigateur.
- Le serveur écoute sur `127.0.0.1` par défaut. Pour y accéder depuis votre téléphone, mettez
  `HOST=0.0.0.0` **et** un `JARVIS_ACCESS_TOKEN`, puis saisissez ce jeton dans SETTINGS.
- Aucune commande système n'est exécutée. Les entrées des outils sont validées côté serveur.
- La mémoire refuse les mots de passe et les numéros de carte. Les données sont stockées dans
  `data/jarvis-db.json` (permissions 600) et s'exportent depuis le Command Center.

## Architecture

```
jarvis/
├─ server/                 Node.js + Express + TypeScript
│  └─ src/
│     ├─ providers/        anthropic.ts · openai-compatible.ts (OpenAI, OpenJarvis, Ollama…)
│     ├─ routes/           chat (SSE) · mémoire · tâches · notifications · recherche · réglages · système · voix (OpenJarvis)
│     ├─ tools.ts          outils exécutés par l'IA (validés côté serveur)
│     ├─ persona.ts        personnalité de JARVIS
│     └─ lib/              stockage JSON, recherche web
└─ web/                    React 19 + Vite + Tailwind CSS 4 + Framer Motion
   └─ src/
      ├─ components/       Core (réacteur), Chat, Nav, TopBar, Background, Overlays…
      ├─ modules/          un fichier par module
      └─ hooks/            useJarvis (état global), useSpeech (voix), useAudioLevels (visualiseur)
```

Crédits : intégration locale prévue pour [OpenJarvis](https://github.com/open-jarvis/OpenJarvis) (Apache 2.0).
