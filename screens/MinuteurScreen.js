// ═══════════════════════════════════════════
//  MINUTEURSCREEN.JS — Minuteur / Pomodoro (lot 71, refait au lot 130)
//  4 modes : Pomodoro, Courte pause, Longue pause et « Minuteur » libre
//  (tu choisis la durée, ça sonne à la fin).
//  - Le décompte se calcule à partir de l'HEURE DE FIN (et non en retirant
//    1 s à chaque tic) : il reste juste même écran éteint ou app en veille.
//  - Il continue quand tu quittes l'écran (état gardé hors du composant).
//  - À la fin : sonnerie en boucle + vibration (app ouverte) et notification
//    programmée au départ (app fermée / téléphone verrouillé).
// ═══════════════════════════════════════════

import { useAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { BackButton, ProgressRing } from '../components/Shared';
import { PALETTE } from '../utils/theme';
import { useKiraTheme } from '../utils/useTheme';
import { FondModule } from '../components/FondModule'; // LOT 103
import { VerreView } from '../components/VerreView'; // LOT 105
import { BandeauModule } from '../components/BandeauModule'; // LOT 129
import { getData, setData } from '../utils/storage';
import { enregistrerSession, getStatistiques } from '../utils/minuteurHistorique';
import { programmerNotificationDansSecondes, annulerNotifications } from '../utils/notifications';

const MODES = [
  { id: 'pomodoro', label: '🍅 Pomodoro', titre: 'Pomodoro', minutes: 25, couleur: PALETTE.pink },
  { id: 'courte', label: '☕ Courte', titre: 'Courte pause', minutes: 5, couleur: PALETTE.teal },
  { id: 'longue', label: '🧘 Longue', titre: 'Longue pause', minutes: 15, couleur: PALETTE.violet },
  { id: 'perso', label: '⏲️ Minuteur', titre: 'Minuteur', minutes: 10, couleur: PALETTE.orange },
];

const PRESETS = [
  { l: '1 min', s: 60 }, { l: '3 min', s: 180 }, { l: '5 min', s: 300 }, { l: '10 min', s: 600 },
  { l: '15 min', s: 900 }, { l: '30 min', s: 1800 }, { l: '1 h', s: 3600 },
];

const DUREE_MAX = 23 * 3600 + 59 * 60 + 59;
const DUREE_SONNERIE_MS = 90000;

// État partagé hors du composant : le minuteur continue si on quitte l'écran.
const ETAT = {
  modeId: 'pomodoro',
  fin: null,        // heure de fin (ms) tant que ça tourne
  restant: 25 * 60, // secondes restantes quand c'est à l'arrêt / en pause
  notifId: null,
  dureePerso: 600,
  termine: false,   // fini pendant qu'on n'était pas sur l'écran
};

function formatTemps(secondes) {
  const h = Math.floor(secondes / 3600);
  const m = String(Math.floor((secondes % 3600) / 60)).padStart(2, '0');
  const s = String(secondes % 60).padStart(2, '0');
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

function dureeLisible(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  const parts = [];
  if (h) parts.push(`${h} h`);
  if (m) parts.push(`${m} min`);
  if (s) parts.push(`${s} s`);
  return parts.join(' ') || '0 s';
}

export default function MinuteurScreen({ navigation }) {
  const theme = useKiraTheme();
  const [modeId, setModeId] = useState(ETAT.modeId);
  const [secondesRestantes, setSecondesRestantes] = useState(ETAT.restant);
  const [running, setRunning] = useState(!!ETAT.fin);
  const [dureePerso, setDureePerso] = useState(ETAT.dureePerso);
  const [sonne, setSonne] = useState(false);
  const [fini, setFini] = useState(false);
  const [stats, setStats] = useState({ pomodorosAujourdhui: 0, minutesSemaine: 0 });
  const intervalRef = useRef(null);
  const timeoutSonnerieRef = useRef(null);

  const sonnerie = useAudioPlayer(require('../assets/sounds/alarme_minuteur.wav'));

  const mode = MODES.find(m => m.id === modeId) || MODES[0];
  const estPerso = modeId === 'perso';
  const secondesTotal = estPerso ? dureePerso : mode.minutes * 60;

  const chargerStats = useCallback(() => { getStatistiques().then(setStats); }, []);
  useFocusEffect(useCallback(() => { chargerStats(); }, [chargerStats]));

  // ── Sonnerie ──
  const arreterSonnerie = useCallback(() => {
    clearTimeout(timeoutSonnerieRef.current);
    try { sonnerie.pause(); sonnerie.seekTo(0); } catch (e) { /* lecteur déjà libéré */ }
    Vibration.cancel();
    setSonne(false);
  }, [sonnerie]);

  const lancerSonnerie = useCallback(async () => {
    setSonne(true);
    try {
      await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' });
      sonnerie.loop = true;
      sonnerie.volume = 1;
      sonnerie.seekTo(0);
      sonnerie.play();
    } catch (e) {
      console.warn('Sonnerie minuteur impossible:', e.message);
    }
    Vibration.vibrate([0, 700, 400, 700, 400, 700, 1200], true);
    clearTimeout(timeoutSonnerieRef.current);
    timeoutSonnerieRef.current = setTimeout(() => arreterSonnerie(), DUREE_SONNERIE_MS);
  }, [sonnerie, arreterSonnerie]);

  // ── Fin du décompte ──
  const terminer = useCallback(async ({ sonnerDansApp }) => {
    clearInterval(intervalRef.current);
    const modeFini = MODES.find(m => m.id === ETAT.modeId) || MODES[0];
    const total = ETAT.modeId === 'perso' ? ETAT.dureePerso : modeFini.minutes * 60;
    // Si on est dans l'app, notre sonnerie remplace la notification de secours.
    if (sonnerDansApp && ETAT.notifId) annulerNotifications(ETAT.notifId).catch(() => {});
    ETAT.notifId = null;
    ETAT.fin = null;
    ETAT.restant = total;
    setRunning(false);
    setSecondesRestantes(total);
    setFini(true);
    if (sonnerDansApp) lancerSonnerie();
    try { await enregistrerSession(ETAT.modeId, Math.round(total / 60)); chargerStats(); } catch (e) { /* stats non critiques */ }
  }, [lancerSonnerie, chargerStats]);

  const tic = useCallback(() => {
    if (!ETAT.fin) return;
    const reste = Math.ceil((ETAT.fin - Date.now()) / 1000);
    if (reste <= 0) terminer({ sonnerDansApp: AppState.currentState === 'active' });
    else setSecondesRestantes(reste);
  }, [terminer]);

  const lancerIntervalle = useCallback(() => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(tic, 250);
  }, [tic]);

  // ── Au montage : reprend un décompte en cours, charge la durée choisie ──
  useEffect(() => {
    (async () => {
      const sauve = await getData('minuteur_perso');
      if (sauve && sauve > 0 && !ETAT.fin) {
        ETAT.dureePerso = sauve;
        setDureePerso(sauve);
        if (ETAT.modeId === 'perso') { ETAT.restant = sauve; setSecondesRestantes(sauve); }
      }
    })();
    if (ETAT.fin) {
      if (ETAT.fin <= Date.now()) {
        // terminé pendant qu'on était ailleurs : la notification a déjà sonné
        terminer({ sonnerDansApp: false });
      } else {
        setRunning(true);
        tic();
        lancerIntervalle();
      }
    }
    const abo = AppState.addEventListener('change', etat => { if (etat === 'active') tic(); });
    return () => {
      abo.remove();
      clearInterval(intervalRef.current);
      clearTimeout(timeoutSonnerieRef.current);
      Vibration.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Actions ──
  const annulerNotif = () => {
    if (ETAT.notifId) { annulerNotifications(ETAT.notifId).catch(() => {}); ETAT.notifId = null; }
  };

  const stopper = (reinitialiserTemps = true, idMode = ETAT.modeId) => {
    clearInterval(intervalRef.current);
    annulerNotif();
    ETAT.fin = null;
    setRunning(false);
    if (reinitialiserTemps) {
      const m = MODES.find(x => x.id === idMode) || MODES[0];
      const total = idMode === 'perso' ? ETAT.dureePerso : m.minutes * 60;
      ETAT.restant = total;
      setSecondesRestantes(total);
    }
  };

  const changerMode = nouveauModeId => {
    if (nouveauModeId === ETAT.modeId) return;
    arreterSonnerie();
    setFini(false);
    stopper(false);
    ETAT.modeId = nouveauModeId;
    setModeId(nouveauModeId);
    const total = nouveauModeId === 'perso' ? ETAT.dureePerso : MODES.find(m => m.id === nouveauModeId).minutes * 60;
    ETAT.restant = total;
    setSecondesRestantes(total);
  };

  const demarrer = async () => {
    if (secondesRestantes <= 0) return;
    arreterSonnerie();
    setFini(false);
    ETAT.fin = Date.now() + secondesRestantes * 1000;
    setRunning(true);
    lancerIntervalle();
    // Notification de secours : sonne même si l'app est fermée ou l'écran verrouillé.
    try {
      ETAT.notifId = await programmerNotificationDansSecondes(
        estPerso ? '⏲️ Minuteur terminé !' : `${mode.titre} terminé !`,
        estPerso ? `Tes ${dureeLisible(dureePerso)} sont écoulées.` : "Ta session est terminée — bravo, prends un instant avant d'enchaîner.",
        secondesRestantes,
        { type: 'minuteur', mode: modeId }
      );
    } catch (e) { console.warn('Notification minuteur impossible:', e.message); }
  };

  const pauser = () => {
    if (ETAT.fin) {
      ETAT.restant = Math.max(1, Math.ceil((ETAT.fin - Date.now()) / 1000));
      setSecondesRestantes(ETAT.restant);
    }
    stopper(false);
  };

  const toggle = () => (running ? pauser() : demarrer());

  const reinitialiser = () => { arreterSonnerie(); setFini(false); stopper(true); };

  const fixerDuree = sec => {
    const v = Math.max(1, Math.min(DUREE_MAX, sec));
    ETAT.dureePerso = v;
    setDureePerso(v);
    ETAT.restant = v;
    setSecondesRestantes(v);
    setData('minuteur_perso', v).catch(() => {});
  };
  const ajuster = (unite, delta) => fixerDuree(dureePerso + delta * unite);

  const edition = estPerso && !running;
  const h = Math.floor(dureePerso / 3600), m = Math.floor((dureePerso % 3600) / 60), s = dureePerso % 60;

  const Colonne = ({ valeur, etiquette, unite }) => (
    <View style={styles.colonne}>
      <TouchableOpacity onPress={() => ajuster(unite, 1)} style={styles.fleche}><Text style={styles.flecheTxt}>▲</Text></TouchableOpacity>
      <Text style={styles.colValeur}>{String(valeur).padStart(2, '0')}</Text>
      <Text style={styles.colEtiquette}>{etiquette}</Text>
      <TouchableOpacity onPress={() => ajuster(unite, -1)} style={styles.fleche}><Text style={styles.flecheTxt}>▼</Text></TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <FondModule theme={theme} />
      <View style={[styles.header, { borderColor: theme.border }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>⏱️ Minuteur</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <BandeauModule
          couleur={mode.couleur}
          emoji={estPerso ? '⏲️' : '⏱️'}
          titre={mode.titre}
          sous={estPerso ? `Règle la durée, Kira sonne à la fin · ${dureeLisible(dureePerso)}` : `${stats.pomodorosAujourdhui} pomodoro(s) aujourd'hui · ${stats.minutesSemaine} min cette semaine`}
          hauteur={96}
        />

        <View style={styles.modesRow}>
          {MODES.map(x => (
            <TouchableOpacity
              key={x.id}
              onPress={() => changerMode(x.id)}
              style={[
                styles.modeBtn,
                { borderColor: modeId === x.id ? x.couleur : 'rgba(255,255,255,0.08)', backgroundColor: modeId === x.id ? x.couleur + '22' : 'transparent' },
              ]}
            >
              <Text style={{ fontSize: 12, color: modeId === x.id ? x.couleur : '#888899', fontWeight: modeId === x.id ? '700' : '400' }}>{x.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {sonne || fini ? (
          <View style={[styles.finiBox, { borderColor: mode.couleur }]}>
            <Text style={styles.finiEmoji}>⏰</Text>
            <Text style={[styles.finiTitre, { color: mode.couleur }]}>Terminé !</Text>
            <Text style={styles.finiSous}>{estPerso ? `Tes ${dureeLisible(dureePerso)} sont écoulées.` : `${mode.titre} terminé.`}</Text>
            <TouchableOpacity
              onPress={() => { arreterSonnerie(); setFini(false); }}
              style={[styles.playBtn, { backgroundColor: mode.couleur, marginTop: 14 }]}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#000' }}>{sonne ? '🔕 Arrêter la sonnerie' : 'OK'}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {edition && (
              <View style={styles.editeur}>
                <View style={styles.colonnesRow}>
                  <Colonne valeur={h} etiquette="heures" unite={3600} />
                  <Text style={styles.deuxPoints}>:</Text>
                  <Colonne valeur={m} etiquette="minutes" unite={60} />
                  <Text style={styles.deuxPoints}>:</Text>
                  <Colonne valeur={s} etiquette="secondes" unite={1} />
                </View>
                <View style={styles.presetsRow}>
                  {PRESETS.map(p => (
                    <TouchableOpacity
                      key={p.l}
                      onPress={() => fixerDuree(p.s)}
                      style={[styles.preset, dureePerso === p.s && { borderColor: mode.couleur, backgroundColor: mode.couleur + '22' }]}
                    >
                      <Text style={{ fontSize: 12, color: dureePerso === p.s ? mode.couleur : '#aab', fontWeight: '700' }}>{p.l}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.ringWrap}>
              <ProgressRing
                value={running || secondesRestantes < secondesTotal ? secondesTotal - secondesRestantes : 0}
                max={secondesTotal}
                color={mode.couleur}
                size={280}
                fontSize={secondesRestantes >= 3600 ? 44 : 60}
                label={formatTemps(secondesRestantes)}
              />
            </View>
          </>
        )}

        <View style={styles.actionsRow}>
          <TouchableOpacity onPress={reinitialiser} style={styles.resetBtn}>
            <Text style={{ fontSize: 22, color: '#aab' }}>↺</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggle} style={[styles.playBtn, { backgroundColor: running ? 'rgba(255,101,132,0.18)' : mode.couleur }]}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: running ? PALETTE.pink : '#000' }}>{running ? '⏸ Pause' : '▶ Démarrer'}</Text>
          </TouchableOpacity>
        </View>

        {running && (
          <Text style={styles.astuce}>Tu peux quitter cet écran : le minuteur continue et sonnera à la fin 🔔</Text>
        )}

        <View style={styles.statsRow}>
          <VerreView style={styles.statBox}>
            <Text style={styles.statValue}>{stats.pomodorosAujourdhui}</Text>
            <Text style={styles.statLabel}>Pomodoros aujourd'hui</Text>
          </VerreView>
          <VerreView style={styles.statBox}>
            <Text style={styles.statValue}>{stats.minutesSemaine}</Text>
            <Text style={styles.statLabel}>Minutes cette semaine</Text>
          </VerreView>
        </View>

        <VerreView style={[styles.coachBox, { backgroundColor: theme.accent + '10', borderColor: theme.accent + '25' }]}>
          <Text style={[styles.coachLabel, { color: PALETTE.violet }]}>🌟 Kira</Text>
          <Text style={styles.coachText}>
            {estPerso
              ? "Minuteur libre : choisis une durée (cuisson, sieste, exercice de guitare…) et lance-le. Même téléphone verrouillé, tu seras prévenu à la fin."
              : "La technique Pomodoro : 25 minutes de concentration totale, puis une vraie pause. Après 4 pomodoros, prends une pause longue — ton cerveau te remerciera."}
          </Text>
        </VerreView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  content: { padding: 20, alignItems: 'center', paddingBottom: 60 },
  modesRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 8, marginBottom: 22 },
  modeBtn: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  ringWrap: { marginBottom: 24 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 },
  resetBtn: { width: 50, height: 50, borderRadius: 25, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  playBtn: { paddingHorizontal: 34, paddingVertical: 16, borderRadius: 99, alignItems: 'center' },
  astuce: { color: '#9a9bb8', fontSize: 11, textAlign: 'center', marginBottom: 14 },
  statsRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 10, marginBottom: 20 },
  statBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 13, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800', color: '#fff' },
  statLabel: { fontSize: 9, color: '#888899', marginTop: 4, textAlign: 'center' },
  coachBox: { borderRadius: 12, padding: 13, borderWidth: 1, width: '100%' },
  coachLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  coachText: { fontSize: 12, color: '#ccc', lineHeight: 18 },

  // éditeur de durée
  editeur: { width: '100%', alignItems: 'center', marginBottom: 16 },
  colonnesRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginBottom: 14 },
  colonne: { alignItems: 'center', width: 86 },
  fleche: { paddingHorizontal: 22, paddingVertical: 8 },
  flecheTxt: { color: '#FFB347', fontSize: 20, fontWeight: '900' },
  colValeur: { color: '#fff', fontSize: 52, fontWeight: '900', fontVariant: ['tabular-nums'] },
  colEtiquette: { color: '#9a9bb8', fontSize: 11, marginBottom: 2 },
  deuxPoints: { color: '#fff', fontSize: 44, fontWeight: '900', marginBottom: 18 },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  preset: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },

  // terminé
  finiBox: { width: '100%', alignItems: 'center', borderWidth: 2, borderRadius: 24, paddingVertical: 28, paddingHorizontal: 16, marginBottom: 24, backgroundColor: 'rgba(255,255,255,0.05)' },
  finiEmoji: { fontSize: 64 },
  finiTitre: { fontSize: 34, fontWeight: '900', marginTop: 4 },
  finiSous: { color: '#ddd', fontSize: 14, marginTop: 4, textAlign: 'center' },
});
