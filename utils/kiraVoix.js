// ═══════════════════════════════════════════
//  KIRAVOIX.JS — LOT 82, corrigé au LOT 91 (découpage en segments)
//  Voix naturelle de Kira via Gemini TTS (le modèle audio natif de Google,
//  utilisé par exemple dans Gemini Live), avec repli automatique et
//  invisible sur la synthèse vocale standard du téléphone (expo-speech) si
//  aucune clé Gemini n'est configurée, ou si l'appel réseau échoue.
//
//  Utilisé par : kiraBriefing.js (Kira-Podcast), KiraChatScreen.js
//  (lecture des réponses), MeditationScreen.js (guide vocal),
//  EcouteRapideScreen.js.
//
//  Le modèle TTS ne renvoie que de l'audio brut (PCM 16 bits, mono,
//  généralement 24kHz) encodé en base64 — pas un fichier jouable tel quel.
//  On lui ajoute donc un en-tête WAV (44 octets) avant de l'écrire sur le
//  disque et de le lire avec expo-audio.
//
//  ═══ LOT 91 — CORRECTIF IMPORTANT ═══
//  David a signalé deux problèmes liés au lot 82 : (1) un temps de réponse
//  très long avant que Kira commence à parler, et (2) les textes longs
//  (comme le résumé matinal) coupés en plein milieu.
//
//  Cause trouvée : la documentation officielle de Gemini TTS confirme que
//  le modèle a une limite de sortie non garantie sur les textes longs
//  ("Quality of longer outputs... We recommend splitting your transcripts
//  into smaller chunks" — ai.google.dev/gemini-api/docs/speech-generation).
//  Envoyer tout un briefing d'un coup provoquait donc à la fois la
//  troncature (le modèle s'arrête avant la fin) ET la lenteur (générer
//  beaucoup d'audio d'un coup prend du temps, sans rien à jouer avant que
//  ce soit terminé).
//
//  Correctif : le texte est maintenant découpé en segments courts (environ
//  500 caractères, sur des frontières de phrases), lus les uns après les
//  autres. Le segment suivant est généré EN PARALLÈLE pendant que le
//  segment actuel joue (pré-chargement), pour qu'il n'y ait pas de blanc
//  entre deux segments. Ça règle la troncature (chaque segment est bien
//  sous la limite) et réduit le délai avant le début de la lecture (seul le
//  premier segment, court, doit être prêt avant de commencer).
//
//  Un délai de sécurité (8 secondes) sur le tout premier segment fait
//  basculer sur la voix système si le réseau est visiblement lent ce
//  jour-là, plutôt que de laisser David attendre indéfiniment.
// ═══════════════════════════════════════════

import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { Directory, File, Paths } from 'expo-file-system';
import * as Speech from 'expo-speech';
import { getAllApiKeys } from './apiKeys';
import { getData, setData } from './storage';

const CLE_VOIX_CHOISIE = 'kira_voix_gemini_nom';
// LOT 113 — gemini-3.1-flash-tts-preview est désormais « legacy » : Google recommande
// gemini-3.8-flash-lite-tts (rapide, faible latence) ou gemini-3.8-flash-tts (qualité
// maximale). On essaie d'abord le modèle rapide, puis l'ancien si besoin ; celui qui
// répond est mémorisé pour les appels suivants.
const MODELES_TTS = ['gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview'];
let modeleTtsMemorise = null;
const VOIX_PAR_DEFAUT = 'Sulafat';
const TAILLE_SEGMENT_MAX = 350; // caractères — bien sous les limites documentées
const DELAI_MAX_PREMIER_SEGMENT_MS = 15000; // LOT 127 : le modèle complet (voix personnalisée) est un peu plus lent que le « lite » // au-delà, on abandonne Gemini pour ce message

// Sélection restreinte parmi les 30 voix du catalogue Gemini — celles qui
// correspondent le mieux à une voix d'assistant chaleureuse. Liste complète
// sur https://ai.google.dev/gemini-api/docs/speech-generation#voices si
// David veut en essayer d'autres plus tard.
export const VOIX_GEMINI_DISPONIBLES = [
  { id: 'Sulafat', label: 'Chaleureuse' },
  { id: 'Achird', label: 'Amicale' },
  { id: 'Vindemiatrix', label: 'Douce' },
  { id: 'Kore', label: 'Posée' },
  { id: 'Autonoe', label: 'Lumineuse' },
  { id: 'Laomedeia', label: 'Enjouée' },
];

let lecteurAudioActuel = null;
let enCoursDeLecture = false;
// LOT 91 — identifiant de "session de lecture" : incrémenté à chaque appel
// de parlerAvecVoixKira()/arreterVoixKira(). La boucle de lecture séquentielle
// vérifie ce compteur avant de jouer chaque segment, pour s'arrêter proprement
// si l'utilisateur a demandé autre chose entre-temps (sinon, une ancienne
// lecture pourrait continuer à parler par-dessus une nouvelle).
let sessionActuelle = 0;

export async function getVoixGeminiChoisie() {
  return (await getData(CLE_VOIX_CHOISIE)) || VOIX_PAR_DEFAUT;
}

export async function setVoixGeminiChoisie(id) {
  await setData(CLE_VOIX_CHOISIE, id);
}

/** Indique si la voix Gemini est utilisable (clé configurée), pour que les
 * écrans puissent afficher un petit indicateur si besoin. */
export async function voixNaturelleDisponible() {
  const keys = await getAllApiKeys();
  return !!keys?.gemini;
}

function base64ParaUint8Array(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  return bytes;
}

/** Ajoute un en-tête WAV (44 octets) devant les données PCM brutes reçues de
 * Gemini, pour obtenir un fichier .wav standard que expo-audio sait lire. */
function construireWav(pcmBytes, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = pcmBytes.length;
  const buffer = new Uint8Array(44 + dataSize);
  const view = new DataView(buffer.buffer);
  const ecrireTexte = (offset, texte) => {
    for (let i = 0; i < texte.length; i++) view.setUint8(offset + i, texte.charCodeAt(i));
  };
  ecrireTexte(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  ecrireTexte(8, 'WAVE');
  ecrireTexte(12, 'fmt ');
  view.setUint32(16, 16, true); // taille du sous-bloc "fmt "
  view.setUint16(20, 1, true); // format = PCM non compressé
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  ecrireTexte(36, 'data');
  view.setUint32(40, dataSize, true);
  buffer.set(pcmBytes, 44);
  return buffer;
}

/**
 * LOT 91 — Découpe un texte en segments d'environ `tailleMax` caractères,
 * sur des frontières de phrases (jamais en plein milieu d'un mot). Un texte
 * court tient dans un seul segment, un texte long en a plusieurs.
 */
function decouperEnSegments(texte, tailleMax = TAILLE_SEGMENT_MAX) {
  const phrases = texte.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [texte];
  const segments = [];
  let courant = '';
  for (const phrase of phrases) {
    if (courant && (courant.length + phrase.length) > tailleMax) {
      segments.push(courant.trim());
      courant = phrase;
    } else {
      courant += phrase;
    }
  }
  if (courant.trim()) segments.push(courant.trim());
  return segments.length > 0 ? segments : [texte];
}

/** LOT 113 — comme decouperEnSegments, mais le tout premier segment est court
 * pour démarrer la lecture plus vite (le reste est généré pendant ce temps). */
function segmentsAvecDebutCourt(texte) {
  if (texte.length < 160) return [texte.trim()];
  const phrases = texte.match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [texte];
  let debut = '';
  let i = 0;
  while (i < phrases.length && debut.length < 90) { debut += phrases[i]; i++; }
  const reste = phrases.slice(i).join('').trim();
  return [debut.trim(), ...(reste ? decouperEnSegments(reste) : [])];
}

// ═══════════════════════════════════════════
//  LOT 126 — VOIX PERSONNALISÉE DE KIRA (« Voice design » de Gemini)
//
//  Les voix prédéfinies de Gemini 3.8 ne gardent pas le même timbre d'une
//  génération à l'autre (problème connu, signalé sur le forum Google) : d'un
//  morceau à l'autre, on entendait « deux voix ». Google recommande de créer
//  UNE voix personnalisée (voice_…) stockée dans ton projet Gemini, puis de la
//  réutiliser partout. Kira la crée toute seule, une seule fois.
//  Si la création échoue, on garde la voix prédéfinie choisie (aucune panne).
// ═══════════════════════════════════════════

const CLE_VOIX_DESIGNEE = 'kira_voix_designee';
// Google (HTTP 400 constaté sur l'appareil) : « Model 'gemini-3.8-flash-lite-tts' does not support
// Prompted Voice Design. Omit 'model' to use the default. » → on n'envoie PAS de modèle à la création,
// et on synthétise ensuite avec le modèle complet de la doc Voice design (exemple officiel).
const MODELE_VOIX_DESIGNEE = 'gemini-3.8-flash-tts';
const VERSION_CREATION_VOIX = 2; // les échecs enregistrés par une version plus ancienne sont ignorés
const DESCRIPTION_VOIX_KIRA =
  'A warm, friendly French woman in her early thirties with a natural Parisian accent, a clear and steady voice, gently playful and smiling, with precise diction.';
const DELAI_NOUVELLE_TENTATIVE_VOIX_MS = 24 * 3600 * 1000;

let voixDesigneeMemo; // undefined = pas encore lue ; null = aucune ; {id, model} = utilisable
const diagVoix = { etat: 'inconnue', erreur: null };

export function getDiagVoixKira() { return { ...diagVoix }; }

function chercherIdVoix(objet) {
  if (!objet) return null;
  if (typeof objet === 'string') {
    const m = /voice_[A-Za-z0-9_-]+/.exec(objet);
    return m ? m[0] : null;
  }
  if (typeof objet === 'object') {
    for (const v of Object.values(objet)) {
      if (v && typeof v === 'object' && v.data && v.mime_type) continue; // ignore l'audio d'aperçu
      const id = chercherIdVoix(v);
      if (id) return id;
    }
  }
  return null;
}

async function lireVoixDesignee() {
  if (voixDesigneeMemo !== undefined) return voixDesigneeMemo;
  const stockee = await getData(CLE_VOIX_DESIGNEE);
  voixDesigneeMemo = stockee?.id ? { id: stockee.id, model: stockee.model || MODELE_VOIX_DESIGNEE } : null;
  diagVoix.etat = voixDesigneeMemo ? 'personnalisee' : 'standard';
  if (!voixDesigneeMemo && stockee?.erreur) diagVoix.erreur = stockee.erreur;
  return voixDesigneeMemo;
}

/**
 * S'assure que la voix personnalisée de Kira existe (la crée au besoin, une seule
 * fois). `forcer` ignore le délai d'attente après un échec et en crée une nouvelle.
 * Retourne {id, model} ou null (→ voix prédéfinie).
 */
export async function assurerVoixKira({ forcer = false } = {}) {
  const keys = await getAllApiKeys();
  const apiKey = keys?.gemini;
  if (!apiKey) return null;

  if (!forcer) {
    const deja = await lireVoixDesignee();
    if (deja) return deja;
    const stockee = await getData(CLE_VOIX_DESIGNEE);
    if (stockee?.echecT && stockee.v === VERSION_CREATION_VOIX && Date.now() - stockee.echecT < DELAI_NOUVELLE_TENTATIVE_VOIX_MS) return null;
  }

  const variantes = [
    { gender: 'female', language_code: 'fr-FR' },
    { gender: 'female' }, // au cas où fr-FR serait refusé
  ];
  let derniereErreur = null;
  for (const v of variantes) {
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/voices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify({
          store: true,
          voice: { type: 'prompted', display_name: 'Kira', ...v, prompted: { input: DESCRIPTION_VOIX_KIRA } },
        }),
      });
      const texte = await res.text();
      if (!res.ok) { derniereErreur = `HTTP ${res.status} ${texte.replace(/\s+/g, ' ').slice(0, 140)}`; continue; }
      let json = null;
      try { json = JSON.parse(texte); } catch (e) { /* réponse non JSON */ }
      const id = chercherIdVoix(json);
      if (!id) { derniereErreur = 'réponse sans identifiant de voix'; continue; }
      voixDesigneeMemo = { id, model: MODELE_VOIX_DESIGNEE };
      await setData(CLE_VOIX_DESIGNEE, { id, model: MODELE_VOIX_DESIGNEE, creeLe: Date.now() });
      diagVoix.etat = 'personnalisee';
      diagVoix.erreur = null;
      return voixDesigneeMemo;
    } catch (e) {
      derniereErreur = e.message;
    }
  }
  voixDesigneeMemo = null;
  diagVoix.etat = 'standard';
  diagVoix.erreur = derniereErreur;
  await setData(CLE_VOIX_DESIGNEE, { echecT: Date.now(), erreur: derniereErreur, v: VERSION_CREATION_VOIX });
  return null;
}

// ═══════════════════════════════════════════
//  Génération audio (octets WAV)
// ═══════════════════════════════════════════

/** Appelle Gemini TTS pour UN texte et retourne les octets d'un fichier WAV, ou
 * null (pas de clé, quota, réseau, réponse inattendue…) — jamais d'exception. */
async function genererOctetsGeminiUneFois(texte) {
  const keys = await getAllApiKeys();
  const apiKey = keys?.gemini;
  if (!apiKey) return null;

  try {
    const voixId = await getVoixGeminiChoisie();
    const designee = await lireVoixDesignee();
    // Voix personnalisée : on utilise le modèle pour lequel elle a été créée. Sinon, voix
    // prédéfinie : on se tient au 1er modèle qui a répondu (voir lot 125).
    const ordre = designee ? [designee.model] : (modeleTtsMemorise ? [modeleTtsMemorise] : MODELES_TTS);
    const configVoix = designee
      ? { voiceConfig: { voice: designee.id } }
      : { voiceConfig: { prebuiltVoiceConfig: { voiceName: voixId } } };

    let partieAudio = null;
    for (const modele of ordre) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: texte }] }],
              generationConfig: { responseModalities: ['AUDIO'], speechConfig: configVoix },
            }),
          }
        );
        if (!res.ok) {
          if (res.status === 404 || res.status === 400) {
            if (designee) {
              // voix personnalisée refusée (supprimée ?) : on l'oublie, la voix prédéfinie prend le relais
              voixDesigneeMemo = null;
              diagVoix.etat = 'standard';
              diagVoix.erreur = `voix personnalisée refusée (HTTP ${res.status})`;
              await setData(CLE_VOIX_DESIGNEE, { echecT: Date.now(), erreur: diagVoix.erreur, v: VERSION_CREATION_VOIX });
            } else modeleTtsMemorise = null;
          }
          continue;
        }
        const json = await res.json();
        const partie = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (partie?.data) { partieAudio = partie; if (!designee) modeleTtsMemorise = modele; break; }
      } catch (e) { /* réseau : on réessaiera */ }
    }
    if (!partieAudio?.data) return null;

    const correspondanceFrequence = /rate=(\d+)/.exec(partieAudio.mimeType || '');
    const frequence = correspondanceFrequence ? parseInt(correspondanceFrequence[1], 10) : 24000;
    const octets = base64ParaUint8Array(partieAudio.data);
    // Les modèles 3.8 renvoient déjà un vrai fichier WAV (en-tête « RIFF ») ;
    // l'ancien modèle renvoyait du PCM brut auquel il faut ajouter l'en-tête.
    const dejaWav = octets.length > 44 && octets[0] === 0x52 && octets[1] === 0x49 && octets[2] === 0x46 && octets[3] === 0x46;
    return dejaWav ? octets : construireWav(octets, frequence);
  } catch (e) {
    return null;
  }
}

/** Jusqu'à 3 essais (pauses de 1,5 s puis 3,5 s) : on préfère attendre un peu
 * plutôt que de lire un morceau avec une autre voix. */
async function genererOctetsGemini(texte) {
  for (const pause of [0, 1500, 3500]) {
    if (pause) await new Promise(r => setTimeout(r, pause));
    const octets = await genererOctetsGeminiUneFois(texte);
    if (octets) return octets;
  }
  return null;
}

/** Version « fichier » (lecture en direct) : écrit le WAV dans le cache et retourne l'URI. */
async function genererAudioGemini(texte, indexSegment) {
  const octets = await genererOctetsGemini(texte);
  if (!octets) return null;
  try {
    // un nom de fichier par segment : le pré-chargement du suivant n'écrase jamais
    // un fichier encore en cours de lecture
    const fichier = new File(Paths.cache, `kira_voix_${indexSegment % 5}.wav`);
    try { await fichier.delete(); } catch (e) { /* n'existait pas encore */ }
    await fichier.create();
    await fichier.write(octets);
    return fichier.uri;
  } catch (e) {
    return null;
  }
}

/** Cherche le bloc « data » d'un WAV : { debut, taille } ou null. */
function trouverDonneesWav(octets) {
  if (!octets || octets.length < 44) return null;
  const vue = new DataView(octets.buffer, octets.byteOffset, octets.byteLength);
  let pos = 12;
  while (pos + 8 <= octets.length) {
    const id = String.fromCharCode(octets[pos], octets[pos + 1], octets[pos + 2], octets[pos + 3]);
    let taille = vue.getUint32(pos + 4, true);
    if (id === 'data') {
      if (taille === 0 || pos + 8 + taille > octets.length) taille = octets.length - (pos + 8); // en-tête « flux » ou tronqué
      return { debut: pos + 8, taille };
    }
    pos += 8 + taille + (taille % 2);
  }
  return null;
}

/** Colle plusieurs WAV (24 kHz mono 16 bits) en un seul, avec une courte pause entre eux. */
function assemblerWav(listeWav, pauseMs = 350) {
  const morceaux = listeWav.map(trouverDonneesWav);
  if (morceaux.some(m => !m)) return null;
  const octetsPause = Math.round(24000 * 2 * (pauseMs / 1000)) & ~1;
  const total = morceaux.reduce((t, m) => t + m.taille, 0) + octetsPause * (listeWav.length - 1);
  const pcm = new Uint8Array(total);
  let pos = 0;
  morceaux.forEach((m, i) => {
    pcm.set(listeWav[i].subarray(m.debut, m.debut + m.taille), pos);
    pos += m.taille;
    if (i < listeWav.length - 1) pos += octetsPause; // silence (octets à 0)
  });
  return construireWav(pcm, 24000);
}

function dureeWavSecondes(octets) {
  const m = trouverDonneesWav(octets);
  return m ? m.taille / 48000 : 0;
}

/** LOT 125 — autorise la lecture écran éteint / appli en arrière-plan. Le plugin
 * expo-audio (app.json) déclare déjà le service Android correspondant. */
async function configurerLectureArrierePlan() {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
  } catch (e) { /* non bloquant : la lecture en premier plan marche quand même */ }
}

/** Libère le lecteur audio unique de la lecture en cours. */
function libererLecteur() {
  if (lecteurAudioActuel) {
    try { lecteurAudioActuel.pause(); lecteurAudioActuel.release(); } catch (e) { /* déjà relâché */ }
    lecteurAudioActuel = null;
  }
}

/** Joue un fichier audio local et attend la fin de la lecture (Promise).
 * Résout immédiatement sans jouer si `session` ne correspond plus à la
 * lecture en cours (annulée entre-temps par arreterVoixKira()).
 *
 * LOT 125 — UN SEUL lecteur pour toute la lecture (les segments s'enchaînent avec
 * `replace`) : si on en recréait un à chaque segment, Android arrêterait le service
 * de lecture entre deux segments et, écran éteint, interdirait de le redémarrer
 * (le son s'arrêterait). `setActiveForLockScreen` rattache le lecteur à une
 * notification média, ce qui maintient la lecture quand l'écran s'éteint. */
function jouerFichierEtAttendre(uri, session) {
  return new Promise(resolve => {
    if (session !== sessionActuelle) { resolve(); return; }
    let termine = false;
    let abonnement = null;
    let garde = null;
    const finir = () => {
      if (termine) return;
      termine = true;
      try { abonnement?.remove(); } catch (e) { /* rien */ }
      clearTimeout(garde);
      resolve();
    };
    try {
      let lecteur = lecteurAudioActuel;
      if (lecteur) {
        lecteur.replace({ uri });
      } else {
        lecteur = createAudioPlayer({ uri });
        lecteurAudioActuel = lecteur;
        try { lecteur.setActiveForLockScreen(true, { title: 'Kira', artist: 'Ton assistante' }); } catch (e) { /* sans service : lecture au premier plan seulement */ }
      }
      const debut = Date.now();
      let aCommence = false;
      // ⚠️ Limite connue d'expo-audio (issue GitHub expo/expo#41852) : sur
      // certains appareils, après un usage répété, l'évènement
      // "didJustFinish" peut cesser de se déclencher. D'où le garde-fou de 25 min.
      abonnement = lecteur.addListener('playbackStatusUpdate', status => {
        if (status.playing) aCommence = true;
        // on ignore un « fini » périmé hérité du segment précédent (juste après replace)
        if (status.didJustFinish && (aCommence || Date.now() - debut > 1500)) finir();
      });
      garde = setTimeout(finir, 25 * 60 * 1000); // garde-fou : un fichier de briefing peut durer plusieurs minutes
      lecteur.play();
    } catch (e) {
      finir();
    }
  });
}

/** Lit un texte avec la voix système du téléphone et attend la fin (Promise) —
 * utilisé aussi bien en repli complet qu'en repli ponctuel pour un seul
 * segment dont la génération Gemini aurait échoué en cours de route. */
function directParExpoSpeech(texte, session) {
  return new Promise(resolve => {
    if (session !== sessionActuelle) { resolve(); return; }
    Speech.speak(texte, {
      language: 'fr-FR',
      onDone: resolve,
      onStopped: resolve,
      onError: resolve,
    });
  });
}

/**
 * Fait parler Kira avec la voix la plus naturelle disponible. Utilise
 * Gemini TTS si une clé Gemini est configurée dans l'app (Paramètres > IA
 * pour Kira), sinon la voix standard du téléphone — de façon totalement
 * transparente, sans jamais faire échouer la lecture.
 *
 * LOT 91 — découpe désormais le texte en segments et les enchaîne, avec
 * pré-chargement du segment suivant pendant la lecture du segment actuel.
 */
export async function parlerAvecVoixKira(texte, { onDebut, onFin } = {}) {
  arreterVoixKira();
  const session = ++sessionActuelle;
  enCoursDeLecture = true;
  onDebut?.();
  await configurerLectureArrierePlan(); // LOT 125 : lecture écran éteint

  const geminiDisponible = await voixNaturelleDisponible();
  if (!geminiDisponible) {
    await directParExpoSpeech(texte, session);
    if (session === sessionActuelle) { libererLecteur(); enCoursDeLecture = false; onFin?.(); }
    return;
  }

  // LOT 113 — premier segment COURT (1 à 2 phrases, ~100 caractères) : l'audio
  // arrive vite et Kira commence à parler, pendant que la suite se prépare.
  const segments = segmentsAvecDebutCourt(texte);

  // LOT 91 — délai de sécurité sur le tout premier segment seulement : si
  // Gemini met visiblement trop de temps à répondre (réseau lent ce
  // jour-là), on bascule sur la voix système pour TOUT le message plutôt
  // que de faire attendre David indéfiniment.
  await assurerVoixKira(); // LOT 126 : voix personnalisée (créée une seule fois, puis instantané)
  const premierSegmentPromesse = genererAudioGemini(segments[0], 0);
  const delaiDepasse = await Promise.race([
    premierSegmentPromesse.then(() => false),
    new Promise(resolve => setTimeout(() => resolve(true), DELAI_MAX_PREMIER_SEGMENT_MS)),
  ]);

  if (session !== sessionActuelle) return; // annulé entre-temps

  if (delaiDepasse) {
    // Gemini reste en cours en arrière-plan mais on ne l'attend plus — le
    // repli prend le relais pour tout le texte, pour cette fois.
    await directParExpoSpeech(texte, session);
    if (session === sessionActuelle) { libererLecteur(); enCoursDeLecture = false; onFin?.(); }
    return;
  }

  // LOT 116 — pré-génération « en fenêtre » : pendant qu'un segment est lu, les
  // DEUX suivants sont déjà en cours de génération. Avant, un seul segment
  // d'avance : si Gemini mettait plus de temps à générer un segment qu'il n'en
  // fallait pour lire le précédent, la voix s'arrêtait quelques secondes.
  const AVANCE = 2;
  const audios = [premierSegmentPromesse];
  const lancerJusqua = jusquIndex => {
    for (let k = audios.length; k <= Math.min(jusquIndex, segments.length - 1); k++) {
      audios[k] = genererAudioGemini(segments[k], k);
    }
  };
  lancerJusqua(AVANCE);

  for (let i = 0; i < segments.length; i++) {
    if (session !== sessionActuelle) return; // annulé entre-temps

    const uri = await audios[i];
    lancerJusqua(i + 1 + AVANCE);

    if (uri) {
      await jouerFichierEtAttendre(uri, session);
    } else {
      // Échec Gemini pour CE segment précis (rare, même après une nouvelle
      // tentative) — repli ponctuel, la suite continue en Gemini.
      await directParExpoSpeech(segments[i], session);
    }
  }

  if (session === sessionActuelle) {
    libererLecteur();
    enCoursDeLecture = false;
    onFin?.();
  }
}

export function arreterVoixKira() {
  sessionActuelle++; // invalide toute lecture séquentielle en cours
  Speech.stop();
  if (lecteurAudioActuel) {
    try { lecteurAudioActuel.pause(); lecteurAudioActuel.release(); } catch (e) { /* déjà arrêté */ }
    lecteurAudioActuel = null;
  }
  enCoursDeLecture = false;
}

export function voixKiraEnCours() {
  return enCoursDeLecture;
}


// ═══════════════════════════════════════════
//  LOT 121 — Audio PRÉPARÉ À L'AVANCE (briefing du matin)
//  On génère tous les segments d'un texte une bonne fois, dans des fichiers
//  durables du téléphone (dossier de l'appli, jamais envoyés ailleurs). La
//  lecture démarre ensuite instantanément et sans coupure possible.
// ═══════════════════════════════════════════

/** Génère l'audio de tout le texte et l'assemble en UN SEUL fichier WAV continu.
 *
 * Pourquoi un seul fichier ? Écran éteint, c'est le téléphone (pas l'appli) qui lit
 * le son : il n'a plus besoin que l'appli enchaîne des morceaux un par un. Et la
 * voix de Kira est celle du même fichier du début à la fin.
 *
 * Retourne { segments, complet, v } ; `complet` vaut null si la génération a échoué
 * (la lecture se fera alors en direct). */
export async function preparerAudioPersistant(texte, { dossier = 'briefing_audio', onProgres } = {}) {
  await assurerVoixKira(); // la voix de Kira doit exister AVANT de générer
  // morceaux de ≤ 900 caractères : assez courts pour éviter la coupure interne de ~500 jetons
  // signalée par Google, assez longs pour limiter le nombre de requêtes
  const segments = decouperEnSegments(texte, 900);
  const rep = new Directory(Paths.document, dossier);
  if (!rep.exists) rep.create({ idempotent: true });

  const octets = new Array(segments.length).fill(null);
  let faits = 0;
  const faire = async i => {
    let wav = await genererOctetsGemini(segments[i]);
    // coupure signalée par Google sur les longs textes : l'audio est bien trop court
    // pour le texte (≈ 15 caractères par seconde) → on refait en deux moitiés
    if (wav && segments[i].length > 300 && dureeWavSecondes(wav) < (segments[i].length / 15) * 0.55) {
      const moities = decouperEnSegments(segments[i], Math.ceil(segments[i].length / 2) + 40);
      const parties = [];
      for (const m of moities) parties.push(await genererOctetsGemini(m));
      const colle = parties.every(Boolean) ? assemblerWav(parties, 120) : null;
      if (colle) wav = colle;
    }
    octets[i] = wav;
    if (wav) { faits += 1; onProgres?.(faits, segments.length); }
  };

  // le 1er morceau est généré SEUL (il « installe » le modèle), puis 2 à la fois
  await faire(0);
  let suivant = 1;
  const ouvrier = async () => {
    while (true) {
      const i = suivant++;
      if (i >= segments.length) return;
      await faire(i);
    }
  };
  await Promise.all([ouvrier(), ouvrier()]);
  for (let i = 0; i < segments.length; i++) if (!octets[i]) await faire(i); // 2e passe pour les ratés

  if (!octets.every(Boolean)) return { segments, complet: null, v: 3 };
  const colle = assemblerWav(octets, 350);
  if (!colle) return { segments, complet: null, v: 3 };
  const fichier = new File(rep, 'briefing_complet.wav');
  try { if (fichier.exists) await fichier.delete(); } catch (e) { /* rien */ }
  await fichier.create();
  await fichier.write(colle);
  return { segments, complet: fichier.uri, v: 3 }; // v3 : fichier unique, voix personnalisée
}

/** Vrai si l'audio préparé existe encore sur le téléphone. */
export function audioPrepareValide(prep) {
  try {
    return prep?.v === 3 && !!prep?.complet && new File(prep.complet).exists;
  } catch (e) {
    return false;
  }
}

/** Lit l'audio préparé : UN fichier, lu de bout en bout par le téléphone. */
export async function parlerDepuisAudioPrepare(prep, { onDebut, onFin } = {}) {
  arreterVoixKira();
  const session = ++sessionActuelle;
  enCoursDeLecture = true;
  onDebut?.();
  await configurerLectureArrierePlan(); // LOT 125 : lecture écran éteint
  await jouerFichierEtAttendre(prep.complet, session);
  if (session === sessionActuelle) {
    libererLecteur();
    enCoursDeLecture = false;
    onFin?.();
  }
}
