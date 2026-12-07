// ═══════════════════════════════════════════
//  SHARED.JS — Composants UI réutilisables
//  MISE À JOUR : ModuleCard utilise maintenant
//  une largeur en % pour fonctionner avec
//  flexWrap dans la grille de modules.
// ═══════════════════════════════════════════

import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { getActiveKiraIcon } from '../utils/apiKeys';
import { getData } from '../utils/storage';
import { KIRA_STATE_COLORS, PALETTE } from '../utils/theme';
import { GlassCard } from './GlassCard'; // LOT 98
import KiraIcon from './KiraIcon';
import PremiumIcon from './PremiumIcon';

// ── Petit libellé de section (style "SLabel" du prototype web) ──
export function SectionLabel({ children, style }) {
  return <Text style={[styles.sectionLabel, style]}>{children}</Text>;
}

// ── Badge / Chip coloré ──
export function Chip({ label, color = PALETTE.purple }) {
  return (
    <View style={[styles.chip, { backgroundColor: color + '22', borderColor: color + '44' }]}>
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

// ── Barre de progression horizontale ──
export function ProgressBar({ value, max, color = PALETTE.purple, height = 5 }) {
  const pct = Math.min((value / Math.max(max, 1)) * 100, 100);
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: pct,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [pct]);

  return (
    <View style={[styles.barTrack, { height, borderRadius: height }]}>
      <Animated.View
        style={{
          height: '100%',
          borderRadius: height,
          backgroundColor: color,
          width: widthAnim.interpolate({
            inputRange: [0, 100],
            outputRange: ['0%', '100%'],
          }),
        }}
      />
    </View>
  );
}

// ── Anneau de progression circulaire (SVG) ──
export function ProgressRing({ value, max, color = PALETTE.purple, size = 56, label = '', fontSize }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(value / Math.max(max, 1), 1);
  const dashOffset = circ * (1 - pct);

  return (
    <Svg width={size} height={size}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke="rgba(255,255,255,0.08)"
        strokeWidth={5}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        stroke={color}
        strokeWidth={5}
        fill="none"
        strokeDasharray={`${circ} ${circ}`}
        strokeDashoffset={dashOffset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${size / 2}, ${size / 2}`}
      />
      <SvgText
        x={size / 2}
        y={size / 2 + (fontSize ? fontSize * 0.35 : 4)}
        fontSize={fontSize || (size > 50 ? 11 : 9)}
        fontWeight="700"
        fill="#fff"
        textAnchor="middle"
      >
        {label}
      </SvgText>
    </Svg>
  );
}

// ── Toggle / interrupteur ──
export function Toggle({ value, onChange, color = PALETTE.purple }) {
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={() => onChange(!value)}
      style={[
        styles.toggleTrack,
        { backgroundColor: value ? color : 'rgba(255,255,255,0.1)' },
      ]}
    >
      <View
        style={[
          styles.toggleThumb,
          { alignSelf: value ? 'flex-end' : 'flex-start' },
        ]}
      />
    </TouchableOpacity>
  );
}

// ── Carte de module (sur l'écran d'accueil) ──
// IMPORTANT : largeur fixée en % (et non flex:1) pour fonctionner
// correctement à l'intérieur d'un conteneur flexWrap.
export function ModuleCard({ icon, label, desc, color, onPress, onLongPress, epingle, theme }) {
  // LOT 98 — carte « verre » avec lueur à la couleur du module (désactivable
  // dans Paramètres → Apparence : retour à la carte plate d'avant).
  return (
    <GlassCard
      color={color}
      base={theme?.surface || '#0e0e22'}
      enabled={theme?.effetsVerre !== false}
      onPress={onPress}
      onLongPress={onLongPress}
      outerStyle={styles.moduleCard}
      contentStyle={{ minHeight: 92 }}
    >
      {epingle && <Text style={styles.moduleEpingleBadge}>⭐</Text>}
      <View style={styles.moduleIconSlot}>
        <PremiumIcon size={42} color={color} emoji={icon} emojiSize={19} />
      </View>
      <Text style={styles.moduleLabel}>{label}</Text>
      {desc ? <Text style={styles.moduleDesc}>{desc}</Text> : null}
    </GlassCard>
  );
}

// ── Bouton flottant Kira ──
// Utilise maintenant KiraIcon, qui charge l'icône choisie par l'utilisateur
// dans les Paramètres (étoile, spirale, orbe électrique...) au lieu d'une
// étoile fixe codée en dur.
export function KiraFAB({ onPress, color = PALETTE.purple, kiraState }) {
  const [iconId, setIconId] = useState('embleme');
  const [modeEco, setModeEco] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    getActiveKiraIcon().then(setIconId);
    getData('prefs').then(p => setModeEco(!!p?.modeEco));
  }, []);

  // LOT 98 — halo qui « respire » à la couleur de l'humeur de Kira
  // (Rush / Flow / Récupération). Coupé en mode éco.
  useEffect(() => {
    if (modeEco) return undefined;
    const boucle = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    );
    boucle.start();
    return () => boucle.stop();
  }, [modeEco]);

  const couleurHumeur = KIRA_STATE_COLORS[kiraState] || color;

  return (
    <View style={styles.fabWrap} pointerEvents="box-none">
      {!modeEco && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -10,
            left: -10,
            width: 82,
            height: 82,
            borderRadius: 41,
            backgroundColor: couleurHumeur,
            opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.10, 0.34] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.15] }) }],
          }}
        />
      )}
      <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={styles.fabTouch}>
        <KiraIcon size={62} color={color} iconId={iconId} emojiSize={28} kiraState={kiraState} modeEco={modeEco} />
      </TouchableOpacity>
    </View>
  );
}

// ── Petite icône Kira pour les headers et avatars (taille réduite, pas de FAB) ──
// À utiliser dans les écrans de modules, le chat, etc. pour une présence
// cohérente de Kira partout dans l'app (demande explicite : "la retrouver
// sur toutes les pages").
export function KiraHeaderIcon({ size = 30, color = PALETTE.purple, onPress, kiraState }) {
  const [iconId, setIconId] = useState('embleme');
  const [modeEco, setModeEco] = useState(false);

  useEffect(() => {
    getActiveKiraIcon().then(setIconId);
    getData('prefs').then(p => setModeEco(!!p?.modeEco));
  }, []);

  const contenu = <KiraIcon size={size} color={color} iconId={iconId} kiraState={kiraState} modeEco={modeEco} />;

  if (!onPress) return contenu;

  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress}>
      {contenu}
    </TouchableOpacity>
  );
}

// ── Bouton retour simple ──
export function BackButton({ onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.backBtn} activeOpacity={0.8}>
      <Text style={{ color: '#aaa', fontSize: 15 }}>←</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9a9bb8',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    marginBottom: 10,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 99,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  barTrack: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    width: '100%',
  },
  toggleTrack: {
    width: 42,
    height: 23,
    borderRadius: 99,
    padding: 3,
    justifyContent: 'center',
  },
  toggleThumb: {
    width: 17,
    height: 17,
    borderRadius: 99,
    backgroundColor: '#fff',
  },
  moduleCard: {
    width: '47%', // 2 colonnes avec un petit espace (gap:10 du parent)
  },
  moduleEpingleBadge: {
    position: 'absolute',
    top: 8,
    right: 10,
    fontSize: 12,
  },
  moduleIconSlot: {
    marginBottom: 10,
    alignSelf: 'flex-start',
  },
  moduleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#e8e8f8',
  },
  moduleDesc: {
    fontSize: 10,
    color: '#9a9bb8',
    marginTop: 2,
  },
  fabWrap: {
    position: 'absolute',
    bottom: 28,
    right: 20,
  },
  fab: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabTouch: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
