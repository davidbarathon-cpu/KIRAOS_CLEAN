// ═══════════════════════════════════════════
//  FONDMODULE.JS — LOT 103 — Fond aurore des écrans de modules
//  Version douce du fond de l'accueil, posée derrière chaque
//  module (Cuisine, Santé, Courses…). Couleurs du thème + heure.
//  Désactivé automatiquement en mode économie d'énergie.
//  LOT 105 — transmet aussi le réglage « effets verre » aux cartes (VerreView).
// ═══════════════════════════════════════════

import { AuroraBackground, couleursFond } from './AuroraBackground';
import { setVerreActif } from '../utils/verreEtat';

export function FondModule({ theme }) {
  if (!theme) return null;
  setVerreActif(theme.effetsVerre);
  return (
    <AuroraBackground
      colors={couleursFond(theme, '', new Date().getHours())}
      animated={theme.fondAnime}
      intensity={theme.effetsVerre === false ? 0.2 : 0.55}
    />
  );
}
