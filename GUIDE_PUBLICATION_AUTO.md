# Publication automatique des mises à jour de Kira

Depuis le lot 104, GitHub publie tout seul la mise à jour en ligne à chaque
envoi (push) sur la branche `main`. Plus besoin de `eas update` sur ton PC.

## Réglage unique (5 minutes)

### 1. Créer le jeton Expo
1. Va sur https://expo.dev et connecte-toi (compte `bdadoo`).
2. Clique sur ton nom en haut à droite → **Account settings** (ou Settings).
3. Menu de gauche → **Access tokens** → **Create token**.
4. Nom : `github-kira`. Valide, puis **copie le jeton** (il ne s'affiche qu'une fois).

### 2. Le coller dans GitHub
1. Va sur https://github.com/davidbarathon-cpu/KIRAOS_CLEAN
2. **Settings** → **Secrets and variables** → **Actions** → **New repository secret**
3. Name : `EXPO_TOKEN` (exactement, en majuscules)
4. Secret : colle le jeton → **Add secret**

Ne mets JAMAIS ce jeton dans un fichier du projet ni dans une conversation.

### 3. Tester
Onglet **Actions** du dépôt → « Mise à jour en ligne Kira » → **Run workflow**.
Une coche verte = mise à jour publiée. Ouvre ensuite Kira (ferme-la avant).

## Au quotidien
- Je pousse le lot sur GitHub, GitHub publie (≈ 3 à 5 min).
- Toi : ferme complètement Kira, rouvre-la, accepte « Mise à jour prête ».
- Avant de toucher à ton dossier local : `git pull` (je modifie le dépôt aussi).

## Cas particuliers
- Les lots 🔴 (module natif, permission, app.json, plugins) demandent toujours un build.
- Les fichiers `.md` et le dossier `android/` ne déclenchent pas de publication.
