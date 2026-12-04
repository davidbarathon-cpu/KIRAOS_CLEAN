// ═══════════════════════════════════════════
//  KIRAEMBLEME.JS — LOT 101 — L'emblème Kira vivant
//  Le vrai « K » cristal à anneau doré (le même que l'icône de l'app),
//  rendu vivant :
//   • halo qui respire à la couleur de l'humeur de Kira ;
//   • le cristal « respire » (léger zoom) ;
//   • un éclat de lumière balaie la surface toutes les quelques secondes ;
//   • un arc néon tourne autour de l'anneau ;
//   • une étincelle dorée orbite, l'étoile du logo scintille.
//  Rush = plus rapide, Récupération = plus lent.
//  Mode éco / aperçu (sélecteur) : image fixe, aucune animation.
// ═══════════════════════════════════════════

import { useEffect, useId, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

const IMAGE = require('../assets/kira_embleme.png');
const VITESSE = { rush: 0.6, flow: 1, recovery: 1.5 };

export default function KiraEmbleme({ size = 44, color = '#6C63FF', kiraState, modeEco = false, apercu = false }) {
  const anime = !modeEco && !apercu;
  const detaille = anime && size >= 34; // balayage/orbite/étoile : seulement si assez grand
  const f = VITESSE[kiraState] || 1;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  const respire = useRef(new Animated.Value(0)).current;
  const balayage = useRef(new Animated.Value(0)).current;
  const arc = useRef(new Animated.Value(0)).current;
  const orbite = useRef(new Animated.Value(0)).current;
  const scintille = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!anime) return undefined;
    const boucles = [];
    boucles.push(Animated.loop(Animated.sequence([
      Animated.timing(respire, { toValue: 1, duration: 2200 * f, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(respire, { toValue: 0, duration: 2200 * f, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ])));
    boucles.push(Animated.loop(
      Animated.timing(arc, { toValue: 1, duration: 6500 * f, easing: Easing.linear, useNativeDriver: true })
    ));
    if (detaille) {
      boucles.push(Animated.loop(Animated.sequence([
        Animated.delay(3800 * f),
        Animated.timing(balayage, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(balayage, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])));
      boucles.push(Animated.loop(
        Animated.timing(orbite, { toValue: 1, duration: 4200 * f, easing: Easing.linear, useNativeDriver: true })
      ));
      boucles.push(Animated.loop(Animated.sequence([
        Animated.delay(1500 * f),
        Animated.timing(scintille, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(scintille, { toValue: 0, duration: 650, useNativeDriver: true }),
      ])));
    }
    boucles.forEach(b => b.start());
    return () => boucles.forEach(b => b.stop());
  }, [anime, detaille, f]);

  const disque = size * 0.92;
  const marge = (size - disque) / 2;
  const r = size / 2;
  const circ = 2 * Math.PI * (r - size * 0.015);

  const degArc = arc.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const degOrbite = orbite.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Halo à la couleur de l'humeur */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute', width: size, height: size, borderRadius: size / 2,
          backgroundColor: color,
          opacity: anime ? respire.interpolate({ inputRange: [0, 1], outputRange: [0.22, 0.5] }) : 0.3,
          transform: [{ scale: anime ? respire.interpolate({ inputRange: [0, 1], outputRange: [1.08, 1.3] }) : 1.15 }],
          shadowColor: color, shadowOpacity: 0.95, shadowRadius: size * 0.35, shadowOffset: { width: 0, height: 0 },
          elevation: 10,
        }}
      />

      {/* Disque : l'image du K, le balayage de lumière */}
      <View style={{ position: 'absolute', top: marge, left: marge, width: disque, height: disque, borderRadius: disque / 2, overflow: 'hidden', backgroundColor: '#05050a' }}>
        <Animated.Image
          source={IMAGE}
          resizeMode="cover"
          style={{
            width: disque, height: disque,
            transform: [{ scale: anime ? respire.interpolate({ inputRange: [0, 1], outputRange: [1, 1.045] }) : 1 }],
          }}
        />
        {detaille && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute', top: -disque * 0.2, left: 0,
              width: disque * 0.38, height: disque * 1.4,
              transform: [
                { translateX: balayage.interpolate({ inputRange: [0, 1], outputRange: [-disque * 0.5, disque * 1.1] }) },
                { rotate: '20deg' },
              ],
            }}
          >
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id={`bal${uid}`} x1="0" y1="0" x2="1" y2="0">
                  <Stop offset="0" stopColor="#fff" stopOpacity="0" />
                  <Stop offset="0.5" stopColor="#fff" stopOpacity="0.38" />
                  <Stop offset="1" stopColor="#fff" stopOpacity="0" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill={`url(#bal${uid})`} />
            </Svg>
          </Animated.View>
        )}
      </View>

      {/* Arc néon qui tourne autour de l'anneau */}
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, anime && { transform: [{ rotate: degArc }] }]}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id={`arc${uid}`} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#22D3EE" stopOpacity="1" />
              <Stop offset="1" stopColor={color} stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Circle
            cx={r} cy={r} r={r - size * 0.015}
            fill="none" stroke={`url(#arc${uid})`} strokeWidth={Math.max(1.5, size * 0.035)} strokeLinecap="round"
            strokeDasharray={`${circ * 0.22} ${circ * 0.78}`}
          />
        </Svg>
      </Animated.View>

      {/* Étincelle dorée en orbite */}
      {detaille && (
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transform: [{ rotate: degOrbite }] }]}>
          <View style={{
            position: 'absolute', top: -size * 0.03, left: '50%', marginLeft: -size * 0.03,
            width: size * 0.06, height: size * 0.06, borderRadius: size * 0.06, backgroundColor: '#FFD76A',
            shadowColor: '#FFD76A', shadowOpacity: 1, shadowRadius: size * 0.07, shadowOffset: { width: 0, height: 0 }, elevation: 5,
          }} />
        </Animated.View>
      )}

      {/* Étoile du logo qui scintille */}
      {detaille && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute', top: size * 0.07, right: size * 0.09,
            width: size * 0.2, height: size * 0.2,
            opacity: scintille,
            transform: [{ scale: scintille.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.25] }) }],
          }}
        >
          <Svg width="100%" height="100%" viewBox="0 0 24 24">
            <Path d="M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z" fill="#FFE9A0" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}
