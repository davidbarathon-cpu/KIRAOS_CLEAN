// ═══════════════════════════════════════════
//  BRIEFINGMATIN.JS — LOT 118 — Le briefing du matin de Kira
//
//  Rassemble en un seul message parlé : météo, agenda, horoscope,
//  actualités, dicton du jour, sommeil — et une petite touche d'humour.
//
//  • Avec une IA configurée : Kira rédige le texte (ton chaleureux et
//    drôle), uniquement à partir des données réelles ci-dessous.
//  • Sans IA (ou si elle échoue) : un texte de secours est composé
//    localement, avec une blague tirée d'une petite bibliothèque.
//
//  Le briefing est mémorisé pour la journée (ouverture instantanée) ;
//  « Refaire » en génère un nouveau. Tout reste sur le téléphone.
// ═══════════════════════════════════════════

import { getData, setData } from './storage';
import { demanderAKira } from './aiCaller';
import { AI_PROVIDERS, getActiveAiProvider, getActualitesProvidersActifs, getAllApiKeys } from './apiKeys';
import { getMeteoReelle } from './weatherCaller';
import { getHoroscopeDuJour } from './horoscopeCaller';
import { getActualites } from './newsCaller';
import { getDictonDuJour } from './dictons';
import { getSanteDuJour } from './santeManager';
import { audioPrepareValide, preparerAudioPersistant, voixNaturelleDisponible } from './kiraVoix';

const CLE_CACHE = 'briefing_matin_cache';

// ── Petites blagues de secours (douces, sans moquerie) ──
const BLAGUES = [
  "Pourquoi les plongeurs plongent-ils toujours en arrière ? Parce que sinon, ils tombent dans le bateau.",
  "Quel est le comble pour un électricien ? De ne pas être au courant.",
  "Quel est le comble pour un jardinier ? De raconter des salades.",
  "Que fait une fraise sur un cheval ? Tagada, tagada.",
  "Pourquoi le livre de maths est-il triste ? Parce qu'il a trop de problèmes.",
  "Pourquoi les squelettes ne se battent-ils jamais entre eux ? Parce qu'ils n'ont pas le cœur à ça.",
  "Comment appelle-t-on un chien sans pattes ? On ne l'appelle pas, on va le chercher.",
  "Pourquoi les éléphants n'utilisent-ils pas d'ordinateur ? Parce qu'ils ont peur de la souris.",
  "Quel est le comble pour un boulanger ? De se retrouver dans une situation pas très rassie.",
  "Pourquoi le canard est-il toujours à l'heure ? Parce qu'il a une montre à cannes.",
  "Que fait un geek quand il a froid ? Il ferme Windows.",
  "Que dit un escargot qui monte sur le dos d'une tortue ? Youpi !",
];

function blagueDuJour(dateRef = new Date()) {
  const jourAnnee = Math.floor((dateRef - new Date(dateRef.getFullYear(), 0, 0)) / 86400000);
  return BLAGUES[jourAnnee % BLAGUES.length];
}

const dateDuJour = () => new Date().toLocaleDateString('fr-FR');

function salutation(h) {
  return h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';
}

// ── 1. Rassemble les données réelles ──
async function rassemblerDonnees(onEtape) {
  const [profil, keys, provider] = await Promise.all([getData('profil'), getAllApiKeys(), getActiveAiProvider()]);
  const prenom = profil?.prenom || profil?.nom || '';
  const signe = profil?.signe || 'Lion';
  const ville = profil?.ville || 'Villeneuve-sur-Lot';

  const maintenant = new Date();
  const donnees = {
    prenom, signe, ville,
    jour: maintenant.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
    heure: maintenant.getHours(),
    meteo: null, agenda: [], horoscope: null, actus: [], dicton: getDictonDuJour(), sante: {},
  };

  onEtape?.('Météo, agenda, horoscope, actualités…');
  const [meteoR, agendaR, santeR, horoR, actusR] = await Promise.allSettled([
    getMeteoReelle(ville, keys?.openweathermap),
    getData('agenda'),
    getSanteDuJour(),
    getHoroscopeDuJour(signe, provider, keys || {}),
    (async () => {
      const providers = await getActualitesProvidersActifs();
      const { articles, source } = await getActualites('Tout', providers, keys || {});
      return source === 'live' ? articles.slice(0, 5) : [];
    })(),
  ]);

  // Météo : uniquement si elle est réelle (pas la météo de démonstration)
  if (meteoR.status === 'fulfilled' && meteoR.value?.source === 'live') {
    const m = meteoR.value;
    const aujourdhui = m.prevision?.[0];
    donnees.meteo = {
      temp: m.temp, condition: m.condition, icon: m.icon, vent: m.vent, humidite: m.humidite,
      tmax: aujourdhui?.h, tmin: aujourdhui?.l, prevision: (m.prevision || []).slice(0, 4),
    };
  }
  if (agendaR.status === 'fulfilled' && Array.isArray(agendaR.value)) donnees.agenda = agendaR.value.filter(e => e?.t);
  if (santeR.status === 'fulfilled') donnees.sante = santeR.value || {};
  if (horoR.status === 'fulfilled' && horoR.value?.desc) donnees.horoscope = { signe, desc: horoR.value.desc };
  if (actusR.status === 'fulfilled') donnees.actus = actusR.value.map(a => ({ t: a.t, src: a.src, r: a.r, url: a.url }));

  return { donnees, keys, provider };
}

// ── 2a. Texte rédigé par Kira (IA) ──
function construireDemandeIA(d) {
  const lignes = [];
  lignes.push(`Prénom : ${d.prenom || '(inconnu)'}. Aujourd'hui : ${d.jour}. Heure : ${d.heure} h.`);
  if (d.meteo) {
    lignes.push(`Météo à ${d.ville} : ${d.meteo.temp}°C, ${String(d.meteo.condition).toLowerCase()}, vent ${d.meteo.vent} km/h, humidité ${d.meteo.humidite}%` +
      (d.meteo.tmax !== undefined ? `, aujourd'hui entre ${d.meteo.tmin}° et ${d.meteo.tmax}°.` : '.'));
  } else lignes.push("Météo : indisponible (n'en parle pas).");
  lignes.push(d.agenda.length
    ? `Agenda du jour : ${d.agenda.map(e => `${e.h ? e.h + ' ' : ''}${e.t}`).join(' ; ')}.`
    : "Agenda du jour : rien de prévu.");
  if (d.horoscope) lignes.push(`Horoscope ${d.horoscope.signe} : ${d.horoscope.desc}`);
  if (d.actus.length) {
    lignes.push('Actualités :\n' + d.actus.map(a => `- ${a.t} (${a.src})${a.r && a.r !== 'Pas de résumé disponible.' ? ' — ' + String(a.r).replace(/\s+/g, ' ').slice(0, 200) : ''}`).join('\n'));
  } else lignes.push("Actualités : indisponibles (n'en parle pas).");
  if (d.dicton?.t) lignes.push(`Dicton ou citation du jour : « ${d.dicton.t} »${d.dicton.a ? ' — ' + d.dicton.a : ''}.`);
  if (d.sante?.som > 0) lignes.push(`Sommeil de la nuit : ${d.sante.som} heures.`);

  return `Tu es Kira, assistante personnelle bienveillante et drôle. Rédige le briefing oral pour ${d.prenom || 'moi'}.
Il sera lu à voix haute : aucun emoji, aucun symbole, pas de titres, pas de liste à puces, uniquement des phrases fluides.
Déroulé : 1) une salutation chaleureuse ; 2) la météo avec un conseil pratique (vêtements, parapluie…) ; 3) l'agenda du jour ; 4) l'horoscope en une ou deux phrases ; 5) trois ou quatre actualités, une phrase chacune, regroupées par thème ; 6) le dicton ou la citation du jour avec un court commentaire personnel ; 7) UNE touche d'humour (une blague courte ou un trait d'esprit bienveillant, jamais moqueur, jamais sur un sujet grave) ; 8) une conclusion motivante.
Environ 18 à 24 phrases. Appuie-toi UNIQUEMENT sur les informations ci-dessous : n'invente aucun fait, aucun chiffre, aucun événement. Si une rubrique est indisponible, saute-la sans t'excuser.

INFORMATIONS :
${lignes.join('\n')}`;
}

// ── 2b. Texte de secours (sans IA) ──
function construireTexteSecours(d) {
  const p = [];
  p.push(`${salutation(d.heure)}${d.prenom ? ' ' + d.prenom : ''} ! Voici ton briefing pour ${d.jour}.`);
  if (d.meteo) {
    let m = `Il fait ${d.meteo.temp} degrés à ${d.ville}, ${String(d.meteo.condition).toLowerCase()}.`;
    if (d.meteo.tmax !== undefined) m += ` Les températures iront de ${d.meteo.tmin} à ${d.meteo.tmax} degrés.`;
    if (/pluie|averse|orage|bruine/i.test(d.meteo.condition)) m += " Prends un parapluie, on ne sait jamais.";
    else if (d.meteo.temp <= 5) m += ' Couvre-toi bien.';
    p.push(m);
  }
  if (d.agenda.length === 0) p.push("Rien de prévu à l'agenda aujourd'hui : une journée libre.");
  else p.push(`À l'agenda : ${d.agenda.slice(0, 4).map(e => `${e.t}${e.h ? ' à ' + e.h : ''}`).join(', puis ')}.`);
  if (d.horoscope) p.push(`Ton horoscope, ${d.horoscope.signe} : ${d.horoscope.desc}`);
  if (d.actus.length) p.push(`Dans l'actualité : ${d.actus.slice(0, 3).map(a => a.t).join(' ; ')}.`);
  if (d.sante?.som > 0) p.push(d.sante.som < 7 ? `Tu n'as dormi que ${d.sante.som} heures : ménage-toi ce soir.` : `Tu as dormi ${d.sante.som} heures, c'est une belle nuit.`);
  if (d.dicton?.t) p.push(`La pensée du jour : « ${d.dicton.t} »${d.dicton.a ? ', ' + d.dicton.a : ''}.`);
  p.push(`Et pour sourire : ${blagueDuJour()}`);
  p.push('Belle journée à toi !');
  return p.join(' ');
}

// ── 3. API publique ──

/** Lecture du briefing mémorisé pour aujourd'hui (ou null). */
export async function getBriefingMemorise() {
  const c = await getData(CLE_CACHE);
  return c && c.date === dateDuJour() && c.texte ? c : null;
}

/**
 * Prépare le briefing du jour.
 * @param {{forcer?: boolean, onEtape?: (txt:string)=>void}} options
 * @returns {{date, texte, donnees, source: 'ia'|'offline'}}
 */
export async function preparerBriefingMatin({ forcer = false, onEtape } = {}) {
  if (!forcer) {
    const memo = await getBriefingMemorise();
    if (memo) return memo;
  }

  const { donnees, keys, provider } = await rassemblerDonnees(onEtape);

  let texte = null;
  let source = 'offline';
  const info = AI_PROVIDERS.find(p => p.id === provider);
  if (provider && keys?.[provider] && info) {
    onEtape?.('Kira rédige ton briefing…');
    try {
      const appState = { profil: (await getData('profil')) || {}, sante: donnees.sante || {}, agenda: [], courses: [], notes: [], kiraState: 'flow' };
      const rep = await demanderAKira(construireDemandeIA(donnees), appState, provider, keys[provider], info.modeleParDefaut);
      if (rep.source === 'live' && rep.texte && rep.texte.length > 120) {
        // sécurité : retire emojis et marques de mise en forme qui seraient lus à voix haute
        texte = rep.texte.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '').replace(/[*#_`]/g, '').replace(/\s+\n/g, '\n').trim();
        source = 'ia';
      }
    } catch (e) {
      console.warn('Briefing IA échoué, texte de secours utilisé:', e.message);
    }
  }
  if (!texte) texte = construireTexteSecours(donnees);

  const resultat = { date: dateDuJour(), texte, donnees, source, genereA: Date.now() };
  await setData(CLE_CACHE, resultat);
  return resultat;
}


// ═══════════════════════════════════════════
//  LOT 121 — Préparation à l'avance (texte + voix)
// ═══════════════════════════════════════════

let audioEnPreparation = null; // évite deux générations en parallèle
let autoEnCours = null;      // préparation automatique en cours (une seule à la fois)
let autoDerniereTentative = 0; // pour ne pas réessayer en boucle après un échec

/** Y a-t-il une voix naturelle (Gemini) pour préparer l'audio ? */
export async function audioPreparable() {
  return voixNaturelleDisponible();
}

/** Le briefing mémorisé a-t-il un audio prêt ? */
export function briefingAAudioPret(briefing) {
  return audioPrepareValide(briefing?.audio);
}

/**
 * Génère l'audio du briefing donné et le range avec lui dans la mémoire du
 * jour. Retourne le briefing mis à jour (ou tel quel si la voix naturelle n'est
 * pas disponible). Une seule génération à la fois.
 */
export function preparerAudioDuBriefing(briefing, onProgres) {
  if (!briefing?.texte) return Promise.resolve(briefing);
  if (briefingAAudioPret(briefing)) return Promise.resolve(briefing);
  if (audioEnPreparation) return audioEnPreparation;

  audioEnPreparation = (async () => {
    try {
      if (!(await voixNaturelleDisponible())) return briefing;
      const audio = await preparerAudioPersistant(briefing.texte, { onProgres });
      const actuel = await getData(CLE_CACHE);
      // on n'enregistre que si le briefing n'a pas été refait entre-temps
      if (actuel && actuel.texte === briefing.texte) {
        const maj = { ...actuel, audio };
        await setData(CLE_CACHE, maj);
        return maj;
      }
      return briefing;
    } catch (e) {
      console.warn('Audio du briefing non préparé:', e.message);
      return briefing;
    } finally {
      audioEnPreparation = null;
    }
  })();
  return audioEnPreparation;
}

export async function briefingAutoActive() {
  const prefs = await getData('prefs');
  return prefs?.briefingAuto !== false; // activé par défaut
}

export async function setBriefingAuto(actif) {
  const prefs = (await getData('prefs')) || {};
  await setData('prefs', { ...prefs, briefingAuto: !!actif });
}

/**
 * À appeler à l'ouverture de l'appli : le matin (5 h – 12 h), si ce n'est pas
 * déjà fait, prépare le texte puis la voix du briefing, en silence. Une seule
 * fois par lancement de l'appli.
 */
export function preparerBriefingAutomatiquement() {
  if (autoEnCours) return autoEnCours;
  const h = new Date().getHours();
  if (h < 5 || h >= 12) return Promise.resolve();
  // après une tentative récente (réussie ou non), on laisse 10 min de répit
  // — sauf si le briefing du jour est déjà prêt (le test ci-dessous est alors instantané)
  autoEnCours = (async () => {
    try {
      if (!(await briefingAutoActive())) return;
      const memo = await getBriefingMemorise();
      if (memo && briefingAAudioPret(memo)) return; // déjà tout prêt
      if (Date.now() - autoDerniereTentative < 10 * 60 * 1000) return;
      autoDerniereTentative = Date.now();
      const briefing = memo || (await preparerBriefingMatin({}));
      await preparerAudioDuBriefing(briefing);
    } catch (e) {
      console.warn('Préparation automatique du briefing échouée:', e.message);
    } finally {
      autoEnCours = null;
    }
  })();
  return autoEnCours;
}
