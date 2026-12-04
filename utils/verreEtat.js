// LOT 105 — mémorise le réglage « effets verre » (Paramètres → Apparence)
// pour que les cartes des modules (VerreView) n'aient pas à relire les réglages.
let actif = true;
export function setVerreActif(v) { actif = v !== false; }
export function getVerreActif() { return actif; }
