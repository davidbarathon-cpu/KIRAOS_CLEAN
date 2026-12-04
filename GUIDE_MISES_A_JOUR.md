# Mises à jour en ligne de Kira (OTA) — guide pratique

## Le principe en une phrase
Un **gros build** installe le « moteur » de Kira sur le téléphone (rare). Ensuite, de **petites mises à jour en ligne** remplacent le code JavaScript, les textes et les images en 1 minute, sans réinstaller.

## 🟢 Peut partir en ligne (pas de build)
- Tout le code des écrans, des composants, des `utils/` (nouvelles fonctions, corrections, design, nouveaux modules sans paquet natif)
- Textes, dictons, couleurs, thèmes, animations (Animated, SVG)
- Images utilisées dans le code (`require('../assets/...')`)

## 🔴 Demande un nouveau build (la liste est courte)
- Ajouter un paquet qui contient du code natif (`npx expo install ...` d'un module comme caméra, Bluetooth, capteurs, widget…)
- Modifier `app.json` côté natif : permissions, plugins, icône de l'app, écran de démarrage, nom, `usesCleartextTraffic`…
- Modifier un fichier du dossier `plugins/`
- Changer de version d'Expo / React Native
**Je te dirai pour chaque lot : « 🟢 En ligne » ou « 🔴 Build requis ».**

## Routine d'une mise à jour en ligne (depuis `C:\Users\Dadoo\KiraOS_Clean`)
1. Copie les fichiers du lot.
2. **Pré-vérification** (30 s, détecte les erreurs avant d'envoyer) :
   ```
   npx expo export --platform android
   ```
   Si ça se termine sans erreur rouge → OK. (Tu peux ensuite supprimer le dossier `dist` créé.)
3. Sauvegarde :
   ```
   git add .
   git commit -m "Lot NN"
   git push
   ```
4. Envoi en ligne :
   ```
   eas update --branch preview --message "Lot NN"
   ```
5. Sur le téléphone : ouvre Kira. Elle vérifie toute seule ~4 s après l'ouverture et propose « Redémarrer ». Ou : Paramètres → Sécurité → « 🔄 Rechercher une mise à jour ».

## Première mise en route (une seule fois, après le gros build du lot 102)
```
eas whoami
eas channel:view preview
```
- Si `eas channel:view preview` répond que le canal n'existe pas :
  ```
  eas channel:create preview
  eas update --branch preview --message "Premiere mise a jour"
  eas channel:edit preview --branch preview
  ```
- Test : fais une petite modification visible (ex. un texte), `eas update --branch preview`, puis « Rechercher une mise à jour » dans Kira.
- Dans Paramètres → Sécurité → Mises à jour, la ligne **Canal** doit afficher `preview`. Si elle affiche « aucun », le build n'a pas pris le réglage de `app.json` : refais le `prebuild --clean` puis le build.

## Règles de sécurité
- **Version compatible** : `app.json` → `"version": "1.1.0"`. Une mise à jour en ligne n'est reçue que par un build de la même version. Quand tu fais un gros build avec du nouveau natif, passe à `1.2.0`, `1.3.0`… : les anciennes installations ne recevront pas un code qu'elles ne savent pas exécuter.
- Si une mise à jour pose problème : corrige le fichier (ou `git revert`) puis refais `eas update`. La prochaine ouverture de Kira récupère la correction.
- Ce qui part en ligne, c'est **le code de l'application**, pas tes données : tes notes, ta santé, ton agenda, tes clés API restent chiffrés sur le téléphone. Ne mets donc jamais une clé secrète directement dans le code.
- Le build local (`gradlew`) embarque le code du moment ; une mise à jour en ligne plus récente le remplace automatiquement.

## Rappel du gros build (toujours dans cet ordre)
```
npx expo prebuild --clean
cd android
./gradlew --stop
./gradlew assembleRelease
```
APK : `android\app\build\outputs\apk\release\app-release.apk`
