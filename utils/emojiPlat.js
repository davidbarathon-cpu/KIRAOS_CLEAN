// LOT 115 — choisit un emoji de plat d'après le titre de la recette.
const REGLES = [
  [/salade/i, '🥗'], [/soupe|velout|potage|miso|bouillon/i, '🍲'], [/curry|chili|rago[uû]t|mijot/i, '🍛'],
  [/p[aâ]tes|spaghetti|carbonara|lasagne|tagliatelle|gnocchi/i, '🍝'], [/pizza/i, '🍕'], [/burger/i, '🍔'],
  [/saumon|poisson|cabillaud|thon|papillote|crevette|moule/i, '🐟'], [/poulet|volaille|dinde|canard/i, '🍗'],
  [/b[oœ]uf|steak|viande|porc|agneau|lardon|jambon/i, '🥩'], [/omelette|[oœ]uf/i, '🍳'], [/riz|risotto|poêlée de riz/i, '🍚'],
  [/chocolat|fondant|brownie|mousse/i, '🍫'], [/g[aâ]teau|tarte|cake|crumble|clafoutis|cr[eê]pe|gaufre/i, '🍰'],
  [/glace|sorbet/i, '🍨'], [/ananas/i, '🍍'], [/citron|agrume|orange|clémentine/i, '🍋'], [/fruit|compote|pomme|poire|fraise|banane|abricot|framboise|mangue|cerise|pêche/i, '🍎'], [/yaourt|fromage blanc|lait|riz au lait/i, '🥛'],
  [/tomate|bruschetta/i, '🍅'], [/houmous|pois chiche|lentille|haricot/i, '🫘'], [/pain|toast|sandwich|tartine/i, '🥖'],
  [/champignon/i, '🍄'], [/pomme de terre|gratin|frite|purée/i, '🥔'], [/ch[eè]vre|fromage|raclette|fondue/i, '🧀'],
];
const PAR_TYPE = { entrée: '🥗', entree: '🥗', plat: '🍽️', dessert: '🍰' };

// Règles qui n'ont pas de sens pour un dessert (pas de tomate ni de viande au dessert)
const SALE_SEULEMENT = /tomate|bruschetta|salade|soupe|curry|chili|viande|poulet|saumon|poisson|p[aâ]tes|pizza|burger|champignon|houmous|lentille/i;

export function emojiPlat(titre = '', type = '') {
  const estDessert = String(type).toLowerCase() === 'dessert';
  for (const [regle, emoji] of REGLES) {
    if (estDessert && SALE_SEULEMENT.test(regle.source)) continue;
    if (regle.test(titre)) return emoji;
  }
  return PAR_TYPE[String(type).toLowerCase()] || '🍽️';
}

// Couleur par type de plat (teintes bien distinctes — lisibles en daltonisme)
export function couleurPlat(type = '') {
  const t = String(type).toLowerCase();
  if (t.startsWith('entr')) return '#2DD4BF';
  if (t === 'dessert') return '#FF6584';
  return '#FF8C32';
}
