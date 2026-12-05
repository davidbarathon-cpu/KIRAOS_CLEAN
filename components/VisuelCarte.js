// ═══════════════════════════════════════════
//  VISUELCARTE.JS — LOT 115 — Visuels « façon Discover » sans photo
//  Grand bandeau coloré (dégradé + halos) avec un gros emoji : utilisé
//  quand une carte n'a pas de vraie photo (recettes, plantes sans photo…).
//  Hauteur fixe → le dégradé SVG s'affiche toujours correctement.
// ═══════════════════════════════════════════

import { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { USER_AGENT } from '../utils/photoPlat';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';

let n = 0;

/**
 * @param {string}  couleur  couleur dominante (#RRGGBB)
 * @param {string}  emoji    gros emoji central (ignoré si `photo`)
 * @param {string}  photo    URI d'une vraie photo (facultatif)
 * @param {number}  hauteur  hauteur du bandeau
 * children : badges / titre posés par-dessus (en bas du bandeau par défaut)
 */
export function VisuelCarte({ couleur = '#6C63FF', emoji = '✨', photo = null, hauteur = 150, onPhotoErreur, children }) {
  const id = `vc${++n}`;
  // LOT 117 — si la photo ne se charge pas (réseau, lien mort), on garde le bandeau emoji
  const [photoKO, setPhotoKO] = useState(false);
  const avecPhoto = !!photo && !photoKO;
  return (
    <View style={{ height: hauteur, overflow: 'hidden', backgroundColor: couleur + '33' }}>
      {avecPhoto ? (
        <Image source={{ uri: photo, headers: { 'User-Agent': USER_AGENT } }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => { setPhotoKO(true); onPhotoErreur?.(photo); }} />
      ) : (
        <Svg width="100%" height={hauteur} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={couleur} stopOpacity="0.9" />
              <Stop offset="1" stopColor="#0a0a24" stopOpacity="1" />
            </LinearGradient>
            <RadialGradient id={`${id}b`} cx="0.5" cy="0.5" r="0.5">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.35" />
              <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}a)`} />
          {/* halos décoratifs */}
          <Circle cx="82%" cy="30%" r={hauteur * 0.62} fill={`url(#${id}b)`} />
          <Circle cx="10%" cy="95%" r={hauteur * 0.45} fill={`url(#${id}b)`} opacity={0.5} />
        </Svg>
      )}
      {!avecPhoto && (
        <Text style={[styles.emoji, { fontSize: hauteur * 0.46, top: hauteur * 0.1 }]}>{emoji}</Text>
      )}
      {/* voile sombre en bas pour la lisibilité du texte posé dessus */}
      <Svg width="100%" height={hauteur * 0.6} style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} pointerEvents="none">
        <Defs>
          <LinearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#05050f" stopOpacity="0" />
            <Stop offset="1" stopColor="#05050f" stopOpacity="0.8" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id}c)`} />
      </Svg>
      <View style={styles.contenu}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  emoji: { position: 'absolute', right: 18, textShadowColor: 'rgba(0,0,0,0.45)', textShadowRadius: 14, textShadowOffset: { width: 0, height: 4 } },
  contenu: { ...StyleSheet.absoluteFillObject, justifyContent: 'flex-end', padding: 14 },
});
