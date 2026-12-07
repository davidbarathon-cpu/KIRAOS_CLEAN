# 📖 LIVRE DE BORD — KIRA OS

> Ce fichier est le journal de bord du projet, tenu par Claude à chaque session.
> Protocole de début de session : `git pull`, lire ce fichier en entier, puis proposer la suite.
> Ce fichier n'existait pas encore dans le dépôt au 08/07/2026 malgré les échanges précédents —
> il a été reconstruit ce jour-là à partir de l'historique Git et du code réel, puis tenu à jour
> à partir de là. **Nouvelle note du 25/07/2026** : ce fichier a de nouveau été perdu entre deux
> sessions (jamais poussé sur GitHub sous le nom `LIVRE_DE_BORD_KIRA.md`) — reconstruit une
> deuxième fois à partir d'une copie conservée par Claude, et déposé cette fois-ci dans
> `KIRA_CONTEXT.md` (fichier déjà présent mais vide dans le dépôt) pour éviter que ça se
> reproduise. **David : vérifie bien que ce fichier est commité et poussé sur GitHub après cette
> mise à jour.**

---

## 🧭 Contexte du projet

**Kira OS** est une application mobile assistant personnel / journal de bord, en **React Native
(Expo SDK 56)**, JavaScript. Le projet a pivoté tôt de Kotlin/Android Studio vers React Native
(décision confirmée par David). Le dépôt GitHub `davidbarathon-cpu/KIRAOS_CLEAN` fait foi entre
les sessions.

David est novice en programmation, communique en français, et veut un compagnon de dev proactif :
Claude propose la suite plutôt que d'attendre les instructions, livre du code complet et prêt à
copier, avec des guides d'installation clairs.

**Format de livraison actuel** : fichiers complets édités directement à partir du code réel du
dépôt (envoyé par David en upload quand Claude n'a pas accès direct à jour), livrés en ZIP par
lot avec un tableau simple "ce fichier → cet emplacement". Éviter les instructions de type
"ajoute cette ligne ici" — David préfère remplacer des fichiers entiers plutôt que d'éditer à la
main. Il faut explique la procedure de sauvegarde dans chaque zip.

---

## 📦 État du dépôt au 25/07/2026 (lot 56)

### Structure
```
KIRAOS_CLEAN/
├── App.js                     # Navigation + Quick Actions + WeatherFX global + Géo-Kira (lot 54)
├── KIRA_CONTEXT.md            # ← CE FICHIER, le livre de bord (anciennement vide)
├── AGENTS.md / CLAUDE.md      # Rappel : toujours consulter la doc Expo v56 avant de coder
├── screens/                   # 20 écrans (voir liste des modules plus bas)
├── components/                # Shared.js, KiraIcon.js, GeoKiraCard.js (lot 54), WeatherFX.js...
├── utils/                     # ~29 fichiers logique métier / API / storage
├── plugins/
├── widget/
└── assets/
```

### Modules livrés et fonctionnels
| Module | Écran | État |
|---|---|---|
| Accueil / Journal de bord | HomeScreen | ✅ météo live, agenda preview, prédictions Kira, grille modules |
| Agenda | AgendaScreen | ✅ Google Calendar OAuth réel (créer/lister/supprimer) |
| Santé | SanteScreen | ✅ interactif (lot 44) + Health Connect (lot 45), export PDF |
| Guitare & Chant | GuitareScreen | ✅ métronome son réel, suivi progression BPM, défi créatif du jour (lot 51), export PDF |
| Cuisine | CuisineScreen | ✅ recettes quotidiennes générées par IA, structure entrée/plat/dessert (lot 47) |
| Courses | CoursesScreen | ✅ ajout par Kira via chat |
| Météo | MeteoScreen | ✅ OpenWeatherMap réel + phases de lune calculées astronomiquement |
| Horoscope | HoroscopeScreen | ✅ vraie rotation quotidienne (lot 47), lié au profil |
| Notes | NotesScreen | ✅ ajout par Kira via chat |
| Potager | PotagerScreen | ✅ analyse photo IA + historique complet par plante + journal de bord (lot 53) |
| Parking | ParkingScreen | ✅ GPS réel + carte interactive (lot 42) |
| Actualités | ActualitesScreen | ✅ NewsAPI + GNews combinés |
| Traduction | TraductionScreen | ✅ DeepL / LibreTranslate / MyMemory au choix |
| Réveil | ReveilScreen | ✅ notifications natives réelles, édition d'alarme (lot 47) |
| Domotique | DomotiqueScreen | ✅ architecture par drivers (Démo, Philips Hue, Tuya/Smart Life) — **Home Assistant en projet, voir Prochaines pistes** |
| Modules personnalisés | CreerModuleScreen / ModulePersonnaliseScreen | ✅ créer un module sans coder |
| Chat Kira | KiraChatScreen | ✅ multi-IA, mémoire longue durée, voix, briefing audio, **Géo-Kira (lot 56)** |
| Écoute rapide | EcouteRapideScreen | ✅ reconnaissance vocale native via App Shortcut |
| Écoute permanente "Kira" | wakeWordService | ✅ Porcupine, mains libres (lot 43, le plus fragile techniquement) |
| Géo-Kira | GeoKiraCard (dans Paramètres) | ✅ notification d'arrivée à la maison par geofencing (lot 54) |
| Paramètres | ParametresScreen | ✅ 7 sections : Profil, Apparence, Modules, 🔑 API, Kira, Notifs, Sécurité |

### Retiré du projet
- **Musique / Spotify** (lot 36) : Spotify exige un compte Premium pour la Web API même en mode
  développeur — décision de retrait actée avec David.
- **Android Auto** (décidé le 08/07/2026) : catégories d'apps autorisées par Google trop
  restrictives pour un assistant généraliste comme Kira.

### Sécurité
- `secureStorage.js` (lot 30) : clés API, jetons OAuth et config Hue chiffrés via
  `expo-secure-store` (Android Keystore matériel).

### Bugs corrigés au fil des lots (à ne pas régresser)
- Incompatibilité Hermes avec Blob/FileReader.
- Breaking change `expo-notifications` (format `trigger` sans `type`).
- Dérive du métronome (scheduler auto-correcteur).
- `expo-av` déprécié → migration vers `expo-audio`.
- **Lot 49** : crash Health Connect sous New Architecture → `newArchEnabled: false`.
- **Lot 52** : le sélecteur de thème (Apparence) ne changeait en réalité rien en dehors de
  l'écran Paramètres depuis le lot 6 — corrigé sur 19 écrans + `App.js` via `useKiraTheme()`.
- **Lot 55** : textes obsolètes "arrivera avec le module micro" dans Notes/Courses corrigés
  (la fonctionnalité existait déjà depuis longtemps, seul le texte n'avait pas suivi).

---

## 🎯 Prochaines pistes (à discuter avec David — aucune décidée seule)

## 🏠 Piste actée avec David — Home Assistant (à faire une fois le serveur installé)

David va bientôt installer un serveur **Home Assistant** à la maison pour piloter sa domotique.
Objectif : que Kira s'y connecte et puisse commander les appareils à la demande dans le chat.

**Bonne nouvelle technique** : l'architecture par drivers posée dès le lot 14
(`utils/domotiqueDrivers.js`, interface commune `estConfigure / listerAppareils / allumer /
eteindre / reglerValeur`) a été pensée exactement pour ce cas — un `driverHomeAssistant.js`
s'intègre sans toucher à `DomotiqueScreen.js`, qui affiche déjà génériquement tous les drivers
du registre (voir comment les drivers Hue et Tuya se sont branchés sans aucune modification de
l'écran).

**Pourquoi Home Assistant est en réalité le cas le plus simple à intégrer** de tous les
écosystèmes domotique envisagés jusqu'ici :
- API REST locale bien documentée (`/api/services/<domain>/<service>`), authentification par
  jeton longue durée (créé une fois dans Home Assistant → Profil → Jetons d'accès longue durée),
  **aucun compte cloud, aucun OAuth** — plus simple que Google Agenda ou Tuya.
- Un seul driver Home Assistant peut exposer TOUS les appareils déjà connectés à Home Assistant
  (Zigbee, Wi-Fi, Tuya, Hue, etc.) — potentiellement plus utile à terme que les drivers Hue/Tuya
  actuels pris séparément.
- Pur JavaScript (fetch HTTPS), **aucun rebuild natif nécessaire**.

**Ce qu'il faudra à David avant qu'on puisse commencer** :
1. Le serveur Home Assistant installé et accessible sur le réseau local (adresse IP ou nom
   d'hôte, ex: `homeassistant.local:8123`).
2. Un jeton d'accès longue durée créé depuis son profil Home Assistant.
3. Si le téléphone doit y accéder depuis l'extérieur du domicile (pas seulement en Wi-Fi
   maison) : Home Assistant Cloud (Nabu Casa, payant) ou une configuration d'accès distant côté
   serveur — à voir avec David selon son usage réel, pas la priorité pour une V1 locale.

**Ne pas commencer avant que David confirme le serveur en place et donne l'adresse + le jeton.**

---

Par rapport au cahier des charges d'origine, il reste principalement :
1. ~~Petites retouches de texte (Notes/Courses)~~ ✅ fait au lot 55.
2. Éventuellement republier un module Musique via un autre fournisseur (YouTube Music, Deezer)
   si David souhaite le remplacer un jour.
3. Éventuellement un driver TP-Link Kasa pour la Domotique — **piste probablement obsolète
   maintenant que Home Assistant arrive** (Home Assistant peut déjà piloter des appareils Kasa
   lui-même une fois connecté à lui). À reconsidérer seulement si David veut un accès Kasa
   indépendant de Home Assistant.
4. ~~Widget plein écran~~ ✅ fait au lot 41.
5. ~~Carte interactive réelle + GPS pour le Parking~~ ✅ fait au lot 42.
6. ~~Écoute permanente du mot "Kira"~~ ✅ fait au lot 43.
7. ~~Module Santé statique~~ ✅ fait aux lots 44-45 (interactif + Health Connect).
8. **Android Auto : abandonné**, décision actée avec David le 08/07/2026.
9. ~~Notification d'arrivée à la maison~~ ✅ fait aux lots 54 (geofencing) et 56 (exploité dans
   le chat).
10. **Home Assistant** ✅ voir bloc dédié ci-dessus — en attente du serveur physique.
11. Non exploré : historique `geokira_historique` (posé au lot 54) pourrait aussi déclencher
    automatiquement une "scène domotique" à l'arrivée (allumer les lumières via Hue/Tuya, ou
    Home Assistant une fois branché) — idée à proposer à David plus tard, pas demandée.

---

## 📝 Historique des sessions

### 25/07/2026 — Lot 56 : Géo-Kira exploité dans le chat
Suite directe du lot 54 — l'historique des arrivées/sorties détectées par le geofencing devient
utilisable par Kira, en mode IA comme en mode hors-ligne. **Aucun rebuild natif.**

**Fonctionnement :**
- Nouvelle intention directe : "Kira, quand suis-je rentré ?" (et variantes) → liste les 5
  dernières arrivées détectées, avec date et heure. Fonctionne identiquement en mode IA ou
  hors-ligne (action directe avant l'appel IA, même mécanique que les actualités/la traduction).
- Contexte passif : la dernière arrivée détectée est injectée dans le prompt système envoyé à
  l'IA en ligne, pour que Kira puisse s'en servir spontanément dans une conversation.

**Fichiers créés :**
- `utils/geoKiraBriefing.js` — détection d'intention + génération des réponses/contexte à
  partir de `geokira_historique` (posé au lot 54).

**Fichiers modifiés :**
- `screens/KiraChatScreen.js` — nouvelle action directe dans `send()`.
- `utils/aiCaller.js` — `buildSystemPrompt()` inclut la dernière arrivée si disponible.

### 25/07/2026 — Lot 55 : correctif de texte (Notes & Courses)
Les deux derniers textes 🚧 obsolètes repérés le 08/07/2026 ("arrivera avec le module micro")
corrigés — la fonctionnalité existait déjà depuis longtemps (dictée vocale + saisie via le chat),
seul le texte affiché n'avait jamais été mis à jour. Purement cosmétique, aucun rebuild.

**Fichiers modifiés :**
- `screens/NotesScreen.js`
- `screens/CoursesScreen.js`

### 25/07/2026 — Lot 54 : Géo-Kira (notification d'arrivée à la maison)
Fonctionnalité du cahier des charges d'origine (module Domotique / vie quotidienne) — Kira
prévient désormais quand tu arrives à la maison, sans action manuelle.

**Choix technique** : `expo-location` (déjà présent depuis le lot 42) + nouveau module
`expo-task-manager`, via le "geofencing" natif Android (`Location.startGeofencingAsync`).
Android surveille lui-même la zone domicile en tâche de fond légère — pas de suivi GPS actif en
continu, donc impact batterie minime. Fonctionne même app fermée ou téléphone verrouillé.

**Fonctionnement :**
- Nouvelle carte "📍 Géo-Kira" dans Paramètres → 🌟 Kira.
- Bouton "Utiliser ma position actuelle comme domicile" (même logique de géolocalisation
  inversée que le module Parking du lot 42).
- Rayon de détection réglable : 100 / 200 / 500 m.
- Une fois activé : notification "🏠 Bon retour, {prénom} !" à chaque entrée dans la zone.
  Les entrées/sorties sont aussi consignées dans un historique léger (`geokira_historique`,
  50 dernières entrées).

**Fichiers créés :**
- `utils/geoKira.js` — logique domicile/permissions/démarrage-arrêt du geofencing.
- `utils/geofencingTask.js` — définition de la tâche de fond Android (importée au tout début de
  `App.js`, avant le composant, règle stricte d'expo-task-manager).
- `components/GeoKiraCard.js` — carte UI autonome insérée dans Paramètres.

**Fichiers modifiés :**
- `App.js` — import de `geofencingTask.js` en tête de fichier + relance automatique de la
  surveillance au démarrage si Géo-Kira était déjà actif.
- `screens/ParametresScreen.js` — ajout de `<GeoKiraCard />` dans la section Kira.
- `app.json` — permission `ACCESS_BACKGROUND_LOCATION` + plugin `expo-location` enrichi
  (`isAndroidBackgroundLocationEnabled: true`).
- `package.json` — dépendance `expo-task-manager`.

**⚠️ Rebuild natif obligatoire** (nouveau module `expo-task-manager` + permission de
localisation en arrière-plan) — build à faire avec `eas build`, comme aux lots 41/42/43.

### 11/07/2026 — Lot 53 : Journal de bord du Potager
Idée "Journal de bord du Potager" de la liste de David — vient compléter naturellement le
système d'historique par plante construit au lot 47. **Aucun rebuild natif.**

**Fonctionnement :** en ouvrant une plante suivie, en plus des analyses photo :
- Date de plantation modifiable (appui sur "🌱 Date de plantation non renseignée" ou sur la date
  déjà saisie pour la corriger).
- Trois boutons de journal rapide : **💧 Arrosé**, **✂️ Taillé**, **📝 Note** (observation libre,
  ex: "une feuille jaunit à la base") — chacun ajoute une entrée légère à l'historique, affichée
  distinctement des analyses IA complètes.
- L'historique mélange donc maintenant analyses photo ET évènements du quotidien, dans l'ordre
  chronologique.

**Fichiers modifiés :**
- `screens/PotagerScreen.js` — boutons de journal rapide, édition de la date de plantation,
  distinction visuelle évènement/analyse dans l'historique.

### 11/07/2026 — Lot 52 : correctif majeur — le sélecteur de thème ne servait à rien
En creusant l'idée "Kira personnalisable" de la liste de David, découverte d'un bug de fond
resté invisible depuis le début du projet : **le sélecteur de thème (Cosmos/Aurora/Sunset) et
la couleur d'accent dans Paramètres → Apparence ne changeaient en réalité RIEN en dehors de
l'écran Paramètres lui-même**. 19 écrans sur 20 appelaient `getTheme('cosmos')` en dur au lieu
de lire le thème choisi par l'utilisateur, et `App.js` figeait aussi la couleur de la barre de
statut et du fond de navigation sur Cosmos.

**Aucun rebuild natif** — que du JS, mais gros volume de fichiers touchés (mécanique, pas
risqué).

**Correctif :**
- Nouveau hook `utils/useTheme.js` (`useKiraTheme()`) : lit `prefs.theme`/`prefs.accent` et se
  réactualise à chaque fois que l'écran reprend le focus.
- Remplacement scripté de `const theme = getTheme('cosmos');` par `const theme = useKiraTheme();`
  dans les 19 écrans concernés.
- `App.js` : la couleur de la barre de statut et le fond de transition entre écrans suivent
  maintenant aussi le thème choisi (lu une fois au démarrage de l'app).

**Fichiers créés :**
- `utils/useTheme.js`

**Fichiers modifiés (20) :** `App.js` + 19 écrans.

### 11/07/2026 — Lot 51 : Mode Hasard Créatif (défis guitare/chant)
Troisième idée de la liste de David (catégorie 🟢). **Aucun rebuild natif** — que du JS.

**Fonctionnement :** une nouvelle carte "🎲 Défi créatif du jour" dans le module Guitare & Chant
(onglet Exercices), sous le "Plan Kira" existant. Un défi différent par jour, propre à l'onglet
actif (guitare ou chant) — 12 défis guitare et 10 défis chant, rotation déterministe par date,
plus un bouton 🔄 pour en tirer un nouveau à la demande. Bouton "Je l'ai relevé !" pour un petit
côté gamifié, mémorisé pour la journée.

**Fichiers créés :**
- `utils/defisCreatifs.js`

**Fichiers modifiés :**
- `screens/GuitareScreen.js` — carte défi + logique de chargement/validation.

### 11/07/2026 — Lot 50 : Mode Économie de batterie
Deuxième idée de la liste de David (catégorie 🟢). **Aucun rebuild natif** — que du JS.

**Fonctionnement :** nouveau switch dans Paramètres → Apparence → "🔋 Mode Économie de
batterie". Une fois activé :
- L'icône animée de Kira (pulsations, rotation, halo, étincelles) devient statique **partout**.
- Les animations météo (pluie, givre...) sont coupées.
- L'horloge de l'accueil se rafraîchit toutes les 2 minutes au lieu de toutes les 30 secondes.

**Fichiers modifiés :**
- `components/KiraIcon.js` — nouvelle prop `modeEco`.
- `components/Shared.js`, `components/WeatherFX.js`, `screens/ParametresScreen.js`,
  `screens/KiraChatScreen.js`, `screens/EcouteRapideScreen.js`, `screens/HomeScreen.js`.

### 11/07/2026 — Lot 49 : correctif crash Health Connect (New Architecture)
David a testé le lot 48 et remonte un crash au moment de se connecter à Santé Connect
(`kotlin.UninitializedPropertyAccessException` sur `requestPermission`).

**Diagnostic** : bug connu upstream de `react-native-health-connect` (issue #214), touchant
spécifiquement les projets utilisant la **New Architecture** de React Native. Notre projet
n'avait jamais réglé `newArchEnabled` explicitement, donc utilisait la valeur par défaut du SDK
56 : activée.

**Correctif appliqué** : `"newArchEnabled": false` dans `app.json`.

**⚠️ Pas garanti à 100%** — bug upstream documenté sans correctif officiel confirmé ; piste la
plus probable au vu du contexte technique.

**⚠️ Rebuild natif nécessaire.**

### 11/07/2026 — Lot 48 : Kira-Podcast (briefing audio)
Premier lot de la liste d'idées transmise par David. **Aucun rebuild natif** — réutilise
`expo-speech`, déjà présent. Concrétise une partie du cahier des charges d'origine : le résumé
matinal parlé.

**Fonctionnement :**
- Bouton 🎙️ dans la barre d'état de l'accueil → compose un texte à partir des données déjà
  affichées (météo, agenda du jour, sommeil/hydratation, dicton) et le lit à voix haute.
- Accessible aussi depuis le chat : "fais-moi mon briefing" (ou variantes).

**Fichiers créés :**
- `utils/kiraBriefing.js`

**Fichiers modifiés :**
- `screens/HomeScreen.js`, `utils/kiraIntents.js`, `screens/KiraChatScreen.js`

### 11/07/2026 — Lot 47 : corrections suite aux premiers tests réels
David a testé les lots 41-46 et remonte 6 problèmes concrets. Session de correction pure,
**aucun rebuild natif nécessaire**.

**1. Health Connect détecté comme "non installé" alors qu'il l'est** — `initialize()` n'était
jamais appelé avant `requestPermission()`. Corrigé + diagnostic `getSdkStatus()` plus précis.

**2. Cuisine : toujours la même recette** — bouton régénération cassé + rotation hors-ligne trop
limitée (7 valeurs). Corrigés. Ajout structure entrée/plat/dessert.

**3. Horoscope toujours identique** — jamais eu de logique de variation. Nouveau
`utils/horoscopeCaller.js` (génération IA ou rotation par date) + bouton régénérer.

**4. Potager** — nom modifiable, suppression de plante, vrai historique par plante (tableau
complet au lieu d'un seul champ écrasé), prompt d'analyse plus tolérant, photo meilleure qualité.

**5. Réveil : impossible de modifier l'heure, "rien ne sonne"** — édition d'alarme ajoutée
(n'existait pas). Clarification texte : notification programmée réelle, mais pas un moteur
d'alarme façon appli "Horloge" (pas de sonnerie en boucle qui ignore le mode silencieux).

**6. Sauvegarde Git** — `COMMENT_SAUVEGARDER.md` fourni.

**Fichiers créés :** `utils/horoscopeCaller.js`

**Fichiers modifiés :** `utils/healthConnectService.js`, `utils/cuisineCaller.js`,
`utils/plantAnalyzer.js`, `screens/CuisineScreen.js`, `screens/HoroscopeScreen.js`,
`screens/PotagerScreen.js`, `screens/ReveilScreen.js`, `screens/SanteScreen.js`,
`screens/ParametresScreen.js`

### 08/07/2026 — Lot 46 : Driver Tuya / Smart Life pour la Domotique
**✅ Aucun rebuild natif** — API cloud (HTTPS + signature HMAC-SHA256 via `crypto-js`, 100% JS).

**Pourquoi le cloud plutôt qu'une approche locale** : le protocole local Tuya demande une
extraction de clé secrète par appareil + de vraies connexions TCP brutes (aurait demandé
`react-native-tcp-socket`, un nouveau module natif). Le cloud officiel reste plus simple.

**⚠️ Limite propre à Tuya** : l'essai gratuit d'IoT Core (1 mois) doit être prolongé
manuellement depuis leur interface, sinon les appels API s'arrêtent.

**Fonctionnement :** driver `driverTuya` respectant l'architecture par drivers du lot 14 —
`DomotiqueScreen.js` n'a eu besoin d'aucune modification. Gestion automatique du jeton (2h).
Détection automatique des "codes DP" marche/arrêt et luminosité par appareil.

**Fichiers créés :** `utils/driverTuya.js`

**Fichiers modifiés :** `utils/domotiqueDrivers.js`, `screens/ParametresScreen.js`,
`package.json`.

### 08/07/2026 — Lot 45 (étape 2/2) : Connexion Health Connect
Health Connect est le point central où Fitbit/Garmin/Samsung Health/Withings peuvent tous écrire
leurs données — une seule intégration suffit pour tous, au lieu d'une par marque.

**Choix technique** : `react-native-health-connect` + `expo-build-properties`
(`minSdkVersion=26` requis).

**Fonctionnement :** bandeau connecté/déconnecté dans Santé, synchronisation auto au focus (pas,
calories, FC, sommeil, poids). La saisie manuelle du lot 44 reste disponible en complément.

**Fichiers créés :** `utils/healthConnectService.js`, `plugins/withHealthConnectManifest.js`

**Fichiers modifiés :** `screens/SanteScreen.js`, `screens/ParametresScreen.js`, `app.json`,
`package.json`

**⚠️ Rebuild natif** — recommandé de grouper avec les lots 41+42, garder le lot 43 séparé.

### 08/07/2026 — Lot 44 (étape 1/2) : Santé réellement interactive — sans API externe
Le module Santé était 100% statique depuis le début. **Aucun rebuild natif requis.**

**Corrections/ajouts :** objectifs (Profil) enfin connectés aux anneaux (bug de fond corrigé),
ajout d'eau en un geste, saisie manuelle, vrai historique quotidien avec rollover automatique à
minuit (`sante_historique`, 90 jours), mini graphique 7 jours, conseil Kira dynamique.

**Fichiers créés :** `utils/santeManager.js`

**Fichiers modifiés :** `utils/storage.js`, `screens/SanteScreen.js`, `screens/HomeScreen.js`,
`screens/ParametresScreen.js`, `utils/widgetUpdater.js`

### 08/07/2026 — Lot 43 : Écoute permanente du mot "Kira" (mains libres)
**⚠️ Le lot le plus complexe et le plus fragile à ce jour.** Trois dépendances natives empilées :
`@picovoice/porcupine-react-native` (+ `react-native-voice-processor`) pour la détection 100%
locale du mot-clé, `react-native-background-actions` pour le service de premier plan (notification
persistante non masquable, imposée par Android), et un plugin Expo local
`plugins/withPorcupineAssets.js` pour copier les fichiers du mot-clé au build.

**Mot de réveil "Kira" en français** créé par David via Picovoice Console (étape humaine
obligatoire).

**Limites honnêtes** : notification persistante obligatoire, consommation batterie notable,
écran verrouillé peut bloquer l'ouverture directe (notification prend le relais).

**Fichiers créés :** `utils/wakeWordService.js`, `plugins/withPorcupineAssets.js`,
`assets/porcupine/`

**Fichiers modifiés :** `utils/apiKeys.js`, `screens/ParametresScreen.js`, `app.json`,
`package.json`

**⚠️ Rebuild natif — recommandé de traiter ce lot SEUL, séparément des autres.**

### 08/07/2026 — Lot 42 : Parking GPS réel + carte interactive
`react-native-maps` + `expo-location`. Bouton position actuelle (géolocalisation inversée),
carte interactive sombre, distance en temps réel (Haversine), bouton guidage Google Maps.
Rétrocompatible avec les anciennes positions saisies à la main.

**Fichiers modifiés :** `screens/ParkingScreen.js`, `package.json`, `app.json` (clé Google Maps
à configurer manuellement).

**⚠️ Rebuild natif — peut être groupé avec le lot 41.**

### 08/07/2026 — Lot 41 : Widget Android "Kira OS — Maxi"
`react-native-android-widget` (v0.20.3). Widget 5×5 cases (occupe la quasi-totalité d'une page
d'accueil sur la plupart des lanceurs — le maximum que la plateforme permette d'appeler "plein
écran" pour un widget). Affiche heure/date, état de Kira, météo, 3 barres santé, prochain
évènement, dicton, bouton "🎤 Parler à Kira". Deep-linking configuré (`kiraosclean://`).

**Fichiers créés :** `widget/KiraMaxiWidget.js`, `widget/widgetTaskHandler.js`,
`utils/widgetUpdater.js`

**Fichiers modifiés :** `index.js`, `app.json`, `package.json`, `App.js`,
`screens/HomeScreen.js`, `screens/AgendaScreen.js`, `screens/MeteoScreen.js`,
`screens/ParametresScreen.js`

**⚠️ Rebuild natif obligatoire.**

### 08/07/2026 — Session d'ouverture (lot 40 → première reconstruction du livre de bord)
- `LIVRE_DE_BORD_KIRA.md` introuvable dans le dépôt malgré les échanges précédents → reconstruit
  intégralement à partir de l'historique Git (15 commits) et de la lecture du code actuel.
- État général : projet très avancé, quasiment tous les modules du cahier des charges initial
  fonctionnels avec de vraies API, sécurité par chiffrement en place, mémoire de Kira démarrée.
- David choisit le widget plein écran comme priorité suivante → lot 41.

### [26/07/2026] — Lot 57 : Scène domotique automatique à l'arrivée
Suite de Géo-Kira (lot 54) — idée notée en fin de section "Prochaines pistes" du lot précédent,
concrétisée. **Aucun rebuild natif** — réutilise `expo-task-manager` déjà installé au lot 54.

**Fonctionnement :**
- Dans Paramètres → 🌟 Kira → 📍 Géo-Kira, nouvelle liste "🏠 Scène d'arrivée" : tous les
  appareils domotique disponibles (tous drivers actifs confondus — Démo/Hue/Tuya), avec un
  switch par appareil.
- Les appareils cochés s'allument automatiquement, en plus de la notification, dès que Géo-Kira
  détecte une entrée dans la zone domicile.
- Robuste : un appareil injoignable n'empêche jamais la notification ni les autres appareils de
  la scène de fonctionner (`Promise.allSettled`).

**Fichiers modifiés (les 3 mêmes qu'au lot 54, versions mises à jour) :**
- `utils/geoKira.js` — `getSceneArrivee()` / `setSceneArrivee()`.
- `utils/geofencingTask.js` — `declencherSceneArrivee()` appelée à chaque entrée détectée.
- `components/GeoKiraCard.js` — liste des appareils avec switches, alimentée par
  `listerTousLesAppareils()` (architecture par drivers du lot 14, réutilisée sans modification).

**Note** : une fois Home Assistant connecté, ses appareils apparaîtront automatiquement dans
cette même liste, sans rien à changer ici — c'est tout l'intérêt de l'architecture par drivers.

### [26/07/2026] — Lot 58 : Export réel des données (sauvegarde JSON)
Correctif d'un bouton fantôme repéré en explorant Paramètres → Sécurité : "💾 Exporter mes
données (JSON)" existait dans l'interface depuis longtemps sans le moindre `onPress` — il ne
faisait rien. **Aucun rebuild natif** — que du JS, réutilise `expo-file-system`/`expo-sharing`
déjà présents (mêmes libs que l'export PDF santé/guitare).

**Fonctionnement :** rassemble toutes les clés AsyncStorage préfixées `kiraos_` dans un fichier
`.json` horodaté, puis ouvre le partage natif Android (Drive, mail, etc.). Les clés API ne sont
volontairement pas incluses (chiffrées séparément via `expo-secure-store` depuis le lot 30 —
invisibles à AsyncStorage, donc absentes de cet export par construction, pas de risque de fuite).

Le bouton "📥 Importer une sauvegarde" a été rendu honnête en attendant (message clair "bientôt
disponible" au lieu de ne rien faire silencieusement) — l'import nécessitera un sélecteur de
fichier natif (`expo-document-picker`) et donc un rebuild, à faire dans un lot dédié si besoin.

**Fichiers créés :** `utils/dataBackup.js`

**Fichiers modifiés :** `screens/ParametresScreen.js`

### [26/07/2026] — Lot 59 : App autonome + mises à jour à distance (EAS Update)
David signale que l'app actuelle (build `development`) nécessite de laisser l'ordinateur
connecté (`npx expo start`) pour fonctionner — normal, c'est le mode client de développement
utilisé depuis le début pour itérer vite pendant la construction. Mise en place du passage à un
usage quotidien autonome.

**Changement de stratégie de build/livraison à partir de maintenant :**
- Build principal du téléphone : profil `preview` (APK autonome, distribué en interne, PAS le
  Play Store) au lieu de `development`.
- `expo-updates` ajouté : pour tous les lots JS-only (la grande majorité), David lance
  `eas update --branch preview` au lieu de reconstruire — l'app se met à jour au prochain
  lancement, sans rebuild ni ordinateur connecté en continu.
- Les lots avec nouveau module natif (flag "⚠️ Rebuild natif obligatoire") nécessitent toujours
  un `eas build --profile preview` classique.

**Fichiers modifiés :**
- `app.json` — `runtimeVersion` (policy `appVersion`), `updates.url` (vers le projet EAS
  existant), plugin `expo-updates`.
- `package.json` — dépendance `expo-updates`.

**Reste à faire côté David (pas fait par Claude, pas accès à `eas.json`) :**
- Vérifier/ajouter le profil `preview` dans `eas.json` (contenu standard donné dans le guide
  d'installation du lot).
- Lancer le premier `eas build --profile preview` et installer l'APK obtenu sur le téléphone.

**Note pour Claude (sessions futures)** : à partir de ce lot, préciser à chaque livraison si
elle nécessite `eas update` (JS seulement) ou `eas build` (natif) plutôt que de simplement dire
"aucun rebuild" — les deux commandes ont un sens différent maintenant que le build autonome est
en place.

### [28/07/2026] — Lot 60 : correctifs Potager (Gemini) + Health Connect
David a testé les lots précédents sur le build `preview` autonome et remonte 3 problèmes :
Potager (Gemini), Health Connect (crash), Google Agenda (OAuth 400). Ce lot traite les deux
premiers ; l'Agenda reste ouvert (voir note en bas).

**1. Potager / Gemini — cause confirmée avec certitude.**
`maxOutputTokens: 500` était trop bas pour le JSON complet demandé (tous les champs +
observations + 2 conseils secondaires) → Gemini coupé en plein milieu de sa réponse →
`"JSON Parse error: Unexpected end of input"`. Remonté à 1024 tokens pour Gemini ET Claude
(cohérence), + détection explicite du cas `finishReason === 'MAX_TOKENS'` pour ne plus jamais
laisser ça remonter comme un crash JSON opaque.
- **JS seulement**, livrable par `eas update`.

**2. Health Connect — plantage immédiat au moment de "Connecter", sans message d'erreur.**
Diagnostic à distance (pas de logcat fourni par David à ce stade) : il manquait le bloc
`<queries>` dans le manifeste Android, obligatoire depuis Android 11 pour qu'une app puisse
voir/lancer une autre app installée (ici Santé Connect) — restriction de visibilité des
packages. C'est une étape d'installation documentée officiellement par
`react-native-health-connect`, jamais ajoutée jusqu'ici. Le symptôme (plantage immédiat, aucun
message JS) est cohérent avec un problème survenant avant même d'atteindre le code JavaScript.
- **⚠️ Piste probable, pas confirmée par un vrai log** — à valider après rebuild. Si le crash
  persiste, demander à David un `adb logcat *:E` pendant la reproduction du crash.
- **Rebuild natif obligatoire** (modifie le manifeste Android au build).

**Fichiers modifiés :**
- `utils/plantAnalyzer.js`
- `plugins/withHealthConnectManifest.js`

**Reste ouvert — Google Agenda / OAuth "Erreur 400 : invalid_request"** : probablement lié au
passage au build `preview` (nouvelle empreinte SHA-1 de signature, différente de celle utilisée
sur les précédents builds `development`). Pistes données à David : vérifier que le client OAuth
dans Google Cloud Console est bien de type "Application Android" (pas "Application Web"), et
que la nouvelle empreinte SHA-1 du build `preview` (récupérable via `eas credentials`) est bien
celle enregistrée dans ce client. En attente du retour de David sur ces deux points avant
d'aller plus loin — rien à coder tant qu'on n'a pas confirmé côté Google Cloud Console.

**Rappel process (à ne pas oublier)** : depuis le lot 59, `eas.json` a un profil `preview` avec
`buildType: apk`. Toujours faire `npm install` après qu'un lot ait touché `package.json`, avant
de lancer `eas build` (sinon `npm ci` échoue en environnement EAS — vécu au lot 59).

### [28/07/2026] — Lot 61 : harmonisation des limites de réponse IA (chat)
En corrigeant le bug de troncature Gemini du Potager (lot 60), vérification préventive du même
type de problème ailleurs dans le projet. Trouvé dans `utils/aiCaller.js` (chat général) :
Mistral/Claude/OpenAI limités à 500 tokens de réponse, contre 2000 déjà pour Gemini — risque de
réponse coupée en plein milieu si l'utilisateur demande "plus de détails" à Kira (explicitement
autorisé par le prompt système). Remonté à 1500 pour les trois, cohérent avec Gemini.

**JS seulement**, livré par `eas update` (David ne peut pas rebuilder pendant quelques jours à
ce lot).

**Fichiers modifiés :** `utils/aiCaller.js`

**David ne peut pas rebuilder pour l'instant** — les lots suivants doivent rester JS-only
(`eas update`) tant qu'il n'a pas confirmé pouvoir relancer un `eas build`. Ne pas proposer de
correctif nécessitant un nouveau module natif ou une modification de manifeste/gradle avant
cette confirmation.

### [29/07/2026] — Lot 62 : icône Kira, orbe vivant (v2)
David trouvait l'icône de Kira trop simple ("une simple étoile qui bouge") pour une app qui se
veut premium. En regardant le vrai fichier (`components/KiraIcon.js`, lot 40), le travail de
fond (sphère en dégradé, anneaux, reflet gloss) était en réalité déjà soigné — le problème
identifié : un gros emoji plat (🌟, 🌀, 🔮...) posé par-dessus écrasait visuellement tout ce
travail, donnant l'impression d'une icône plate malgré la sphère en dessous.

**JS seulement** (`react-native-svg`, déjà en place) — livré par `eas update`, aucun rebuild.

**Changements :**
- Emoji réduit à un petit détail discret et lumineux au centre (au lieu de dominer l'icône).
- Reflet mobile qui se déplace en boucle sur la sphère (simule une source de lumière qui tourne
  autour d'un objet 3D — l'effet le plus déterminant pour la sensation de volume).
- Deux particules lumineuses en orbite (vitesses et sens différents).
- Anneau d'énergie fin toujours en rotation, quel que soit le type d'animation de l'icône
  (avant, seules les icônes "rotate"/"pulse-glow" tournaient — les icônes "pulse" restaient
  statiques à part le battement).
- `utils/apiKeys.js` non modifié — la liste `KIRA_ICONS` reste identique, aucun autre fichier
  touché.

**Fichiers modifiés :** `components/KiraIcon.js`

**Piste notée pour plus tard (nécessite un rebuild, pas fait)** : une vraie sphère 3D rendue
via `expo-gl` + `three.js` (relief et lumière réellement calculés, pas simulés en SVG 2D) —
proposée à David comme évolution possible une fois qu'il pourra de nouveau rebuilder.

### [29/07/2026] — Lot 63 : vraie sphère 3D pour Kira (expérimental)
Suite du lot 62 — David a confirmé vouloir aller jusqu'à un vrai rendu 3D (pas juste simulé en
SVG) pour l'icône de Kira, préparé maintenant pour être installé au prochain rebuild (David ne
peut pas rebuilder ces jours-ci).

**⚠️ Nouveau module natif — rebuild obligatoire, PAS un simple `eas update`.**
**⚠️ Expérimental — n'a pas pu être testé sur un vrai appareil avant livraison.**

**Choix technique :** `expo-gl` (contexte OpenGL dans une vue React Native) + `expo-three`
(pont vers un renderer three.js) + `three` (moteur 3D pur JS). Sphère avec matériau
`MeshPhysicalMaterial` (clearcoat, léger effet cristal), lumière ponctuelle qui se déplace
réellement autour de la sphère (calcul réel, plus une simulation comme au lot 62), anneau fin
en tore, deux particules en orbite — reprend la même composition visuelle que la version SVG du
lot 62, mais avec un vrai relief et une vraie lumière calculés.

**Décisions de prudence prises :**
- Contrôlé par un interrupteur "🔮 Rendu 3D (expérimental)" dans Paramètres → 🌟 Kira,
  **désactivé par défaut** — l'utilisateur l'active volontairement une fois le rebuild fait.
- Le sélecteur des 8 icônes (grille de choix) reste toujours en version SVG plate (lot 62),
  quel que soit l'état de l'interrupteur, via un nouveau prop `apercu` sur `KiraIcon` — éviter
  de faire tourner 8 scènes 3D simultanément dans la grille de sélection.
- Le rendu 3D est aussi automatiquement désactivé en Mode Éco (lot 50), comme le reste des
  animations.
- Risque connu documenté dans le code et le guide d'installation : la transparence de fond
  d'`expo-gl` peut être limitée sur certains GPU/pilotes Android — un correctif simple (changer
  la couleur de fond) est prévu si besoin après le premier test de David.

**Fichiers créés :** `components/KiraOrb3D.js`

**Fichiers modifiés :** `components/KiraIcon.js` (bascule conditionnelle SVG/3D),
`utils/apiKeys.js` (préférence `rendu3DActif`), `screens/ParametresScreen.js` (interrupteur +
`apercu` sur la grille de sélection).

**À faire avant de builder** : `npx expo install expo-gl expo-three three` puis `npm install`
(remet `package-lock.json` en phase, réflexe du lot 59).

**Reste en attente de retour de David après son prochain rebuild** — ce lot est probablement à
itérer une fois testé sur un vrai appareil (voir avertissements ci-dessus).

### [29/07/2026] — Lot 64 : correctif double lecture vocale du briefing audio
Passe de vérification volontaire sur `KiraChatScreen.js` (relu en entier, fichier critique
possédé intégralement depuis le lot 56/60). Bug trouvé : le bloc "briefing audio" (lot 48)
appelait `Speech.speak()` directement en plus de `persistChat()`, qui lit déjà automatiquement
toute réponse de Kira à voix haute (et respecte le réglage `voixActivee`). Conséquence : le
briefing était lu deux fois en même temps, et le deuxième appel ignorait complètement le
réglage "Voix de Kira" désactivé.

**JS seulement**, livré par `eas update`.

**Fichiers modifiés :** `screens/KiraChatScreen.js` (suppression de l'appel `Speech.speak()`
redondant dans le bloc de détection de demande de briefing).

**Note pour Claude (sessions futures)** : le reste de `KiraChatScreen.js` a été relu en entier à
cette occasion, aucun autre problème identifié dans les blocs de détection d'intention
(traduction, actualités, agenda, mémorisation, courses, notes, Géo-Kira).

[29/07/2026] — Vérification sécurité : chiffrement des clés API confirmé

Suite à la relecture de apiKeys.js (passe de vérification, pas un lot de code), doute soulevé sur la cohérence entre le commentaire de dataBackup.js (lot 58, "clés API chiffrées depuis le lot 30") et le fait que apiKeys.js appelle simplement getData/setData de storage.js sans rien de visiblement chiffré. David a envoyé storage.js et secureStorage.js pour vérification.

Confirmé sans ambiguïté : aucun bug. storage.js redirige getData/setData/removeData de façon transparente vers secureStorage.js (Keystore Android via expo-secure-store) pour toute clé listée dans CLES_SENSIBLES (api_keys, google_jetons, spotify_jetons, hue_config) — mécanisme invisible pour tout le reste du code, exactement comme documenté. expo-secure-store est un module natif entièrement séparé d'AsyncStorage (pas juste un préfixe différent) : l'export JSON du lot 58 (AsyncStorage.getAllKeys()) ne peut donc structurellement pas voir ni inclure ces données. Le commentaire de dataBackup.js était exact.

Aucun fichier modifié — vérification pure, résultat positif.

### [31/07/2026] — Lot 65 : correctifs Courses/Notes/Potager/Réveil (listes vidées), dictons répétitifs, recettes Cuisine répétitives

David a remonté 3 bugs après usage réel : recettes Cuisine toujours identiques, dicton de
l'accueil qui semble toujours le même, liste de Courses qui revient aux exemples par défaut.
**Aucun rebuild natif — pur JavaScript, déployé par `eas update`.**

**Bug 1 — listes qui reviennent aux exemples (Courses signalé, mais bug identique trouvé
et corrigé aussi dans Notes/Potager/Réveil) :**
La condition de chargement (`c && c.length ? c : DEFAULT`) traitait un tableau VIDE (donc
`.length === 0`, falsy) comme une absence de données, et réaffichait les exemples. Une fois
que l'utilisateur vide complètement sa liste, elle ne devait pourtant plus jamais réafficher
les exemples. Corrigé partout par `Array.isArray(x) ? x : DEFAULT` (un tableau vide reste
un tableau vide). Les 4 écrans sont passés de `useEffect` à `useFocusEffect` au passage,
pour rester cohérents avec le reste de l'app (rafraîchissement à chaque retour sur l'écran).

**Bug 2 — dicton du jour répétitif :**
`HomeScreen.js` tirait le dicton au hasard (`Math.random()`) à CHAQUE ouverture de l'écran,
pas une fois par jour — avec seulement 5 dictons, deux tirages consécutifs tombaient souvent
sur le même. `widgetUpdater.js` avait sa PROPRE copie de la liste avec une logique de
sélection différente (basée sur `getDate()`), donc en plus le dicton de l'accueil et celui
du widget pouvaient différer. Créé `utils/dictons.js` : source unique, liste passée à 20
entrées, sélection déterministe par jour de l'année (stable toute la journée, change chaque
jour, identique partout dans l'app).

**Bug 3 — recettes Cuisine toujours similaires (avec IA configurée) :**
Le prompt envoyé à l'IA (`construirePromptRecettes`) ne contenait que le jour de la semaine
et le mois (ex: "ce vendredi de juillet") — texte STRICTEMENT identique à chaque vendredi du
mois, ce qui poussait plusieurs fournisseurs IA à renvoyer des menus très proches pour un
prompt identique. Le prompt contient maintenant la date complète (jamais deux fois
identique), et un nouvel historique (`cuisine_historique_titres`, 10 derniers jours, 3
titres/jour) est explicitement listé dans le prompt avec consigne de ne pas les reproposer.
Le mode hors-ligne (rotation par seed sur la date complète, lot 47) n'avait pas ce problème
et n'a pas été touché.

**Fichiers créés :**
- `utils/dictons.js`

**Fichiers modifiés :**
- `screens/HomeScreen.js` — dicton du jour via `getDictonDuJour()` au lieu du tirage aléatoire
- `utils/widgetUpdater.js` — même source que l'accueil pour le dicton du widget
- `utils/cuisineCaller.js` — prompt avec date complète + anti-répétition sur 10 jours
- `screens/CoursesScreen.js` — fix liste vidée + `useFocusEffect`
- `screens/NotesScreen.js` — fix liste vidée + `useFocusEffect`
- `screens/PotagerScreen.js` — fix liste vidée + `useFocusEffect` (chargement uniquement,
  le reste des états locaux — photo en cours, plante ouverte... — n'est pas affecté)
- `screens/ReveilScreen.js` — fix liste vidée + `useFocusEffect`

**Sujets ouverts, non traités ce lot (rappel) :**
- OAuth Google Agenda (erreur 400) — David va vérifier son Google Cloud Console prochainement.
- Sphère 3D de Kira (lot 63) — toujours pas testée, David ne peut pas rebuilder avant ~2
  jours (échéance posée le 31/07/2026).
- Home Assistant — toujours en attente du serveur physique.
- **Nouveau, en cours côté David** : configuration Tuya/Smart Life (prises déjà en sa
  possession) — driver déjà livré au lot 46, guide de création de projet Tuya IoT Platform +
  liaison compte Smart Life donné à David en conversation (pas dans un fichier — à reporter
  ici si ça devient une vraie étape du projet). En attente de retour (Client ID / Client
  Secret / UID récupérés ou blocage rencontré).

Étape 1 — Compte Tuya IoT Platform
Va sur iot.tuya.com et crée un compte (email + mot de passe), gratuit.
Connecte-toi.
Étape 2 — Créer un projet Cloud
Menu Cloud → Development → Create Cloud Project.
Renseigne : nom libre (ex: "Kira OS"), Industry = Smart Home, Development Method = Smart Home, Data Center = Central Europe Data Center (correspond à la région "eu" déjà pré-sélectionnée dans l'app).
Valide. Sur l'écran d'abonnement aux API qui suit, coche au minimum : IoT Core, Authorization, Device Status Notification — abonnement gratuit (essai).
Étape 3 — Récupérer Client ID / Client Secret

Une fois le projet créé, sur sa page "Overview" tu verras directement :

Access ID / Client ID
Access Secret / Client Secret

Garde ces deux valeurs sous la main (ne les partage à personne d'autre que dans l'app).

Étape 4 — Lier ton compte Smart Life (pour récupérer l'UID)
Dans le projet Cloud → onglet Devices → Link Tuya App Account (ou "Link Devices By App Account").
Choisis Automatic Link, un QR code apparaît.
Ouvre l'app Smart Life sur ton téléphone (celle où sont déjà tes prises) → Profil → icône scan (en haut à droite) → scanne le QR code.
Une fois lié, ton compte + tes appareils apparaissent dans la liste. À côté de ton compte lié, Tuya affiche un UID — copie-le aussi.
Étape 5 — Entrer les 3 valeurs dans Kira OS

Dans l'app : Paramètres → 🔑 API → section "🔵 Tuya / Smart Life", renseigne Client ID, Client Secret, UID, région "eu", puis Enregistrer.

Étape 6 — Activer le driver

Va dans le module Domotique → Écosystèmes disponibles → active le toggle "Tuya / Smart Life". Tes prises devraient apparaître dans "Mes appareils" avec bouton marche/arrêt.

### [31/07/2026] — Lot 66 : dictons étoffés (103) + Géo-Kira anti faux-positifs (rayon, notif différée, scène opt-in + cooldown)

David a testé le lot 65 et remonté deux nouveaux points : 20 dictons c'est encore trop peu
(sensation de redondance), et Géo-Kira (lot 54/57) réagit trop facilement — "Bon retour"
reçu en passant simplement dans la rue, avec la crainte que la scène domotique (lumières)
s'active trop souvent pour la même raison. **Toujours du pur JavaScript, `eas update`.**

**Dictons (suite du lot 65) :**
Liste passée de 20 à **217 entrées** (David a demandé d'en mettre encore plus, "même 200",
après avoir vu le premier passage à 103), classées par thème (musique, sagesse générale,
proverbes internationaux, santé, cuisine, jardin, organisation, météo, motivation, bien-être,
voyage/curiosité, famille/amitié, simplicité/technologie) pour rester cohérente avec
l'univers de l'app. Sélection toujours stable sur une journée, mais mélangée par un petit
hash (année + jour de l'année) plutôt qu'un simple modulo — évite qu'un dicton donné tombe
systématiquement à la même date calendaire chaque année. Vérifié : 217 textes tous uniques
(aucun doublon), 195 dictons distincts vus sur une simulation de 400 jours consécutifs.

**Géo-Kira — 3 garde-fous ajoutés (utils/geoKira.js, utils/geofencingTask.js,
components/GeoKiraCard.js) :**
1. Nouveau préréglage de rayon **50m** (en plus de 100/200/500), avec texte d'aide expliquant
   de choisir le plus petit rayon qui couvre la maison sans déborder sur la rue/voisins.
2. La notification "Bon retour" est désormais **différée de 2 minutes**
   (`DELAI_CONFIRMATION_SECONDES`) via `Notifications.scheduleNotificationAsync({ trigger:
   { seconds: 120 } })` au lieu d'un affichage immédiat (`trigger: null`). Si une sortie de
   zone est détectée avant l'écoulement du délai, la notification programmée est annulée
   (`cancelScheduledNotificationAsync`) — un simple passage dans la rue ne déclenche donc plus
   la notification.
3. La **scène domotique passe opt-in** (`getSceneActiveArrivee`/`setSceneActiveArrivee`,
   désactivée par défaut même si des appareils sont déjà cochés) + un **cooldown de 30 minutes**
   entre deux déclenchements (`peutDeclencherScene`/`marquerSceneDeclenchee`,
   `COOLDOWN_SCENE_MS`). David doit réactiver explicitement l'interrupteur "⚡ Activer la scène
   automatique" après installation.

**Limite connue, assumée pour ce lot :** la notification bénéficie d'une vraie confirmation
différée (2 min, annulable), mais la scène domotique elle-même reste déclenchée dès l'entrée
détectée (pas de délai de confirmation identique) — exécuter du code JS personnalisé après un
délai en arrière-plan Android de façon fiable demanderait une tâche `expo-background-fetch`
dédiée (nécessiterait un rebuild, granularité mini ~15 min côté Android, pas assez réactif).
Les garde-fous 1 et 3 (rayon + opt-in + cooldown) compensent en attendant une éventuelle
évolution native future.

**Fichiers modifiés :**
- `utils/dictons.js` (remplace la version du lot 65)
- `utils/geoKira.js` — nouvelles constantes/fonctions : `DELAI_CONFIRMATION_SECONDES`,
  `COOLDOWN_SCENE_MS`, `getSceneActiveArrivee`, `setSceneActiveArrivee`,
  `peutDeclencherScene`, `marquerSceneDeclenchee`, `getNotifAttente`, `setNotifAttente`
- `utils/geofencingTask.js` — notification différée/annulable, scène gardée par opt-in + cooldown
- `components/GeoKiraCard.js` — rayon 50m, interrupteur "Activer la scène automatique", textes d'aide

**Sujets ouverts, non traités ce lot (rappel) :**
- OAuth Google Agenda (erreur 400) — David va vérifier son Google Cloud Console prochainement.
- Sphère 3D de Kira (lot 63) — toujours pas testée, rebuild possible d'ici ~2 jours.
- Home Assistant — en attente du serveur.
- Configuration Tuya/Smart Life en cours côté David (driver déjà livré au lot 46, guide de
  configuration donné en conversation le 31/07 — pas encore de retour sur Client ID/Secret/UID).

### [01/08/2026] — Lot 67 : réponse Gemini coupée (Potager) + bouton "Nouvelles recettes" sans effet (Cuisine)

David a signalé, en même temps qu'un plantage Health Connect (voir ci-dessous, non résolu
ce lot faute de log), deux bugs supplémentaires. **Toujours du pur JavaScript, `eas update`.**

**Bug Potager — "réponse coupée juste avant que Gemini ait pu répondre" :**
Root cause identifiée : les modèles Gemini 2.5 (dont `gemini-2.5-flash`, modèle par défaut de
Kira) effectuent par défaut un raisonnement interne ("thinking") qui consomme une partie du
quota `maxOutputTokens` AVANT de produire le texte visible en sortie. Avec la marge du lot 60
(1024 tokens), ce raisonnement pouvait à lui seul épuiser tout le budget, laissant
`finishReason: 'MAX_TOKENS'` sans qu'une seule lettre de JSON n'ait été émise — d'où le
message d'erreur explicite déjà en place ("Réponse de Gemini coupée...") qui se déclenchait
systématiquement. Corrigé dans `utils/plantAnalyzer.js` : ajout de
`generationConfig.thinkingConfig: { thinkingBudget: 0 }` pour désactiver ce raisonnement
(inutile pour une tâche de sortie JSON structurée), et remontée de `maxOutputTokens` à 2048
par sécurité supplémentaire. Le même correctif préventif a été appliqué à `appelGemini()`
dans `utils/aiCaller.js` (chat général de Kira, même modèle, même risque théorique bien que
non explicitement rapporté comme buggé) — accessoirement, ça devrait aussi rendre les
réponses de Kira plus rapides (moins de tokens "gaspillés" en réflexion invisible).

**Bug Cuisine — bouton "Nouvelles recettes" sans effet apparent :**
`getRecettesSecoursDuJour()` (mode hors-ligne / sans clé IA / IA en échec) calculait sa graine
de sélection uniquement à partir de la date du jour (`new Date().toISOString().slice(0,10)`)
— déterministe et volontaire pour la stabilité du menu par défaut, MAIS cela s'appliquait
aussi quand l'utilisateur forçait une régénération (`forcerRegeneration=true`, bouton "🔄
Nouvelles recettes"), qui retombait sur ce même chemin en l'absence d'IA configurée. Résultat :
menu strictement identique à chaque pression du bouton le même jour. Corrigé dans
`utils/cuisineCaller.js` : `getRecettesSecoursDuJour()` accepte maintenant un paramètre
`variation` optionnel, renseigné avec `Date.now()` uniquement quand `forcerRegeneration` est
vrai — la sélection change donc bien à chaque pression forcée, tout en restant stable pour le
chargement normal (non forcé) du module.

**Fichiers modifiés :**
- `utils/plantAnalyzer.js` — `thinkingConfig: { thinkingBudget: 0 }` + maxOutputTokens 2048 (Gemini)
- `utils/aiCaller.js` — même correctif préventif sur `appelGemini()` (chat Kira)
- `utils/cuisineCaller.js` — `getRecettesSecoursDuJour(variation)` avec variation sur régénération forcée

**Sujets ouverts, non traités ce lot :**
- **Plantage Health Connect** (Kira OS se ferme entièrement en appuyant sur "Connecter Health
  Connect") — en attente du fichier `crash.log` (procédure `adb logcat` donnée à David) pour
  identifier la cause réelle avant de proposer un correctif ciblé. Hypothèse de travail :
  possible incompatibilité entre `react-native-health-connect` et le récent passage à
  `compileSdkVersion`/`targetSdkVersion` 36 (changement fait par David lui-même pendant son
  débogage de build, hors de nos échanges directs).
- Statut du build/APK actuellement installé par David à clarifier : erreurs de dépendances
  rencontrées côté EAS, David a "simplement installé l'APK" obtenu — à confirmer si le build
  a bien abouti en "Build successful" et si les lots 65/66 sont bien inclus dans ce qu'il teste.
- OAuth Google Agenda (erreur 400) — toujours en attente côté David (Google Cloud Console).
- Sphère 3D de Kira (lot 63) — toujours pas testée formellement.
- Home Assistant — en attente du serveur.
- Tuya/Smart Life — pas de nouveau retour de David sur la configuration du projet Tuya Cloud.

**Repère important pour la suite :** le dépôt GitHub contient désormais plusieurs commits de
dépannage de build (`expo-three`, `@expo/config-plugins`, `EAS_BUILD_NPM_CI_DISABLED`,
`minSdkVersion`/`compileSdkVersion` 36...) qui n'ont pas été faits en session avec Claude —
David a manifestement obtenu de l'aide ailleurs (ou en session Claude Code séparée) entre nos
échanges. Toujours `git pull` avant de commencer un nouveau lot pour repartir de l'état réel
du dépôt, pas seulement de ce qui est consigné ici.

### [01/08/2026] — Lot 68 : toggle "Rendu 3D" sans effet visible (bug de réactivité JS pur)

David a signalé que le bouton "🔮 Rendu 3D" (Paramètres → 🌟 Kira, lot 63) n'avait aucun
effet visible. Il a aussi précisé, sur les sujets précédents (lot 67) : le dernier APK
installé inclut bien les lots 65/66 (Géo-Kira, dictons), mais il n'a pas réussi à faire
aboutir le build EAS en ligne et a récupéré l'APK "dans le dossier de Kira" — origine exacte
(build EAS finalement réussi malgré des erreurs affichées, ou build local via
`expo run:android`/`gradlew`) non confirmée, question reposée. **Toujours du pur JavaScript
pour ce lot, `eas update`.**

**Cause du bug identifiée :** `components/KiraIcon.js` relit le réglage `rendu3DActif`
uniquement dans un `useEffect` déclenché au montage du composant. Le bouton flottant Kira
(`KiraFAB`) restant monté en permanence sur la plupart des écrans (React Navigation garde
les écrans précédents en mémoire dans la pile), revenir de Paramètres vers l'accueil après
avoir activé le toggle ne provoque PAS de remontage du FAB déjà affiché — celui-ci garde donc
la valeur lue à son tout premier montage, indéfiniment, jusqu'à fermeture complète de l'app.

**Correctif :** ajout d'un mécanisme de notification via `DeviceEventEmitter` (natif à React
Native, pas de nouvelle dépendance) :
- `utils/apiKeys.js` — `setRendu3DActif()` émet désormais `DeviceEventEmitter.emit('kira:rendu3d-changed', actif)` après la sauvegarde.
- `components/KiraIcon.js` — s'abonne à cet événement (`DeviceEventEmitter.addListener`) en plus du chargement initial, avec nettoyage à la désinscription (`sub.remove()`). Toute icône Kira déjà montée à l'écran se met donc à jour immédiatement, sans navigation ni redémarrage.

**Non résolu par ce lot, clairement expliqué à David dans le lisez-moi :** ce correctif ne
garantit PAS que le rendu 3D natif (`expo-three`/`expo-gl`) s'affichera correctement une fois
le toggle réactif — seulement que le toggle produira maintenant un effet visible (bascule
réelle vers `KiraOrb3D`, qui peut échouer/rester invisible si le module natif n'est pas
proprement compilé dans l'APK testé). Repère trouvé dans l'historique Git : `expo-three` a
été retiré puis remis pendant les sessions de débogage de build de David (commits `70e9a81
fix: remove expo-three completely to unblock EAS build` puis `69a6a19 fix: restore
expo-three cleanly for 3d component`) — plausible que l'APK actuellement testé date d'un
moment où le module n'était pas correctement inclus. `npx expo prebuild --clean` recommandé
avant le prochain build, quelle qu'en soit la méthode (EAS ou local), pour repartir d'un
projet natif Android garanti à jour — pertinent aussi pour le plantage Health Connect
(hypothèse : dossier `android/` local périmé, n'ayant jamais réappliqué le plugin
`withHealthConnectManifest.js` du lot 60 ni la config `expo-build-properties` SDK 36).

**Fichiers modifiés :**
- `utils/apiKeys.js` — `DeviceEventEmitter` importé, `setRendu3DActif()` émet l'événement
- `components/KiraIcon.js` — `DeviceEventEmitter` importé, abonnement à l'événement dans le useEffect existant

**Sujets ouverts, non traités ce lot :**
- **Plantage Health Connect** — toujours en attente du `crash.log` (3ᵉ demande). Sans ce log,
  impossible de trancher entre "dossier android/ périmé" et "incompatibilité SDK 36" (ou
  toute autre cause).
- Confirmation demandée à David sur l'origine exacte de son APK actuel (build EAS réussi vs.
  build local avec dossier natif potentiellement périmé).
- OAuth Google Agenda (erreur 400) — en attente côté David.
- Home Assistant — en attente du serveur.
- Tuya/Smart Life — pas de nouveau retour sur la configuration Tuya Cloud.

### [02/08/2026] — Lot 69 : cause réelle du plantage Health Connect identifiée et corrigée (nécessite rebuild)

David a fourni un `crash.log` complet (`adb logcat`) après reproduction du bug ("Connecter
Health Connect" → fermeture immédiate de Kira OS). Exception trouvée directement dans le log :

```
kotlin.UninitializedPropertyAccessException: lateinit property requestPermission
    has not been initialized
    at dev.matinzd.healthconnect.permissions.HealthConnectPermissionDelegate
       .launchPermissionsDialog(HealthConnectPermissionDelegate.kt:45)
    at dev.matinzd.healthconnect.HealthConnectManager$requestPermission$1$1.invokeSuspend(...)
```

**Cause confirmée en inspectant le code source du paquet** (`npm pack
react-native-health-connect@3.5.3` + lecture de `HealthConnectPermissionDelegate.kt` et du
`README.md` du paquet) : la librairie exige un appel explicite à
`HealthConnectPermissionDelegate.setPermissionDelegate(this)` dans `onCreate()` de
`MainActivity.kt`, pour enregistrer le "launcher" Android (`registerForActivityResult`) qui
gère la boîte de dialogue système de permissions. Sans cet appel, la propriété `lateinit
requestPermission` n'est jamais initialisée → plantage natif immédiat au premier appel de
`requestPermission()`, avant même d'atteindre le code JS (aucun `try/catch` JS ne peut
l'intercepter). Cette étape est **documentée officiellement** (README du paquet, section
"Installation" + "Expo installation" via le paquet `expo-health-connect`) mais n'avait jamais
été appliquée dans ce projet — le lot 60 avait corrigé une pièce différente et nécessaire
(le bloc `<queries>` du manifeste), mais pas celle-ci.

**Correctif choisi :** plutôt que d'ajouter la dépendance npm officielle `expo-health-connect`
(risque de nouveaux conflits de résolution, sujet déjà pénible sur ce projet), écriture d'un
plugin Expo local, `plugins/withHealthConnectPermissionDelegate.js`, sur le même principe que
`withHealthConnectManifest.js` (lot 45/60) et `withPorcupineAssets.js` : utilise
`withMainActivity` de `@expo/config-plugins` pour patcher automatiquement `MainActivity.kt` à
chaque `prebuild`, en ajoutant les imports nécessaires et l'appel
`HealthConnectPermissionDelegate.setPermissionDelegate(this)` **juste après**
`super.onCreate(...)` (ordre exact recommandé par la doc officielle — un appel avant
`super.onCreate()` n'est pas garanti sûr côté cycle de vie Android). Logique testée avant
livraison sur un exemple réaliste de `MainActivity.kt` tel que généré par Expo SDK 56 (script
de test ad hoc, pas de suite de tests formelle dans le repo) : patch appliqué au bon endroit,
idempotent (vérifié : aucune duplication si le plugin tourne plusieurs fois via des
`prebuild` répétés).

**⚠️ Ce lot modifie `app.json` (nouvelle entrée dans `plugins`) et ajoute un fichier qui
patche du code natif — contrairement aux lots précédents, `eas update` NE SUFFIT PAS. Un
`npx expo prebuild --clean` puis un vrai build (local ou EAS) sont nécessaires.**

**Fichiers modifiés :**
- `plugins/withHealthConnectPermissionDelegate.js` (nouveau)
- `app.json` — ajout de `"./plugins/withHealthConnectPermissionDelegate.js"` dans `plugins`

**Autre changement ce lot (hors code) :** David a demandé un guide de référence permanent
(commandes git, méthodes de build détaillées incluant sans EAS, script de test de prompts IA
autonome) pour pouvoir avancer seul en cas de quota Claude dépassé. Livré :
`GUIDE_COMMANDES.md` (racine du dépôt, pas dans un dossier de code) et `test-prompt.js`
(script Node autonome pour tester des prompts Gemini directement). **Consigne pour la suite :**
inclure désormais un rappel condensé des commandes pertinentes (sauvegarde + méthode de build
adaptée au type de changement) dans le lisez-moi de chaque futur lot, avec renvoi vers
`GUIDE_COMMANDES.md` pour le détail complet — ne pas tout dupliquer intégralement à chaque
fois.

**Sujets ouverts, non traités ce lot :**
- Confirmation de David toujours en attente sur l'origine exacte de son APK actuel (build EAS
  réussi vs. local) — moins critique maintenant qu'on sait qu'un `prebuild --clean` est de
  toute façon nécessaire pour ce lot.
- Rendu 3D (lot 63/68) : à re-tester par David une fois ce rebuild fait, pour voir si
  `expo-three` est bien compilé (cf. historique Git des commits retrait/restauration
  d'`expo-three`, lot 68).
- OAuth Google Agenda (erreur 400) — en attente côté David.
- Home Assistant — en attente du serveur.
- Tuya/Smart Life — pas de nouveau retour sur la configuration Tuya Cloud.

### [02/08/2026] — Lot 70 : nouveau module Humeur (suivi quotidien du ressenti)

David a demandé une idée de son cru ("je ne sais pas, une idée ?") pour avancer pendant qu'il
gère le rebuild du lot 69. Proposition retenue et validée implicitement (pas d'objection) :
porter le module Humeur (`ModHumeur`) déjà maquetté dans le tout premier prototype web
(`KiraApp.jsx`, fourni en tout début de projet) mais jamais implémenté dans la vraie app React
Native. **100% JavaScript, `eas update`, aucun rebuild.**

**Fonctionnement :**
- Nouvel écran `screens/HumeurScreen.js` — 5 humeurs sélectionnables (😄😊😐😔😢, avec
  label/couleur/score), une note optionnelle par jour, historique des 7 derniers jours en
  petits cercles colorés, message de synthèse hebdomadaire par Kira (ton volontairement léger
  et non clinique — pas de vocabulaire diagnostique, juste un encouragement bienveillant
  cohérent avec le reste de l'app).
- Stockage : nouvelle clé `humeur_historique` (tableau d'entrées `{date, emoji, label, score,
  note}`, une entrée par date ISO `YYYY-MM-DD`, conservées sur 60 jours glissants). Pas de
  données d'exemple pré-remplies au premier lancement (contrairement à Courses/Notes) — pour
  éviter par construction la classe de bug corrigée au lot 65 (liste vidée par l'utilisateur
  confondue avec absence de données) : le tableau part simplement vide et le reste tant que
  l'utilisateur n'a rien sélectionné.
- Rattaché au système de navigation (`App.js`, route `"Humeur"`) et à la grille de modules de
  l'accueil (`screens/HomeScreen.js`, `TOUS_MODULES`) ainsi qu'à la liste des modules
  activables dans Paramètres (`screens/ParametresScreen.js`, `TOUS_MODULES` — liste séparée et
  redondante avec celle de HomeScreen.js, pattern déjà existant avant ce lot, pas retouché).

**Point d'attention documenté pour David :** comme `modules_actifs` est déjà personnalisé et
stocké pour lui, le nouveau module n'apparaît PAS automatiquement sur son accueil tant qu'il
ne l'active pas manuellement dans Paramètres → 🧩 Modules — comportement normal du système
existant, pas un bug, mais à signaler à chaque nouveau module ajouté à l'avenir.

**Piste non traitée ce lot, à envisager plus tard si David valide l'usage du module :**
alimenter le contexte système de Kira (`aiCaller.js`/`kiraBrain.js`) avec l'humeur récente
pour que le chat en tienne compte dans ses réponses ("Kira devra... connaître mon humeur" du
cahier des charges initial) — actuellement seul l'horoscope alimente cette dimension. Pas fait
ce lot pour rester sur un scope réduit et sûr (nouveau module isolé, aucun risque de casser
l'existant).

**Fichiers modifiés/créés :**
- `screens/HumeurScreen.js` (nouveau)
- `App.js` — import + route `"Humeur"`
- `screens/HomeScreen.js` — entrée dans `TOUS_MODULES`
- `screens/ParametresScreen.js` — entrée dans `TOUS_MODULES` (liste des modules activables)

**Sujets ouverts, inchangés depuis le lot 69 :**
- Lot 69 (plantage Health Connect) : David gère actuellement le rebuild, pas encore de retour
  sur le résultat.
- Rendu 3D (lot 63/68) : à re-tester après ce même rebuild.
- OAuth Google Agenda (erreur 400), Home Assistant, Tuya/Smart Life : en attente côté David.

### [06/08/2026] — Lot 71 : 3 nouveaux modules (Minuteur/Pomodoro, Méditation, Objectifs)

David a demandé une suite au lot 70 pendant qu'il attend 2 jours avant de pouvoir tester
l'installation des lots en attente (69, 70, 71). Proposé 3 idées de modules issus du
prototype web jamais portés (`ModTimer`, `ModMeditation`, et l'onglet "objectifs" du module
Santé) — David a répondu "on peux faire les 3". **100% JavaScript, `eas update`, aucun
rebuild.**

**⏱️ Minuteur (`screens/MinuteurScreen.js` + `utils/minuteurHistorique.js`, nouveaux) :**
3 modes (Pomodoro 25min / Courte pause 5min / Longue pause 15min), anneau de progression
(réutilise `ProgressRing` de `components/Shared.js`), stats du jour/semaine calculées à la
volée sur un historique de sessions horodatées (même pattern que
`utils/guitareProgression.js`, lot 13). Notification programmée au démarrage via
`programmerNotificationDansSecondes` (déjà existant, `utils/notifications.js`) pour prévenir
même app en arrière-plan, annulée via `annulerNotifications` si pause/reset avant la fin —
même logique de confirmation/annulation que Géo-Kira (lot 66).

**🧘 Méditation (`screens/MeditationScreen.js`, nouveau) :** 5 séances guidées PAR TEXTE
(pas d'audio — noté comme limite assumée, piste future), même mécanique de minuteur +
notification que le module Minuteur. Suivi cumulé (minutes totales, nombre de séances) sur
une clé de stockage dédiée (`meditation_historique`).

**🎯 Objectifs (`screens/ObjectifsScreen.js`, nouveau) :** contrairement au prototype
d'origine (liste de démonstration figée, onglet du module Santé), transformé en module
autonome et réellement éditable — l'utilisateur crée ses objectifs (titre + catégorie),
ajuste la progression par paliers de 10%, objectifs séparés "en cours" / "terminés" une fois
à 100%.

**Intégration navigation/accueil (comme au lot 70) :**
- `App.js` — imports + 3 nouvelles routes (`Minuteur`, `Meditation`, `Objectifs`)
- `screens/HomeScreen.js` — 3 entrées dans `TOUS_MODULES` (couleurs PALETTE.pink/violet/blue)
- `screens/ParametresScreen.js` — 3 entrées dans la liste des modules activables

**Rappel du point d'attention déjà documenté au lot 70 :** ces 3 modules, comme Humeur,
n'apparaissent pas automatiquement sur l'accueil de David tant qu'il ne les active pas
manuellement dans Paramètres → 🧩 Modules (sa liste `modules_actifs` est déjà personnalisée
et stockée).

**Pistes non traitées ce lot :** guide audio/voix pour la Méditation (actuellement texte
seul) ; lier les nouveaux modules au contexte de Kira dans le chat (comme évoqué pour Humeur
au lot 70) — toujours pas fait, à envisager une fois l'usage validé par David plutôt que
d'anticiper sans retour d'usage réel.

**Sujets ouverts, inchangés :**
- David teste tout (lots 69/70/71) dans ~2 jours — pas de retour avant.
- OAuth Google Agenda, Home Assistant, Tuya/Smart Life : en attente côté David, sans
  changement depuis le lot 69.

### [09/08/2026] — Lot 72 : Health Connect (activity-alias Android 14+) + sphère 3D invisible corrigés

David a installé les lots en attente (69/70/71) et testé les deux points restés incertains :
la sphère 3D (disparaît complètement à l'activation, au lieu du "aucun effet" corrigé au lot
68) et Health Connect ("aucune permission accordée", Kira absente de la liste des apps dans
Health Connect lui-même). **Nécessite un rebuild complet — changement de manifeste natif,
comme le lot 69.**

**Health Connect — cause confirmée par la documentation officielle** (fetch de
`matinzd.github.io/react-native-health-connect/docs/permissions`) : constaté d'abord que les
`<uses-permission>` santé (`android.permission.health.READ_STEPS` etc.) étaient DÉJÀ présents
dans `app.json` (ajoutés par David pendant ses sessions de débogage antérieures, en dehors de
nos échanges) — donc pas la cause. La vraie pièce manquante, clairement documentée : depuis
**Android 14**, Health Connect exige un `<activity-alias name="ViewPermissionUsageActivity">`
dédié dans le manifeste (avec son propre `<intent-filter>` sur
`android.intent.action.VIEW_PERMISSION_USAGE` / catégorie
`android.intent.category.HEALTH_PERMISSIONS`), EN PLUS (pas à la place) du `<intent-filter>`
`androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE` déjà ajouté au lot 60 (qui ne couvre
qu'Android 13 et avant). Le projet ciblant `compileSdkVersion`/`targetSdkVersion` 36, cette
pièce Android 14+ était nécessaire et absente. Ajoutée dans
`plugins/withHealthConnectManifest.js` (nouvelle fonction `withActivityAliasAndroid14`),
logique testée avant livraison sur une structure de manifest JS réaliste (simulateur ad hoc,
pas de suite de tests formelle) pour vérifier la production du bon XML et l'idempotence.

**Sphère 3D — hypothèse retenue (non confirmée par un log natif, David n'en a pas fourni pour
ce point précis)** : le fond transparent (`renderer.setClearColor(0x000000, 0)`) demandé au
moteur de rendu peut, sur certains GPU/pilotes Android avec expo-gl, faire disparaître
l'intégralité du contenu du calque plutôt que seulement l'arrière-plan — hypothèse déjà
anticipée dans les commentaires du lot 63 ("carré sombre" attendu, mais pas disparition
totale). Corrigé dans `components/KiraOrb3D.js` : fond opaque assorti au thème sombre par
défaut (`#07070e`, passé en prop `backgroundColor`) au lieu d'une tentative de transparence.
**Filet de sécurité ajouté indépendamment de la cause exacte** : toute la création de
scène/boucle de rendu est protégée par `try/catch`, avec un callback `onErreur` remonté à
`components/KiraIcon.js` qui bascule automatiquement sur l'icône 2D (`erreur3D` state) si le
rendu 3D échoue pour quelque raison que ce soit — garantit qu'il n'y aura plus jamais d'icône
totalement invisible, même si la cause exacte s'avère différente de l'hypothèse retenue.
`erreur3D` se réinitialise à chaque nouveau changement du réglage (écouteur
`kira:rendu3d-changed`, lot 68) pour permettre un nouvel essai sans redémarrer l'app.

**Fichiers modifiés :**
- `plugins/withHealthConnectManifest.js` — ajout de `withActivityAliasAndroid14`
- `components/KiraOrb3D.js` — fond opaque par défaut + gestion d'erreur avec callback `onErreur`
- `components/KiraIcon.js` — prop `backgroundColor` + `onErreur` passés à KiraOrb3D, état `erreur3D` pour repli sur l'icône 2D

**Travaux en cours, interrompus par ce lot correctif (à reprendre séparément) :** module
Budget (`screens/BudgetScreen.js`, écrit mais pas encore intégré à la navigation/aux listes de
modules) et intégration de l'activité récente des modules Humeur/Objectifs/Minuteur dans le
contexte du chat Kira (`aiCaller.js`, pas commencé) — David avait demandé ces deux pistes
juste avant de signaler les bugs Health Connect/3D, priorisés à raison puisque bloquants pour
ses tests en cours. À livrer dans un prochain lot.

**Note pour la suite (housekeeping git) :** un conflit `git stash` local est survenu en
resynchronisant le dépôt (fichiers déjà présents côté distant suite au commit/push par David
des lots 69/70/71) — sans conséquence sur le contenu livré ici, mais à surveiller/nettoyer au
prochain lot pour éviter d'y laisser un stash orphelin.

**Sujets ouverts, inchangés :**
- OAuth Google Agenda (erreur 400) — en attente côté David.
- Home Assistant — en attente du serveur.
- Tuya/Smart Life — pas de nouveau retour sur la configuration Tuya Cloud.

### [10/08/2026] — Lot 73 : module Budget + Kira consciente des nouveaux modules (Humeur/Objectifs/Minuteur/Méditation)

Reprise des deux chantiers mis en pause au lot 72 pour traiter en urgence les bugs Health
Connect/sphère 3D. David a confirmé ne pas pouvoir installer avant plusieurs jours mais a
demandé de continuer. **100% JavaScript, `eas update`, aucun rebuild.**

**💰 Budget (`screens/BudgetScreen.js`, écrit avant l'interruption du lot 72, intégré ici) :**
dernier module de la liste originale du prototype web jamais construit (même pas maquetté
dans `KiraApp.jsx`, contrairement aux autres). Objectif mensuel éditable
(`budget_mensuel`), dépenses horodatées par catégorie (`budget_depenses`), filtrage sur le
mois en cours (`date.slice(0,7)`) pour un reset naturel sans action utilisateur nécessaire,
répartition visuelle par catégorie. Intégré à la navigation (`App.js`, route `"Budget"`) et
aux listes de modules (`HomeScreen.js`, `ParametresScreen.js`), même pattern que les lots
70-71.

**🌟 Contexte d'activité récente pour le chat (`utils/kiraActiviteRecente.js`, nouveau) :**
nouvelle fonction `construireContexteActiviteRecente()`, même pattern que
`kiraMemoire.js`/`geoKiraBriefing.js` (lot 56) — lit `humeur_historique`, `objectifs_liste`,
les stats du `minuteurHistorique.js` (lot 71) et `meditation_historique`, et construit un
petit paragraphe de contexte injecté dans `buildSystemPrompt()` (`utils/aiCaller.js`)
UNIQUEMENT si au moins une donnée existe (chaîne vide sinon, pas de paragraphe creux).
**Consigne de rédaction explicitement ajoutée dans le prompt** (et dans le commentaire du
fichier) : ces données sont déclarées par l'utilisateur lui-même, à utiliser avec tact,
jamais comme base d'un diagnostic ou d'une affirmation sur son état mental/émotionnel — Kira
peut personnaliser sa réponse (féliciter, adapter le ton) mais ne doit jamais interpréter
cliniquement. Liste des modules mentionnable par Kira dans son message système également mise
à jour (ajout humeur/minuteur/méditation/objectifs/budget, absents depuis leur création aux
lots 70-72).

**Fichiers modifiés/créés :**
- `screens/BudgetScreen.js` (nouveau)
- `utils/kiraActiviteRecente.js` (nouveau)
- `App.js`, `screens/HomeScreen.js`, `screens/ParametresScreen.js` — intégration Budget
- `utils/aiCaller.js` — import + appel de `construireContexteActiviteRecente()`, liste des modules mise à jour

**Housekeeping :** un stash Git local devenu redondant (contenu déjà fusionné via les commits
de David pour les lots 69-71) a été identifié et supprimé (`git stash drop`) avant de reprendre
ce lot, pour repartir d'un dépôt local propre.

**Sujets ouverts, inchangés depuis le lot 72 :**
- Lots 72 (Health Connect + sphère 3D) et 73 (celui-ci) en attente d'installation par David,
  qui a indiqué ne pas pouvoir tester avant plusieurs jours.
- OAuth Google Agenda, Home Assistant, Tuya/Smart Life : sans changement.

### [13/08/2026] — Lot 74 : import de sauvegarde fonctionnel + briefing matinal enrichi (Humeur/Objectifs)

David a demandé une suite pendant qu'il attend de pouvoir installer les lots 72/73. Deux
trous identifiés en inspectant le code existant (pas des idées inventées) : le bouton
"Importer une sauvegarde" de `screens/ParametresScreen.js` était un stub depuis le lot 58
("bientôt disponible"), et `utils/kiraBriefing.js` (résumé matinal) n'avait pas été mis à
jour pour les modules Humeur/Objectifs/Minuteur/Méditation, alors que le chat venait de
l'être au lot 73. **100% JavaScript, `eas update`, aucun rebuild.**

**⚠️ Incident technique en cours de lot :** redémarrage de l'environnement de travail de
Claude en plein milieu du chantier — tout le travail local non poussé (clone du dépôt, dossiers
de préparation des lots 70 à 73) a été perdu. Récupéré intégralement en réextrayant les ZIP
déjà livrés à David (`KiraOS_Lot72.zip`, `KiraOS_Lot73.zip`, toujours disponibles côté sortie)
par-dessus un nouveau clone GitHub frais (qui reflétait l'état réel du dépôt : lot 71, David
n'avait pas encore poussé les lots 72/73). Reconstruction réussie sans perte de contenu, mais
la fonction d'import de `utils/dataBackup.js` (écrite juste avant l'incident) a dû être
retapée. Levier de résilience noté pour la suite : les ZIP déjà présentés à l'utilisateur
constituent une sauvegarde de fait du travail livré, à réextraire en priorité en cas
d'incident similaire plutôt que de tout refaire de mémoire.

**📥 Import de sauvegarde (`utils/dataBackup.js`, nouvelle fonction
`importerDonneesJSON`) :** pas de sélecteur de fichier natif (`expo-document-picker` non
installé, choix délibéré pour ne pas ajouter de dépendance native alors que les lots 72/73
attendent déjà un rebuild) — l'utilisateur colle le contenu JSON exporté dans un champ texte.
Validation de structure (`donnees` doit être un objet avec des clés préfixées `kiraos_`),
écriture via `AsyncStorage.multiSet`. Câblé dans `screens/ParametresScreen.js` avec
confirmation destructive obligatoire (`Alert.alert` style `destructive`) avant d'écraser quoi
que ce soit, et rappel explicite à l'utilisateur de fermer/rouvrir l'app après restauration
(beaucoup d'écrans mettent leurs données en cache mémoire au montage).

**🌟 Briefing matinal enrichi :** nouvelle fonction `getResumeActivitePourBriefing()` dans
`utils/kiraActiviteRecente.js` (complète, ne remplace pas, `construireContexteActiviteRecente()`
du lot 73 — partage la même logique de lecture mais retourne des données structurées plutôt
qu'un paragraphe formaté pour prompt IA, adapté à un discours parlé plus naturel).
`utils/kiraBriefing.js` accepte un nouveau champ optionnel `data.activite` et mentionne
l'humeur récente (uniquement si notée hier ou aujourd'hui — pas la peine de rappeler une
humeur vieille de plusieurs jours) et le nombre d'objectifs en cours. Minuteur/Méditation
volontairement exclus du briefing MATINAL (à cette heure-là, rien n'a encore pu être fait ce
jour-là dans ces modules — aurait été absurde à l'oral). Câblé dans les deux points d'appel
existants : `screens/HomeScreen.js` (bouton briefing de l'accueil) et
`screens/KiraChatScreen.js` (commande vocale/texte "fais-moi un résumé", lot 48).

**Fichiers modifiés :**
- `utils/dataBackup.js` — `importerDonneesJSON()`
- `screens/ParametresScreen.js` — UI d'import (contient aussi les changements du lot 73)
- `utils/kiraActiviteRecente.js` — `getResumeActivitePourBriefing()`
- `utils/kiraBriefing.js` — paramètre `activite`, nouvelles phrases
- `screens/HomeScreen.js` — appel enrichi (contient aussi les changements du lot 73)
- `screens/KiraChatScreen.js` — appel enrichi

**Sujets ouverts, inchangés :**
- Lots 72, 73 et 74 tous en attente d'installation par David (plusieurs jours annoncés).
- OAuth Google Agenda, Home Assistant, Tuya/Smart Life : sans changement.

### [15/08/2026] — Lot 75 : modules suggérés selon le moment de la journée

David a redemandé de nouvelles idées. En reparcourant le tout premier cahier des charges
(fourni en toute première session), une demande explicite jamais implémentée a été repérée :
*"j'aimerais que les modules changent en fonction de la journée et du planning, actualités le
matin, le potager le soir... Kira devra pouvoir gérer ça."* Confirmé par grep qu'aucune
logique horaire n'existait dans `screens/HomeScreen.js` avant ce lot. **100% JavaScript,
`eas update`, aucun rebuild.**

**Choix de conception :** masquer des modules selon l'heure aurait été fidèle à la lettre de
la demande mais risqué en usage réel (confusion "où est passé mon module ?", surtout pour un
utilisateur qui vient de lots précédents où plus rien ne disparaît jamais sans action
explicite — cf. tout le travail du lot 65 sur les listes vidées à tort). Choix retenu :
**réorganisation, jamais de masquage** — les modules pertinents pour le moment présent
remontent dans une section "🌟 Suggérés maintenant" en haut de l'accueil, le reste des modules
actifs de l'utilisateur reste affiché normalement juste en dessous sous "Tous les modules".
Chaque module actif apparaît exactement une fois (pas de duplication entre les deux sections).

**Implémentation :**
- `utils/modulesDynamiques.js` (nouveau) — `PERIODES` : 6 tranches horaires avec une liste
  ordonnée d'ids de modules pertinents chacune (matin : actualités/météo/agenda/humeur/cuisine ;
  midi : cuisine/courses/agenda ; après-midi : guitare/objectifs/minuteur/traduction/notes ;
  soir : potager/cuisine/domotique/musique/budget ; nuit : réveil/méditation/humeur/notes).
  Deux fonctions pures et testables : `getIdsSuggeresPourHeure(heure)` et
  `separerModulesSuggeres(modules, heure)` — cette dernière retourne `{suggeres, autres}` à
  partir de la liste déjà filtrée selon les modules activés par l'utilisateur, limité à 4
  suggestions maximum pour ne pas dominer l'écran. Testé avant livraison (script ad hoc) sur
  plusieurs heures et vérifié qu'aucun module n'est perdu ni dupliqué (suggeres.length +
  autres.length === total).
- `screens/HomeScreen.js` — import + appel de `separerModulesSuggeres()` sur
  `tousLesModulesAffiches` (liste déjà existante, inclut modules standards + personnalisés),
  nouvelle section JSX conditionnelle "🌟 Suggérés maintenant" avant la grille "Tous les
  modules" habituelle (renommée dynamiquement selon la présence ou non de suggestions).

**Fichiers modifiés/créés :**
- `utils/modulesDynamiques.js` (nouveau)
- `screens/HomeScreen.js` (contient aussi les changements des lots 73 et 74)

**Sujets ouverts, inchangés :**
- Lots 72, 73, 74 et 75 tous en attente d'installation par David.
- OAuth Google Agenda, Home Assistant, Tuya/Smart Life : sans changement.

### [18/08/2026] — Lot 76 : Kira agit depuis le chat + Bilan hebdo + Widget enrichi — SESSION LONGUE, REPRISE DANS UNE NOUVELLE DISCUSSION

David a confirmé avoir installé **tous les lots jusqu'au 75 inclus**. Cette session étant
devenue trop longue, la conversation reprend dans un nouveau fil — cette entrée sert de
passation complète, à lire en premier.

## ✅ Lot 76 — terminé et livré ce lot-ci

David avait choisi les 3 idées suivantes (sur proposition) : **100% JavaScript, `eas update`,
aucun rebuild.**

1. **🗣️ Kira agit depuis le chat** (`utils/kiraIntents.js` : `detecterNotationHumeur`,
   `detecterAjoutObjectif`, `detecterAjoutDepense`, `detecterDemandeBilanHebdo` ; câblé dans
   `screens/KiraChatScreen.js` avec le même pattern que les intentions existantes
   courses/notes — action directe + réponse de confirmation, sans passer par l'IA générale).
2. **📊 Bilan hebdomadaire** (`utils/kiraBilanHebdo.js`, nouveau —
   `genererBilanHebdomadaire()` agrège santé du jour, stats guitare (`guitareProgression.js`),
   dépenses de la semaine vs budget mensuel, objectifs en cours/atteints, tendance d'humeur
   sur 7 jours ; déclenché depuis le chat via `detecterDemandeBilanHebdo`).
3. **📱 Widget enrichi** (`utils/widgetUpdater.js` + `widget/KiraMaxiWidget.js` : le widget
   plein écran affiche désormais l'humeur du jour et le prochain objectif en cours, si
   renseignés — logique dupliquée en version simple dans widgetUpdater.js, comme le reste du
   fichier, pour ne pas importer les écrans complets dans le contexte headless du widget).

**Livré dans `KiraOS_Lot76.zip`** : `utils/kiraIntents.js`, `utils/kiraBilanHebdo.js`,
`utils/widgetUpdater.js`, `screens/KiraChatScreen.js`, `widget/KiraMaxiWidget.js`.

## ✅ Lot 77 — Health Connect résolu + nouvelle fonctionnalité (cercles santé personnalisables)

**Health Connect enfin fonctionnel.** Cause confirmée : le dossier `android/` de David est
dans `.gitignore` et n'est régénéré que par `npx expo prebuild`, jamais par un simple
`./gradlew assembleRelease`. Le manifeste Android compilé ne contenait donc jamais les
correctifs des lots 69/72 (activity-alias, permission delegate). Un `npx expo prebuild --clean`
a résolu le souci (+ un `android/local.properties` à recréer manuellement après coup, ce
fichier n'étant pas versionné et étant supprimé par `--clean`). **Point de procédure à retenir
pour la suite : après tout correctif touchant à `app.json`/aux plugins Android, dire clairement
à David qu'un `npx expo prebuild` (pas juste un rebuild gradle direct) est nécessaire.**

**Nouvelle fonctionnalité livrée** : David peut maintenant choisir, dans Paramètres → Apparence,
quels cercles (Pas / Calories / Sommeil / Eau) s'affichent en haut de l'écran Santé — 1 ou
plusieurs au choix, au moins 1 toujours forcé pour éviter un écran vide. Réglage stocké sous la
clé `sante_cercles_visibles` (tableau d'ids), relu à chaque focus sur l'écran Santé.
Fichiers modifiés : `screens/ParametresScreen.js` (liste `CERCLES_SANTE`, état, toggle,
UI dans la section apparence), `screens/SanteScreen.js` (lecture du réglage, affichage
conditionnel des 4 `ringBox`).

**🚧 Sphère 3D toujours non résolue.** David confirme : l'icône reste strictement identique
(pixel pour pixel) au toggle, sans aucune animation. Ce n'est donc probablement pas un souci
de plugin/manifeste comme Health Connect (les modules `expo-gl`/`expo-three`/`three` sont de
simples dépendances autolinkées par Gradle, qui fonctionnent même sans prebuild) — plutôt un
bug d'exécution réel dans `KiraOrb3D.js`/`expo-gl` sur ce téléphone (Redmi Note 13 Pro 5G,
Android 16 / HyperOS). Toujours besoin d'un `adb logcat` ou d'une capture LogFox pendant
l'activation du toggle pour avancer — non fourni à ce stade.

## ✅ Lot 78 — Favoris de recettes (livre de recettes personnel)

Fonctionnalité demandée depuis le lot 76, enfin livrée. Comme les recettes du jour sont
générées par IA et changent chaque jour (pas d'id stable), on stocke la **recette complète**
au moment du clic sur ⭐, pas juste une référence — sinon impossible de la revoir plus tard.

**Nouveau fichier** `utils/cuisineFavoris.js` : logique centralisée (`getFavoris`,
`toggleFavori`, `retirerFavori`), clé de stockage `cuisine_favoris` (tableau d'objets recette
+ `id` + `dateAjout`). Une recette est identifiée par `titre + type` (pas d'id IA stable
d'un jour à l'autre).

**`screens/CuisineScreen.js`** : bouton ⭐/☆ sur chaque carte de la liste du jour ET dans la
vue détail ; bouton "⭐ Mes favoris" dans le header principal pour accéder au livre de recettes.

**Nouvel écran `screens/CuisineFavorisScreen.js`** : liste des recettes favorites (mêmes infos
que la liste du jour), clic pour voir le détail complet (ingrédients/étapes/conseil, comme
dans Cuisine), bouton ⭐ dans le détail pour retirer (avec confirmation). Message d'état vide
si aucun favori pour l'instant.

**`App.js`** : nouvelle route `CuisineFavoris` enregistrée dans le Stack Navigator.

Aucune nouvelle dépendance — pas de `npm install` ni de `prebuild` nécessaires, juste un
rebuild classique.

**Favoris de recettes + livre de recettes (module Cuisine)** — demande explicite de David
faite en fin de session (lot 76), jamais commencée. Idée : pouvoir marquer une recette comme
favorite (bouton ⭐ sur `screens/CuisineScreen.js`), et un écran "Mes recettes favorites" (livre
de recettes personnel) listant celles qu'il a aimées, consultable même les jours où Kira
propose autre chose. Réfléchir à la structure de données (probablement une clé
`cuisine_favoris` avec les recettes complètes sauvegardées, pas juste des ids, puisque les
recettes générées par IA changent chaque jour et ne sont pas ré-consultables sinon).

## ✅ Lot 79 — Correctif : cercles santé pas synchronisés sur l'écran d'accueil

David a signalé qu'en décochant un cercle (ex. Eau) dans Paramètres, il disparaissait bien de
l'écran Santé mais pas du widget de l'écran d'accueil (`screens/HomeScreen.js`), qui a sa
**propre** rangée de 4 anneaux (dupliquée, pas de composant partagé). Corrigé : `HomeScreen.js`
relit maintenant aussi `sante_cercles_visibles` (même clé que Santé/Paramètres) et filtre sa
rangée d'anneaux en conséquence. Aucune nouvelle dépendance.

## ✅ Lot 80 — Driver Home Assistant (bascule automatique local/distant)

David a confirmé son serveur Home Assistant installé et accessible en Wi-Fi maison, ET a
besoin d'y accéder aussi depuis l'extérieur. Plutôt que de choisir une seule adresse, le
driver gère **les deux** : il essaie d'abord l'adresse locale (rapide, `/api/` avec délai de
2,5s), et retombe automatiquement sur l'adresse distante (Nabu Casa ou accès perso) si la
locale ne répond pas — invisible pour David au quotidien.

**Nouveau fichier** `utils/driverHomeAssistant.js` : respecte l'interface commune posée au
lot 14 (`estConfigure/listerAppareils/allumer/eteindre/reglerValeur`), donc **aucune
modification de `DomotiqueScreen.js`** n'a été nécessaire — exactement comme prévu dans la
note actée plus haut. V1 gère les domaines Home Assistant `light`, `switch`, `fan`, `cover`
(les plus courants) ; `climate`/`media_player` pourront s'ajouter plus tard sans rien casser.
Réglage de luminosité (`light`) et position de volet (`cover`) en pourcentage 0-100 via les
services HA natifs (`brightness_pct`, `set_cover_position`) — plus simple qu'avec Hue (pas de
conversion d'échelle nécessaire).

**`utils/domotiqueDrivers.js`** : driver ajouté au registre `DRIVERS_DISPONIBLES`.

**`screens/ParametresScreen.js`** : nouveau bloc de configuration (3 champs : URL locale, URL
distante optionnelle, jeton d'accès longue durée), même style visuel que le bloc Tuya
au-dessus. David doit ensuite activer "Home Assistant" dans Domotique → Écosystèmes
disponibles pour voir ses appareils apparaître.

Pur JavaScript, aucune nouvelle dépendance native, pas de rebuild nécessaire (juste `eas
update` ou même un simple redémarrage de l'app en dev).

## ✅ Lot 81 — Trois évolutions (scène d'arrivée, guide vocal, sélecteur de fichier)

**🏠 Scène d'arrivée automatique via Home Assistant** : rien à coder — la fonctionnalité
existe déjà depuis le lot 57 (`declencherSceneArrivee()` dans `geofencingTask.js`), pilote
n'importe quel driver via l'interface commune. Avec le driver Home Assistant ajouté au lot 80,
les appareils HA sont automatiquement sélectionnables dans la carte "Géo-Kira" de Paramètres
dès que David active le driver "Home Assistant" dans Domotique — aucune modification de code
nécessaire, juste de la configuration côté David.

**🎙️ Guide vocal pour la Méditation** (`screens/MeditationScreen.js`) : utilise `expo-speech`
(déjà une dépendance du projet, utilisée pour le Kira-Podcast du lot 48 — donc **aucun rebuild
natif nécessaire**). Bouton 🔊/🔇 dans le header de la vue détail d'une séance (préférence
sauvegardée sous `meditation_voix_activee`) ; si activé, le guide est lu à voix haute au
démarrage (débit ralenti, `rate: 0.92`, plus adapté à la méditation que le débit du briefing) ;
phrase de clôture également lue à la fin de la séance. Bouton "🔊 Réécouter le guide" sous le
texte, disponible à tout moment indépendamment du réglage.

**📂 Sélecteur de fichier pour l'import de sauvegarde** (`screens/ParametresScreen.js`) :
nouveau bouton "📂 Choisir un fichier" au-dessus de la zone de texte d'import existante — ouvre
le sélecteur natif (`expo-document-picker`, nouvelle dépendance ajoutée à `package.json`),
lit le contenu du fichier choisi via `new File(uri).text()` (API moderne d'`expo-file-system`,
déjà utilisée ailleurs dans le projet — `emailSender.js`, `plantAnalyzer.js`), et pré-remplit
le champ existant. Toute la logique de validation/confirmation/restauration
(`importerDonneesJSON`) est réutilisée telle quelle. **Nécessite un `npx expo prebuild` puis
un rebuild natif** (nouvelle dépendance) — le copier-coller manuel reste possible en secours
si le fichier ne peut pas être sélectionné pour une raison ou une autre.

## ✅ Lot 82 — Voix naturelle de Kira (Gemini TTS)

David trouvait la voix de Kira "robotique" (voix système Android par défaut, utilisée partout
via `expo-speech`) et voulait quelque chose "comme la voix de Gemini". Bonne nouvelle : c'est
littéralement possible — Gemini a son propre modèle de génération audio
(`gemini-3.1-flash-tts-preview`, 30 voix au catalogue), et Kira propose déjà Gemini comme
fournisseur d'IA (`utils/apiKeys.js`) — donc si une clé Gemini est déjà configurée pour le
cerveau de Kira, on peut réutiliser cette même clé pour sa voix, sans rien demander de plus.

**Nouveau fichier `utils/kiraVoix.js`** — module central qui remplace tous les appels directs à
`expo-speech` dans l'app :
- `parlerAvecVoixKira(texte, {onDebut, onFin})` : appelle Gemini TTS si une clé est configurée
  (réponse en PCM brut base64 → reconstruction manuelle d'un en-tête WAV 44 octets → écriture
  dans le cache via `expo-file-system` → lecture via `expo-audio` avec `createAudioPlayer`) ;
  **repli automatique et invisible sur `expo-speech`** si pas de clé Gemini, ou si l'appel
  réseau échoue pour une raison quelconque (jamais de régression, Kira ne reste jamais muette).
- `arreterVoixKira()` : stoppe la lecture en cours, qu'elle vienne de Gemini ou d'expo-speech.
- `getVoixGeminiChoisie()`/`setVoixGeminiChoisie()` : préférence de voix (clé
  `kira_voix_gemini_nom`), 6 voix proposées parmi les 30 du catalogue Gemini (les plus adaptées
  à un ton d'assistant chaleureux) — défaut "Sulafat" (chaleureuse).

**Fichiers mis à jour pour utiliser ce module** (remplacement de `Speech.speak`/`Speech.stop`
directs) : `utils/kiraBriefing.js` (Kira-Podcast), `screens/KiraChatScreen.js` (réponses du
chat), `screens/MeditationScreen.js` (guide vocal du lot 81), `screens/EcouteRapideScreen.js`.

**`screens/ParametresScreen.js`** : nouvelle section "🔊 Voix de Kira" (dans Paramètres → IA),
sélecteur des 6 voix disponibles si une clé Gemini est configurée, sinon message invitant à en
ajouter une pour débloquer la voix naturelle.

**Aucune nouvelle dépendance** — `expo-audio`, `expo-file-system` et `expo-speech` sont déjà
toutes les trois installées. **Pas de rebuild natif nécessaire**, un simple `eas update` suffit.

Point de vigilance à garder en tête : la génération Gemini ajoute un aller-retour réseau
(1-2 secondes environ) avant que Kira commence à parler, contrairement à la voix système qui
démarre instantanément. Compromis assumé pour la qualité de la voix — à surveiller si David
trouve le délai gênant, notamment sur le guide de Méditation où la lecture démarre pile au
lancement de la séance.

## ✅ Lot 83 — Scène de départ (symétrique de la scène d'arrivée)

Suite logique après le driver Home Assistant (lot 80) : Géo-Kira détectait déjà les sorties de
zone domicile (`eventType === 2`, utilisé depuis le lot 54 pour l'historique et pour annuler
une notification d'arrivée en cas de simple passage), mais ne déclenchait jamais rien à la
sortie. Ajout d'une scène de départ, miroir exact de la scène d'arrivée du lot 57.

**`utils/geoKira.js`** : nouvelles clés/fonctions `getSceneDepart`/`setSceneDepart` (liste
d'appareils séparée de celle d'arrivée — utile si David veut, par ex., tout éteindre en
partant mais ne rallumer que certaines lumières en arrivant),
`getSceneActiveDepart`/`setSceneActiveDepart` (opt-in, même principe de sécurité qu'au lot 65),
`peutDeclencherSceneDepart`/`marquerSceneDeclencheeDepart` (cooldown dédié, `10 min` —
volontairement plus court que les 30 min de l'arrivée : une sortie de zone est un événement
plus net, moins sujet aux faux positifs qu'un simple passage devant chez soi).

**`utils/geofencingTask.js`** : nouvelle fonction `declencherSceneDepart()` (appelle
`driver.eteindre(id)` pour chaque appareil coché), appelée dans la branche `estSortie`.

**`components/GeoKiraCard.js`** : section "🚪 Scène de départ" ajoutée sous celle d'arrivée,
même structure (liste d'appareils à cocher + interrupteur dédié).

**Point de vigilance assumé, pas de garde-fou supplémentaire codé** : contrairement à la
notification d'arrivée (lot 65, délai de confirmation de 2 min avant affichage, annulable),
la scène de départ se déclenche immédiatement à la détection de sortie — l'architecture par
notification programmée qui permet ce délai pour l'arrivée ne peut pas se transposer
simplement à une action silencieuse comme éteindre un appareil (pas de mécanisme fiable pour
exécuter du code différé dans une tâche de fond qu'Android peut tuer entre-temps). Le risque
concret : sortir brièvement dans le jardin ou jusqu'à la boîte aux lettres pourrait éteindre
les lumières si le rayon choisi est trop juste. Le texte d'aide dans l'app recommande à David
de vérifier que son rayon couvre bien toute la maison. Aucune nouvelle dépendance, pas de
rebuild nécessaire.

## ✅ Lot 84 — Home Assistant : support des thermostats/radiateurs (`climate`)

Extension naturelle après la scène de départ (lot 83) : pouvoir couper le chauffage en
partant, pas seulement les lumières. Bonne surprise en regardant le code : l'écran Domotique
(`DomotiqueScreen.js`) anticipait déjà un type `'thermostat'` (icône 🌡️, affichage en °C) —
jamais utilisé jusqu'ici faute de driver le fournissant.

**`utils/driverHomeAssistant.js`** : domaine Home Assistant `climate` ajouté à
`DOMAINES_GERES`. Particularités gérées : les thermostats n'utilisent pas des états "on"/"off"
mais des modes (`heat`, `cool`, `auto`, `heat_cool`, `dry`, `fan_only`...) — tout ce qui n'est
pas explicitement `"off"` est considéré comme allumé ; la valeur affichée est la température
mesurée (`current_temperature`) ou, à défaut, la consigne visée (`temperature`).

**Volontairement pas de réglage de consigne** (augmenter/diminuer la température) : l'écran
Domotique n'a qu'un simple interrupteur on/off pour l'instant, pas de curseur — ajouter un vrai
réglage de température viendrait avec sa propre UI (curseur ou +/-) à concevoir, laissé pour
une prochaine fois si David en a l'usage. Pour l'instant, un thermostat Home Assistant peut
être allumé/éteint comme n'importe quel autre appareil — donc utilisable tel quel dans les
scènes d'arrivée/départ (lot 83).

Aucune modification de `DomotiqueScreen.js` nécessaire (l'interface générique gère déjà le
type `thermostat`). Aucune nouvelle dépendance, pas de rebuild.

## ✅ Lot 85 — Cinq améliorations d'ergonomie ("un vrai assistant facile à utiliser")

David a demandé des idées pour que Kira devienne "un vrai assistant personnel au quotidien,
facile à utiliser" — 5 pistes proposées, toutes actées et livrées ensemble.

**🔍 Recherche sur l'écran d'accueil** (`screens/HomeScreen.js`) : barre de recherche en haut
du contenu, filtre en direct les modules par nom/description (insensible aux accents/casse).
Pendant une recherche, remplace tout le reste de l'écran par les résultats correspondants.

**📌 Modules épinglés** (`screens/HomeScreen.js`, `components/Shared.js`) : appui long sur
n'importe quelle carte de module → l'épingle dans une nouvelle section "⭐ Favoris" tout en
haut de l'accueil (max 6, au-delà ça perd son intérêt). `ModuleCard` accepte maintenant
`onLongPress` et `epingle` (badge ⭐ visuel) en props optionnelles — rien de cassé pour les
usages existants du composant. Stocké sous `modules_epingles`.

**💬 Kira agit sur le Minuteur et la Domotique depuis le chat** (`utils/kiraIntents.js`,
`screens/KiraChatScreen.js`) : deux nouvelles fonctions de détection, même architecture que le
lot 76 (mots-clés + regex, pas de vraie NLP). `detecterLancementMinuteur` ("lance un minuteur
de 10 minutes pour les pâtes") programme une vraie notification différée
(`programmerNotificationDansSecondes`, déjà utilisée par la Méditation), donc ça marche même
si David quitte le chat. `detecterCommandeDomotique` ("éteins le salon") fait un matching
approximatif du nom d'appareil parmi tous les drivers actifs.

**⚡ 3 raccourcis Android supplémentaires** (`App.js`) : Android en autorise 4 au total, un
seul était utilisé ("Parler à Kira"). Ajout de "Ajouter une course", "Agenda du jour",
"Nouvelle note" — ce dernier ouvre directement le formulaire de saisie grâce à un nouveau
paramètre `route.params.ouvrirAjout` sur `NotesScreen.js` (au lieu de juste afficher la
liste). **Les icônes natives correspondantes restent à préparer** (voir le guide d'installation
existant pour "kira_mic") : `kira_course`, `kira_agenda`, `kira_note`.

**🆕 Écran "Nouveautés"** (`utils/nouveautes.js`, `screens/NouveautesScreen.js`) : petit journal
des fonctionnalités ajoutées récemment (lots 77 à 85 pour l'instant), accessible via un nouveau
bouton dans le header de l'accueil (à côté de l'icône Paramètres), avec un petit point rose
tant que David n'a pas ouvert l'écran depuis la dernière nouveauté. **Maintenance à prévoir** :
ajouter une entrée en haut du tableau `NOUVEAUTES` à chaque lot qui ajoute quelque chose de
visible pour l'utilisateur (pas les corrections de bugs internes) — instruction laissée en
commentaire en tête du fichier pour ne pas l'oublier dans une future session.

Aucune nouvelle dépendance sur l'ensemble du lot, pas de rebuild nécessaire — un `eas update`
suffit pour tout.

## ✅ Lot 86 — Correctif : les icônes des raccourcis rapides n'existaient pas réellement

En relisant le lot 85, j'ai réalisé une erreur : les notes de livraison renvoyaient vers "le
guide d'installation existant pour kira_mic" — **ce guide n'a jamais existé**. Le commentaire
dans `App.js` ("voir le guide d'installation...") était un vœu jamais concrétisé depuis que le
raccourci "Parler à Kira" a été créé ; `app.json` ne contenait aucune configuration
`androidIcons` pour le plugin `expo-quick-actions`. En pratique, les 4 raccourcis
fonctionnaient mais Android affichait une icône générique par défaut à leur place.

**Corrigé proprement cette fois** :
- 4 icônes générées (`assets/shortcut_micro.png`, `shortcut_course.png`, `shortcut_agenda.png`,
  `shortcut_note.png`) — pictogrammes blancs simples sur fond transparent (micro, panier,
  calendrier, note à coin plié), respectant les recommandations Android pour les icônes
  adaptatives (foreground + backgroundColor séparés).
- `app.json` : bloc `androidIcons` ajouté à la config du plugin `expo-quick-actions`,
  reliant chaque id d'icône (`kira_mic`, `kira_course`, `kira_agenda`, `kira_note`) à son image
  et une couleur de fond distincte piochée dans `PALETTE` (violet, teal, bleu, jaune).
- `App.js` : commentaires corrigés pour refléter la réalité.

**Nécessite un `npx expo prebuild` puis un rebuild natif** (le plugin ne génère les vraies
ressources Android qu'à ce moment-là) — sans ce rebuild, rien ne change visuellement (les 4
raccourcis continueront de fonctionner avec l'icône par défaut jusque-là, aucune régression).

## ✅ Lot 87 — Résumé du soir, sauvegarde automatique, rappels d'habitudes

Suite de la demande "d'autres idées d'évolution" — 3 des 5 pistes proposées.

**🌙 Résumé du soir** (`utils/kiraBriefing.js`, `screens/HomeScreen.js`) : le bouton 🎙️ de
l'accueil devient 🌙 après 18h et lit un résumé de fin de journée au lieu du briefing matinal —
un seul point d'entrée qui s'adapte à l'heure plutôt qu'un deuxième bouton. **Ajustement
important** : ne mentionne PAS l'agenda du lendemain — le modèle de données de l'Agenda
(`utils/googleCalendar.js`) ne garde qu'une heure par événement, aucune date ; ajouter cette
notion serait un chantier à part (toucher le stockage local + la conversion Google + la
création d'événement). Le résumé se concentre donc sur le bilan de la journée écoulée :
méditation faite ou non, objectifs en cours, sessions Pomodoro, eau bue, humeur notée — toutes
des données déjà collectées par `utils/kiraActiviteRecente.js` (lot 74) pour le briefing matin.

**💾 Sauvegarde automatique périodique** (`utils/dataBackup.js`, `App.js`,
`screens/ParametresScreen.js`) : une sauvegarde JSON silencieuse (pas de partage natif, juste
un fichier local) a lieu une fois par semaine au démarrage de l'app, avec rotation (3
conservées, `documentDirectory/sauvegardes_auto/`). Date de la dernière affichée dans
Paramètres → Sécurité. Vient s'ajouter à l'export manuel existant, ne le remplace pas.

**🔔 Rappels d'habitudes** (nouveau fichier `utils/kiraRappelsHabitudes.js`) : détecte quand le
poids, la guitare/chant ou la méditation n'ont pas été pratiqués depuis un moment (seuils : 8
jours pour le poids, 14 jours pour guitare et méditation) et ajoute un rappel discret à la
liste "🌟 Kira suggère" de l'accueil — un seul à la fois, jamais culpabilisant ("ça fait X
jours que...", jamais "tu ne fais pas assez"). Le bouton d'action navigue maintenant vers
l'écran concerné (avant, il ne faisait que masquer la suggestion).

## ✅ Lot 88 — Partage rapide et thème automatique

**📤 Partage rapide** : bouton de partage (API `Share` native de React Native, aucune
dépendance) sur 3 endroits : une recette favorite (`CuisineFavorisScreen.js`, texte complet
avec ingrédients/étapes), un objectif atteint (`ObjectifsScreen.js`, uniquement sur les
objectifs à 100%), une note (`NotesScreen.js`, dans la vue d'édition). Ouvre la feuille de
partage native Android (WhatsApp, SMS, mail, etc.), au choix de David à chaque fois.

**🌗 Thème automatique selon l'heure** (`utils/useTheme.js`, `screens/ParametresScreen.js`).
**Ajustement important, à bien avoir en tête** : les 3 thèmes de l'app (Cosmos, Aurora, Sunset)
sont TOUS des thèmes sombres — il n'existe aucun vrai thème clair dans Kira OS. En créer un
demanderait de revoir les couleurs sur une trentaine d'écrans (tous écrits en supposant du
texte clair sur fond sombre), un chantier bien plus large qu'un interrupteur, risqué à faire
d'un coup sans casser la lisibilité quelque part. En attendant, le mode automatique bascule
entre les thèmes sombres EXISTANTS selon l'heure : Cosmos (neutre) de 7h à 19h, Sunset (tons
chauds, ambiance "veillée") le reste du temps — ça donne la sensation jour/nuit demandée sans
toucher à l'apparence de chaque écran. Interrupteur ajouté dans Paramètres → Apparence, juste
au-dessus du sélecteur de thème manuel (grisé/désactivé tant que le mode auto est actif, pour
éviter la confusion). **Un vrai thème clair reste possible plus tard si David le souhaite
vraiment** — mais mieux vaut le traiter comme son propre chantier dédié plutôt que de le faire
à la va-vite dans ce lot.

Aucune nouvelle dépendance sur l'ensemble des lots 87-88, pas de rebuild nécessaire — un `eas
update` suffit pour tout.

## ✅ Lot 89 — Confirmation avant suppression (notes, objectifs)

En continuant la relecture entamée au lot précédent, j'ai remarqué que supprimer une note ou
un objectif était instantané et définitif — un appui suffisait, sans aucune confirmation. Vu
que ces deux modules peuvent contenir du contenu personnel important (texte d'une note,
progression d'un objectif en cours), ajouté une boîte de confirmation standard
(`Alert.alert`, même mécanisme que la confirmation déjà présente sur les favoris de recettes
depuis le lot 78) avant suppression définitive sur `screens/NotesScreen.js` et
`screens/ObjectifsScreen.js`. Les articles de la liste de Courses restent volontairement sans
confirmation : contenu trivial, ajout/suppression fréquents, une confirmation y serait plus
gênante qu'utile. Aucune nouvelle dépendance, pas de rebuild.

## ✅ Lot 90 — Géo-Kira multi-lieux (domicile + bureau + ...)

David voulait un deuxième lieu Géo-Kira (bureau, salle de sport...) avec ses propres scènes.
Bonne nouvelle en creusant le code : l'API native (`Location.startGeofencingAsync`) acceptait
déjà un tableau de plusieurs zones nommées en un seul appel — la limite venait uniquement de
notre propre modèle de données (`geokira_domicile`, un seul objet, en dur partout).

**Réécriture complète de `utils/geoKira.js`** : passage d'un domicile unique à un tableau
`lieux` (clé `geokira_lieux`), chaque lieu ayant sa propre position/rayon/scènes
arrivée-départ/cooldowns. **Migration automatique et silencieuse** : au premier appel de
`getLieux()` après cette mise à jour, l'ancien domicile (lots 54-89) est converti en un
premier lieu "Domicile" avec tout ce qui était déjà configuré (scènes, rayon...) — David n'a
rien à reconfigurer. Les anciennes clés ne sont plus jamais réécrites après cette migration,
juste lues une fois.

**`utils/geofencingTask.js`** réécrit : la tâche unique de geofencing gère maintenant
plusieurs zones, identifie le lieu concerné via `region.identifier` (fourni par
Android/expo-location), et applique la bonne scène. Notification adaptée : "🏠 Bon retour !"
réservé au domicile (comportement inchangé), "📍 Arrivée à {nom}" pour tout autre lieu. La
notification en attente (délai de confirmation anti-faux-positif du lot 65) est maintenant
indexée par lieu, pour qu'une entrée au bureau n'annule pas par erreur une notification
d'arrivée à la maison programmée juste avant.

**`utils/geoKiraBriefing.js`** adapté : les réponses du chat ("quand suis-je rentré ?")
restent volontairement centrées sur le domicile (`lieuId === 'domicile'`) — Kira ne parle pas
encore des arrivées au bureau dans le chat, ce n'était pas la demande.

**`components/GeoKiraCard.js`** entièrement réécrit : chaque lieu s'affiche en accordéon (un
seul déplié à la fois, pour ne pas rendre la carte interminable), avec position/rayon/scènes
propres à chacun. Bouton "+ Ajouter un lieu" en bas : petit formulaire (nom, icône parmi 6,
capture de position) — pas de `Alert.prompt` utilisé (iOS uniquement, inexistant sur Android),
un formulaire simple à la place. Un seul interrupteur global "Activer Géo-Kira" reste partagé
entre tous les lieux (pas de gestion indépendante par lieu, non demandée).

Aucune nouvelle dépendance, pas de rebuild nécessaire.

## ✅ Lot 91 — CORRECTIF URGENT : voix Gemini trop lente et tronquée sur les textes longs

David a testé et signalé deux problèmes sur la voix Gemini (lot 82) : temps de réponse très
long, et lecture incomplète sur les textes longs (ex : le résumé matinal). Cause confirmée par
la documentation officielle de Google (ai.google.dev/gemini-api/docs/speech-generation) : le
modèle TTS a une limite de qualité/durée non garantie sur les sorties longues, et Google
recommande explicitement de découper les textes en segments plus courts.

**`utils/kiraVoix.js` réécrit** : le texte est découpé en segments d'environ 500 caractères
(sur des frontières de phrases), lus les uns après les autres. Le segment suivant est généré
EN PARALLÈLE pendant la lecture du segment actuel (pré-chargement, deux fichiers `.wav` en
cache alternés pour ne jamais écraser celui en cours de lecture), pour qu'il n'y ait aucun
blanc à l'enchaînement. Ça règle la troncature (chaque segment reste sous la limite) ET réduit
le délai avant le début de la lecture (seul le premier segment, court, doit être prêt).
**Ajout d'un délai de sécurité** (8 secondes) sur le tout premier segment : si Gemini met
visiblement trop de temps à répondre (réseau lent), bascule automatique sur la voix système
pour tout le message plutôt que de faire attendre indéfiniment. Un compteur de "session de
lecture" empêche aussi qu'une ancienne lecture en cours de segments continue de parler
par-dessus une nouvelle demande (ex: si David enchaîne deux messages au chat rapidement).

Point encore à surveiller après ce correctif : le délai avant le PREMIER segment reste plus
long qu'avec la voix système (appel réseau incompressible), même si nettement réduit par
rapport à avant. Si David trouve encore ça trop lent à l'usage, une option de repli serait de
désactiver Gemini spécifiquement pour les textes longs (briefings) et de le garder seulement
pour les réponses courtes du chat — pas fait ici, à discuter avec lui d'abord s'il le signale
à nouveau après ce correctif.

## ✅ Lot 92 — Suggestion de recette à partir de ce qui est déjà acheté

Dernière idée demandée par David : à l'inverse du flux habituel (recette du jour → ce qui
manque dans les courses), proposer une recette à partir de ce qui est DÉJÀ coché comme acheté
— pour limiter le gaspillage.

**`utils/cuisineCaller.js`** : nouvelle fonction `suggererRecetteDepuisCourses(itemsCoches,
appState, providerActif, apiKeys)`. Avec IA configurée : demande une recette sur mesure
utilisant en priorité les articles cochés (nouveau prompt dédié, réponse JSON à un seul objet
au lieu du tableau de 3 recettes habituel). Sans IA : cherche, parmi toutes les recettes de
secours existantes (entrées + plats + desserts confondus), celle qui a le plus d'ingrédients
correspondant aux articles cochés. Les fonctions de correspondance ingrédient/article
(`nomIngredientNettoye`, `ingredientCorrespondAArticle`) ont été **déplacées ici depuis
`CoursesScreen.js`** (où elles vivaient en local depuis le lot 77) pour être réutilisables des
deux côtés sans duplication.

**`screens/CoursesScreen.js`** : nouveau bouton "🍳 Une recette avec ce que j'ai déjà acheté ?"
sous le conseil Kira habituel, visible seulement si au moins un article est coché. Affiche le
résultat dans une carte dépliée (titre, temps, difficulté, ingrédients — ceux déjà cochés
sont marqués d'un ✓ en couleur —, étapes, conseil), avec un bouton pour la refermer.

Aucune nouvelle dépendance, pas de rebuild.

## ✅ Lot 93 — Guide Tuya détaillé, enfin persisté dans un fichier

Jusqu'ici, la procédure de connexion à Tuya Cloud (créer un projet, lier le compte app,
récupérer Client ID/Secret/UID) n'existait qu'en conversation — jamais couchée dans un
fichier, donc reperdue à chaque nouvelle session. Corrigé : nouveau fichier **`GUIDE_TUYA.md`**
à la racine du dépôt, procédure complète en 7 étapes + tableau de dépannage (région du Data
Center qui ne correspond pas, abonnement API expiré après le premier mois d'essai gratuit —
piège classique Tuya, à renouveler tous les ~6 mois). Vérifié contre la documentation
officielle Tuya à jour (pas juste de mémoire, leur interface a pu changer). **Pour toute
session future : pointer vers ce fichier plutôt que de réexpliquer la procédure.**

## 🗂️ Repères techniques pour la suite

- **Deux redémarrages de l'environnement de travail de Claude** sont survenus pendant cette
  session (perte du clone local + travail non poussé à chaque fois). Récupérés intégralement
  les deux fois en ré-extrayant les ZIP déjà livrés à David (toujours disponibles côté sortie
  tant qu'ils n'ont pas expiré) par-dessus un nouveau `git clone`, plutôt que de tout refaire
  de mémoire. Réflexe à reproduire si ça se reproduit : lister les ZIP disponibles, les
  réextraire dans l'ordre chronologique par-dessus un clone frais AVANT de recommencer quoi
  que ce soit.
- Le dépôt GitHub réel ne contient à ce jour que jusqu'au **lot 71** committé par David — les
  lots 72 à 76 n'existent que dans les ZIP livrés, pas encore poussés sur GitHub par David
  (à confirmer/mettre à jour dans la nouvelle discussion selon ce qu'il aura effectivement
  poussé entre-temps). Toujours `git pull` en début de session pour repartir de l'état réel.
- `screens/HomeScreen.js`, `screens/ParametresScreen.js` et `utils/aiCaller.js` ont chacun
  été modifiés par plusieurs lots successifs (73, 74, 75 pour HomeScreen.js notamment) — les
  versions livrées dans chaque ZIP sont cumulatives (contiennent tous les changements des
  lots précédents), pas des diffs isolés.
- David gère lui-même une partie de ses soucis de build en dehors des sessions avec Claude
  (voir historique Git : commits `expo-three`, `EAS_BUILD_NPM_CI_DISABLED`,
  `compileSdkVersion`/`targetSdkVersion` 36...) — toujours vérifier l'état réel du dépôt
  plutôt que de supposer qu'il correspond exactement à ce qui est documenté ici.

## 📌 Sujets ouverts, sans changement depuis plusieurs lots

- **Sphère 3D (lots 63, 72, 77)** — toggle sans aucun effet, icône pixel-identique, sans
  animation. LogFox n'est pas disponible sur le Play Store de David — pas de logcat obtenu.
  David a choisi de mettre ce point de côté pour avancer sur d'autres tâches ; à reprendre
  si une autre méthode de capture de logs se présente, ou en dernier recours en demandant
  d'essayer une appli équivalente (MatLog, aLogcat) ou un branchement USB + adb depuis un PC.
- OAuth Google Agenda (erreur 400) — en attente que David vérifie son Google Cloud Console
  (type de client "Android", SHA-1 du build preview).
- Home Assistant — driver livré au lot 80, en attente que David configure ses URLs/jeton et teste.
- Tuya/Smart Life — driver déjà livré au lot 46, guide de configuration détaillé maintenant
  dans **`GUIDE_TUYA.md`** à la racine du dépôt (lot 93 — ne plus jamais redonner ce guide en
  conversation, pointer directement vers ce fichier) ; pas de retour de David depuis sur le
  résultat de la connexion.

**Décision actée avec David (lot 81)** : TP-Link Kasa retiré définitivement de la liste des
pistes futures — Home Assistant peut déjà piloter des appareils Kasa lui-même une fois
connectés à lui, un driver dédié ferait doublon.

## 🎓 Leçon retenue ce lot-ci (procédure de build)

Après tout changement touchant `app.json`, ses plugins, ou toute dépendance native, **toujours
rappeler à David de faire un `npx expo prebuild` avant son build gradle habituel** (pas
seulement `./gradlew assembleRelease` sur un dossier `android/` déjà existant) — sinon les
changements de manifeste/permissions ne sont jamais réellement appliqués. C'est ce qui a
causé plusieurs lots "inefficaces" sur Health Connect (69, 72) avant d'être compris au lot 77.

## 💬 Pour démarrer la nouvelle discussion

David : donne ce fichier `KIRA_CONTEXT.md` à jour (avec cette entrée) à Claude en début de
nouvelle discussion. Lots 77 (Health Connect + cercles santé personnalisables) et 78 (favoris
de recettes) sont terminés et livrés. Seule la sphère 3D reste ouverte (voir "Sujets ouverts"
ci-dessus), mise de côté pour l'instant faute de logs disponibles. Demander à David s'il a du
nouveau à tester ou une nouvelle idée de fonctionnalité pour le lot 79.

## LOT 98 — Design vivant (03/12/2026)
- Demande : design jugé « fade » → les 3 pistes (profondeur/verre, couleur/fond météo, vie/animations).
- theme.js : thèmes cosmos/aurora/sunset ravivés + nouveau thème « neon » ; champs glowA/glowB ; PALETTE.textMuted/textFaint éclaircis.
- useTheme.js : expose fondAnime, effetsVerre, apparitionAnimee, modeEco (prefs, tous true par défaut ; modeEco coupe les animations).
- components/GlassCard.js (GlassCard + FadeIn) : dégradé SVG, reflet, bord/lueur colorés, press-scale ; `outerStyle` pour les grilles ; `enabled=false` = carte plate d'avant.
- components/AuroraBackground.js : 3 lueurs radiales animées ; `couleursFond(theme, meteoIcon, heure)` (orage, pluie, neige, brouillard, soleil, nuit).
- Shared.js : ModuleCard = GlassCard (couleur du module) ; KiraFAB = halo pulsé couleur d'humeur (KIRA_STATE_COLORS).
- HomeScreen : fond aurore, en-tête translucide arrondi, horloge lumineuse, recherche/suggestions/dicton/agenda en GlassCard, textes plus contrastés.
- Paramètres → Apparence : 3 nouveaux interrupteurs. JS pur, pas de rebuild.
- Non testé sur appareil au moment de la livraison : à valider visuellement (perf du fond animé sur le téléphone de David).
- Idées suivantes : appliquer GlassCard/Aurora aux écrans de modules (Cuisine, Santé, Domotique...), thème clair, animations d'ouverture d'écran.

## LOT 99 — Anti-écran-blanc Paramètres (04/12/2026)
- Symptôme : Paramètres → Notifs = écran blanc, redémarrage obligatoire (après lots 97/98).
- Cause probable : `NOTIFS_KIRA` (déplacé dans utils/notifications.js au lot 97) indéfini si ce fichier n'est pas à jour sur l'appareil → `.map` sur undefined. Non confirmé tant que David n'a pas vérifié.
- components/ErreurBoundary.js : affiche le message d'erreur + « Réessayer » au lieu d'un écran blanc ; réinitialisé au changement d'onglet.
- ParametresScreen : contenu de chaque onglet enveloppé ; garde-fous si notifications.js est ancien (message orange, pas de crash).
- À généraliser : envelopper aussi les autres écrans (App.js) avec ErreurBoundary.

## LOT 101 — Emblème Kira animé + plugin mémoire Gradle (04/12/2026)
- Demande : l'icône étoile paraît « trop simple » pour une app premium.
- assets/kira_embleme.png : recadrage 512×512 de assets/icon.png (le K cristal à anneau doré), filigrane exclu.
- components/KiraEmbleme.js : image + halo humeur + respiration + balayage de lumière + arc néon rotatif + étincelle orbitale + étoile qui scintille ; vitesse selon l'humeur (rush/flow/recovery) ; statique en mode éco et en aperçu ; détails coupés sous 34 px.
- KIRA_ICONS : nouvelle entrée `embleme` en tête (animation 'embleme') ; KiraIcon.js la dispatche vers KiraEmbleme.
- apiKeys.js : défaut = 'embleme' ; l'ancienne 'etoile' non choisie à la main migre vers l'emblème (drapeau prefs.kiraIconChoisieManuellement posé par setActiveKiraIcon).
- plugins/withGradleMemoire.js : org.gradle.jvmargs (-Xmx4096m, Metaspace 1536m) via withGradleProperties + écriture de android/local.properties (ANDROID_HOME, ANDROID_SDK_ROOT, %LOCALAPPDATA%\Android\Sdk). Enregistré dans app.json.
- Rappel build local : prebuild --clean → ./gradlew --stop → ./gradlew assembleRelease. Build 4m31 OK avec 4 Go.
- Lots 97-100 validés sur téléphone le 04/12 : notifications nettoyées (0 programmée), Santé synchronisée Health Connect, Kira visible dans Health Connect

## LOT 102 — Correctif cartes en verre + mises à jour en ligne (04/12/2026)
- Lots 101 validés : emblème Kira animé « beaucoup mieux, fluide ».
- Bug : dernière ligne de l'agenda plus sombre → GlassCard utilisait un Svg 100 % non redimensionné après le chargement asynchrone du contenu. Correctif : onLayout + dimensions explicites (dim.w/dim.h), gloss = 45 % de la hauteur.
- Objectif de David : moins de rebuilds (longs), petites mises à jour en ligne + gros build de temps en temps.
- Constat : app.json avait updates.url + runtimeVersion appVersion mais PAS de canal ; un build local (gradlew) n'envoie aucun en-tête de canal → aucune OTA possible. Ajout : updates.requestHeaders {"expo-channel-name":"preview"}, checkAutomatically ON_LOAD, version 1.1.0.
- utils/miseAJour.js (expo-updates) : infosMiseAJour, verifierEtTelecharger, redemarrerApplication, verifierAuDemarrage (silencieux, +4 s, ignoré en __DEV__) ; App.js l'appelle ; Paramètres → Sécurité : carte « Mises à jour » (canal, runtime, id, bouton).
- GUIDE_MISES_A_JOUR.md : 🟢 en ligne / 🔴 build requis ; routine (npx expo export → git → eas update --branch preview) ; mise en route du canal ; règle : monter `version` à chaque gros build natif.
- Convention à partir du lot 103 : chaque lot indique « 🟢 En ligne » ou « 🔴 Build requis ».
- À valider : canal « preview » existe côté EAS et pointe sur la branche preview (eas channel:view preview).


## LOT 103 — 🟢 En ligne — Fond aurore sur les modules
- Nouveau components/FondModule.js (AuroraBackground intensité 0.55, couleurs thème + heure, respecte fondAnime/effetsVerre).
- Inséré en 1er enfant de la vue racine de 25 écrans (hors Paramètres et Accueil).
- Premier lot livré uniquement par `eas update` (canal preview, runtime 1.1.0).

## LOT 104 — 🟢 Publication automatique des mises à jour en ligne (04/12/2026)
- Lots 102-103 validés : canal EAS `preview` existe (runtime 1.0.0 ancien) ; build 1.1.0 reçoit les mises à jour ; fond aurore des modules visible.
- Inspiré du projet Piano Kawai ES-520 (GitHub compile/publie, l'appli se met à jour seule). Claude a maintenant un accès en écriture au dépôt (add_repo push) et pousse les lots directement sur `main`.
- .github/workflows/mise-a-jour-en-ligne.yml : sur push `main` (hors *.md et android/) ou lancement manuel → npm install --legacy-peer-deps → `eas update --branch preview --environment preview`. Secret GitHub `EXPO_TOKEN` (jeton Expo de bdadoo) créé par David.
- Piège : `overrides` de package.json (`$@expo/browser-polyfill`) fait échouer npm sur GitHub → supprimé dans la copie temporaire du workflow (package.json du projet inchangé).
- Validé : exécution verte (1 min 55) ; mise à jour reçue sur le téléphone.
- GUIDE_PUBLICATION_AUTO.md ajouté. Avant tout `git push` local : `git pull` (le dépôt change aussi côté Claude).
- Reste 🔴 sur PC : build natif (module natif, permission, app.json, plugins). Option future : compilation APK sur GitHub + bandeau « Installer » dans l'appli (comme Piano Orchestra) — nécessite la même clé de signature.

## LOT 105 — 🟢 En ligne — Cartes « verre » sur les modules (04/12/2026)
- components/VerreView.js : remplace un <View> de carte sans changer la mise en page (mêmes styles/enfants) ; dégradé SVG teinté de la couleur d'origine de la carte (blanc → violet doux), reflet en haut, liseré haut lumineux, taille mesurée par onLayout (leçon du lot 102).
- utils/verreEtat.js : drapeau « effets verre » posé par FondModule (theme.effetsVerre) ; désactivé → View normale comme avant.
- Appliqué par script (parser Babel) aux cartes de 22 écrans : Cuisine, Courses, Santé, Agenda, Domotique, Guitare, Potager, Météo, Notes, Parking, Budget, etc. (≈60 cartes). Les lignes de liste (itemRow, depenseRow), la boîte de tablature et les zones en pointillés restent plates exprès (perf/lisibilité).
- Livré directement par Claude sur `main` → GitHub publie l'OTA. Non testé sur appareil : à valider visuellement.

## LOT 106 — 🟢 En ligne — Finitions design (04/12/2026)
- Paramètres : fond aurore (FondModule, avec prefs → fondAnime/effetsVerre) + 16 cartes en verre (providerCard, notifCard, importBox → VerreView).
- components/VerreView.js : nouvel export `VerreLeger` (sans SVG : fond légèrement lumineux + liseré brillant en haut) pour les lignes de liste ; appliqué à itemRow (Courses, ModulePersonnalise) et depenseRow (Budget).
- Non testé sur appareil. Reste : thème clair, groupes de pièces, HA sensors, Agenda OAuth 400, APK GitHub.

## LOT 107 — 🟢 En ligne — Widget « Maxi » premium (04/12/2026)
- Retour de David : le widget (lot 41) « n'est pas assez beau » (flat, ancien design).
- widget/KiraMaxiWidget.js réécrit : fond dégradé diagonal + bordure lumineuse à la couleur d'humeur de Kira ; pastille d'humeur en dégradé ; heure 44 px avec halo (textShadow) ; météo, santé (3 tuiles verre avec barres dégradées), agenda (pastille ronde + dégradé), humeur/objectif (tuiles teintées), dicton avec liseré, bouton « Parler à Kira » dégradé violet.
- Uniquement des propriétés officielles de react-native-android-widget 0.20.3 (backgroundGradient from/to/orientation, borderColor, flexGap, textShadow*, couleurs #RRGGBBAA). Mêmes données (getKiraWidgetSnapshot) et mêmes liens (kiraosclean://…).
- app.json inchangé (taille 5×5 toujours) → livré en OTA ; le widget se redessine à la prochaine mise à jour (≤ 30 min) ou en le redimensionnant / le retirant puis le remettant.
- Non testé sur appareil (rendu RemoteViews impossible à prévisualiser côté Claude).
- À venir si besoin : widget paramétrable (blocs, couleurs) depuis l'appli.

## LOT 108 — 🟢 En ligne — Widget : salutation à la place de l'horloge (04/12/2026)
- Constat (capture de David) : l'heure du widget retardait (18:34 vs 18:37). Cause : Android ne permet pas de redessiner un widget chaque minute (updatePeriodMillis ≥ 30 min) et react-native-android-widget n'a pas de TextClock.
- Choix de David : salutation en grand (« Bonjour/Bon après-midi/Bonsoir/Bonne nuit [prénom] »), date, et petit « actualisé à HH:MM ».
- utils/widgetUpdater.js : snapshot enrichi de `prenom` (profil.prenom || nom). widget/KiraMaxiWidget.js : salutation calculée depuis d.heure.
- Lot 107 validé visuellement par David (capture) : rendu OK.
- Piste si besoin d'une vraie heure : widget horloge natif (build) ou rafraîchissement périodique en arrière-plan (batterie).

## LOT 109 — 🟢 En ligne — Widget paramétrable (04/12/2026)
- Paramètres → Apparence → « 📱 Widget Kira OS — Maxi » : interrupteurs Santé / Rendez-vous / Humeur / Objectif / Dicton / Bouton micro (prefs.widgetSante, widgetAgenda, widgetHumeur, widgetObjectif, widgetDicton, widgetMicro ; tout actif par défaut), couleur du widget (🎭 auto = couleur d'humeur, ou une des 10 couleurs d'accent → prefs.widgetCouleur) et bouton « Redessiner le widget maintenant ».
- updatePref : toute clé commençant par « widget » déclenche refreshKiraWidget() → le widget se met à jour aussitôt.
- utils/widgetUpdater.js : snapshot enrichi de `reglages` (lu dans prefs) ; widget/KiraMaxiWidget.js masque les blocs désactivés et applique la couleur (bordure, pastille, halo, liseré du dicton).
- Non testé sur appareil. Idées : choix de la taille/densité (compact), thèmes du widget (fond), second widget plus petit (nécessite un build : nouveau widget dans app.json).

## LOT 110 — 🟢 En ligne — Domotique : appareils groupés par pièce (05/12/2026)
- utils/driverHomeAssistant.js : `recupererPiecesHA()` — une requête POST /api/template (modèle Jinja `area_name(entity_id)`) renvoie les zones Home Assistant ; `listerAppareils` ajoute `piece` à chaque appareil. appelApiHA accepte `texteBrut: true` (réponse non JSON). Échec → pas de pièce, affichage inchangé.
- screens/DomotiqueScreen.js : appareils regroupés par pièce (titre + nombre + « Tout allumer » / « Tout éteindre » par pièce), « Autres appareils » en dernier ; sans aucune pièce connue (Démo, Hue…), liste simple comme avant.
- Non testé avec un vrai Home Assistant (serveur non branché pendant le dev). Pour que les pièces apparaissent : attribuer les appareils à une Zone dans Home Assistant (Paramètres → Zones) ; les prises Tuya y sont rattachées à la zone de leur appareil.

## LOT 111 — 🟢 En ligne — Actualités façon Google Discover (05/12/2026)
- Demande de David (capture du fil Google) : actualités moins austères.
- screens/ActualitesScreen.js : 1er article en grande carte « À la une » (photo 260 px, voile sombre en dégradé, badge catégorie, titre 21 px) ; les suivants en cartes Discover (photo 170 px, titre 17 px gras, résumé 2 lignes). Pied : pastille-logo de la source (initiale colorée), source · « il y a 2 h », ♡ favori, ⤴ partager (Share natif). Toucher = ouvre l'article dans la WebView existante.
- Sans photo (ou photo en erreur) : visuel dégradé aux couleurs de la catégorie + emoji. Nouveau filtre « Favoris » (articles gardés, stockés en local : clé `actus_favoris`, 60 max, sans réseau).
- Aucun changement de newsCaller (les images `image` et dates `date` existaient déjà).
- Non testé sur appareil. Idées : carrousel horizontal « À la une », résumé vocal Kira, sources préférées.

## LOT 112 — 🟢 En ligne — Actualités : carrousel « À la une » + Kira lit / résume (05/12/2026)
- Lot 111 validé par David (« vraiment beaucoup mieux »).
- ActualitesScreen : les 5 premiers articles en carrousel horizontal pleine largeur (snap, points indicateurs), le reste en cartes Discover.
- Boîte « 🌟 Kira — Actualités » : bouton « 🎙 Écouter les titres » (lit les 6 premiers titres avec la voix de Kira, kiraVoix.parlerAvecVoixKira ; 2e appui = stop) et « ✨ Synthèse de Kira » (demanderAKira avec les 8 premiers titres → 4 phrases max, affichée et lue ; si IA non configurée/échec : message d'aide, repli sur la lecture des titres). Lecture coupée en quittant l'écran.
- Non testé sur appareil.

## LOT 113 — 🟢 En ligne — Voix de Kira : démarrage plus rapide, voix plus naturelle (05/12/2026)
- Retour de David (lot 112) : voix « vraiment synthétique » et lente à démarrer.
- Cause probable : `gemini-3.1-flash-tts-preview` est désormais « legacy » (Google recommande `gemini-3.8-flash-lite-tts` / `gemini-3.8-flash-tts`) et le 1er segment (jusqu'à 500 car.) dépassait souvent le délai de 8 s → repli sur la voix système (synthétique) après l'attente.
- utils/kiraVoix.js : modèles essayés dans l'ordre [gemini-3.8-flash-lite-tts, gemini-3.1-flash-tts-preview] (le modèle qui répond est mémorisé) ; les modèles 3.8 renvoient un WAV complet (en-tête RIFF détecté → on n'ajoute plus d'en-tête) ; 1er segment COURT (~90 caractères) puis le reste pré-généré en parallèle ; délai de bascule 8 → 10 s.
- Pistes si encore lent : essayer `gemini-3.8-flash-tts` (qualité max), ou mettre en cache les phrases fréquentes.

## LOT 114 — 🟢 En ligne — Synthèse des actualités plus détaillée (05/12/2026)
- Lot 113 validé (la voix fonctionne). David veut une synthèse plus longue et plus détaillée.
- ActualitesScreen : trois niveaux au choix (puces Courte / Détaillée / Approfondie ; défaut Détaillée, mémorisé : clé `actus_niveau_synthese`). Courte = 6 articles, 4 phrases ; Détaillée = 10 articles, 10-12 phrases groupées par thème ; Approfondie = 14 articles, 18-22 phrases avec conclusion. L'IA reçoit titre + source + résumé (280 car.) de chaque article, avec consigne « n'invente rien » et « aucun emoji (lu à voix haute) ».
- Limite : l'IA ne voit que les résumés fournis par NewsAPI/GNews, pas les articles entiers (piste : lire le contenu des pages, plus lourd).

## LOT 115 — 🟢 En ligne — Cuisine et Potager « façon Discover » (05/12/2026)
- components/VisuelCarte.js : bandeau à hauteur fixe (dégradé + halos + gros emoji, ou vraie photo, voile sombre en bas pour le texte). utils/emojiPlat.js : emoji du plat d'après le titre (🍝 pâtes, 🥗 salade, 🍲 soupe, 🍫 chocolat…) et couleur par type (entrée turquoise, plat orange, dessert rose).
- Cuisine : liste des recettes en grandes cartes (bandeau 150 px, badge type, ⭐ en pastille ronde, titre 18 px, pastilles temps/difficulté/ingrédients) ; fiche recette avec bandeau héros 190 px.
- Potager : cartes plantes en grand (photo de la dernière analyse, sinon bandeau vert + 🌿), badge « 💧 besoin en eau » à la couleur de l'urgence, nom en grand. Les photos analysées sont désormais CONSERVÉES (utils/photoLocale.js → dossier de l'appli `photos/`, local uniquement ; SDK 56 : File.copy est asynchrone, donc `await`). Les anciennes plantes (sans photo enregistrée) gardent le bandeau emoji ; la photo apparaît dès la prochaine analyse.
- Non testé sur appareil. Suite possible : Guitare, Santé, Notes, Courses en cartes riches ; CuisineFavoris.

## LOT 116 — 🟢 En ligne — Voix de Kira : plus de coupures pendant les longues lectures (05/12/2026)
- Retour de David : synthèse « Approfondie » = celle qu'il préfère pour sa routine matinale ; mais la voix s'arrête quelques secondes, plusieurs fois, vers la moitié.
- Cause : un seul segment pré-généré d'avance ; quand Gemini mettait plus longtemps à générer un segment (~500 car.) qu'il n'en fallait pour lire le précédent, la lecture attendait.
- utils/kiraVoix.js : segments plus courts (350 car. max), fenêtre de pré-génération de 2 segments d'avance (en parallèle), 1 nouvelle tentative après 1,5 s en cas d'échec avant de basculer sur la voix système, rotation de 5 fichiers audio temporaires (au lieu de 2) pour que la génération en avance n'écrase jamais un fichier en lecture.
- Risque connu : si l'API Gemini limite le débit (erreur 429), les requêtes parallèles peuvent échouer → un segment lu avec la voix du téléphone. À surveiller ; sinon AVANCE = 1.
- Piste routine matinale : générer la synthèse + l'audio à l'avance (au réveil) pour une lecture immédiate et sans coupure.

## LOT 117 — 🟢 En ligne — Cuisine : vraies photos des recettes (05/12/2026)
- Retour de David : des tomates en entrée ET en dessert, « ça fait bizarre, mieux avec les photos ».
- utils/photoPlat.js : pour chaque recette, cherche une photo dans Wikipédia FR (API MediaWiki `generator=search` + `pageimages`, gratuit, sans clé). Requêtes essayées dans l'ordre : `photo_mot` (si fourni), début du titre pour les plats « complets » (riz au lait, salade de chèvre…), ingrédient/plat vedette seul (ex. « ananas », « daube »), duo de mots, titre entier. Photos < 400 px, .svg et pages d'homonymie écartées. Seul un mot-clé du plat part sur internet ; l'adresse trouvée est mémorisée (`photos_plats_cache`, 300 entrées max, échec réseau jamais mémorisé).
- CuisineScreen : photos cherchées une à une en tâche de fond (la liste s'affiche tout de suite) ; fiche recette = photo + mention « Photo illustrative · Wikipédia ». VisuelCarte : si la photo ne se charge pas → retour au bandeau emoji.
- utils/emojiPlat.js : « carpaccio » ne donne plus 🍅 ; au dessert, aucune règle salée (tomate, viande, pâtes…) ; ajout 🍍 ananas, 🍋 agrumes.
- ⚠ NON TESTÉ SUR APPAREIL ET API NON JOIGNABLE DEPUIS LE SANDBOX : le format de réponse MediaWiki est celui documenté (`query.pages[]`, `thumbnail.source/width`). La pertinence des photos dépend de Wikipédia (un plat rare peut tomber sur une photo de l'ingrédient, ou sur l'emoji). Piste de qualité : clé Pexels gratuite.

## LOT 118 — 🟢 En ligne — Briefing du matin de Kira + bouton sur l'accueil (05/12/2026)
- Demande de David : briefing du matin avec météo, horoscope, actualités, proverbe/citation du jour et une touche d'humour ; bouton sur l'accueil.
- utils/briefingMatin.js : rassemble en parallèle météo (réelle seulement, jamais la démo), agenda local, horoscope du signe du profil, 5 actus, dicton du jour, sommeil. Avec une IA configurée : Kira rédige un texte parlé de 18-24 phrases (météo + conseil, agenda, horoscope, actus par thème, dicton commenté, UNE blague bienveillante, conclusion), uniquement à partir des données (« n'invente rien »), emojis/marques retirés avant lecture. Sans IA ou échec : texte de secours + blague (12 classiques, tournante selon le jour). Mémorisé pour la journée (`briefing_matin_cache`) ; « Refaire » régénère.
- screens/BriefingScreen.js (route `Briefing`) : bandeau héros (☀️/🌙), bouton « ▶ Écouter le briefing » (voix de Kira, kiraVoix.parlerAvecVoixKira ; coupée en quittant l'écran), « 🔄 Refaire », « Le mot de Kira » (texte), puis cartes Météo / Agenda / Horoscope / À la une / Pensée du jour (touchables → module correspondant).
- HomeScreen : grande carte dorée « Mon briefing du matin » (« du jour » après 12 h, « résumé du soir » après 18 h) au-dessus de la recherche. Le petit bouton 🎙️ de la barre d'état Kira est conservé (ancien résumé court).
- Non testé sur appareil. Piste : préparer texte + audio au réveil pour une lecture instantanée (l'audio Gemini est généré à la lecture ; ~quelques secondes de démarrage).

## LOT 119 — 🟢 En ligne — Bandeaux « façon Discover » en tête de 5 modules (05/12/2026)
- components/BandeauModule.js : grand bandeau (dégradé + halos + gros emoji, titre, info clé) basé sur VisuelCarte.
- Posé en tête de : Santé (pas · eau · sommeil), Notes (nombre de notes), Courses (à acheter / dans le panier), Horoscope (signe + date), Guitare & Chant (couleur et emoji selon l'onglet).
- Pas encore fait : Météo, Parking, Traduction, Réveil, Domotique, Humeur, Minuteur, Méditation, Objectifs, Budget, Agenda, CuisineFavoris.

## LOT 120 — 🟢 En ligne — Bandeaux Discover sur les autres modules (05/12/2026)
- BandeauModule (lot 119) ajouté en tête de : Agenda, Parking, Traduction, Réveil, Domotique, Humeur, Méditation, Objectifs, Budget (sous-titres fixes, couleurs franches).
- Pas de bandeau : Minuteur (pas de liste défilante), CuisineFavoris, Météo (a déjà son grand visuel), Potager/Actualités/Cuisine (déjà en cartes riches).
- Non testé sur appareil.

## LOT 121 — 🟢 En ligne — Briefing préparé à l'avance (texte + voix) + photos de recettes renforcées (06/12/2026)
- Demande de David : briefing préparé à l'avance ; les photos de recettes ne s'affichaient pas (lot 117).
- **Briefing** : utils/kiraVoix.js → `preparerAudioPersistant(texte)` génère TOUS les segments Gemini (2 à la fois) dans le dossier de l'appli `briefing_audio/seg_i.wav` (durable, local), `audioPrepareValide`, `parlerDepuisAudioPrepare` (lecture immédiate, sans coupure ; un segment raté = voix du téléphone). utils/briefingMatin.js : `preparerAudioDuBriefing`, `preparerBriefingAutomatiquement` (au lancement de l'appli, entre 5 h et 12 h, 8 s après l'ouverture de l'accueil ; pref `briefingAuto`, activée par défaut). BriefingScreen : « 🎧 Voix prête » / « Préparation de la voix 3/8 », bouton ▶ instantané si prête, interrupteur « Préparer le briefing chaque matin ».
- **Limite honnête** : la préparation se fait quand David OUVRE l'appli le matin (pas à 6 h 30 pile). Une vraie préparation en tâche de fond sans ouvrir l'appli demande un module natif (expo-background-task) → 🔴 build.
- **Photos** : cause inconnue (API Wikipédia non joignable depuis le sandbox). Renforcé : 2e source Wikimedia Commons (JPEG ≥ 600 px), cache v2 (`photos_plats_cache_v2`, un « rien trouvé » est retenté après 24 h au lieu d'être définitif), et ligne de diagnostic en bas de l'écran Cuisine : « 📷 Photos : X trouvée(s), Y introuvable(s), Z non chargée(s) · <erreur> ». À LIRE avec David pour savoir si c'est le réseau (erreur), la recherche (introuvables) ou le chargement d'image (non chargées).

## LOT 122 — 🟢 En ligne — Photos de recettes : correction du HTTP 403 (06/12/2026)
- Diagnostic du lot 121 sur l'appareil : « Photos : 0 trouvée(s), 0 introuvable(s) · Commons : HTTP 403 » → Wikimedia refuse les requêtes sans `User-Agent` identifiable (l'en-tête `Api-User-Agent` n'est pris en compte que pour les navigateurs).
- photoPlat.js : en-tête `User-Agent` (constante exportée `USER_AGENT`) sur les appels API ; VisuelCarte : le même `User-Agent` est envoyé pour télécharger l'image (`source.headers`), car upload.wikimedia.org applique la même règle. Le diagnostic liste maintenant les erreurs de chaque source.
- Si le 403 persiste : clé Pexels gratuite.

## LOT 123 — 🟢 En ligne — Photos de recettes : téléchargées puis affichées depuis le téléphone (06/12/2026)
- Retour de David après le lot 122 : « Photos : 3 trouvée(s), 0 introuvable(s), 2 non chargée(s) » → la recherche marche (User-Agent OK) mais l'affichage direct de l'image distante (upload.wikimedia.org via `<Image source={{uri}}>`) échoue.
- photoPlat.js : `telechargerPhoto` — fetch de l'image avec notre `User-Agent`, écrite dans `Paths.document/photos_plats/p_<hash>.jpg` ; le cache (`photos_plats_cache_v2`) garde `{ u: fichier local, src: url distante }` ; si le fichier local disparaît, retéléchargé depuis `src`. Un échec de téléchargement n'est jamais mémorisé (réessai à la prochaine ouverture) et apparaît dans la ligne de diagnostic (« téléchargement image HTTP 429 »…).
- Bénéfice : plus de re-téléchargement, photos disponibles hors ligne.

## LOT 124 — 🟢 En ligne — Recettes qui ne se répètent plus + photos pertinentes (06/12/2026)
- Retour de David : photos OK mais certaines hors sujet (capture d'écran FreeDOS pour « Dos de cabillaud », allée de parc pour « Pavé de saumon ») ; « Nouvelles recettes » ressort toujours les mêmes au bout de 2-3 fois.
- **Cause des répétitions** (cuisineCaller.js) : l'historique anti-répétition effaçait les titres DU JOUR à chaque régénération (`filter(h => h.date !== aujourd'hui)`), donc l'IA ne connaissait pas ce qu'elle venait de proposer ; et aucune variété forcée dans le prompt. **Corrections** : historique cumulatif des 60 derniers titres (45 envoyés à l'IA) ; « inspiration » aléatoire à chaque demande (cuisine du monde + ingrédient du plat + type d'entrée + type de dessert) ; si le menu reçu contient un titre déjà vu, une 2e demande l'interdit explicitement ; les recettes de secours (hors-ligne) écartent aussi les 12 dernières vues.
- **Photos** (photoPlat.js) : l'IA fournit maintenant `photo_mot` (ingrédient/plat principal) ; mots de coupe/cuisson ajoutés aux mots ignorés (dos, pavé, éclats, fondue, croûte, poché…) ; filtre de pertinence via la description courte Wikipédia (rejette logiciel, film, ville, rue, personne… ; favorise aliment/plante/poisson/plat ; s'abstient si ni description alimentaire ni titre pertinent → retour à l'emoji plutôt qu'une photo absurde) ; Commons n'est interrogé qu'avec le mot vedette ; cache passé en v3 (les anciennes photos erronées sont oubliées).
- À vérifier avec David : pertinence des photos sur de nouvelles recettes ; si encore des erreurs → clé Pexels (recherche par mot-clé culinaire fiable).

## LOT 125 — 🟢 En ligne (à confirmer) — Briefing : une seule voix + lecture écran éteint (06/12/2026)
- Retour de David : dans le briefing, « une partie une voix, puis une autre, puis ça revient à la première » ; « quand l'écran s'éteint on n'écoute plus rien ».
- **Deux voix — cause** : `genererAudioGeminiUneFois` essayait [modèle mémorisé, puis l'autre modèle] ; un refus ponctuel (limite de débit) faisait basculer un segment sur `gemini-3.1-flash-tts-preview` (timbre différent) et `modeleTtsMemorise` changeait à chaque bascule réussie → alternance. Avec 2 générations en parallèle dans la préparation, c'était fréquent. **Corrections** : modèle FIGÉ dès qu'un a répondu (repli seulement s'il a disparu : HTTP 404/400) ; 3 essais par segment (pauses 1,5 s puis 3,5 s) ; dans `preparerAudioPersistant` le segment 0 est généré SEUL (il fixe le modèle), puis 2 en parallèle, puis une 2e passe pour les ratés ; audio marqué `v: 2` → les audios déjà préparés (voix mélangées) sont refaits automatiquement.
- **Écran éteint — cause** : aucun `setAudioModeAsync({shouldPlayInBackground})`, et un lecteur recréé à chaque segment (Android arrête alors le service de lecture entre deux segments et interdit d'en redémarrer un depuis l'arrière-plan). **Corrections** (doc Expo SDK 56 « Audio ») : `setAudioModeAsync({ playsInSilentMode, shouldPlayInBackground: true, interruptionMode: 'doNotMix' })` au début de chaque lecture ; UN SEUL lecteur pour toute la lecture (segments enchaînés avec `replace`), `setActiveForLockScreen(true, {title:'Kira'})` (notification média + service au premier plan), garde-fou 3 min, ignore un « didJustFinish » périmé juste après `replace`.
- **Hypothèse à vérifier** : le plugin `expo-audio` est dans app.json SANS option → `enableBackgroundPlayback` vaut `true` par défaut (doc v56), donc l'APK installé devrait déjà contenir le service (permissions FOREGROUND_SERVICE_MEDIA_PLAYBACK déjà dans app.json). Si l'écran éteint coupe toujours le son : vérifier le manifeste de l'APK ; sinon 🔴 un rebuild avec `["expo-audio", {"enableBackgroundPlayback": true}]` explicite.
- Limites : la voix du téléphone (expo-speech, repli) ne bénéficie pas de ces réglages ; la génération « à la volée » en arrière-plan dépend du réseau.

## LOT 126 — 🟢 En ligne (à confirmer) — Voix personnalisée de Kira + briefing en UN fichier audio (07/12/2026)
- Retour de David sur le lot 125 : « toujours 2 voix » ; « en veille un lecteur apparaît mais la lecture se coupe et l'écran s'éteint ».
- **Deux voix — vraie cause** (sources Google, forum discuss.ai.google.dev + doc Speech generation) : les voix prédéfinies de Gemini 3.8 TTS ne gardent pas le même timbre d'une génération à l'autre, et dans une même requête le timbre peut changer toutes les ~500 unités de texte (~1900 caractères) ; confirmé même avec temperature 0, seed fixe et d'autres modèles. L'hypothèse « 2 modèles » du lot 125 n'était pas la bonne (ou pas la seule). **Parade recommandée par la doc** : « Voice design » → `POST /v1beta/voices` (`store: true`, `voice.model: gemini-3.8-flash-lite-tts`, `type: prompted`, description d'une voix féminine française chaleureuse) → `voice_…` réutilisé via `speechConfig.voiceConfig.voice`. Implémenté : `assurerVoixKira()` (création automatique une seule fois, identifiant stocké `kira_voix_designee`, nouvel essai après 24 h si échec, repli sur la voix prédéfinie), `getDiagVoixKira()`. Écran Briefing : ligne « 🎙️ Voix : personnalisée de Kira / standard · <erreur> — Recréer ».
- ⚠️ NON TESTÉ : la réponse exacte de `POST /voices` n'est pas documentée (champ `id` supposé ; le code cherche n'importe quelle chaîne `voice_…`), `language_code: 'fr-FR'` non confirmé (repli sans `language_code`), et une voix créée pour un modèle n'est peut-être utilisable qu'avec ce modèle (on l'utilise donc avec `gemini-3.8-flash-lite-tts` uniquement). L'erreur éventuelle s'affiche dans la ligne de voix.
- **Écran éteint** : hypothèse retenue — l'enchaînement des segments dépendait du JavaScript, suspendu écran éteint. Le briefing préparé est maintenant UN SEUL fichier WAV (`briefing_audio/briefing_complet.wav`, segments ≤ 900 caractères assemblés avec 350 ms de silence, repli « moitiés » si Gemini coupe un long texte), lu de bout en bout par le téléphone. Garde-fou passé de 3 à 25 min (sinon il aurait coupé le briefing !). `audioPrepareValide` exige `v: 3` + fichier présent → les anciens audios (v1/v2) sont refaits.
- Si ça coupe encore écran éteint : causes restantes possibles = service de lecture absent de l'APK (build 🔴 avec `["expo-audio", {"enableBackgroundPlayback": true}]` explicite), perte du focus audio au profit du mot-clé de réveil (Porcupine) ou d'une économie de batterie Android propre au téléphone.
- Tests Node faits : assemblage WAV (durées exactes, silences, blocs LIST, en-tête « flux » data=0).

## LOT 127 — 🟢 En ligne — Voix personnalisée : correction du HTTP 400 à la création (07/12/2026)
- Diagnostic affiché sur l'appareil (capture de David, écran Briefing) : « Voix : standard · HTTP 400 … Model 'gemini-3.8-flash-lite-tts' does not support Prompted Voice Design. Omit 'model' to use the default. » → la doc dit que les deux modèles supportent Voice design, l'API dit le contraire pour le « lite ».
- kiraVoix.js : plus de champ `model` à la création de la voix ; synthèse ensuite avec `gemini-3.8-flash-tts` (modèle de l'exemple officiel Voice design) ; délai max du 1er segment en direct 10 → 15 s (modèle complet plus lent) ; les échecs enregistrés par la version précédente sont ignorés (`v: 2`), donc la création est retentée automatiquement sans appuyer sur « Recréer ».
- Reste à vérifier : réponse réelle de `POST /voices` (champ id), `fr-FR` accepté ou non, et si le timbre reste constant.

## LOT 128 — 🟢 En ligne — Briefing du matin vraiment préparé à l'avance (07/12/2026)
- Retour de David : voix unique OK, lecture écran éteint OK, recettes et bandeaux OK ; mais le briefing « n'était pas prêt, j'ai dû attendre que la voix se prépare ».
- **Cause** : `preparerBriefingAutomatiquement` n'était lancée que 8 s après l'ouverture de l'accueil, une seule fois par processus (`autoDejaLance`). Si Kira était déjà en mémoire depuis la veille (simple retour au premier plan), rien ne se déclenchait ; et ouvrir le briefing dans les 8 premières secondes tombait avant le lancement.
- **Corrections** : lancement 3 s après l'ouverture ET à chaque retour au premier plan (`AppState` → `active`) entre 5 h et 12 h ; plus de verrou « une fois par processus » : une seule préparation à la fois (promesse partagée), arrêt immédiat si le briefing du jour a déjà son audio, répit de 10 min après une tentative pour éviter les boucles.
- Limite connue : la voix longue prend ~1–2 min à générer ; si David ouvre Kira et va tout de suite sur le briefing, il verra la progression. Une vraie préparation pendant son sommeil exigerait une tâche de fond native (🔴).

## LOT 129 — 🟢 En ligne — Bandeaux sur Minuteur, Météo et Cuisine favoris (07/12/2026)
- `BandeauModule` ajouté : Minuteur (couleur du mode en cours, pomodoros du jour + minutes de la semaine, hauteur 96 pour laisser la place à l'anneau), Météo (icône météo réelle, « 17° · Ville », condition ; présent sur les 3 onglets), Cuisine favoris (⭐ doré, nombre de recettes).
- Tous les modules principaux ont maintenant leur bandeau.

## LOT 130 — 🟢 En ligne — Minuteur : gros chiffres + vrai minuteur qui sonne (07/12/2026)
- Retour de David (capture) : le temps dans l'anneau était minuscule (`ProgressRing` : texte fixe 11 px) ; demande d'un vrai minuteur « on lui donne le temps et il sonne ».
- `components/Shared.js` : `ProgressRing` accepte une prop `fontSize` (défaut inchangé → autres écrans intacts).
- `screens/MinuteurScreen.js` refait : anneau 280 px, chiffres 60 px (44 px au-delà d'1 h) ; 4e mode « ⏲️ Minuteur » avec réglage heures/minutes/secondes (▲▼) + raccourcis 1/3/5/10/15/30 min/1 h, durée mémorisée (`minuteur_perso`).
- Décompte calculé sur l'HEURE DE FIN (plus de « −1 s par tic ») → juste même écran éteint ; l'état est gardé hors du composant → le minuteur continue quand on quitte l'écran (avant : le bouton retour l'annulait).
- Fin : app ouverte → sonnerie en boucle (`assets/sounds/alarme_minuteur.wav`, ~6 s, générée par script : 3 séries de 3 notes) + vibration + carte « Terminé ! / Arrêter la sonnerie » (coupure auto après 90 s) ; app fermée/verrouillée → notification programmée au départ (son de notification par défaut). Terminé pendant qu'on était ailleurs : carte « Terminé » silencieuse à l'ouverture.
- Limite : une sonnerie longue en arrière-plan avec app fermée nécessiterait un son de canal de notification personnalisé (🔴, natif) ; la notification utilise le son standard.
