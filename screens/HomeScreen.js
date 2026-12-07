// ═══════════════════════════════════════════
//  HOMESCREEN.JS — Journal de bord (accueil)
//  MISE À JOUR LOT 5 : Traduction, Musique, Réveil,
//  Domotique + bouton Paramètres maintenant fonctionnel
//  MISE À JOUR LOT 31 : les modules personnalisés créés
//  par l'utilisateur (Paramètres → Modules → Créer un
//  module) apparaissent désormais dans cette même grille,
//  mélangés avec les modules natifs de l'app.
// ═══════════════════════════════════════════

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Chip, KiraFAB, ModuleCard, ProgressRing, SectionLabel } from '../components/Shared';
import { AuroraBackground, couleursFond } from '../components/AuroraBackground'; // LOT 98
import { FadeIn, GlassCard } from '../components/GlassCard'; // LOT 98
import { VisuelCarte } from '../components/VisuelCarte'; // LOT 118
import { separerModulesSuggeres } from '../utils/modulesDynamiques'; // LOT 75
import { analyzeContext, generatePredictions } from '../utils/kiraBrain';
import { getRappelsHabitudes } from '../utils/kiraRappelsHabitudes'; // LOT 87
import { getData, setData } from '../utils/storage';
import { getSanteDuJour } from '../utils/santeManager';
import { getTheme, KIRA_STATE_COLORS, KIRA_STATE_LABELS, PALETTE } from '../utils/theme';
import { useKiraTheme } from '../utils/useTheme';
import { getCustomModules, versEntreeModuleAccueil } from '../utils/customModules';
import { getAllApiKeys } from '../utils/apiKeys';
import { getMeteoReelle } from '../utils/weatherCaller';
import { cacherMeteoPourWidget, refreshKiraWidget } from '../utils/widgetUpdater';
import { genererTexteBriefing, genererTexteBriefingSoir, lireBriefing } from '../utils/kiraBriefing';
import { getResumeActivitePourBriefing } from '../utils/kiraActiviteRecente'; // LOT 74
import { getDictonDuJour } from '../utils/dictons';
import { preparerBriefingAutomatiquement } from '../utils/briefingMatin'; // LOT 121
import { yATilDesNouveautesNonVues } from '../utils/nouveautes'; // LOT 85

const TOUS_MODULES = [
  { id: 'agenda',     icon: '📅', label: 'Agenda',         desc: 'Mes événements',     color: PALETTE.purple,  screen: 'Agenda' },
  { id: 'sante',      icon: '❤️', label: 'Santé',          desc: 'Activité & bien-être', color: PALETTE.pink,   screen: 'Sante' },
  { id: 'guitare',    icon: '🎸', label: 'Guitare & Chant', desc: 'Exercices musicaux',  color: PALETTE.orange,  screen: 'Guitare' },
  { id: 'cuisine',    icon: '🍳', label: 'Cuisine',         desc: 'Recettes du jour',    color: '#F97316',       screen: 'Cuisine' },
  { id: 'courses',    icon: '🛒', label: 'Courses',         desc: 'Liste de provisions', color: PALETTE.green,   screen: 'Courses' },
  { id: 'meteo',      icon: '⛅', label: 'Météo',           desc: 'Prévisions & lune',   color: PALETTE.blue,    screen: 'Meteo' },
  { id: 'horoscope',  icon: '✨', label: 'Horoscope',       desc: 'Prévisions du jour',  color: PALETTE.magenta, screen: 'Horoscope' },
  { id: 'notes',      icon: '📝', label: 'Notes',           desc: 'Mes pense-bêtes',     color: PALETTE.violet,  screen: 'Notes' },
  { id: 'potager',    icon: '🌱', label: 'Potager',         desc: 'Mon jardin',          color: '#22C55E',       screen: 'Potager' },
  { id: 'parking',    icon: '🅿️', label: 'Parking',        desc: 'Position voiture',    color: PALETTE.cyan,    screen: 'Parking' },
  { id: 'actualites', icon: '📰', label: 'Actualités',      desc: 'News du jour',        color: '#8B78FF',       screen: 'Actualites' },
  { id: 'traduction', icon: '🌍', label: 'Traduction',      desc: 'Traducteur',          color: PALETTE.teal,    screen: 'Traduction' },
  { id: 'reveil',     icon: '⏰', label: 'Réveil',          desc: 'Mes alarmes',         color: PALETTE.yellow,  screen: 'Reveil' },
  { id: 'domotique',  icon: '🏠', label: 'Domotique',       desc: 'Maison connectée',    color: '#64748B',       screen: 'Domotique' },
  { id: 'humeur',     icon: '😊', label: 'Humeur',          desc: 'Ton ressenti du jour', color: '#EC4899',      screen: 'Humeur' },
  { id: 'minuteur',   icon: '⏱️', label: 'Minuteur',        desc: 'Pomodoro & focus',    color: PALETTE.pink,   screen: 'Minuteur' },
  { id: 'meditation', icon: '🧘', label: 'Méditation',      desc: 'Séances guidées',     color: PALETTE.violet, screen: 'Meditation' },
  { id: 'objectifs',  icon: '🎯', label: 'Objectifs',       desc: 'Suivi & progression', color: PALETTE.blue,   screen: 'Objectifs' },
  { id: 'budget',     icon: '💰', label: 'Budget',          desc: 'Finances du mois',    color: PALETTE.green,  screen: 'Budget' },
];

export default function HomeScreen({ navigation }) {
  const theme = useKiraTheme();
  const [sante, setSante] = useState({});
  const [cerclesVisibles, setCerclesVisibles] = useState(['pas', 'eau', 'kcal', 'som']); // LOT 79
  const [recherche, setRecherche] = useState(''); // LOT 85
  const [modulesEpingles, setModulesEpingles] = useState([]); // LOT 85
  const [messageEpingle, setMessageEpingle] = useState(null); // LOT 85
  const [nouveautesNonVues, setNouveautesNonVues] = useState(false); // LOT 85
  const [agenda, setAgenda] = useState([]);
  const [kiraState, setKiraState] = useState('flow');
  const [predictions, setPredictions] = useState([]);
  // BUGFIX (lot 65) : avant, le dicton était tiré au hasard à chaque ouverture de
  // l'écran (Math.random()) — avec peu d'entrées, il semblait souvent identique.
  // Il est maintenant fixé une fois par jour, comme dans le widget.
  const dicton = getDictonDuJour();
  const [refreshing, setRefreshing] = useState(false);
  const [now, setNow] = useState(new Date());
  const [modulesActifs, setModulesActifs] = useState(TOUS_MODULES.map(m => m.id));
  const [modulesPersonnalises, setModulesPersonnalises] = useState([]);
  const [meteo, setMeteo] = useState({ temp: null, icon: '⛅' });
  const [briefingEnCours, setBriefingEnCours] = useState(false);
  const [modeEco, setModeEco] = useState(false);
  const dernierAppelMeteo = useRef(0);

  const QUINZE_MINUTES_MS = 15 * 60 * 1000;

  const chargerMeteo = useCallback(async () => {
    // Cache simple : on ne rappelle l'API que si plus de 15 minutes se sont
    // écoulées depuis le dernier appel — l'accueil revient en focus très
    // souvent (à chaque retour depuis un module), pas besoin de re-vérifier
    // la météo à chaque fois.
    const maintenant = Date.now();
    if (maintenant - dernierAppelMeteo.current < QUINZE_MINUTES_MS && meteo.temp !== null) {
      return;
    }
    dernierAppelMeteo.current = maintenant;

    const [profil, keys] = await Promise.all([getData('profil'), getAllApiKeys()]);
    const ville = profil?.ville || 'Villeneuve-sur-Lot';
    const data = await getMeteoReelle(ville, keys?.openweathermap);
    setMeteo({ temp: data.temp, icon: data.icon });
    // lot 41 : garde une copie fraîche pour que le widget écran d'accueil
    // puisse l'afficher sans refaire son propre appel réseau
    cacherMeteoPourWidget({ temp: data.temp, icon: data.icon });
    refreshKiraWidget();
  }, [meteo.temp]);

  const loadData = useCallback(async () => {
    const [s, a, m, customs, cercles, epingles] = await Promise.all([
      getSanteDuJour(),
      getData('agenda'),
      getData('modules_actifs'),
      getCustomModules(),
      getData('sante_cercles_visibles'), // LOT 79 — même réglage que l'écran Santé
      getData('modules_epingles'), // LOT 85
    ]);
    setSante(s || {});
    setAgenda(a || []);
    setCerclesVisibles(Array.isArray(cercles) && cercles.length ? cercles : ['pas', 'eau', 'kcal', 'som']);
    setModulesEpingles(Array.isArray(epingles) ? epingles : []);
    yATilDesNouveautesNonVues().then(setNouveautesNonVues); // LOT 85
    if (m && m.length) setModulesActifs(m);
    setModulesPersonnalises(customs);
    const heureStr = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    setKiraState(analyzeContext(a || [], s || {}, heureStr));
    // LOT 87 — ajoute d'éventuels rappels d'habitudes (poids, guitare,
    // méditation) à la suite des prédictions habituelles.
    const predictionsBase = generatePredictions(a || [], s || {}, heureStr);
    getRappelsHabitudes().then(rappels => setPredictions([...predictionsBase, ...rappels]));
    chargerMeteo();
    // lot 41 : agenda/santé viennent de changer de valeur → widget à jour
    refreshKiraWidget();
  }, [chargerMeteo]);

  // CORRECTIF LOT 39 : resynchronise l'horloge à chaque retour sur cet
  // écran, pas seulement via le setInterval de 30s — sans ça, après un
  // passage en arrière-plan prolongé (les setInterval sont suspendus par
  // Android pendant ce temps), l'horloge affichait l'heure figée du moment
  // où l'app avait été quittée, jusqu'à la prochaine bascule du minuteur.
  useFocusEffect(useCallback(() => { loadData(); setNow(new Date()); }, [loadData]));

  useEffect(() => {
    getData('prefs').then(p => setModeEco(!!p?.modeEco));
  }, []);

  // LOT 121 — le matin, prépare en silence le briefing (texte + voix) pour
  // qu'il soit prêt à lire dès que tu l'ouvres. Attend 8 s que l'accueil soit
  // bien chargé (météo, mise à jour) avant de lancer les appels réseau.
  useEffect(() => {
    // LOT 128 : 3 s après l'ouverture, ET à chaque retour dans l'app (téléphone
    // déverrouillé alors que Kira dormait en arrière-plan) — avant, seul le
    // démarrage à froid déclenchait la préparation, donc rien le matin si
    // Kira était déjà « ouverte » depuis la veille.
    const t = setTimeout(() => { preparerBriefingAutomatiquement(); }, 3000);
    const abo = AppState.addEventListener('change', etat => {
      if (etat === 'active') preparerBriefingAutomatiquement();
    });
    return () => { clearTimeout(t); abo.remove(); };
  }, []);

  useEffect(() => {
    // Mode Éco (lot 50) : l'horloge se rafraîchit moins souvent (2 min
    // au lieu de 30s) — un détail, mais ça évite un rendu inutile toutes
    // les 30 secondes en continu sur l'écran le plus visité de l'app.
    const iv = setInterval(() => setNow(new Date()), modeEco ? 120000 : 30000);
    return () => clearInterval(iv);
  }, [modeEco]);

  const heure = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const kColor = KIRA_STATE_COLORS[kiraState];
  const kLabel = KIRA_STATE_LABELS[kiraState];

  const lancerBriefing = async () => {
    if (briefingEnCours) {
      lireBriefing(''); // toggle : arrête la lecture en cours
      setBriefingEnCours(false);
      return;
    }
    const [profil, activite] = await Promise.all([getData('profil'), getResumeActivitePourBriefing()]);
    const prenom = profil?.prenom || profil?.nom || '';
    // LOT 87 — après 18h, le même bouton lit le résumé du soir plutôt que
    // le briefing matinal : un seul point d'entrée qui s'adapte au moment
    // de la journée, plutôt que d'ajouter un deuxième bouton à côté.
    const estLeSoir = parseInt(heure, 10) >= 18;
    const texte = estLeSoir
      ? genererTexteBriefingSoir({ prenom, activite, sante, dicton })
      : genererTexteBriefing({ prenom, heure, kiraState, meteo, agenda, sante, dicton, activite });
    lireBriefing(texte, {
      onDebut: () => setBriefingEnCours(true),
      onFin: () => setBriefingEnCours(false),
    });
  };

  const modulesAffiches = TOUS_MODULES.filter(m => modulesActifs.includes(m.id));
  // Les modules personnalisés s'ajoutent toujours à la grille (pas de filtre
  // modulesActifs sur eux — l'utilisateur les supprime depuis le constructeur
  // s'il n'en veut plus, plutôt que de les "désactiver" temporairement, ce qui
  // ajouterait une case de complexité inutile pour un module qu'il a lui-même créé).
  const modulesPersonnalisesAffiches = modulesPersonnalises.map(versEntreeModuleAccueil);
  const tousLesModulesAffiches = [...modulesAffiches, ...modulesPersonnalisesAffiches];

  // LOT 85 — bascule l'épinglage d'un module en restant appuyé dessus.
  // Limité à 6 favoris : au-delà, ça perd son intérêt (l'idée est d'avoir
  // ses quelques modules du quotidien tout en haut, pas de tout épingler).
  const MAX_EPINGLES = 6;
  const toggleEpingle = async id => {
    const dejaEpingle = modulesEpingles.includes(id);
    if (!dejaEpingle && modulesEpingles.length >= MAX_EPINGLES) {
      setMessageEpingle(`Maximum ${MAX_EPINGLES} favoris — désépingle-en un d'abord.`);
      setTimeout(() => setMessageEpingle(null), 2500);
      return;
    }
    const misAJour = dejaEpingle ? modulesEpingles.filter(x => x !== id) : [...modulesEpingles, id];
    setModulesEpingles(misAJour);
    await setData('modules_epingles', misAJour);
    setMessageEpingle(dejaEpingle ? '☆ Retiré des favoris' : '⭐ Ajouté aux favoris');
    setTimeout(() => setMessageEpingle(null), 1500);
  };

  // LOT 85 — recherche simple par nom/description, insensible à la casse et
  // aux accents (pratique vu le nombre de modules : "meteo" doit trouver
  // "Météo"). Les modules personnalisés sont inclus dans la recherche.
  const normaliser = txt => txt.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const rechercheNormalisee = normaliser(recherche.trim());
  const modulesTrouves = rechercheNormalisee
    ? tousLesModulesAffiches.filter(m => normaliser(m.label).includes(rechercheNormalisee) || normaliser(m.desc || '').includes(rechercheNormalisee))
    : [];

  const modulesEpinglesAffiches = tousLesModulesAffiches.filter(m => modulesEpingles.includes(m.id));
  // LOT 75 — modules qui remontent selon le moment de la journée (demande
  // du tout premier cahier des charges). "heure" (déjà calculée plus haut
  // pour l'horloge) est au format "HH:MM" — on en extrait juste les heures.
  // LOT 85 — les modules épinglés sont retirés d'ici : ils ont leur propre
  // section "⭐ Favoris" tout en haut, pas besoin de les voir deux fois.
  const modulesNonEpingles = tousLesModulesAffiches.filter(m => !modulesEpingles.includes(m.id));
  const { suggeres: modulesSuggeres, autres: modulesRestants } = separerModulesSuggeres(modulesNonEpingles, parseInt(heure, 10));

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      {/* LOT 98 — fond aurore animé : couleurs selon thème, météo et heure */}
      <AuroraBackground
        colors={couleursFond(theme, meteo.icon, new Date().getHours())}
        animated={theme.fondAnime}
        intensity={theme.effetsVerre === false ? 0.35 : 1}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 110 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await loadData(); setRefreshing(false); }} tintColor={theme.accent} />}
      >
        {/* HEADER */}
        <View style={[styles.header, { backgroundColor: theme.surface + 'CC', borderColor: theme.accent + '44' }]}>
          <View style={styles.headerRow}>
            <View>
              <Text style={[styles.kiraLabel, { color: kColor }]}>KIRA OS · {kLabel}</Text>
              <Text style={[styles.clock, { textShadowColor: theme.accent, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } }]}>{heure}</Text>
              <Text style={styles.dateStr}>{dateStr}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity
                style={[styles.meteoBadge, { backgroundColor: theme.accent + '15', borderColor: theme.accent + '28' }]}
                onPress={() => navigation.navigate('Meteo')}
              >
                <Text style={{ fontSize: 20 }}>{meteo.icon}</Text>
                <Text style={[styles.meteoTemp, { color: theme.accent }]}>{meteo.temp !== null ? `${meteo.temp}°` : '...'}</Text>
              </TouchableOpacity>
              {/* LOT 85 — accès au journal des nouveautés, avec petit badge tant que David ne l'a pas ouvert */}
              <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Nouveautes')}>
                <Text style={{ fontSize: 16 }}>🆕</Text>
                {nouveautesNonVues && <View style={styles.badgeNouveaute} />}
              </TouchableOpacity>
              <TouchableOpacity style={styles.settingsBtn} onPress={() => navigation.navigate('Parametres')}>
                <Text style={{ fontSize: 16 }}>⚙️</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={[styles.stateBar, { backgroundColor: kColor + '15', borderColor: kColor + '30' }]}>
            <View style={[styles.statePulse, { backgroundColor: kColor }]} />
            <Text style={styles.stateText}>
              Kira en mode <Text style={{ color: kColor, fontWeight: '700' }}>{kLabel}</Text>
            </Text>
            <TouchableOpacity onPress={lancerBriefing} style={styles.briefingBtn}>
              <Text style={{ fontSize: 12 }}>{briefingEnCours ? '⏹' : (parseInt(heure, 10) >= 18 ? '🌙' : '🎙️')}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.ringsRow}>
            {[
              { id: 'pas', v: sante.pas || 0, max: sante.oP || 10000, c: PALETTE.blue,   l: `${Math.round((sante.pas || 0) / 1000)}k`, lab: 'Pas' },
              { id: 'eau', v: sante.eau || 0, max: sante.oEau || 2.5, c: PALETTE.teal,   l: `${sante.eau || 0}L`,                      lab: 'Eau' },
              { id: 'kcal', v: sante.cal || 0, max: sante.oCal || 2200, c: PALETTE.orange, l: `${sante.cal || 0}`,                       lab: 'kcal' },
              { id: 'som', v: sante.som || 0, max: sante.oSom || 8,   c: PALETTE.violet, l: `${sante.som || 0}h`,                      lab: 'Sommeil' },
            ].filter(r => cerclesVisibles.includes(r.id)).map(r => (
              <View key={r.lab} style={styles.ringItem}>
                <ProgressRing value={r.v} max={r.max} color={r.c} size={50} label={r.l} />
                <Text style={styles.ringLabel}>{r.lab}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.content}>
          {/* LOT 118 — Bouton du briefing : météo, agenda, horoscope, actus, dicton + humour */}
          {(() => {
            const hh = parseInt(heure, 10);
            const soir = hh >= 18;
            return (
              <TouchableOpacity activeOpacity={0.9} onPress={() => navigation.navigate('Briefing')} style={styles.briefingCarte}>
                <VisuelCarte couleur="#FFB020" emoji={soir ? '🌙' : '☀️'} hauteur={92}>
                  <Text style={styles.briefingCarteTitre}>{hh < 12 ? 'Mon briefing du matin' : soir ? 'Mon résumé du soir' : 'Mon briefing du jour'}</Text>
                  <Text style={styles.briefingCarteSous}>Météo · Agenda · Horoscope · Actus · Dicton · et une blague 😄</Text>
                </VisuelCarte>
              </TouchableOpacity>
            );
          })()}

          {/* LOT 85 — Recherche de module, pratique vu le nombre de modules
              disponibles (retrouver "Potager" ou "Traduction" sans scroller). */}
          <GlassCard color={theme.accent} base={theme.surface} enabled={theme.effetsVerre !== false} glow={false} radius={14} style={{ marginTop: 4 }} contentStyle={styles.rechercheContent}>
            <Text style={{ fontSize: 15 }}>🔍</Text>
            <TextInput
              style={styles.rechercheInput}
              placeholder="Chercher un module..."
              placeholderTextColor="#666677"
              value={recherche}
              onChangeText={setRecherche}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {recherche.length > 0 && (
              <TouchableOpacity onPress={() => setRecherche('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <Text style={{ color: '#aaa', fontSize: 13 }}>✕</Text>
              </TouchableOpacity>
            )}
          </GlassCard>

          {messageEpingle && <Text style={[styles.messageEpingle, { color: theme.accent }]}>{messageEpingle}</Text>}

          {rechercheNormalisee ? (
            // ── Résultats de recherche : remplace tout le reste tant qu'on cherche ──
            <>
              <SectionLabel style={{ marginTop: 14, marginBottom: 10 }}>
                Résultats ({modulesTrouves.length})
              </SectionLabel>
              {modulesTrouves.length === 0 ? (
                <Text style={styles.emptyRecherche}>Aucun module ne correspond à "{recherche}".</Text>
              ) : (
                <View style={styles.modulesGrid}>
                  {modulesTrouves.map(m => (
                    <ModuleCard
                      key={m.id}
                      icon={m.icon} label={m.label} desc={m.desc} color={m.color} theme={theme}
                      epingle={modulesEpingles.includes(m.id)}
                      onPress={() => navigation.navigate(m.screen, m.params)}
                      onLongPress={() => toggleEpingle(m.id)}
                    />
                  ))}
                </View>
              )}
            </>
          ) : (
            <>
          {/* Prédictions Kira */}
          {predictions.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <SectionLabel>🌟 Kira suggère</SectionLabel>
              {predictions.slice(0, 2).map(p => (
                <GlassCard key={p.id} color={p.color} base={theme.surface} enabled={theme.effetsVerre !== false} style={{ marginBottom: 10 }} contentStyle={styles.predContent}>
                  <Text style={{ fontSize: 20, marginRight: 10 }}>{p.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.predText}>{p.msg}</Text>
                    <TouchableOpacity
                      style={[styles.predBtn, { backgroundColor: p.color }]}
                      onPress={() => {
                        setPredictions(predictions.filter(x => x.id !== p.id));
                        if (p.screen) navigation.navigate(p.screen); // LOT 87 — rappels d'habitudes
                      }}
                    >
                      <Text style={styles.predBtnText}>{p.action}</Text>
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              ))}
            </View>
          )}

          {/* Dicton */}
          <FadeIn delay={120} enabled={theme.apparitionAnimee}>
            <GlassCard color={PALETTE.orange} base={theme.surface} enabled={theme.effetsVerre !== false} style={{ marginTop: 14 }}>
              <Text style={styles.dictonText}>"{dicton.t}"</Text>
              <Text style={styles.dictonAuthor}>— {dicton.a}</Text>
            </GlassCard>
          </FadeIn>

          {/* Agenda preview */}
          <FadeIn delay={240} enabled={theme.apparitionAnimee}>
          <GlassCard color={theme.accent} base={theme.surface} enabled={theme.effetsVerre !== false} style={{ marginTop: 14 }}>
            <View style={styles.agendaHeader}>
              <Text style={styles.agendaTitle}>📅 Aujourd'hui — {agenda.length} événement{agenda.length > 1 ? 's' : ''}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Agenda')}>
                <Text style={{ fontSize: 10, color: theme.accent }}>Tout voir →</Text>
              </TouchableOpacity>
            </View>
            {agenda.slice(0, 3).map((ev, i) => (
              <View key={ev.id} style={[styles.agendaRow, i < Math.min(agenda.length, 3) - 1 && { marginBottom: 9 }]}>
                <Text style={styles.agendaHeure}>{ev.h}</Text>
                <View style={[styles.agendaDot, { backgroundColor: ev.c }]} />
                <Text style={styles.agendaEvent}>{ev.t}</Text>
                <Chip label={ev.dur} color={ev.c} />
              </View>
            ))}
            {agenda.length === 0 && (
              <Text style={{ color: '#9a9bb8', fontSize: 12, textAlign: 'center', paddingVertical: 10 }}>
                Aucun événement aujourd'hui.
              </Text>
            )}
          </GlassCard>
          </FadeIn>

          {/* LOT 85 — Modules épinglés par David (appui long sur une carte) */}
          {modulesEpinglesAffiches.length > 0 && (
            <>
              <SectionLabel style={{ marginTop: 18, marginBottom: 10 }}>⭐ Favoris</SectionLabel>
              <View style={styles.modulesGrid}>
                {modulesEpinglesAffiches.map(m => (
                  <ModuleCard
                    key={m.id}
                    icon={m.icon} label={m.label} desc={m.desc} color={m.color} theme={theme}
                    epingle
                    onPress={() => navigation.navigate(m.screen, m.params)}
                    onLongPress={() => toggleEpingle(m.id)}
                  />
                ))}
              </View>
            </>
          )}

          {/* LOT 75 — Modules suggérés selon le moment de la journée */}
          {modulesSuggeres.length > 0 && (
            <>
              <SectionLabel style={{ marginTop: 18, marginBottom: 10 }}>🌟 Suggérés maintenant</SectionLabel>
              <View style={styles.modulesGrid}>
                {modulesSuggeres.map(m => (
                  <ModuleCard
                    key={m.id} icon={m.icon} label={m.label} desc={m.desc} color={m.color} theme={theme}
                    onPress={() => navigation.navigate(m.screen, m.params)}
                    onLongPress={() => toggleEpingle(m.id)}
                  />
                ))}
              </View>
            </>
          )}

          {/* Grille modules — filtrée selon les préférences + modules personnalisés */}
          <SectionLabel style={{ marginTop: 18, marginBottom: 10 }}>
            {modulesSuggeres.length > 0 ? 'Tous les modules' : 'Modules'} ({tousLesModulesAffiches.length})
          </SectionLabel>
          <View style={styles.modulesGrid}>
            {modulesRestants.map(m => (
              <ModuleCard
                key={m.id} icon={m.icon} label={m.label} desc={m.desc} color={m.color} theme={theme}
                onPress={() => navigation.navigate(m.screen, m.params)}
                onLongPress={() => toggleEpingle(m.id)}
              />
            ))}
          </View>
          <Text style={styles.astuceEpingle}>💡 Reste appuyé sur un module pour l'épingler en favori.</Text>
          <TouchableOpacity style={styles.creerModuleBtn} onPress={() => navigation.navigate('CreerModule')}>
            <Text style={[styles.creerModuleText, { color: theme.accent }]}>✨ Créer un nouveau module personnalisé</Text>
          </TouchableOpacity>
          <Text style={styles.comingSoon}>
            🎉 Tous les modules du cahier des charges sont créés ! Prochaines étapes : vraies
            connexions API (météo, Google Agenda, actualités), notifications, et le micro
            permanent "Hey Kira".
          </Text>
          </>
          )}
        </View>
      </ScrollView>

      <KiraFAB color={theme.accent} onPress={() => navigation.navigate('KiraChat')} kiraState={kiraState} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  kiraLabel: { fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', fontWeight: '700', marginBottom: 4 },
  clock: { fontSize: 30, fontWeight: '800', color: '#fff', letterSpacing: -1 },
  dateStr: { fontSize: 12, color: '#a9aac6', marginTop: 3, textTransform: 'capitalize' },
  meteoBadge: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  meteoTemp: { fontSize: 13, fontWeight: '800', marginTop: 1 },
  settingsBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center' },
  badgeNouveaute: { position: 'absolute', top: 6, right: 7, width: 8, height: 8, borderRadius: 4, backgroundColor: PALETTE.pink },
  stateBar: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1, marginBottom: 12 },
  statePulse: { width: 7, height: 7, borderRadius: 4, marginRight: 8 },
  stateText: { fontSize: 12, color: '#c4c5dd', flex: 1 },
  briefingBtn: { width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  ringsRow: { flexDirection: 'row', justifyContent: 'space-around' },
  ringItem: { alignItems: 'center' },
  ringLabel: { fontSize: 10, color: '#a9aac6', marginTop: 3 },
  content: { paddingHorizontal: 14 },
  predCard: { flexDirection: 'row', alignItems: 'flex-start', borderRadius: 14, padding: 12, marginBottom: 8, borderWidth: 1, borderLeftWidth: 3 },
  predText: { fontSize: 13, color: '#e6e6f5', lineHeight: 19, marginBottom: 8 },
  predContent: { flexDirection: 'row', alignItems: 'flex-start' },
  briefingCarte: { borderRadius: 20, overflow: 'hidden', marginTop: 4, marginBottom: 10, borderWidth: 1, borderColor: 'rgba(255,176,32,0.55)' },
  briefingCarteTitre: { color: '#fff', fontSize: 17, fontWeight: '900', textShadowColor: '#000', textShadowRadius: 6 },
  briefingCarteSous: { color: '#ffffffdd', fontSize: 11, marginTop: 2 },
  rechercheContent: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8 },
  predBtn: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99 },
  predBtnText: { fontSize: 10, fontWeight: '700', color: '#000' },
  dictonCard: { borderRadius: 14, padding: 14, marginTop: 14, borderWidth: 1, borderLeftWidth: 3 },
  dictonText: { fontSize: 13, color: '#ececfa', fontStyle: 'italic', lineHeight: 18 },
  dictonAuthor: { fontSize: 11, color: '#a9aac6', marginTop: 5 },
  agendaCard: { borderRadius: 14, padding: 14, marginTop: 14, borderWidth: 1 },
  agendaHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  agendaTitle: { fontSize: 13, fontWeight: '700', color: '#f2f2ff' },
  agendaRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  agendaHeure: { fontSize: 12, color: '#a9aac6', minWidth: 42 },
  agendaDot: { width: 6, height: 6, borderRadius: 3 },
  agendaEvent: { fontSize: 12, color: '#e0e0f0', flex: 1 },
  modulesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  creerModuleBtn: { padding: 12, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.15)', alignItems: 'center', marginTop: 12 },
  creerModuleText: { fontWeight: '600', fontSize: 13 },
  comingSoon: { fontSize: 11, color: '#6f7090', textAlign: 'center', marginTop: 16, lineHeight: 16 },
  rechercheBox: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, marginTop: 4 },
  rechercheInput: { flex: 1, color: '#fff', fontSize: 14 },
  messageEpingle: { fontSize: 12, fontWeight: '600', textAlign: 'center', marginTop: 10 },
  emptyRecherche: { color: '#666677', fontSize: 13, textAlign: 'center', marginTop: 30 },
  astuceEpingle: { fontSize: 11, color: '#8d8eab', textAlign: 'center', marginTop: 10 },
});
