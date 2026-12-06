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

import { Directory, File, Paths } from 'expo-file-system';
import { getData, setData } from './storage';

const CLE_CACHE = 'photos_plats_cache_v3'; // v3 : repart de zéro (les v1/v2 contenaient des photos hors sujet)
const DUREE_ECHEC_MS = 24 * 3600 * 1000; // un « rien trouvé » est retenté après 24 h
const MAX_ENTREES_CACHE = 300;
const DELAI_MAX_MS = 7000;

// Wikimedia refuse (HTTP 403) les requêtes sans User-Agent identifiable : obligatoire,
// aussi bien pour l'API que pour le téléchargement des images (voir VisuelCarte).
export const USER_AGENT = 'KiraOS/1.1 (https://github.com/davidbarathon-cpu/KIRAOS_CLEAN; appli personnelle) fetch';

// Mots qui décrivent la façon de préparer ou de servir, pas « le plat » :
// on les retire pour chercher l'ingrédient ou le plat vedette.
const MOTS_VIDES = new Set([
  'de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'au', 'aux', 'a', 'à', 'en', 'et', 'ou', 'avec', 'sur', 'sans', 'un', 'une',
  'maison', 'léger', 'légère', 'légers', 'légères', 'frais', 'fraîche', 'fraîches', 'cru', 'crue', 'crus', 'crues',
  'doux', 'douce', 'douces', 'crémeux', 'crémeuse', 'express', 'rapide', 'facile', 'simple', 'minute', 'gourmand', 'gourmande',
  'croustillant', 'croustillante', 'fondant', 'fondante', 'rôti', 'rôtie', 'rôtis', 'poêlé', 'poêlée', 'grillé', 'grillée',
  'carpaccio', 'salade', 'velouté', 'soupe', 'poêlée', 'sauté', 'sautée', 'zeste', 'filet', 'trio', 'duo', 'façon', 'style',
  // LOT 124 — coupes, cuissons et finitions (« Dos de cabillaud » ne doit pas chercher le système DOS)
  'dos', 'pavé', 'pavés', 'filets', 'éclats', 'éclat', 'touche', 'émulsion', 'écrasé', 'écrasée', 'fondue', 'croûte', 'crème', 'purée',
  'mijoté', 'mijotée', 'confit', 'confite', 'confits', 'tartare', 'brochette', 'brochettes', 'poché', 'pochée', 'pochés', 'pochées',
  'rôtie', 'rôties', 'braisé', 'braisée', 'gratiné', 'gratinée', 'nid', 'lit', 'copeaux', 'jus', 'sauce', 'chaud', 'chaude', 'froid', 'froide',
  'mélange', 'assortiment', 'petit', 'petite', 'petits', 'petites', 'grand', 'grande', 'garni', 'garnie', 'parfumé', 'parfumée',
  'caramélisé', 'caramélisée', 'caramélisés', 'caramélisées', 'fumé', 'fumée', 'épicé', 'épicée', 'épicées', 'mariné', 'marinée',
  'vapeur', 'four', 'poêle', 'tiède', 'tièdes', 'brut', 'brute', 'maison', 'cœur', 'coeur', 'pointe', 'soupçon', 'brin', 'huile',
  'noix', 'tranche', 'tranches', 'rondelles', 'dés', 'lamelles', 'sur', 'sous', 'dans', 'par', 'pour', 'son', 'sa', 'ses', 'leur',
]);

// Filtre de pertinence : les descriptions Wikipédia qui prouvent que l'article n'a rien à voir avec la cuisine
const DESC_MAUVAISE = /logiciel|syst[eè]me d.exploitation|film|s[ée]rie|chanson|album|groupe de|commune|ville|village|rue |jardin|parc|personnalit|footballeur|joueur|homme|femme|entreprise|soci[eé]t[eé]|jeu vid|œuvre|peintre|[ée]crivain|acteur|actrice|station|gare|d[ée]partement|r[ée]gion|pays|rivi[èe]re|fleuve|montagne|club|[ée]quipe|famille|roman|magazine|journal|route|chemin|voie|pont|[ée]glise|ch[aâ]teau|monument|mus[ée]e|personnage|informatique|m[ée]decin|maladie|sigle|abr[ée]viation/i;
// Descriptions qui indiquent un aliment, un ingrédient ou un plat
const DESC_BONNE = /plante|l[ée]gume|fruit|poisson|viande|plat|aliment|recette|cuisine|[ée]pice|fromage|boisson|dessert|champignon|c[ée]r[ée]ale|p[aâ]tisserie|sauce|soupe|esp[eè]ce|genre|vari[ée]t[ée]|cultivar|volaille|mollusque|crustac[ée]|herbe|condiment|comestible|alimentaire|g[aâ]teau|tarte|biscuit|pain|miel|sucre|chocolat|oiseau|mammif[eè]re|arbre|arbuste|noix|graine|baie|tub[eè]rcule|racine|charcuterie|produit laitier|boulangerie/i;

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

// ── Diagnostic (affiché en petit dans l'écran Cuisine) ──
const diag = { essais: 0, trouvees: 0, vides: 0, erreur: null, imagesKO: 0, exemple: null };
const erreursVues = new Set();
export function getDiagPhotos() { return { ...diag }; }
export function signalerImageKO(url) { diag.imagesKO += 1; diag.exemple = url; }

async function appelApi(url) {
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), DELAI_MAX_MS);
  try {
    const reponse = await fetch(url, { signal: controle.signal, headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT } });
    if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
    return await reponse.json();
  } finally {
    clearTimeout(minuteur);
  }
}

// Source 1 : image principale des articles Wikipédia correspondants, filtrés par pertinence
async function viaWikipedia(requete) {
  const json = await appelApi(
    'https://fr.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search' +
    `&gsrsearch=${encodeURIComponent(requete)}&gsrlimit=8&gsrnamespace=0` +
    '&prop=pageimages|description&piprop=thumbnail&pithumbsize=800&pilimit=8'
  );
  const motCle = normaliser(requete).split(' ')[0];
  let meilleur = null;
  for (const p of Object.values(json?.query?.pages || {})) {
    const t = p.thumbnail;
    if (!t?.source || (t.width || 0) < 400) continue;
    if (/\.svg/i.test(t.source)) continue; // schémas, logos, cartes
    const desc = p.description || '';
    if (/homonymie/i.test(p.title || '') || DESC_MAUVAISE.test(desc)) continue;
    const titreContientMot = motCle && normaliser(p.title || '').includes(motCle);
    const bonneDesc = DESC_BONNE.test(desc);
    if (!bonneDesc && !titreContientMot) continue; // ni aliment connu, ni titre pertinent : on s'abstient
    const score = (bonneDesc ? 5 : 0) + (titreContientMot ? 3 : 0) - (p.index || 9) * 0.3;
    if (!meilleur || score > meilleur.score) meilleur = { score, url: t.source };
  }
  return meilleur ? meilleur.url : null;
}

// Source 2 : photos libres de Wikimedia Commons (fichiers JPEG seulement)
async function viaCommons(requete) {
  const json = await appelApi(
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&generator=search' +
    `&gsrsearch=${encodeURIComponent(requete + ' filetype:bitmap')}&gsrnamespace=6&gsrlimit=8` +
    '&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=800'
  );
  const pages = Object.values(json?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
  for (const p of pages) {
    const info = p.imageinfo?.[0];
    if (info?.mime === 'image/jpeg' && (info.width || 0) >= 600 && info.thumburl) return info.thumburl;
  }
  return null;
}

function hashCourt(txt) {
  let h = 5381;
  for (let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36);
}

/** LOT 123 — télécharge la photo avec notre propre requête (User-Agent accepté
 * par Wikimedia) et la range dans le dossier de l'appli : l'affichage se fait
 * ensuite depuis le téléphone, sans dépendre du chargement d'image distant. */
async function telechargerPhoto(url, cle) {
  const rep = new Directory(Paths.document, 'photos_plats');
  if (!rep.exists) rep.create({ idempotent: true });
  const fichier = new File(rep, `p_${hashCourt(cle)}.jpg`);
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), 15000);
  try {
    const reponse = await fetch(url, { signal: controle.signal, headers: { 'User-Agent': USER_AGENT } });
    if (!reponse.ok) throw new Error(`image HTTP ${reponse.status}`);
    const octets = new Uint8Array(await reponse.arrayBuffer());
    if (octets.length < 2000) throw new Error('image vide');
    try { if (fichier.exists) await fichier.delete(); } catch (e) { /* rien */ }
    await fichier.create();
    await fichier.write(octets);
    return fichier.uri;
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
  const entree = cache[cle];
  if (entree) {
    if (entree.u) {
      try { if (new File(entree.u).exists) return entree.u; } catch (e) { /* fichier perdu : on le retélécharge */ }
      if (entree.src) {
        try {
          const local = await telechargerPhoto(entree.src, cle);
          cache[cle] = { ...entree, u: local, t: Date.now() };
          await setData(CLE_CACHE, cache);
          return local;
        } catch (e) { /* on refait la recherche complète ci-dessous */ }
      }
    } else if (Date.now() - (entree.t || 0) < DUREE_ECHEC_MS) return null;
  }

  diag.essais += 1;
  let trouvee = null;
  let erreurs = 0;
  let tentatives = 0;
  const sources = [viaWikipedia, viaCommons];
  const toutes = requetesPourPlat(recette);
  for (const source of sources) {
    // Commons n'a pas de filtre de pertinence : on ne l'interroge qu'avec le mot vedette
    const liste = source === viaCommons && toutes.length > 1 ? toutes.slice(0, 2) : toutes;
    for (const requete of liste) {
      tentatives += 1;
      try {
        trouvee = await source(requete);
        if (trouvee) break;
      } catch (e) {
        erreurs += 1;
        erreursVues.add(`${source === viaWikipedia ? 'Wikipédia' : 'Commons'} ${e.message}`);
        diag.erreur = [...erreursVues].join(' | ');
      }
    }
    if (trouvee) break;
  }

  // Tout a échoué à cause du réseau : on ne mémorise rien, on réessaiera
  if (!trouvee && erreurs === tentatives) throw new Error(diag.erreur || 'réseau');

  let local = null;
  if (trouvee) {
    try {
      local = await telechargerPhoto(trouvee, cle);
    } catch (e) {
      erreursVues.add(`téléchargement ${e.message}`);
      diag.erreur = [...erreursVues].join(' | ');
      throw e; // rien mémorisé : on réessaiera à la prochaine ouverture
    }
  }
  if (local) diag.trouvees += 1; else diag.vides += 1;
  const cles = Object.keys(cache);
  if (cles.length >= MAX_ENTREES_CACHE) delete cache[cles[0]];
  cache[cle] = { u: local, src: trouvee, t: Date.now() };
  await setData(CLE_CACHE, cache);
  return local;
}
