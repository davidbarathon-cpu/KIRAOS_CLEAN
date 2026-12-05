// ═══════════════════════════════════════════
//  BANDEAUMODULE.JS — LOT 119 — Grand bandeau « façon Discover » posé en
//  tête d'un module : dégradé + halos + gros emoji, titre et sous-titre
//  (l'info clé du moment). Même famille visuelle que Cuisine et Actualités.
// ═══════════════════════════════════════════

import { StyleSheet, Text, View } from 'react-native';
import { VisuelCarte } from './VisuelCarte';

/**
 * @param {string} couleur  couleur du module (#RRGGBB)
 * @param {string} emoji    gros emoji du module
 * @param {string} titre    titre du bandeau
 * @param {string} sous     phrase d'info (ex. « 6 200 pas · 1,5 L d'eau »)
 */
export function BandeauModule({ couleur, emoji, titre, sous, hauteur = 118 }) {
  return (
    <View style={[styles.cadre, { borderColor: couleur + '88' }]}>
      <VisuelCarte couleur={couleur} emoji={emoji} hauteur={hauteur}>
        <Text style={styles.titre} numberOfLines={1}>{titre}</Text>
        {sous ? <Text style={styles.sous} numberOfLines={2}>{sous}</Text> : null}
      </VisuelCarte>
    </View>
  );
}

const styles = StyleSheet.create({
  cadre: { borderRadius: 22, overflow: 'hidden', borderWidth: 1, marginBottom: 14 },
  titre: { color: '#fff', fontSize: 22, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 8 },
  sous: { color: '#ffffffe6', fontSize: 12, marginTop: 2, maxWidth: '78%', textShadowColor: '#000', textShadowRadius: 4 },
});
