// ═══════════════════════════════════════════
//  GLASSCARD.JS — LOT 98 — Cartes « verre » avec lueur colorée
//  + FadeIn (apparition douce). 100 % JavaScript (react-native-svg
//  et Animated, déjà dans l'app) : aucun build natif nécessaire.
//
//  Si `enabled` est false (réglage Paramètres → Apparence ou mode
//  éco), la carte redevient une simple carte plate comme avant.
// ═══════════════════════════════════════════

import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

let compteurId = 0;

export function GlassCard({
  children,
  color = '#6C63FF',
  base = '#0e0e22',
  radius = 16,
  glow = true,
  enabled = true,
  onPress,
  onLongPress,
  style,
  outerStyle, // largeur/marges de l'élément cliquable (ex. cartes d'une grille)
  contentStyle,
}) {
  const id = useRef(`glass${++compteurId}`).current;
  const echelle = useRef(new Animated.Value(1)).current;
  // LOT 102 — taille réelle de la carte, mesurée : quand le contenu grandit après
  // l'affichage (ex. l'agenda qui se charge), le dégradé SVG suit au lieu de
  // laisser le bas de la carte « plus foncé » (bug de la dernière ligne).
  const [dim, setDim] = useState(null);
  const surLayout = e => {
    const { width, height } = e.nativeEvent.layout;
    setDim(d => (d && Math.abs(d.w - width) < 0.5 && Math.abs(d.h - height) < 0.5 ? d : { w: width, h: height }));
  };

  const appuyer = () =>
    Animated.spring(echelle, { toValue: 0.97, useNativeDriver: true, speed: 40, bounciness: 0 }).start();
  const relacher = () =>
    Animated.spring(echelle, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 8 }).start();

  const interieur = enabled ? (
    <View onLayout={surLayout} style={{ borderRadius: radius, overflow: 'hidden', borderWidth: 1, borderColor: color + '66' }}>
      {dim && (
        <Svg style={StyleSheet.absoluteFill} width={dim.w} height={dim.h}>
          <Defs>
            <LinearGradient id={`${id}a`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={color} stopOpacity="0.30" />
              <Stop offset="0.55" stopColor={color} stopOpacity="0.08" />
              <Stop offset="1" stopColor={color} stopOpacity="0.20" />
            </LinearGradient>
            <LinearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#ffffff" stopOpacity="0.16" />
              <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width={dim.w} height={dim.h} fill={`url(#${id}a)`} />
          <Rect x="0" y="0" width={dim.w} height={dim.h * 0.45} fill={`url(#${id}b)`} />
        </Svg>
      )}
      <View style={[{ padding: 14 }, contentStyle]}>{children}</View>
    </View>
  ) : (
    <View style={[{ borderRadius: radius, borderWidth: 1, borderColor: color + '30', backgroundColor: base, padding: 14 }, contentStyle]}>
      {children}
    </View>
  );

  const enveloppe = (
    <View
      style={[
        { borderRadius: radius, backgroundColor: base },
        enabled && glow && {
          shadowColor: color,
          shadowOpacity: 0.55,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 4 },
          elevation: 8,
        },
        style,
      ]}
    >
      {interieur}
    </View>
  );

  if (!onPress && !onLongPress) return enveloppe;

  return (
    <Pressable style={outerStyle} onPress={onPress} onLongPress={onLongPress} onPressIn={appuyer} onPressOut={relacher}>
      <Animated.View style={{ transform: [{ scale: echelle }] }}>{enveloppe}</Animated.View>
    </Pressable>
  );
}

/** Fait apparaître son contenu en fondu + léger glissement, avec un délai. */
export function FadeIn({ children, delay = 0, style, enabled = true }) {
  const anim = useRef(new Animated.Value(enabled ? 0 : 1)).current;

  useEffect(() => {
    if (!enabled) return;
    Animated.timing(anim, {
      toValue: 1,
      duration: 520,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View
      style={[
        style,
        { opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] },
      ]}
    >
      {children}
    </Animated.View>
  );
}
