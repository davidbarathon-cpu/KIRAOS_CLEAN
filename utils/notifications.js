// ═══════════════════════════════════════════
//  NOTIFICATIONS.JS — Gestion centralisée des
//  notifications natives Android (expo-notifications)
//
//  Ce module gère :
//  - La demande de permission à l'utilisateur
//  - La programmation de notifications ponctuelles (rappels)
//  - La programmation de notifications répétées (alarmes quotidiennes)
//  - L'annulation de notifications programmées
// ═══════════════════════════════════════════

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { getData, setData } from './storage';

// ── Comportement d'affichage quand une notif arrive app ouverte ──
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Demande la permission d'envoyer des notifications.
 * À appeler une fois au démarrage de l'app (dans App.js)
 * et/ou quand l'utilisateur active une notification dans les Paramètres.
 * Retourne true si la permission est accordée.
 */
export async function demanderPermissionNotifications() {
  const { status: statutActuel } = await Notifications.getPermissionsAsync();
  let statutFinal = statutActuel;

  if (statutActuel !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    statutFinal = status;
  }

  // Sur Android, il faut aussi créer un "canal" de notification (obligatoire depuis Android 8+)
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('kira-defaut', {
      name: 'Kira — Rappels et alertes',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#6C63FF',
    });
  }

  return statutFinal === 'granted';
}

export async function verifierPermissionNotifications() {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

/**
 * Programme une notification ponctuelle dans X secondes.
 * Utile pour les rappels relatifs (ex: "rappelle-moi dans 15 minutes pour le parking").
 */
export async function programmerNotificationDansSecondes(titre, corps, secondes, donnees = {}) {
  return Notifications.scheduleNotificationAsync({
    content: { title: titre, body: corps, data: donnees, sound: true },
    trigger: { seconds: Math.max(secondes, 1), channelId: 'kira-defaut' },
  });
}

/**
 * Programme une notification quotidienne répétée à une heure précise.
 * Utilisé pour : réveils, résumé matinal, rappels guitare, check-in du soir...
 * heure et minute sont des nombres (ex: 7, 30 pour 07h30)
 *
 * CORRECTIF LOT 39 : le SDK actuel d'expo-notifications exige désormais un
 * champ "type" explicite sur le trigger (breaking change officiel, voir
 * PR expo/expo#31598) — l'ancien format { hour, minute, repeats: true }
 * sans ce champ est désormais ambigu et provoque un déclenchement
 * silencieusement défaillant sur Android (notification jamais sonnée).
 */
export async function programmerNotificationQuotidienne(titre, corps, heure, minute, donnees = {}) {
  return Notifications.scheduleNotificationAsync({
    content: { title: titre, body: corps, data: donnees, sound: true },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: heure,
      minute: minute,
      channelId: 'kira-defaut',
    },
  });
}

/**
 * Programme une notification répétée certains jours de la semaine seulement.
 * jours = tableau de 7 booléens [Lundi, Mardi, ..., Dimanche] comme utilisé
 * dans le module Réveil. expo-notifications ne supporte pas nativement les
 * "jours sélectionnés" en une seule règle — on programme donc une notif
 * répétée par jour actif, avec un identifiant qui les regroupe.
 *
 * CORRECTIF LOT 39 : même correction que programmerNotificationQuotidienne
 * — champ "type" explicite désormais requis par le SDK (PR expo/expo#31598),
 * sinon le déclenchement à l'heure prévue échoue silencieusement sur Android.
 */
export async function programmerAlarmeJoursSemaine(titre, corps, heure, minute, joursActifs, donnees = {}) {
  // weekday: 1 = Dimanche, 2 = Lundi, ... 7 = Samedi (convention expo-notifications/iOS)
  // joursActifs est [Lundi, Mardi, Mercredi, Jeudi, Vendredi, Samedi, Dimanche]
  const mappingWeekday = [2, 3, 4, 5, 6, 7, 1]; // index 0 (Lundi) → weekday 2, etc.
  const idsCreees = [];

  for (let i = 0; i < joursActifs.length; i++) {
    if (!joursActifs[i]) continue;
    const id = await Notifications.scheduleNotificationAsync({
      content: { title: titre, body: corps, data: donnees, sound: true },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: mappingWeekday[i],
        hour: heure,
        minute: minute,
        channelId: 'kira-defaut',
      },
    });
    idsCreees.push(id);
  }
  return idsCreees;
}

/**
 * Annule une ou plusieurs notifications programmées par leur identifiant.
 */
export async function annulerNotifications(ids) {
  const liste = Array.isArray(ids) ? ids : [ids];
  await Promise.all(liste.map(id => Notifications.cancelScheduledNotificationAsync(id)));
}

/**
 * Annule absolument toutes les notifications programmées par l'app.
 * Utile pour le bouton "Réinitialiser l'application" des Paramètres.
 */
export async function annulerToutesLesNotifications() {
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Liste les notifications actuellement programmées (utile pour debug
 * ou pour afficher un récapitulatif dans les Paramètres).
 */
export async function listerNotificationsProgrammees() {
  return Notifications.getAllScheduledNotificationsAsync();
}

// ═══════════════════════════════════════════
//  GESTION DES IDS PERSISTÉS PAR FONCTIONNALITÉ
//  (pour pouvoir annuler/remplacer une notif
//  précédente quand l'utilisateur change un réglage)
// ═══════════════════════════════════════════

const CLE_STOCKAGE = 'notif_ids';

// LOT 97 — file d'attente : exécute les reprogrammations l'une après l'autre.
let fileAttente = Promise.resolve();
function enFile(tache) {
  const resultat = fileAttente.then(tache, tache);
  fileAttente = resultat.catch(() => {});
  return resultat;
}

/** Annule toute notification programmée dont data.cle correspond. */
async function annulerOrphelinesParCle(cle) {
  try {
    const toutes = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of toutes) {
      if (n?.content?.data?.cle === cle) {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
    }
  } catch (e) {
    // silencieux : le filet de sécurité ne doit jamais bloquer l'app
  }
}

async function getIdsStockes() {
  return (await getData(CLE_STOCKAGE)) || {};
}

async function setIdStocke(cle, valeur) {
  const tout = await getIdsStockes();
  await setData(CLE_STOCKAGE, { ...tout, [cle]: valeur });
}

/**
 * Reprogramme une notification quotidienne en remplaçant l'éventuelle
 * précédente (identifiée par "cle", ex: "resume_matinal", "alarme_3").
 */
export async function reprogrammerQuotidienne(cle, titre, corps, heure, minute, donnees = {}) {
  // LOT 97 — les appels sont mis en file (un seul à la fois) pour éviter
  // que deux reprogrammations simultanées laissent une notification en trop.
  return enFile(async () => {
    const ids = await getIdsStockes();
    if (ids[cle]) {
      await annulerNotifications(ids[cle]);
    }
    await annulerOrphelinesParCle(cle);
    const nouvelId = await programmerNotificationQuotidienne(titre, corps, heure, minute, { ...donnees, cle });
    await setIdStocke(cle, nouvelId);
    return nouvelId;
  });
}

/**
 * Reprogramme une alarme avec jours de la semaine en remplaçant
 * l'éventuel groupe de notifications précédent.
 */
export async function reprogrammerAlarmeJoursSemaine(cle, titre, corps, heure, minute, joursActifs, donnees = {}) {
  return enFile(async () => {
    const ids = await getIdsStockes();
    if (ids[cle]) {
      await annulerNotifications(ids[cle]);
    }
    await annulerOrphelinesParCle(cle);
    const nouveauxIds = await programmerAlarmeJoursSemaine(titre, corps, heure, minute, joursActifs, { ...donnees, cle });
    await setIdStocke(cle, nouveauxIds);
    return nouveauxIds;
  });
}

/**
 * Annule la ou les notifications associées à une clé donnée.
 */
export async function annulerParCle(cle) {
  const ids = await getIdsStockes();
  if (ids[cle]) {
    await annulerNotifications(ids[cle]);
    const tout = await getIdsStockes();
    delete tout[cle];
    await setData(CLE_STOCKAGE, tout);
  }
  // LOT 97 — filet de sécurité : annule AUSSI toute notification programmée
  // portant cette clé, même si son identifiant n'a pas été mémorisé
  // (notifications « orphelines » créées par l'ancien champ Heure).
  await annulerOrphelinesParCle(cle);
}

// ═══════════════════════════════════════════
//  LOT 97 — NOTIFICATIONS KIRA (config partagée) + NETTOYAGE
// ═══════════════════════════════════════════

export const NOTIFS_KIRA = [
  { key: 'nResume', label: 'Résumé matinal de Kira', titre: '🌟 Bonjour !', corps: 'Ton résumé du jour est prêt — découvre ton planning, la météo et tes objectifs.', heureDefaut: '07:00' },
  { key: 'nGuitare', label: 'Rappel guitare & chant', titre: "🎸 C'est l'heure de jouer !", corps: "Ta session guitare & chant t'attend. Quelques minutes suffisent pour progresser.", heureDefaut: '17:00' },
  { key: 'nEau', label: 'Rappel hydratation', titre: '💧 Pense à boire !', corps: 'Un petit rappel de Kira pour rester bien hydraté(e).', heureDefaut: '15:00' },
  { key: 'nMed', label: 'Rappel méditation', titre: '🧘 Moment pour toi', corps: 'Quelques minutes de méditation pour relâcher la pression.', heureDefaut: '20:00' },
  { key: 'nCoach', label: 'Check-in bien-être (soir)', titre: "🌙 Comment s'est passée ta journée ?", corps: 'Kira est là pour faire le point avec toi avant la nuit.', heureDefaut: '21:30' },
];

/** Accepte « 7:5 », « 07:05 », « 7h05 », « 21.30 » → renvoie « 07:05 », ou null si invalide. */
export function normaliserHeure(texte) {
  const m = String(texte || '').trim().match(/^(\d{1,2})\s*[:hH.]\s*(\d{1,2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const mn = Number(m[2]);
  if (h > 23 || mn > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
}

/**
 * Supprime TOUTES les notifications Kira « rappels » (y compris les
 * orphelines de l'ancienne version, reconnues par leur titre) puis
 * reprogramme exactement celles qui sont activées dans les réglages,
 * une seule fois chacune. Appelée à chaque démarrage : sans danger.
 * Les alarmes du module Réveil ne sont pas touchées.
 * Retourne le nombre de notifications programmées après nettoyage.
 */
export async function resynchroniserNotificationsKira(prefs = {}) {
  return enFile(async () => {
    const cles = NOTIFS_KIRA.map(n => n.key);
    const titres = NOTIFS_KIRA.map(n => n.titre);
    const toutes = await Notifications.getAllScheduledNotificationsAsync();
    for (const n of toutes) {
      const c = n?.content?.data?.cle;
      if (cles.includes(c) || titres.includes(n?.content?.title)) {
        await Notifications.cancelScheduledNotificationAsync(n.identifier);
      }
    }
    const ids = await getIdsStockes();
    cles.forEach(c => delete ids[c]);
    await setData(CLE_STOCKAGE, ids);

    const { status } = await Notifications.getPermissionsAsync();
    if (status === 'granted') {
      for (const cfg of NOTIFS_KIRA) {
        if (prefs[cfg.key] !== true) continue; // désactivée = rien ne sera programmé
        const heure = normaliserHeure(prefs[`${cfg.key}_heure`]) || cfg.heureDefaut;
        const [h, m] = heure.split(':').map(Number);
        const id = await programmerNotificationQuotidienne(cfg.titre, cfg.corps, h, m, { cle: cfg.key });
        ids[cfg.key] = id;
      }
      await setData(CLE_STOCKAGE, ids);
    }
    const apres = await Notifications.getAllScheduledNotificationsAsync();
    return apres.length;
  });
}
