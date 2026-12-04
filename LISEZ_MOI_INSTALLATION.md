# LOT 98 — Design « vivant » : verre, lueurs, fond animé, humeur de Kira

100 % JavaScript : aucun nouveau paquet, aucun rebuild natif.

## 1. Copier les fichiers (dans C:\Users\Dadoo\KiraOS_Clean, en remplaçant)
| Fichier du ZIP | Destination |
|---|---|
| `components/GlassCard.js` | NOUVEAU → `KiraOS_Clean\components\` |
| `components/AuroraBackground.js` | NOUVEAU → `KiraOS_Clean\components\` |
| `components/Shared.js` | `KiraOS_Clean\components\Shared.js` |
| `screens/HomeScreen.js` | `KiraOS_Clean\screens\HomeScreen.js` |
| `screens/ParametresScreen.js` | `KiraOS_Clean\screens\ParametresScreen.js` |
| `utils/theme.js` | `KiraOS_Clean\utils\theme.js` |
| `utils/useTheme.js` | `KiraOS_Clean\utils\useTheme.js` |
| `ENTREE_LIVRE_DE_BORD.md` | à copier à la fin de `KIRA_CONTEXT.md` |

✅ Le `ParametresScreen.js` de ce lot **contient aussi le correctif notifications du lot 97** : tu peux l'installer que le lot 97 soit passé ou non (il faut seulement avoir aussi copié `utils/notifications.js` et `App.js` du lot 97).

## 2. Sauvegarder
```
git add .
git commit -m "Lot 98 : design vivant"
git push
```

## 3. Voir le résultat
- Sans build : `npx expo start` puis ouvre l'app (Expo Go / build de développement).
- Sur le téléphone : `eas update --branch preview --message "Lot 98"` puis ferme/rouvre Kira 2 fois (si ton APK installé est récent).

## 4. Réglages
Paramètres → **Apparence** :
- nouveau thème **Néon** (cyan/magenta, très contrasté) ;
- 3 nouveaux interrupteurs : **Fond aurore animé**, **Effet verre & lueurs colorées**, **Apparition animée des cartes** ;
- le **mode éco** coupe automatiquement les animations.

## Ce qui change
1. **Thèmes ravivés** : fonds bleu nuit / prune profonds au lieu du brun terne, surfaces plus claires, bordures colorées. Textes secondaires plus lisibles (contraste).
2. **Cartes en verre** : dégradé, reflet brillant en haut, bord coloré, lueur à la couleur du module, léger effet d'enfoncement au toucher.
3. **Fond aurore animé** sur l'accueil : couleurs selon le thème, la météo (pluie, neige, orage, brouillard, soleil) et l'heure (nuit).
4. **Icône Kira** : halo qui « respire » à la couleur de son humeur (Rush / Flow / Récupération).
5. **Accueil** : heure lumineuse, en-tête arrondi, apparition progressive du dicton et de l'agenda.
