// ═══════════════════════════════════════════
//  ACTUALITESSCREEN.JS — Module Actualités
//  MISE À JOUR LOT 11 :
//  - Combine NewsAPI + GNews (fournisseurs activables séparément)
//  - Article complet affiché DANS l'app via WebView (plus de sortie navigateur)
//  - Icône Kira dans le header
// ═══════════════════════════════════════════

import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { WebView } from 'react-native-webview';
import { BackButton, Chip, KiraHeaderIcon } from '../components/Shared';
import { AI_PROVIDERS, getActiveAiProvider, getActualitesProvidersActifs, getAllApiKeys } from '../utils/apiKeys';
import { demanderAKira } from '../utils/aiCaller';
import { arreterVoixKira, parlerAvecVoixKira } from '../utils/kiraVoix';
import { getActualites } from '../utils/newsCaller';
import { getData, setData } from '../utils/storage';
import { getTheme, PALETTE } from '../utils/theme';
import { useKiraTheme } from '../utils/useTheme';
import { FondModule } from '../components/FondModule'; // LOT 103
import { VerreView } from '../components/VerreView'; // LOT 105

const CATEGORIES = ['Tout', 'Tech', 'Santé', 'Sport', 'Musique', 'Environnement', 'Culture', 'Favoris'];

// ───────────────────────────────────────────
// LOT 111 — Actualités « façon Google Discover » : grandes photos, titre
// en gras, source + ancienneté, ♡ pour garder un article, partage.
// ───────────────────────────────────────────
const CATEGORIE_EMOJI = { Tech: '💻', Santé: '🩺', Sport: '⚽', Musique: '🎸', Environnement: '🌿', Culture: '🎭', Actu: '📰' };

function ilYa(dateIso) {
  if (!dateIso) return '';
  const min = Math.round((Date.now() - new Date(dateIso).getTime()) / 60000);
  if (!isFinite(min) || min < 0) return '';
  if (min < 60) return `il y a ${Math.max(min, 1)} min`;
  if (min < 1440) return `il y a ${Math.round(min / 60)} h`;
  return `il y a ${Math.round(min / 1440)} j`;
}

// Dégradé sombre en bas d'une photo (lisibilité du titre) — Svg à hauteur fixe.
function VoileBas({ hauteur, force = 0.85 }) {
  return (
    <Svg width="100%" height={hauteur} style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Defs>
        <LinearGradient id="voile" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#05050f" stopOpacity="0" />
          <Stop offset="1" stopColor="#05050f" stopOpacity={String(force)} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill="url(#voile)" />
    </Svg>
  );
}

// Photo de l'article, ou, si absente/en erreur, un visuel coloré à l'emoji de la catégorie.
function PhotoActu({ article, hauteur, children }) {
  const [erreur, setErreur] = useState(false);
  const couleur = article.c || '#6C63FF';
  const avecPhoto = !!article.image && !erreur;
  return (
    <View style={{ height: hauteur, backgroundColor: couleur + '33', overflow: 'hidden', justifyContent: 'flex-end' }}>
      {avecPhoto ? (
        <Image source={{ uri: article.image }} style={StyleSheet.absoluteFill} resizeMode="cover" onError={() => setErreur(true)} />
      ) : (
        <>
          <Svg width="100%" height={hauteur} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id={'f' + String(article.id).replace(/\W/g, '')} x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor={couleur} stopOpacity="0.75" />
                <Stop offset="1" stopColor="#0a0a24" stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill={`url(#f${String(article.id).replace(/\W/g, '')})`} />
          </Svg>
          <Text style={{ position: 'absolute', right: 18, top: 14, fontSize: 56, opacity: 0.5 }}>{CATEGORIE_EMOJI[article.cat] || '📰'}</Text>
        </>
      )}
      {children}
    </View>
  );
}

// Ligne « logo de la source · ancienneté · ♡ partager »
function PiedArticle({ article, favori, onFavori, onPartager }) {
  const initiale = (article.src || '?').trim().charAt(0).toUpperCase();
  return (
    <View style={styles.pied}>
      <View style={[styles.avatarSrc, { backgroundColor: article.c || '#6C63FF' }]}>
        <Text style={styles.avatarSrcTxt}>{initiale}</Text>
      </View>
      <Text style={styles.piedSrc} numberOfLines={1}>
        {article.src}
        <Text style={styles.piedDate}>{ilYa(article.date) ? `  ·  ${ilYa(article.date)}` : ''}</Text>
      </Text>
      <TouchableOpacity onPress={onFavori} hitSlop={{ top: 10, bottom: 10, left: 10, right: 6 }}>
        <Text style={[styles.piedIcone, favori && { color: '#FF6584' }]}>{favori ? '♥' : '♡'}</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={onPartager} hitSlop={{ top: 10, bottom: 10, left: 6, right: 10 }}>
        <Text style={styles.piedIcone}>⤴</Text>
      </TouchableOpacity>
    </View>
  );
}


export default function ActualitesScreen({ navigation }) {
  const theme = useKiraTheme();
  const [filtre, setFiltre] = useState('Tout');
  const [expanded, setExpanded] = useState(null);
  const [articles, setArticles] = useState([]);
  const [source, setSource] = useState(null);
  const [erreurs, setErreurs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [providersActifs, setProvidersActifs] = useState([]);
  const [articleOuvert, setArticleOuvert] = useState(null); // article dont on affiche la WebView
  const [favoris, setFavoris] = useState([]); // LOT 111 — articles gardés (objets complets)
  const [indexUne, setIndexUne] = useState(0); // LOT 112 — carrousel « À la une »
  const [lecture, setLecture] = useState(false);
  const [synthese, setSynthese] = useState('');
  const [syntheseEnCours, setSyntheseEnCours] = useState(false);
  const [niveau, setNiveau] = useState('detaillee'); // LOT 114 — longueur de la synthèse
  useEffect(() => { getData('actus_niveau_synthese').then(n => { if (n) setNiveau(n); }); }, []);
  const choisirNiveau = async n => { setNiveau(n); await setData('actus_niveau_synthese', n); };
  const LARGEUR_UNE = Dimensions.get('window').width - 32;

  useEffect(() => () => { arreterVoixKira(); }, []);

  // Kira lit à voix haute (voix choisie dans Paramètres) ; un 2e appui arrête.
  const lireAVoixHaute = async texte => {
    if (lecture) { arreterVoixKira(); setLecture(false); return; }
    await parlerAvecVoixKira(texte, { onDebut: () => setLecture(true), onFin: () => setLecture(false) });
    setLecture(false);
  };
  const lireTitres = () => {
    const base = (filtre === 'Favoris' ? favoris : articles).slice(0, 6);
    if (!base.length) return;
    lireAVoixHaute('Voici les actualités du moment. ' + base.map((a, i) => `${i + 1}. ${a.t}.`).join(' '));
  };
  const synthetiser = async () => {
    const NIVEAUX = {
      courte: { nb: 6, consigne: 'Fais-moi une synthèse orale courte : 4 phrases maximum, sans liste, ton chaleureux.' },
      detaillee: { nb: 10, consigne: "Fais-moi une synthèse orale détaillée d'environ 10 à 12 phrases : regroupe les sujets par thème, donne pour chaque sujet important le contexte et les faits clés (qui, quoi, pourquoi, conséquences), sans liste à puces, ton chaleureux, comme une présentatrice qui parle à un ami." },
      approfondie: { nb: 14, consigne: "Fais-moi une revue de presse orale approfondie d'environ 18 à 22 phrases : regroupe par thème, détaille les faits, les enjeux et les conséquences de chaque sujet important, termine par une courte conclusion. Sans liste à puces, ton chaleureux et vivant." },
    };
    const cfg = NIVEAUX[niveau] || NIVEAUX.detaillee;
    const base = (filtre === 'Favoris' ? favoris : articles).slice(0, cfg.nb);
    if (!base.length || syntheseEnCours) return;
    setSyntheseEnCours(true);
    try {
      const provider = await getActiveAiProvider();
      const keys = await getAllApiKeys();
      const info = AI_PROVIDERS.find(p => p.id === provider);
      const detail = a => (a.r && a.r !== 'Pas de résumé disponible.' ? ` — ${String(a.r).replace(/\s+/g, ' ').slice(0, 280)}` : '');
      const demande = `${cfg.consigne} Le texte sera lu à voix haute : aucun emoji, aucun symbole. Appuie-toi uniquement sur ces articles (titre, source, résumé), sans inventer de faits :\n` +
        base.map(a => `- ${a.t} (${a.src})${detail(a)}`).join('\n');
      const appState = { profil: (await getData('profil')) || {}, sante: {}, agenda: [], courses: [], notes: [], kiraState: 'flow' };
      const { texte, source: src } = await demanderAKira(demande, appState, provider, provider ? keys[provider] : null, info?.modeleParDefaut);
      if (src === 'live' && texte) { setSynthese(texte); lireAVoixHaute(texte); }
      else setSynthese("Je n'ai pas pu joindre mon cerveau IA — vérifie ta clé dans Paramètres → API. En attendant, appuie sur « Écouter les titres ».");
    } catch (e) {
      setSynthese('Oups, la synthèse a échoué. Réessaie dans un instant.');
    }
    setSyntheseEnCours(false);
  };

  useEffect(() => { getData('actus_favoris').then(f => setFavoris(Array.isArray(f) ? f : [])); }, []);

  const estFavori = a => favoris.some(f => (f.url || f.t) === (a.url || a.t));
  const basculerFavori = async a => {
    const maintenant = estFavori(a)
      ? favoris.filter(f => (f.url || f.t) !== (a.url || a.t))
      : [{ ...a, image: a.image || null }, ...favoris].slice(0, 60);
    setFavoris(maintenant);
    await setData('actus_favoris', maintenant);
  };
  const partager = a => Share.share({ message: a.url ? `${a.t}\n${a.url}` : a.t }).catch(() => {});
  const ouvrir = a => (a.url ? setArticleOuvert(a) : null);

  const charger = useCallback(async (cat = filtre) => {
    if (cat === 'Favoris') { setLoading(false); setRefreshing(false); return; }
    const [keys, providers] = await Promise.all([getAllApiKeys(), getActualitesProvidersActifs()]);
    setProvidersActifs(providers);
    const { articles: arts, source: src, erreurs: errs } = await getActualites(cat, providers, keys);
    setArticles(arts);
    setSource(src);
    setErreurs(errs || []);
    setLoading(false);
    setRefreshing(false);
  }, [filtre]);

  useEffect(() => { charger(filtre); }, [filtre]);
  useFocusEffect(useCallback(() => { charger(filtre); }, [filtre]));

  const onRefresh = () => {
    setRefreshing(true);
    charger(filtre);
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <FondModule theme={theme} />
      <View style={[styles.header, { borderColor: theme.border }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>📰 Actualités</Text>
        <KiraHeaderIcon size={28} color={theme.accent} onPress={() => navigation.navigate('KiraChat')} />
        {source === 'live' && <Text style={styles.liveTag}>🟢</Text>}
      </View>

      {providersActifs.length === 0 && (
        <TouchableOpacity style={styles.setupBanner} onPress={() => navigation.navigate('Parametres')}>
          <Text style={styles.setupBannerText}>
            💡 Aucun fournisseur d'actualités activé. Configure NewsAPI et/ou GNews dans Paramètres → 🔑 API →
          </Text>
        </TouchableOpacity>
      )}
      {source === 'non_configure' && providersActifs.length > 0 && (
        <TouchableOpacity style={styles.setupBanner} onPress={() => navigation.navigate('Parametres')}>
          <Text style={styles.setupBannerText}>
            💡 Articles de démonstration — ajoute tes clés API pour les fournisseurs activés →
          </Text>
        </TouchableOpacity>
      )}
      {source === 'vide' && (
        <View style={styles.setupBanner}>
          <Text style={styles.setupBannerText}>
            ℹ️ Aucun article récent trouvé pour "{filtre}" auprès de tes fournisseurs — articles
            de démonstration affichés à la place. Essaie une autre catégorie ou reviens plus tard.
          </Text>
        </View>
      )}
      {erreurs.length > 0 && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>⚠️ {erreurs.join(' · ').slice(0, 100)}</Text>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtresRow} style={styles.filtresScroll}>
        {CATEGORIES.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.filtreChip, { backgroundColor: filtre === cat ? PALETTE.violet : 'rgba(255,255,255,0.06)', borderColor: filtre === cat ? PALETTE.violet : 'rgba(255,255,255,0.08)' }]}
            onPress={() => setFiltre(cat)}
          >
            <Text style={{ color: filtre === cat ? '#000' : '#888899', fontSize: 11, fontWeight: filtre === cat ? '700' : '400' }}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator color={theme.accent} size="large" />
          <Text style={{ color: '#666677', marginTop: 12, fontSize: 12 }}>Chargement des actualités...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.contenuScroll}
          contentContainerStyle={{ padding: 16, paddingBottom: 60 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.accent} />}
        >
          <VerreView style={[styles.coachBox, { backgroundColor: theme.accent + '10', borderColor: theme.accent + '25' }]}>
            <Text style={[styles.coachLabel, { color: PALETTE.violet }]}>🌟 Kira — Actualités</Text>
            <Text style={styles.coachText}>
              {synthese || (source === 'live'
                ? `${articles.length} articles via ${providersActifs.join(' + ')}. Je peux te les lire ou te les résumer !`
                : 'Configure NewsAPI et/ou GNews pour des actualités toujours à jour.')}
            </Text>
            <View style={styles.niveaux}>
              {[['courte', 'Courte'], ['detaillee', 'Détaillée'], ['approfondie', 'Approfondie']].map(([id, label]) => (
                <TouchableOpacity key={id} onPress={() => choisirNiveau(id)} style={[styles.niveauChip, niveau === id && { backgroundColor: theme.accent, borderColor: theme.accent }]}>
                  <Text style={[styles.niveauTxt, niveau === id && { color: '#fff', fontWeight: '800' }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={styles.kiraBtns}>
              <TouchableOpacity style={[styles.kiraBtn, { borderColor: theme.accent + '88' }]} onPress={lireTitres}>
                <Text style={styles.kiraBtnTxt}>{lecture ? '⏹ Arrêter' : '🎙 Écouter les titres'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.kiraBtn, { borderColor: theme.accent + '88' }]} onPress={synthetiser} disabled={syntheseEnCours}>
                {syntheseEnCours ? <ActivityIndicator color={theme.accent} size="small" /> : <Text style={styles.kiraBtnTxt}>✨ Synthèse de Kira</Text>}
              </TouchableOpacity>
            </View>
          </VerreView>

          {(() => {
            const liste = filtre === 'Favoris' ? favoris : articles;
            const unes = liste.slice(0, 5);
            const reste = liste.slice(5);
            return (
              <>
                {unes.length > 0 && (
                  <View style={{ marginBottom: 16 }}>
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      snapToInterval={LARGEUR_UNE + 12}
                      decelerationRate="fast"
                      onMomentumScrollEnd={e => setIndexUne(Math.round(e.nativeEvent.contentOffset.x / (LARGEUR_UNE + 12)))}
                    >
                      {unes.map((une, k) => (
                        <TouchableOpacity key={une.id ?? k} activeOpacity={0.9} onPress={() => ouvrir(une)} style={[styles.heroCard, { width: LARGEUR_UNE, marginRight: 12, marginBottom: 0 }]}>
                          <PhotoActu article={une} hauteur={260}>
                            <VoileBas hauteur={170} />
                            <View style={{ padding: 16 }}>
                              <View style={[styles.heroBadge, { backgroundColor: (une.c || '#6C63FF') + 'dd' }]}>
                                <Text style={styles.heroBadgeTxt}>{k === 0 ? 'À LA UNE · ' : ''}{(une.cat || 'Actu').toUpperCase()}</Text>
                              </View>
                              <Text style={styles.heroTitre} numberOfLines={3}>{une.t}</Text>
                            </View>
                          </PhotoActu>
                          <View style={styles.heroPied}>
                            <PiedArticle article={une} favori={estFavori(une)} onFavori={() => basculerFavori(une)} onPartager={() => partager(une)} />
                          </View>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    {unes.length > 1 && (
                      <View style={styles.points}>
                        {unes.map((_, k) => <View key={k} style={[styles.point, k === indexUne && { backgroundColor: theme.accent, width: 18 }]} />)}
                      </View>
                    )}
                  </View>
                )}

                {reste.map((a, i) => (
                  <TouchableOpacity key={a.id ?? i} activeOpacity={0.9} onPress={() => ouvrir(a)} style={styles.discoverCard}>
                    <PhotoActu article={a} hauteur={170} />
                    <View style={{ padding: 14, paddingBottom: 10 }}>
                      <Text style={styles.discoverTitre} numberOfLines={3}>{a.t}</Text>
                      {!!a.r && a.r !== 'Pas de résumé disponible.' && <Text style={styles.discoverResume} numberOfLines={2}>{a.r}</Text>}
                      <PiedArticle article={a} favori={estFavori(a)} onFavori={() => basculerFavori(a)} onPartager={() => partager(a)} />
                    </View>
                  </TouchableOpacity>
                ))}
              </>
            );
          })()}

          {(filtre === 'Favoris' ? favoris : articles).length === 0 && (
            <Text style={styles.emptyText}>{filtre === 'Favoris' ? 'Aucun favori pour l\'instant — touche ♡ sur un article pour le garder.' : 'Aucun article trouvé pour cette catégorie.'}</Text>
          )}
        </ScrollView>
      )}

      {/* ── Modal WebView : affiche l'article complet SANS quitter l'app ── */}
      <Modal visible={!!articleOuvert} animationType="slide" onRequestClose={() => setArticleOuvert(null)}>
        <View style={[styles.webviewHeader, { backgroundColor: theme.surface }]}>
          <TouchableOpacity onPress={() => setArticleOuvert(null)} style={styles.webviewCloseBtn}>
            <Text style={{ color: '#fff', fontSize: 18 }}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.webviewTitle} numberOfLines={1}>{articleOuvert?.src}</Text>
        </View>
        {articleOuvert && (
          <WebView
            source={{ uri: articleOuvert.url }}
            style={{ flex: 1 }}
            startInLoadingState
            renderLoading={() => (
              <View style={styles.webviewLoading}>
                <ActivityIndicator color={theme.accent} size="large" />
              </View>
            )}
          />
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff', flex: 1 },
  liveTag: { fontSize: 12 },
  setupBanner: { backgroundColor: 'rgba(108,99,255,0.1)', paddingHorizontal: 16, paddingVertical: 10 },
  setupBannerText: { fontSize: 10, color: '#aaa', lineHeight: 15 },
  errorBanner: { backgroundColor: 'rgba(255,101,132,0.12)', paddingHorizontal: 16, paddingVertical: 10 },
  errorBannerText: { fontSize: 10, color: PALETTE.pink, lineHeight: 15 },
  filtresScroll: { flexGrow: 0, flexShrink: 0 },
  filtresRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  contenuScroll: { flex: 1 },
  filtreChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 99, borderWidth: 1 },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: 60 },
  coachBox: { borderRadius: 12, padding: 13, borderWidth: 1, marginBottom: 14 },
  coachLabel: { fontSize: 11, fontWeight: '600', marginBottom: 4 },
  coachText: { fontSize: 12, color: '#ccc', lineHeight: 18 },
  heroCard: { borderRadius: 24, overflow: 'hidden', marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
  heroBadge: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, marginBottom: 8 },
  heroBadgeTxt: { color: '#fff', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  heroTitre: { color: '#fff', fontSize: 21, fontWeight: '800', lineHeight: 27, textShadowColor: '#000', textShadowRadius: 8 },
  niveaux: { flexDirection: 'row', gap: 6, marginTop: 12 },
  niveauChip: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 99, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' },
  niveauTxt: { color: '#c9cae6', fontSize: 11 },
  kiraBtns: { flexDirection: 'row', gap: 8, marginTop: 10 },
  kiraBtn: { flex: 1, minHeight: 38, borderRadius: 99, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.06)' },
  kiraBtnTxt: { color: '#fff', fontSize: 12, fontWeight: '700' },
  points: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  point: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)' },
  heroPied: { paddingHorizontal: 14, paddingVertical: 10 },
  discoverCard: { borderRadius: 22, overflow: 'hidden', marginBottom: 16, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
  discoverTitre: { color: '#fff', fontSize: 17, fontWeight: '700', lineHeight: 23 },
  discoverResume: { color: '#a9aac8', fontSize: 13, lineHeight: 19, marginTop: 6 },
  pied: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 12 },
  avatarSrc: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  avatarSrcTxt: { color: '#fff', fontSize: 12, fontWeight: '800' },
  piedSrc: { flex: 1, color: '#e4e4f4', fontSize: 12, fontWeight: '600' },
  piedDate: { color: '#8e8fb0', fontWeight: '400' },
  piedIcone: { color: '#c9cae6', fontSize: 22, paddingHorizontal: 4 },
  actuCard: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 13, marginBottom: 9, borderWidth: 1, borderLeftWidth: 3 },
  actuHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  actuTitle: { fontSize: 13, fontWeight: '600', color: '#fff', lineHeight: 18, flex: 1 },
  actuResume: { fontSize: 12, color: '#aaa', lineHeight: 18, marginTop: 4 },
  actuFooter: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actuSrc: { fontSize: 10, color: '#555566' },
  actuLien: { fontSize: 11, fontWeight: '600' },
  actuSrcSmall: { fontSize: 10, color: '#444455' },
  emptyText: { fontSize: 13, color: '#555566', textAlign: 'center', marginTop: 30 },
  webviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14 },
  webviewCloseBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  webviewTitle: { color: '#fff', fontSize: 14, fontWeight: '600', flex: 1 },
  webviewLoading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#05050f' },
});
