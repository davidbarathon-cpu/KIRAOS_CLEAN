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
const DELAI_MAX_PREMIER_SEGMENT_MS = 10000; // au-delà, on abandonne Gemini pour ce message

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

/** Appelle Gemini TTS pour UN segment de texte et écrit le résultat en .wav
 * dans le cache (un fichier distinct par segment, pour ne pas écraser un
 * fichier encore en cours de lecture pendant le pré-chargement du suivant).
 * Retourne l'URI du fichier généré, ou null si indisponible pour une raison
 * quelconque (pas de clé, erreur réseau, réponse inattendue...) — jamais
 * d'exception qui remonte, le repli est toujours géré par l'appelant. */
async function genererAudioGeminiUneFois(texte, indexSegment, cible = null) {
  const keys = await getAllApiKeys();
  const apiKey = keys?.gemini;
  if (!apiKey) return null;

  try {
    const voixId = await getVoixGeminiChoisie();
    // LOT 125 — UNE SEULE voix : une fois qu'un modèle a répondu, on s'y tient. Avant,
    // un refus ponctuel (limite de débit) faisait basculer sur l'autre modèle, dont le
    // timbre est différent → deux voix qui alternaient. Le modèle de repli n'est
    // essayé que tant qu'aucun n'a encore répondu (ou si le modèle figé a disparu).
    const ordre = modeleTtsMemorise ? [modeleTtsMemorise] : MODELES_TTS;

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
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voixId } } },
              },
            }),
          }
        );
        if (!res.ok) {
          if (res.status === 404 || res.status === 400) modeleTtsMemorise = null; // modèle retiré : on rouvre le choix
          continue; // quota ou modèle indisponible : on tente le suivant (ou on réessaiera)
        }
        const json = await res.json();
        const partie = json?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
        if (partie?.data) { partieAudio = partie; modeleTtsMemorise = modele; break; }
      } catch (e) { /* réseau : on tente le modèle suivant */ }
    }
    if (!partieAudio?.data) return null;

    const correspondanceFrequence = /rate=(\d+)/.exec(partieAudio.mimeType || '');
    const frequence = correspondanceFrequence ? parseInt(correspondanceFrequence[1], 10) : 24000;
    const octets = base64ParaUint8Array(partieAudio.data);
    // Les modèles 3.8 renvoient déjà un vrai fichier WAV (en-tête « RIFF ») ;
    // l'ancien modèle renvoyait du PCM brut auquel il faut ajouter l'en-tête.
    const dejaWav = octets.length > 44 && octets[0] === 0x52 && octets[1] === 0x49 && octets[2] === 0x46 && octets[3] === 0x46;
    const octetsWav = dejaWav ? octets : construireWav(octets, frequence);

    // LOT 91 — un nom de fichier par segment (pas toujours le même), pour
    // que le pré-chargement du segment suivant n'écrase jamais le fichier
    // que le lecteur audio est potentiellement encore en train de lire.
    // LOT 121 — `cible` : fichier durable (briefing préparé à l'avance) ; sinon cache temporaire
    const fichier = cible || new File(Paths.cache, `kira_voix_${indexSegment % 5}.wav`);
    try { await fichier.delete(); } catch (e) { /* n'existait pas encore, rien à faire */ }
    await fichier.create();
    await fichier.write(octetsWav);
    return fichier.uri;
  } catch (e) {
    return null;
  }
}

/** LOT 116 — même chose, avec UNE nouvelle tentative après 1,5 s si Gemini a
 * échoué (limite de débit momentanée, coup de réseau) : évite de basculer
 * sur la voix du téléphone pour un simple hoquet. */
async function genererAudioGemini(texte, indexSegment, cible = null) {
  // LOT 125 — jusqu'à 3 essais (pauses de 1,5 s puis 3,5 s) : on préfère attendre un
  // peu plutôt que de lire un segment avec une autre voix.
  const pauses = [0, 1500, 3500];
  for (const pause of pauses) {
    if (pause) await new Promise(r => setTimeout(r, pause));
    const uri = await genererAudioGeminiUneFois(texte, indexSegment, cible);
    if (uri) return uri;
  }
  return null;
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
      // "didJustFinish" peut cesser de se déclencher. D'où le garde-fou de 3 min.
      abonnement = lecteur.addListener('playbackStatusUpdate', status => {
        if (status.playing) aCommence = true;
        // on ignore un « fini » périmé hérité du segment précédent (juste après replace)
        if (status.didJustFinish && (aCommence || Date.now() - debut > 1500)) finir();
      });
      garde = setTimeout(finir, 180000);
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

/** Génère l'audio de tout le texte (2 segments à la fois pour ménager la limite
 * de débit de Gemini). Retourne { segments, uris } ; une uri est null si ce
 * segment a échoué (il sera alors lu avec la voix du téléphone). */
export async function preparerAudioPersistant(texte, { dossier = 'briefing_audio', onProgres } = {}) {
  const segments = segmentsAvecDebutCourt(texte);
  const rep = new Directory(Paths.document, dossier);
  if (!rep.exists) rep.create({ idempotent: true });
  const uris = new Array(segments.length).fill(null);
  let faits = 0;
  const faire = async i => {
    uris[i] = await genererAudioGemini(segments[i], i, new File(rep, `seg_${i}.wav`));
    if (uris[i]) { faits += 1; onProgres?.(faits, segments.length); }
  };

  // LOT 125 — le 1er segment est généré SEUL : c'est lui qui fixe le modèle de voix pour
  // tout le briefing (sinon deux segments en parallèle pouvaient choisir deux modèles).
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
  // 2e passe, un par un, pour les segments qui auraient échoué
  for (let i = 0; i < segments.length; i++) if (!uris[i]) await faire(i);
  return { segments, uris, v: 2 }; // v2 : une seule voix (les audios v1, à voix mélangées, sont refaits)
}

/** Vrai si tous les fichiers audio préparés existent encore sur le téléphone. */
export function audioPrepareValide(prep) {
  try {
    return prep?.v === 2 && !!prep?.uris?.length && prep.uris.length === prep.segments?.length && prep.uris.every(u => u && new File(u).exists);
  } catch (e) {
    return false;
  }
}

/** Lit un audio préparé (voir preparerAudioPersistant), segment après segment. */
export async function parlerDepuisAudioPrepare(prep, { onDebut, onFin } = {}) {
  arreterVoixKira();
  const session = ++sessionActuelle;
  enCoursDeLecture = true;
  onDebut?.();
  await configurerLectureArrierePlan(); // LOT 125 : lecture écran éteint
  for (let i = 0; i < prep.segments.length; i++) {
    if (session !== sessionActuelle) return; // annulé entre-temps
    const uri = prep.uris[i];
    if (uri) await jouerFichierEtAttendre(uri, session);
    else await directParExpoSpeech(prep.segments[i], session);
  }
  if (session === sessionActuelle) {
    libererLecteur();
    enCoursDeLecture = false;
    onFin?.();
  }
}
