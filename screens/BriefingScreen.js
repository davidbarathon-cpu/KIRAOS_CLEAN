// ═══════════════════════════════════════════
//  BRIEFINGSCREEN.JS — LOT 118 — Le briefing du matin
//  Kira rassemble météo, agenda, horoscope, actualités, dicton et une
//  touche d'humour ; tu peux le lire ou l'écouter avec la voix de Kira.
// ═══════════════════════════════════════════

import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BackButton, SectionLabel, Toggle } from '../components/Shared';
import { FondModule } from '../components/FondModule';
import { VerreView } from '../components/VerreView';
import { VisuelCarte } from '../components/VisuelCarte';
import { audioPreparable, briefingAAudioPret, briefingAutoActive, preparerAudioDuBriefing, preparerBriefingMatin, setBriefingAuto } from '../utils/briefingMatin';
import { arreterVoixKira, assurerVoixKira, getDiagVoixKira, parlerAvecVoixKira, parlerDepuisAudioPrepare } from '../utils/kiraVoix';
import { useKiraTheme } from '../utils/useTheme';

const C = { meteo: '#3EA6FF', agenda: '#A78BFA', horoscope: '#FF5FA2', actus: '#FFB020', dicton: '#2DD4BF', kira: '#FFB020' };

function Bloc({ emoji, titre, couleur, onPress, children }) {
  const Conteneur = onPress ? TouchableOpacity : View;
  return (
    <VerreView style={[styles.bloc, { backgroundColor: couleur + '22', borderColor: couleur + '66' }]}>
      <Conteneur {...(onPress ? { onPress, activeOpacity: 0.85 } : {})}>
        <View style={styles.blocEntete}>
          <Text style={{ fontSize: 18 }}>{emoji}</Text>
          <Text style={[styles.blocTitre, { color: couleur }]}>{titre}</Text>
          {onPress ? <Text style={{ color: couleur, marginLeft: 'auto', fontSize: 16 }}>›</Text> : null}
        </View>
        {children}
      </Conteneur>
    </VerreView>
  );
}

export default function BriefingScreen({ navigation }) {
  const theme = useKiraTheme();
  const [briefing, setBriefing] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [etape, setEtape] = useState('Kira prépare ton briefing…');
  const [enLecture, setEnLecture] = useState(false);
  const actif = useRef(true);
  const [audioEtat, setAudioEtat] = useState('aucun'); // 'aucun' | 'preparation' | 'pret'
  const [progres, setProgres] = useState(null);
  const [auto, setAuto] = useState(true);
  const [voixInfo, setVoixInfo] = useState(null); // LOT 126 : voix personnalisée de Kira ou standard

  useEffect(() => { briefingAutoActive().then(setAuto); }, []);

  // LOT 121 — prépare la voix en tâche de fond pour une lecture instantanée
  const lancerAudio = useCallback(async b => {
    if (!b) return;
    if (briefingAAudioPret(b)) { setAudioEtat('pret'); setVoixInfo(getDiagVoixKira()); return; }
    if (!(await audioPreparable())) { setAudioEtat('aucun'); return; }
    setAudioEtat('preparation');
    setProgres(null);
    const maj = await preparerAudioDuBriefing(b, (f, t) => actif.current && setProgres({ f, t }));
    if (!actif.current) return;
    setVoixInfo(getDiagVoixKira());
    if (briefingAAudioPret(maj)) { setBriefing(maj); setAudioEtat('pret'); } else setAudioEtat('echec');
  }, []);

  const charger = useCallback(async (forcer = false) => {
    arreterVoixKira();
    setEnLecture(false);
    setChargement(true);
    try {
      const b = await preparerBriefingMatin({ forcer, onEtape: t => actif.current && setEtape(t) });
      if (actif.current) { setBriefing(b); lancerAudio(b); }
    } catch (e) {
      console.warn('Briefing impossible:', e);
    }
    if (actif.current) setChargement(false);
  }, [lancerAudio]);

  useEffect(() => {
    actif.current = true;
    charger(false);
    return () => { actif.current = false; arreterVoixKira(); }; // coupe la voix en quittant l'écran
  }, [charger]);

  // LOT 126 — recrée la voix personnalisée de Kira, puis refait l'audio du briefing
  const recreerVoix = async () => {
    arreterVoixKira();
    setEnLecture(false);
    setAudioEtat('preparation');
    setProgres(null);
    await assurerVoixKira({ forcer: true });
    setVoixInfo(getDiagVoixKira());
    if (briefing) lancerAudio({ ...briefing, audio: null });
  };

  const basculerLecture = () => {
    if (enLecture) { arreterVoixKira(); setEnLecture(false); return; }
    if (!briefing?.texte) return;
    const rappels = {
      onDebut: () => actif.current && setEnLecture(true),
      onFin: () => actif.current && setEnLecture(false),
    };
    // audio préparé à l'avance : démarrage instantané ; sinon génération à la volée
    if (briefingAAudioPret(briefing)) parlerDepuisAudioPrepare(briefing.audio, rappels);
    else parlerAvecVoixKira(briefing.texte, rappels);
  };

  const d = briefing?.donnees;
  const h = new Date().getHours();
  const titreHero = h < 12 ? 'Ton briefing du matin' : h < 18 ? 'Ton briefing du jour' : 'Ton briefing du soir';
  const salut = h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : 'Bonsoir';

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <FondModule theme={theme} />
      <View style={[styles.header, { borderColor: theme.border }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitre}>☀️ Briefing Kira</Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 50 }}>
        <View style={styles.hero}>
          <VisuelCarte couleur={C.kira} emoji={h >= 18 ? '🌙' : '☀️'} hauteur={190}>
            <Text style={styles.heroPetit}>{(d?.jour || new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })).toUpperCase()}</Text>
            <Text style={styles.heroTitre}>{salut}{d?.prenom ? ` ${d.prenom}` : ''} !</Text>
            <Text style={styles.heroSous}>{titreHero}</Text>
          </VisuelCarte>
        </View>

        {chargement ? (
          <View style={styles.chargement}>
            <ActivityIndicator color={C.kira} size="large" />
            <Text style={styles.chargementTxt}>{etape}</Text>
          </View>
        ) : !briefing ? (
          <Text style={styles.chargementTxt}>Je n'ai pas réussi à préparer le briefing. Tire l'écran vers le bas ou réessaie.</Text>
        ) : (
          <>
            <View style={styles.boutons}>
              <TouchableOpacity style={[styles.btnPrincipal, { backgroundColor: enLecture ? '#FF5C5C' : C.kira }]} onPress={basculerLecture} activeOpacity={0.85}>
                <Text style={styles.btnPrincipalTxt}>{enLecture ? '⏹  Arrêter' : '▶  Écouter le briefing'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btnSecondaire, { borderColor: C.kira + '88' }]} onPress={() => charger(true)}>
                <Text style={{ color: C.kira, fontSize: 13, fontWeight: '700' }}>🔄 Refaire</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.source}>
              {briefing.source === 'ia' ? '✨ Rédigé par Kira avec tes données du jour' : '📋 Version simple — configure une IA dans Paramètres → API pour un briefing rédigé par Kira'}
            </Text>
            {audioEtat === 'pret' && <Text style={[styles.source, { color: '#2DD4BF', marginTop: -8 }]}>🎧 Voix prête : lecture immédiate, sans attente</Text>}
            {audioEtat === 'echec' && <Text style={[styles.source, { color: '#FF8C32', marginTop: -8 }]}>⚠️ Voix non préparée : le briefing sera lu en direct (quelques secondes d'attente au début)</Text>}
            {voixInfo && (
              <TouchableOpacity onPress={recreerVoix} activeOpacity={0.7} style={{ marginTop: -6, marginBottom: 12 }}>
                <Text style={[styles.source, { marginBottom: 0 }]}>
                  🎙️ Voix : {voixInfo.etat === 'personnalisee' ? 'personnalisée de Kira' : 'standard'}{voixInfo.erreur ? ` · ${voixInfo.erreur}` : ''}  —  <Text style={{ color: C.kira, fontWeight: '700' }}>Recréer</Text>
                </Text>
              </TouchableOpacity>
            )}
            {audioEtat === 'preparation' && <Text style={[styles.source, { color: '#FFB020', marginTop: -8 }]}>🎧 Préparation de la voix{progres ? ` ${progres.f}/${progres.t}` : '…'} (tu peux déjà lire le texte)</Text>}

            <Bloc emoji="💬" titre="Le mot de Kira" couleur={C.kira}>
              <Text style={styles.texte} selectable>{briefing.texte}</Text>
            </Bloc>

            <SectionLabel style={{ marginTop: 8, marginBottom: 10 }}>En un coup d'œil</SectionLabel>

            <Bloc emoji={d?.meteo?.icon || '⛅'} titre="Météo" couleur={C.meteo} onPress={() => navigation.navigate('Meteo')}>
              {d?.meteo ? (
                <>
                  <Text style={styles.gros}>{d.meteo.temp}°  <Text style={styles.moyen}>{d.meteo.condition}</Text></Text>
                  <Text style={styles.detail}>
                    {d.meteo.tmax !== undefined ? `Entre ${d.meteo.tmin}° et ${d.meteo.tmax}° · ` : ''}Vent {d.meteo.vent} km/h · Humidité {d.meteo.humidite}%
                  </Text>
                </>
              ) : <Text style={styles.detail}>Météo non disponible — ajoute ta clé OpenWeatherMap dans Paramètres → API.</Text>}
            </Bloc>

            <Bloc emoji="📅" titre="Agenda" couleur={C.agenda} onPress={() => navigation.navigate('Agenda')}>
              {d?.agenda?.length ? d.agenda.slice(0, 5).map((e, i) => (
                <View key={i} style={styles.ligne}>
                  <Text style={[styles.heureTag, { color: C.agenda }]}>{e.h || '—'}</Text>
                  <Text style={styles.ligneTxt} numberOfLines={1}>{e.t}</Text>
                </View>
              )) : <Text style={styles.detail}>Rien de prévu aujourd'hui : une journée libre.</Text>}
            </Bloc>

            <Bloc emoji="✨" titre={`Horoscope · ${d?.horoscope?.signe || d?.signe || ''}`} couleur={C.horoscope} onPress={() => navigation.navigate('Horoscope')}>
              <Text style={styles.detail}>{d?.horoscope?.desc || 'Horoscope indisponible pour le moment.'}</Text>
            </Bloc>

            <Bloc emoji="📰" titre="À la une" couleur={C.actus} onPress={() => navigation.navigate('Actualites')}>
              {d?.actus?.length ? d.actus.slice(0, 4).map((a, i) => (
                <View key={i} style={styles.ligne}>
                  <Text style={[styles.puce, { color: C.actus }]}>●</Text>
                  <Text style={styles.ligneTxt} numberOfLines={2}>{a.t}</Text>
                </View>
              )) : <Text style={styles.detail}>Actualités indisponibles — vérifie ta clé NewsAPI ou GNews dans Paramètres → API.</Text>}
            </Bloc>

            {d?.dicton?.t ? (
              <Bloc emoji="🌟" titre="Pensée du jour" couleur={C.dicton}>
                <Text style={styles.citation}>« {d.dicton.t} »</Text>
                {d.dicton.a ? <Text style={styles.auteur}>— {d.dicton.a}</Text> : null}
              </Bloc>
            ) : null}
            <View style={styles.autoLigne}>
              <View style={{ flex: 1 }}>
                <Text style={styles.autoTitre}>Préparer le briefing chaque matin</Text>
                <Text style={styles.autoSous}>Dès que tu ouvres Kira entre 5 h et 12 h, le texte et la voix sont prêts d'avance.</Text>
              </View>
              <Toggle value={auto} onChange={v => { setAuto(v); setBriefingAuto(v); }} color={C.kira} />
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitre: { fontSize: 16, fontWeight: '700', color: '#fff', flex: 1 },
  hero: { borderRadius: 24, overflow: 'hidden', marginBottom: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' },
  heroPetit: { color: '#ffffffcc', fontSize: 11, fontWeight: '800', letterSpacing: 1.5 },
  heroTitre: { color: '#fff', fontSize: 28, fontWeight: '900', marginTop: 2, textShadowColor: '#000', textShadowRadius: 8 },
  heroSous: { color: '#fff', fontSize: 14, marginTop: 2, opacity: 0.9 },
  chargement: { alignItems: 'center', paddingVertical: 36 },
  chargementTxt: { color: '#9a9bb8', fontSize: 13, marginTop: 14, textAlign: 'center' },
  boutons: { flexDirection: 'row', gap: 10, marginBottom: 8 },
  btnPrincipal: { flex: 1, paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  btnPrincipalTxt: { color: '#05050f', fontSize: 15, fontWeight: '900' },
  btnSecondaire: { paddingHorizontal: 16, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  source: { color: '#7f80a0', fontSize: 11, marginBottom: 14 },
  bloc: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 12 },
  blocEntete: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  blocTitre: { fontSize: 12, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' },
  texte: { color: '#e8e8f4', fontSize: 14, lineHeight: 22 },
  gros: { color: '#fff', fontSize: 30, fontWeight: '900' },
  moyen: { fontSize: 15, fontWeight: '600', color: '#d0d0e4' },
  detail: { color: '#c8c8dc', fontSize: 13, lineHeight: 20 },
  ligne: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 6 },
  heureTag: { width: 48, fontSize: 13, fontWeight: '800' },
  puce: { fontSize: 9, marginTop: 5 },
  ligneTxt: { color: '#e8e8f4', fontSize: 13, flex: 1, lineHeight: 19 },
  autoLigne: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8, padding: 14, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)', backgroundColor: 'rgba(255,255,255,0.04)' },
  autoTitre: { color: '#fff', fontSize: 13, fontWeight: '700' },
  autoSous: { color: '#8a8ba8', fontSize: 11, marginTop: 2, lineHeight: 15 },
  citation: { color: '#fff', fontSize: 16, fontStyle: 'italic', lineHeight: 24 },
  auteur: { color: '#9a9bb8', fontSize: 12, marginTop: 6 },
});
