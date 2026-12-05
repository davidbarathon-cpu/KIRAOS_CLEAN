// ═══════════════════════════════════════════
//  PHOTOPLAT.JS — LOT 117 — Vraies photos pour les recettes
//
//  Pour chaque recette, cherche une photo illustrative dans Wikipédia
//  (gratuit, sans clé, sans compte). Seul un MOT-CLÉ du plat (ex.
//  « ananas », « daube ») part sur internet : jamais de donnée
//  personnelle. L'adresse de la photo trouvée est mémorisée sur le
//  téléphone : une recette déjà vue ne refait aucune recherche.
//
//  Si rien n'est trouvé, ou si le réseau est coupé, l'appli garde le
//  bandeau coloré avec emoji (rien ne casse).
// ═══════════════════════════════════════════

import { getData, setData } from './storage';

const CLE_CACHE = 'photos_plats_cache';
const MAX_ENTREES_CACHE = 300;
const DELAI_MAX_MS = 7000;

// Mots qui décrivent la façon de préparer ou de servir, pas « le plat » :
// on les retire pour chercher l'ingrédient ou le plat vedette.
const MOTS_VIDES = new Set([
  'de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'au', 'aux', 'a', 'à', 'en', 'et', 'ou', 'avec', 'sur', 'sans', 'un', 'une',
  'maison', 'léger', 'légère', 'légers', 'légères', 'frais', 'fraîche', 'fraîches', 'cru', 'crue', 'crus', 'crues',
  'doux', 'douce', 'douces', 'crémeux', 'crémeuse', 'express', 'rapide', 'facile', 'simple', 'minute', 'gourmand', 'gourmande',
  'croustillant', 'croustillante', 'fondant', 'fondante', 'rôti', 'rôtie', 'rôtis', 'poêlé', 'poêlée', 'grillé', 'grillée',
  'carpaccio', 'salade', 'velouté', 'soupe', 'poêlée', 'sauté', 'sautée', 'zeste', 'filet', 'trio', 'duo', 'façon', 'style',
]);

// Cas où le mot « générique » EST le plat (on ne le retire pas).
const PLATS_COMPLETS = /^(salade|soupe|velouté|tarte|gratin|curry|chili|omelette|houmous|brownie|crumble|clafoutis|mousse|riz au lait|compote)/i;

function normaliser(txt) {
  return String(txt || '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-zà-ÿœ\s-]/gi, ' ').replace(/\s+/g, ' ').trim();
}

/** Construit les recherches à essayer, de la plus précise à la plus large. */
export function requetesPourPlat(recette) {
  const requetes = [];
  if (recette?.photo_mot) requetes.push(String(recette.photo_mot));

  const titre = normaliser(recette?.titre);
  const mots = titre.split(' ').filter(Boolean);
  const utiles = mots.filter(m => !MOTS_VIDES.has(m) && m.length > 2);

  // plat « complet » (riz au lait, salade de chèvre, tarte…) : le début du titre d'abord
  if (PLATS_COMPLETS.test(titre)) requetes.push(mots.slice(0, 3).join(' '));
  // puis l'ingrédient ou le plat vedette seul (photo la plus fiable), puis le duo
  if (utiles.length >= 1) requetes.push(utiles[0]);
  if (utiles.length >= 2) requetes.push(`${utiles[0]} ${utiles[1]}`);
  requetes.push(titre);

  return [...new Set(requetes.map(r => r.trim()).filter(Boolean))].slice(0, 4);
}

async function chercherUneRequete(requete) {
  const url =
    'https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search' +
    `&gsrsearch=${encodeURIComponent(requete)}&gsrlimit=6&gsrnamespace=0` +
    '&prop=pageimages&piprop=thumbnail&pithumbsize=800&pilimit=6';

  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), DELAI_MAX_MS);
  try {
    const reponse = await fetch(url, { signal: controle.signal, headers: { 'Api-User-Agent': 'KiraOS/1.1 (appli personnelle)' } });
    if (!reponse.ok) throw new Error(`Wikipédia ${reponse.status}`);
    const json = await reponse.json();
    const pages = Object.values(json?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
    const bonne = pages.find(p => {
      const t = p.thumbnail;
      if (!t?.source || (t.width || 0) < 400) return false;
      if (/\.svg/i.test(t.source)) return false; // schémas, logos, cartes
      if (/homonymie/i.test(p.title || '')) return false;
      return true;
    });
    return bonne ? bonne.thumbnail.source : null;
  } finally {
    clearTimeout(minuteur);
  }
}

/**
 * Retourne l'adresse d'une photo pour la recette, ou null.
 * Lève une erreur seulement si le réseau est tombé (pour ne pas mémoriser
 * un « pas de photo » qui n'en serait pas un).
 */
export async function trouverPhotoPlat(recette) {
  const cle = normaliser(recette?.titre);
  if (!cle) return null;

  const cache = (await getData(CLE_CACHE)) || {};
  if (Object.prototype.hasOwnProperty.call(cache, cle)) return cache[cle];

  let trouvee = null;
  let reseauOk = false;
  for (const requete of requetesPourPlat(recette)) {
    try {
      trouvee = await chercherUneRequete(requete);
      reseauOk = true;
      if (trouvee) break;
    } catch (e) {
      // réseau coupé ou lent : on arrête là, sans mémoriser d'échec
      if (!reseauOk) throw e;
    }
  }

  const cles = Object.keys(cache);
  if (cles.length >= MAX_ENTREES_CACHE) delete cache[cles[0]];
  cache[cle] = trouvee;
  await setData(CLE_CACHE, cache);
  return trouvee;
}
