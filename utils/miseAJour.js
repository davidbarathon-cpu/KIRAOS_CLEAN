// ═══════════════════════════════════════════
//  MISEAJOUR.JS — LOT 102 — Mises à jour en ligne (OTA) de Kira
//  Permet d'envoyer de petites mises à jour (le code JavaScript, les
//  textes, les images utilisées par l'app) SANS refaire de build :
//  tu lances « eas update » sur ton PC, Kira les télécharge toute seule.
//  Un nouveau build n'est nécessaire que pour les changements natifs
//  (voir GUIDE_MISES_A_JOUR.md).
// ═══════════════════════════════════════════

import * as Updates from 'expo-updates';
import { Alert } from 'react-native';

/** Informations utiles pour comprendre quelle version tourne sur le téléphone. */
export function infosMiseAJour() {
  return {
    actif: !!Updates.isEnabled,
    canal: Updates.channel || '(aucun — build sans canal)',
    runtime: Updates.runtimeVersion || '?',
    idMiseAJour: Updates.updateId || null,
    versionIntegree: !!Updates.isEmbeddedLaunch, // true = aucune mise à jour en ligne appliquée
  };
}

/** Cherche une mise à jour et la télécharge. Ne redémarre pas l'app. */
export async function verifierEtTelecharger() {
  try {
    if (!Updates.isEnabled) return { etat: 'desactive' };
    const r = await Updates.checkForUpdateAsync();
    if (!r.isAvailable) return { etat: 'a-jour' };
    await Updates.fetchUpdateAsync();
    return { etat: 'telechargee' };
  } catch (e) {
    return { etat: 'erreur', message: e?.message || String(e) };
  }
}

export async function redemarrerApplication() {
  await Updates.reloadAsync();
}

/** À l'ouverture de l'app : vérifie en silence, propose de redémarrer si une mise à jour est prête. */
export async function verifierAuDemarrage() {
  if (__DEV__) return;
  const r = await verifierEtTelecharger();
  if (r.etat === 'telechargee') {
    Alert.alert(
      '✨ Mise à jour prête',
      'Une nouvelle version de Kira vient d\'être téléchargée. Redémarrer maintenant pour en profiter ?',
      [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Redémarrer', onPress: () => { redemarrerApplication().catch(() => {}); } },
      ]
    );
  }
}
