// ═══════════════════════════════════════════
//  THEME.JS — Couleurs, thèmes, constantes visuelles
// ═══════════════════════════════════════════

// LOT 98 — thèmes ravivés : fonds bleu nuit/prune profonds (fini le brun terne),
// surfaces plus claires, bordures colorées, et deux « lueurs » (glowA/glowB)
// utilisées par le fond animé et les cartes en verre.
export const THEMES = {
  cosmos: {
    bg: '#060820',
    surface: '#10133a',
    border: 'rgba(129,140,248,0.28)',
    accent: '#7C73FF',
    glowA: '#6C63FF',
    glowB: '#22D3EE',
    name: 'Cosmos',
  },
  aurora: {
    bg: '#03100f',
    surface: '#08262a',
    border: 'rgba(67,217,173,0.28)',
    accent: '#43D9AD',
    glowA: '#43D9AD',
    glowB: '#4FC3F7',
    name: 'Aurora',
  },
  sunset: {
    bg: '#12061c',
    surface: '#25103a',
    border: 'rgba(255,140,50,0.30)',
    accent: '#FF9A3C',
    glowA: '#FF8C32',
    glowB: '#F472B6',
    name: 'Sunset',
  },
  neon: {
    bg: '#04010f',
    surface: '#12062e',
    border: 'rgba(34,211,238,0.35)',
    accent: '#22D3EE',
    glowA: '#22D3EE',
    glowB: '#F472B6',
    name: 'Néon',
  },
};

// Couleurs daltonien-friendly (contrastes élevés, évite rouge/vert proches)
export const PALETTE = {
  blue: '#4FC3F7',
  purple: '#6C63FF',
  pink: '#FF6584',
  orange: '#FFB347',
  teal: '#43D9AD',
  yellow: '#FBBF24',
  violet: '#A78BFA',
  magenta: '#F472B6',
  green: '#34D399',
  cyan: '#22D3EE',
  gray: '#64748B',
  white: '#e8e8f8',
  textMuted: '#9a9bb8',
  textFaint: '#7a7b98',
};

export const KIRA_STATE_COLORS = {
  rush: '#FF6584',
  flow: '#6C63FF',
  recovery: '#43D9AD',
};

export const KIRA_STATE_LABELS = {
  rush: '⚡ Rush',
  flow: '🌊 Flow',
  recovery: '🌙 Récupération',
};

export function getTheme(themeName = 'cosmos') {
  return THEMES[themeName] || THEMES.cosmos;
}
