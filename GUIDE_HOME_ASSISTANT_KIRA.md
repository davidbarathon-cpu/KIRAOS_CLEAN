# Connecter Kira à Home Assistant (une seule fois, ~10 minutes)

Kira a déjà le « pont » Home Assistant dans son code (lot 80). Il suffit de lui donner
l'adresse de ton serveur et une clé d'accès. Tout reste chez toi (réseau local), rien ne passe par internet.

## Étape 1 — Créer la clé d'accès (jeton) dans Home Assistant
1. Sur ton PC, ouvre Home Assistant : `http://homeassistant.local:8123`
   (ou l'adresse IP de ton Beelink, ex. `http://192.168.1.45:8123`).
2. Clique sur ton nom, tout en bas à gauche de la barre latérale (ton profil).
3. Onglet **Sécurité**, descends tout en bas jusqu'à **Jetons d'accès longue durée**.
4. Bouton **Créer un jeton**, nom : `Kira`, puis OK.
5. **Copie immédiatement** le long texte affiché : il ne sera plus jamais montré.
   Envoie-le toi (mail, note) pour le coller sur ton téléphone.

## Étape 2 — Trouver l'adresse de ton serveur
- Sur ton PC, dans Home Assistant : **Paramètres → Système → Réseau** : regarde « Adresse IP locale ».
- Ton adresse locale est donc : `http://192.168.X.X:8123` (garde le `http://` et le `:8123`).
- Conseil : dans ta box internet, réserve cette IP au Beelink (« bail DHCP statique ») pour qu'elle ne change pas.

## Étape 3 — Renseigner Kira (sur le téléphone, connecté au Wi-Fi maison)
1. Kira → **Paramètres** → onglet **API** → descends jusqu'à la carte **🏠 Home Assistant (Domotique)**.
2. **URL locale** : colle `http://192.168.X.X:8123`.
3. **URL distante** : laisse vide pour l'instant (sert plus tard hors de la maison).
4. **Jeton** : colle le jeton de l'étape 1. Enregistre.
5. Va dans le module **Domotique**, active le driver **Home Assistant** : tes 3 prises Tuya doivent apparaître.

## Si ça ne marche pas
- Le téléphone doit être sur le même Wi-Fi que le Beelink (pas en 4G).
- Teste l'adresse dans le navigateur du téléphone : la page de connexion Home Assistant doit s'afficher.
- Message « erreur 401 » : jeton mal copié (espace en trop) → recrée-en un.
- « Network request failed » alors que le navigateur marche : l'APK doit avoir été construit AVEC ce lot (réglage `usesCleartextTraffic` dans app.json, qui autorise les adresses `http://` du réseau local). Un simple `eas update` ne suffit pas : il faut un nouveau build.

## Plus tard (accès hors de la maison)
Il faudra une URL sécurisée (Nabu Casa ou Tailscale). On le fera ensemble quand tu seras prêt.
