// ═══════════════════════════════════════════
//  AURORABACKGROUND.JS — LOT 98 — Fond animé « aurore »
//  Trois grandes lueurs floues qui dérivent lentement derrière
//  l'écran d'accueil. Les couleurs suivent le thème, la météo
//  et l'heure (nuit, pluie, soleil, neige, orage, brouillard).
// ═══════════════════════════════════════════

import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

const TAILLE = 440;

/** Choisit 3 couleurs selon le thème, l'icône météo (emoji) et l'heure. */
export function couleursFond(theme, meteoIcon = '', heure = 12) {
  const a = theme?.glowA || theme?.accent || '#6C63FF';
  const b = theme?.glowB || '#22D3EE';
  const icone = String(meteoIcon || '');
  if (/⛈|🌩/.test(icone)) return ['#7C3AED', '#4FC3F7', b];      // orage : violet électrique
  if (/🌧|🌦|☔/.test(icone)) return ['#2563EB', '#22D3EE', a];    // pluie : bleus
  if (/❄|🌨|☃/.test(icone)) return ['#BAE6FD', '#818CF8', a];     // neige/gel : bleu glacé
  if (/🌫/.test(icone)) return ['#94A3B8', '#A78BFA', a];         // brouillard : gris-violet
  if (/☀|🌞|🌤/.test(icone) && heure >= 7 && heure < 19) return ['#FBBF24', '#FF8C32', b]; // soleil
  if (heure >= 21 || heure < 6) return ['#6C63FF', '#A78BFA', '#22D3EE']; // nuit : lune
  return [a, b, '#F472B6'];
}

function Lueur({ couleur, taille = TAILLE, style, animee, duree, amplitude }) {
  const t = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animee) return undefined;
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(t, { toValue: 1, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: duree, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    boucle.start();
    return () => boucle.stop();
  }, [animee, duree]);

  const idGrad = `lueur${couleur.replace('#', '')}${taille}`;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', width: taille, height: taille },
        style,
        {
          transform: [
            { translateX: t.interpolate({ inputRange: [0, 1], outputRange: [-amplitude, amplitude] }) },
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [amplitude * 0.6, -amplitude * 0.6] }) },
            { scale: t.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1.12] }) },
          ],
        },
      ]}
    >
      <Svg width={taille} height={taille}>
        <Defs>
          <RadialGradient id={idGrad} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={couleur} stopOpacity="0.55" />
            <Stop offset="0.55" stopColor={couleur} stopOpacity="0.18" />
            <Stop offset="1" stopColor={couleur} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx={taille / 2} cy={taille / 2} r={taille / 2} fill={`url(#${idGrad})`} />
      </Svg>
    </Animated.View>
  );
}

export function AuroraBackground({ colors = ['#6C63FF', '#22D3EE', '#F472B6'], animated = true, intensity = 1 }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity: Math.min(intensity, 1) }]}>
      <Lueur couleur={colors[0]} animee={animated} duree={11000} amplitude={40} style={{ top: -150, left: -140 }} />
      <Lueur couleur={colors[1]} animee={animated} duree={14000} amplitude={50} style={{ top: 280, right: -220 }} />
      <Lueur couleur={colors[2]} animee={animated} duree={17000} amplitude={36} style={{ bottom: -120, left: -120 }} />
    </View>
  );
}
