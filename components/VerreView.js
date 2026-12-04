// ═══════════════════════════════════════════
//  VERREVIEW.JS — LOT 105 — Cartes « verre » des écrans de modules
//  Remplace un <View> de carte sans rien changer à sa mise en page :
//  même style, mêmes enfants, mais avec un dégradé teinté, un reflet
//  en haut et un liseré lumineux. La couleur vient du fond d'origine
//  de la carte (ex. vert pour Courses, rose pour Santé).
//  Désactivé par Paramètres → Apparence → effets verre (carte d'avant).
// ═══════════════════════════════════════════

import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { getVerreActif } from '../utils/verreEtat';

let compteur = 0;

// Lit rgba(r,g,b,a) ou #rrggbb[aa] → { hex, a }
function lireCouleur(c) {
  if (typeof c !== 'string') return null;
  let m = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?\s*\)/);
  if (m) {
    const [r, g, b] = [m[1], m[2], m[3]].map(Number);
    return { r, g, b, a: m[4] === undefined ? 1 : parseFloat(m[4]) };
  }
  m = c.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (m) {
    const n = parseInt(m[1], 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: m[2] ? parseInt(m[2], 16) / 255 : 1 };
  }
  return null;
}
const hex = ({ r, g, b }) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');

export function VerreView({ style, children, ...reste }) {
  const id = useRef(`verre${++compteur}`).current;
  const [dim, setDim] = useState(null);
  const plat = StyleSheet.flatten(style) || {};
  const actif = getVerreActif();
  const col = lireCouleur(plat.backgroundColor);

  // Pas de couleur lisible (ou effets coupés) : View normale, comme avant.
  if (!actif || !col) {
    return <View style={style} {...reste}>{children}</View>;
  }

  const blanc = col.r > 230 && col.g > 230 && col.b > 230;
  const teinte = blanc ? '#8B87FF' : hex(col);
  const force = blanc ? 1 : 1.6; // les cartes colorées ressortent un peu plus
  const rayon = plat.borderRadius ?? 14;
  const surLayout = e => {
    const { width, height } = e.nativeEvent.layout;
    setDim(d => (d && Math.abs(d.w - width) < 0.5 && Math.abs(d.h - height) < 0.5 ? d : { w: width, h: height }));
    if (reste.onLayout) reste.onLayout(e);
  };
  const op = v => Math.min(0.42, v * force).toFixed(3);

  return (
    <View
      {...reste}
      onLayout={surLayout}
      style={[
        style,
        { backgroundColor: 'rgba(14,14,34,0.55)', overflow: 'hidden' },
        plat.borderWidth ? { borderTopColor: 'rgba(255,255,255,0.26)' } : null,
      ]}
    >
      {dim && (
        <Svg style={StyleSheet.absoluteFill} width={dim.w} height={dim.h} pointerEvents="none">
          <Defs>
            <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={teinte} stopOpacity={op(0.22)} />
              <Stop offset="0.6" stopColor={teinte} stopOpacity={op(0.06)} />
              <Stop offset="1" stopColor={teinte} stopOpacity={op(0.14)} />
            </LinearGradient>
            <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.12" />
              <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={dim.w} height={dim.h} rx={rayon} fill={`url(#${id}a)`} />
          <Rect x="0" y="0" width={dim.w} height={dim.h * 0.4} rx={rayon} fill={`url(#${id}b)`} />
        </Svg>
      )}
      {children}
    </View>
  );
}

// LOT 106 — version légère pour les lignes de liste (beaucoup d'éléments) :
// pas de SVG, juste un fond un peu plus lumineux et un liseré brillant en haut.
export function VerreLeger({ style, children, ...reste }) {
  const actif = getVerreActif();
  return (
    <View
      {...reste}
      style={actif ? [style, { backgroundColor: 'rgba(139,135,255,0.09)', borderTopColor: 'rgba(255,255,255,0.22)', borderTopWidth: 1 }] : style}
    >
      {children}
    </View>
  );
}
