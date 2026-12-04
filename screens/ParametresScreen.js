// ═══════════════════════════════════════════
//  PARAMETRESSCREEN.JS — Le "deuxième cœur" de Kira
//  MISE À JOUR LOT 6 : nouvelle section "🔑 API"
//  pour saisir les clés (météo + IA), avec lien
//  de création sous chaque fournisseur.
// ═══════════════════════════════════════════

import { useFocusEffect } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker'; // LOT 81
import { File } from 'expo-file-system'; // LOT 81
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert, Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import GeoKiraCard from '../components/GeoKiraCard'; // LOT 54
import KiraIcon from '../components/KiraIcon';
import { BackButton, SectionLabel, Toggle } from '../components/Shared';
import { refreshKiraWidget } from '../utils/widgetUpdater';
import {
  ACTUALITES_PROVIDERS,
  AI_PROVIDERS,
  getActiveAiProvider,
  getActiveKiraIcon,
  getActiveTraductionProvider,
  getActualitesProvidersActifs,
  getAllApiKeys,
  getRendu3DActif,
  KIRA_ICONS,
  PICOVOICE_PROVIDER,
  removeApiKey,
  setActiveAiProvider,
  setActiveKiraIcon,
  setActiveTraductionProvider,
  setActualitesProvidersActifs,
  setApiKey,
  setRendu3DActif,
  TRADUCTION_PROVIDERS,
  WEATHER_PROVIDER,
} from '../utils/apiKeys';
import { getCustomModules, supprimerCustomModule } from '../utils/customModules';
import { apparierAvecBridge } from '../utils/driverPhilipsHue';
import { getFaitsMemorises, oublierFait, oublierTout } from '../utils/kiraMemoire';
import { demarrerEcoutePermanente, arreterEcoutePermanente, ecoutePermanenteActive } from '../utils/wakeWordService';
import {
  connecterHealthConnect,
  deconnecterHealthConnect,
  estConnecteAHealthConnect,
  ouvrirInstallationHealthConnect,
} from '../utils/healthConnectService';
import { getTuyaConfigActuelle, setTuyaConfig } from '../utils/driverTuya';
import { getHaConfigActuelle, setHaConfig } from '../utils/driverHomeAssistant';
import { getVoixGeminiChoisie, setVoixGeminiChoisie, VOIX_GEMINI_DISPONIBLES } from '../utils/kiraVoix'; // LOT 82
import { deconnecterGoogle, estConnecteAGoogle, getGoogleClientId, setGoogleClientId } from '../utils/googleAuth';
import {
  annulerParCle,
  annulerToutesLesNotifications,
  demanderPermissionNotifications,
  reprogrammerQuotidienne,
  verifierPermissionNotifications,
  NOTIFS_KIRA, // LOT 97 — config déplacée dans utils/notifications.js
  normaliserHeure,
  resynchroniserNotificationsKira,
} from '../utils/notifications';
import { exporterDonneesJSON, getDateDerniereSauvegardeAuto, importerDonneesJSON } from '../utils/dataBackup'; // LOT 58 / LOT 74 / LOT 87
import { getData, resetAllData, setData } from '../utils/storage';
import { getTheme, PALETTE, THEMES } from '../utils/theme';
import { FondModule } from '../components/FondModule'; // LOT 106
import { VerreView } from '../components/VerreView'; // LOT 106
import ErreurBoundary from '../components/ErreurBoundary'; // LOT 99
import { infosMiseAJour, redemarrerApplication, verifierEtTelecharger } from '../utils/miseAJour'; // LOT 102

const SECTIONS = [
  { id: 'profil', l: '👤 Profil' },
  { id: 'apparence', l: '🎨 Apparence' },
  { id: 'modules', l: '🧩 Modules' },
  { id: 'api', l: '🔑 API' },
  { id: 'kira', l: '🌟 Kira' },
  { id: 'notifs', l: '🔔 Notifs' },
  { id: 'securite', l: '🔒 Sécurité' },
];

const TOUS_MODULES = [
  { id: 'agenda', icon: '📅', label: 'Agenda' }, { id: 'sante', icon: '❤️', label: 'Santé' },
  { id: 'guitare', icon: '🎸', label: 'Guitare & Chant' }, { id: 'cuisine', icon: '🍳', label: 'Cuisine' },
  { id: 'courses', icon: '🛒', label: 'Courses' }, { id: 'meteo', icon: '⛅', label: 'Météo' },
  { id: 'horoscope', icon: '✨', label: 'Horoscope' }, { id: 'notes', icon: '📝', label: 'Notes' },
  { id: 'potager', icon: '🌱', label: 'Potager' }, { id: 'parking', icon: '🅿️', label: 'Parking' },
  { id: 'actualites', icon: '📰', label: 'Actualités' }, { id: 'traduction', icon: '🌍', label: 'Traduction' },
  { id: 'reveil', icon: '⏰', label: 'Réveil' },
  { id: 'domotique', icon: '🏠', label: 'Domotique' },
  { id: 'humeur', icon: '😊', label: 'Humeur' },
  { id: 'minuteur', icon: '⏱️', label: 'Minuteur' },
  { id: 'meditation', icon: '🧘', label: 'Méditation' },
  { id: 'objectifs', icon: '🎯', label: 'Objectifs' },
  { id: 'budget', icon: '💰', label: 'Budget' },
];

const COULEURS_ACCENT = [PALETTE.purple, PALETTE.teal, PALETTE.pink, PALETTE.orange, PALETTE.blue, PALETTE.violet, PALETTE.magenta, PALETTE.green, PALETTE.yellow, PALETTE.cyan];

// LOT 77 — demande de David : choisir quels cercles apparaissent en haut de
// l'écran Santé (Pas/kcal/Sommeil/Eau), 1 ou plusieurs selon son envie.
const CERCLES_SANTE = [
  { id: 'pas', icon: '👣', label: 'Pas' },
  { id: 'kcal', icon: '🔥', label: 'Calories' },
  { id: 'som', icon: '😴', label: 'Sommeil' },
  { id: 'eau', icon: '💧', label: 'Eau' },
];

export default function ParametresScreen({ navigation }) {
  const [section, setSection] = useState('profil');
  const [profil, setProfil] = useState({});
  const [prefs, setPrefs] = useState({});
  const [modulesActifs, setModulesActifs] = useState([]);
  const [cerclesSante, setCerclesSante] = useState(CERCLES_SANTE.map(c => c.id)); // LOT 77
  const [modulesPersonnalises, setModulesPersonnalises] = useState([]);
  const [saved, setSaved] = useState(false);
  const [exportEnCours, setExportEnCours] = useState(false); // LOT 58
  const [dateSauvegardeAuto, setDateSauvegardeAuto] = useState(null); // LOT 87
  const [showImport, setShowImport] = useState(false); // LOT 74
  const [texteImport, setTexteImport] = useState('');
  const [importEnCours, setImportEnCours] = useState(false);
  const [widgetMsg, setWidgetMsg] = useState(null);
  const [ecouteActive, setEcouteActive] = useState(false);
  const [ecouteChargement, setEcouteChargement] = useState(false);
  const [ecouteMsg, setEcouteMsg] = useState(null);
  const [hcConnecte, setHcConnecteState] = useState(false);
  const [tuyaForm, setTuyaForm] = useState({ clientId: '', clientSecret: '', uid: '', region: 'eu' });
  const [tuyaConfigure, setTuyaConfigure] = useState(false);
  const [tuyaMsg, setTuyaMsg] = useState(null);
  const [haForm, setHaForm] = useState({ urlLocale: '', urlDistante: '', token: '' }); // LOT 80
  const [haConfigure, setHaConfigure] = useState(false);
  const [haMsg, setHaMsg] = useState(null);
  const [voixChoisie, setVoixChoisie] = useState('Sulafat'); // LOT 82

  // ── État spécifique à la section API ──
  const [apiKeys, setApiKeysState] = useState({});
  const [providerActif, setProviderActif] = useState(null);
  const [editingKey, setEditingKey] = useState(null); // id du fournisseur en cours d'édition
  const [tempKeyValue, setTempKeyValue] = useState('');
  const [keySaved, setKeySaved] = useState(null);
  const [permissionNotifOk, setPermissionNotifOk] = useState(true);
  const [googleClientId, setGoogleClientIdState] = useState('');
  const [googleClientIdSaved, setGoogleClientIdSaved] = useState(false);
  const [googleConnecte, setGoogleConnecte] = useState(false);
  const [hueBridgeIp, setHueBridgeIpState] = useState('');
  const [hueConnecte, setHueConnecte] = useState(false);
  const [hueAppairage, setHueAppairage] = useState(false);
  const [hueMessage, setHueMessage] = useState(null);
  const [traductionProviderActif, setTraductionProviderActif] = useState('deepl');
  const [actualitesProvidersActifs, setActualitesProvidersActifsState] = useState(['newsapi']);
  const [kiraIconActive, setKiraIconActiveState] = useState('embleme');
  const [rendu3DActif, setRendu3DActifState] = useState(false); // LOT 63
  const [faitsMemorises, setFaitsMemorises] = useState([]);

  // Recharge les modules personnalisés chaque fois que l'écran reprend le
  // focus (ex: retour depuis le constructeur après avoir créé/modifié un
  // module) — sans ça, la liste resterait figée à l'état du premier montage.
  const chargerModulesPersonnalises = useCallback(async () => {
    setModulesPersonnalises(await getCustomModules());
  }, []);
  useFocusEffect(useCallback(() => { chargerModulesPersonnalises(); }, [chargerModulesPersonnalises]));

  // Même logique pour la mémoire de Kira : recharge à chaque focus, pour
  // refléter les faits ajoutés depuis le chat entre deux visites de cet écran.
  const chargerFaitsMemorises = useCallback(async () => {
    setFaitsMemorises(await getFaitsMemorises());
  }, []);
  useFocusEffect(useCallback(() => { chargerFaitsMemorises(); }, [chargerFaitsMemorises]));

  useEffect(() => {
    (async () => {
      const [p, pr, m, keys, provider] = await Promise.all([
        getData('profil'), getData('prefs'), getData('modules_actifs'),
        getAllApiKeys(), getActiveAiProvider(),
      ]);
      setProfil(p || {});
      setPrefs(pr || {});
      setModulesActifs(m && m.length ? m : TOUS_MODULES.map(x => x.id));
      setApiKeysState(keys || {});
      setProviderActif(provider);
      setPermissionNotifOk(await verifierPermissionNotifications());
      setGoogleClientIdState((await getGoogleClientId()) || '');
      setGoogleConnecte(await estConnecteAGoogle());
      const hueConfig = (await getData('hue_config')) || {};
      setHueBridgeIpState(hueConfig.bridgeIp || '');
      setHueConnecte(!!(hueConfig.bridgeIp && hueConfig.username));
      setTraductionProviderActif(await getActiveTraductionProvider());
      setActualitesProvidersActifsState(await getActualitesProvidersActifs());
      setKiraIconActiveState(await getActiveKiraIcon());
      setRendu3DActifState(await getRendu3DActif()); // LOT 63
      setEcouteActive(ecoutePermanenteActive());
      setHcConnecteState(await estConnecteAHealthConnect());
      const cerclesSauves = await getData('sante_cercles_visibles'); // LOT 77
      setCerclesSante(Array.isArray(cerclesSauves) && cerclesSauves.length ? cerclesSauves : CERCLES_SANTE.map(c => c.id));
      const tuyaConfig = await getTuyaConfigActuelle();
      setTuyaForm({
        clientId: tuyaConfig.clientId || '',
        clientSecret: tuyaConfig.clientSecret || '',
        uid: tuyaConfig.uid || '',
        region: tuyaConfig.region || 'eu',
      });
      setTuyaConfigure(!!(tuyaConfig.clientId && tuyaConfig.clientSecret && tuyaConfig.uid));
      const haConfig = await getHaConfigActuelle(); // LOT 80
      setHaForm({ urlLocale: haConfig.urlLocale || '', urlDistante: haConfig.urlDistante || '', token: haConfig.token || '' });
      setHaConfigure(!!((haConfig.urlLocale || haConfig.urlDistante) && haConfig.token));
      setVoixChoisie(await getVoixGeminiChoisie()); // LOT 82
      setDateSauvegardeAuto(await getDateDerniereSauvegardeAuto()); // LOT 87
    })();
  }, []);

  const theme = getTheme(prefs.theme || 'cosmos');
  const accent = prefs.accent || theme.accent;

  const saveProfil = async () => {
    await setData('profil', profil);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const updatePref = async (key, value) => {
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    await setData('prefs', updated);
    if (String(key).startsWith('widget')) refreshKiraWidget().catch(() => {}); // LOT 109
  };

  const toggleModule = async id => {
    const updated = modulesActifs.includes(id) ? modulesActifs.filter(x => x !== id) : [...modulesActifs, id];
    setModulesActifs(updated);
    await setData('modules_actifs', updated);
  };

  // LOT 77 — au moins un cercle doit rester affiché, sinon l'écran Santé
  // se retrouverait vide en haut sans explication pour David.
  const toggleCercleSante = async id => {
    const dejaActif = cerclesSante.includes(id);
    if (dejaActif && cerclesSante.length === 1) return;
    const updated = dejaActif ? cerclesSante.filter(x => x !== id) : [...cerclesSante, id];
    setCerclesSante(updated);
    await setData('sante_cercles_visibles', updated);
  };

  // ── Gestion des clés API ──
  const ouvrirLien = url => {
    Linking.openURL(url).catch(() => Alert.alert('Erreur', "Impossible d'ouvrir le lien."));
  };

  const commencerEdition = providerId => {
    setEditingKey(providerId);
    setTempKeyValue(apiKeys[providerId] || '');
  };

  const sauverCle = async providerId => {
    const updated = await setApiKey(providerId, tempKeyValue);
    setApiKeysState(updated);
    setEditingKey(null);
    setKeySaved(providerId);
    setTimeout(() => setKeySaved(null), 2000);
  };

  const supprimerCle = async providerId => {
    const updated = await removeApiKey(providerId);
    setApiKeysState(updated);
    if (providerActif === providerId) {
      await setActiveAiProvider(null);
      setProviderActif(null);
    }
  };

  const choisirProviderActif = async providerId => {
    await setActiveAiProvider(providerId);
    setProviderActif(providerId);
  };

  const toggleActualitesProvider = async providerId => {
    const updated = actualitesProvidersActifs.includes(providerId)
      ? actualitesProvidersActifs.filter(p => p !== providerId)
      : [...actualitesProvidersActifs, providerId];
    setActualitesProvidersActifsState(updated);
    await setActualitesProvidersActifs(updated);
  };

  const choisirTraductionProvider = async providerId => {
    setTraductionProviderActif(providerId);
    await setActiveTraductionProvider(providerId);
  };

  const choisirKiraIcon = async iconId => {
    setKiraIconActiveState(iconId);
    await setActiveKiraIcon(iconId);
  };

  const toggleRendu3D = async valeur => {
    setRendu3DActifState(valeur);
    await setRendu3DActif(valeur);
  };

  const sauverGoogleClientId = async () => {
    await setGoogleClientId(googleClientId);
    setGoogleClientIdSaved(true);
    setTimeout(() => setGoogleClientIdSaved(false), 2500);
  };

  const deconnecterGoogleDepuisParams = () => {
    Alert.alert('Déconnecter Google Agenda', 'Tu pourras te reconnecter à tout moment.', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Déconnecter', style: 'destructive', onPress: async () => { await deconnecterGoogle(); setGoogleConnecte(false); } },
    ]);
  };

  const supprimerFaitMemorise = async id => {
    await oublierFait(id);
    chargerFaitsMemorises();
  };

  const confirmerOubliTotal = () => {
    Alert.alert(
      '⚠️ Effacer toute la mémoire de Kira',
      "Kira oubliera tout ce que tu lui as demandé de retenir. Cette action est irréversible.",
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Tout effacer', style: 'destructive', onPress: async () => { await oublierTout(); chargerFaitsMemorises(); } },
      ]
    );
  };

  const apparierHue = async () => {
    if (!hueBridgeIp.trim()) {
      setHueMessage('⚠️ Renseigne d\'abord l\'adresse IP du bridge.');
      return;
    }
    setHueAppairage(true);
    setHueMessage(null);
    const { succes, erreur } = await apparierAvecBridge(hueBridgeIp.trim());
    setHueAppairage(false);
    if (succes) {
      setHueConnecte(true);
      setHueMessage('✅ Appariement réussi !');
    } else {
      setHueMessage(`⚠️ ${erreur}`);
    }
  };

  // LOT 58 — Export réel des données (le bouton existait mais ne faisait rien)
  const lancerExportDonnees = async () => {
    setExportEnCours(true);
    try {
      const { nbCles } = await exporterDonneesJSON();
      Alert.alert('✅ Export prêt', `${nbCles} clés de données exportées. Choisis où l'enregistrer dans le menu de partage qui s'est ouvert.`);
    } catch (e) {
      Alert.alert('Erreur', `L'export a échoué : ${e.message}`);
    }
    setExportEnCours(false);
  };

  // LOT 74 — Rend fonctionnel le bouton d'import (jusqu'ici "bientôt disponible").
  // Confirmation obligatoire avant d'écraser les données actuelles — action
  // irréversible, comme la réinitialisation.
  const [fichierImportMsg, setFichierImportMsg] = useState(null); // LOT 81

  // LOT 81 — permet de choisir directement le fichier .json exporté, au lieu
  // de devoir l'ouvrir ailleurs et copier-coller tout son contenu à la main.
  const choisirFichierImport = async () => {
    setFichierImportMsg(null);
    try {
      const resultat = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
      if (resultat.canceled) return;
      const uri = resultat.assets?.[0]?.uri;
      if (!uri) return;
      const contenu = await new File(uri).text();
      setTexteImport(contenu);
      setFichierImportMsg(`✅ "${resultat.assets[0].name}" chargé — vérifie puis appuie sur "Restaurer cette sauvegarde".`);
    } catch (e) {
      setFichierImportMsg(`⚠️ Impossible de lire ce fichier : ${e.message}`);
    }
  };

  const lancerImportDonnees = () => {
    if (!texteImport.trim()) return;
    Alert.alert(
      '⚠️ Restaurer cette sauvegarde ?',
      'Toutes les données actuellement présentes dans les clés concernées seront REMPLACÉES par celles de la sauvegarde. Cette action est irréversible — exporte tes données actuelles avant si tu veux pouvoir revenir en arrière.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Restaurer', style: 'destructive', onPress: async () => {
            setImportEnCours(true);
            try {
              const { nbCles, dateExport } = await importerDonneesJSON(texteImport);
              setTexteImport('');
              setShowImport(false);
              Alert.alert(
                '✅ Sauvegarde restaurée',
                `${nbCles} clés de données restaurées${dateExport ? ` (exportées le ${new Date(dateExport).toLocaleDateString('fr-FR')})` : ''}. Ferme et rouvre l'application pour que tous les écrans affichent les données restaurées.`
              );
            } catch (e) {
              Alert.alert('Erreur', e.message);
            }
            setImportEnCours(false);
          },
        },
      ]
    );
  };

  const confirmReset = () => {
    Alert.alert(
      "⚠️ Réinitialiser l'application",
      'Toutes tes données (profil, agenda, courses, notes, clés API, conversations Kira, alarmes et notifications...) seront définitivement effacées. Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Réinitialiser', style: 'destructive', onPress: async () => { await annulerToutesLesNotifications(); await resetAllData(); Alert.alert('✅ Application réinitialisée', "Redémarre l'application pour appliquer les changements."); } },
      ]
    );
  };

  // LOT 97 — NOTIFS_KIRA est maintenant importé depuis utils/notifications.js

  const demanderPermissionNotifSiBesoin = async () => {
    if (permissionNotifOk) return true;
    const accordee = await demanderPermissionNotifications();
    setPermissionNotifOk(accordee);
    if (!accordee) {
      Alert.alert('Permission refusée', "Sans autorisation, ces rappels seront enregistrés mais ne sonneront pas réellement. Active-la depuis les réglages Android de l'application si tu changes d'avis.");
    }
    return accordee;
  };

  const toggleNotifKira = async (notifConfig, activerMaintenant) => {
    await updatePref(notifConfig.key, activerMaintenant);
    if (!activerMaintenant) {
      await annulerParCle(notifConfig.key);
      return;
    }
    const ok = await demanderPermissionNotifSiBesoin();
    if (!ok) return;
    const heureStr = prefs[`${notifConfig.key}_heure`] || notifConfig.heureDefaut;
    const [h, m] = heureStr.split(':').map(Number);
    await reprogrammerQuotidienne(notifConfig.key, notifConfig.titre, notifConfig.corps, h, m);
  };

  // LOT 97 — l'heure n'est plus reprogrammée à chaque touche tapée (cause des
  // notifications en double/orphelines, ex. à 4h du matin). Pendant la saisie on
  // ne change que l'affichage ; la validation se fait à la fin de la saisie.
  const saisirHeureNotifKira = (notifConfig, texte) => {
    setPrefs(p => ({ ...p, [`${notifConfig.key}_heure`]: texte }));
  };

  const validerHeureNotifKira = async (notifConfig, texteSaisi) => {
    const heure = typeof normaliserHeure === 'function' ? normaliserHeure(texteSaisi) : (/^([01]?\d|2[0-3]):[0-5]\d$/.test(String(texteSaisi).trim()) ? String(texteSaisi).trim().padStart(5, '0') : null);
    if (!heure) {
      Alert.alert('Heure invalide', 'Écris l\'heure sous la forme 21:30 (entre 00:00 et 23:59).');
      const sauvegardees = (await getData('prefs')) || {};
      setPrefs(sauvegardees);
      return;
    }
    await updatePref(`${notifConfig.key}_heure`, heure);
    if (prefs[notifConfig.key] !== true) return; // désactivée : rien à programmer
    const ok = await verifierPermissionNotifications();
    if (!ok) return;
    const [h, m] = heure.split(':').map(Number);
    await reprogrammerQuotidienne(notifConfig.key, notifConfig.titre, notifConfig.corps, h, m);
  };

  // LOT 102 — mises à jour en ligne
  const [majEnCours, setMajEnCours] = useState(false);
  const verifierMiseAJourManuel = async () => {
    setMajEnCours(true);
    const r = await verifierEtTelecharger();
    setMajEnCours(false);
    if (r.etat === 'telechargee') {
      Alert.alert('✨ Mise à jour téléchargée', 'Redémarrer Kira maintenant pour l\'appliquer ?', [
        { text: 'Plus tard', style: 'cancel' },
        { text: 'Redémarrer', onPress: () => { redemarrerApplication().catch(() => {}); } },
      ]);
    } else if (r.etat === 'a-jour') {
      Alert.alert('✅ Kira est à jour', 'Aucune nouvelle mise à jour disponible.');
    } else if (r.etat === 'desactive') {
      Alert.alert('Mises à jour désactivées', 'Cette version de Kira n\'a pas les mises à jour en ligne (version de développement).');
    } else {
      Alert.alert('Impossible de vérifier', `${r.message || 'Erreur inconnue'}\n\nVérifie ta connexion internet.`);
    }
  };

  const nettoyerNotifications = async () => {
    const prefsActuelles = (await getData('prefs')) || {};
    if (typeof resynchroniserNotificationsKira !== 'function') {
      Alert.alert('Fichier à mettre à jour', "Recopie utils/notifications.js depuis le ZIP du lot 97, puis relance l'application.");
      return;
    }
    const total = await resynchroniserNotificationsKira(prefsActuelles);
    Alert.alert('🧹 Notifications nettoyées', `Toutes les anciennes notifications ont été supprimées. ${total} notification(s) programmée(s) au total (rappels activés + alarmes du Réveil).`);
  };

  const PROFIL_FIELDS = [
    ['Prénom', 'prenom', 'Votre prénom'], ['Nom', 'nom', 'Votre nom de famille'],
    ['Email', 'email', 'votremail@exemple.com'], ['Ville', 'ville', 'Votre ville (pour la météo)'],
    ['Date de naissance', 'naissance', 'JJ/MM/AAAA'], ['Niveau guitare', 'guitareNiv', 'Débutant / Intermédiaire / Avancé'],
    ['Niveau chant', 'chantNiv', 'Débutant / Intermédiaire'], ['Style musical', 'style', 'Rock, Blues, Pop...'],
    ['Objectif calorique (kcal)', 'calObj', '2200'], ['Objectif sommeil (h)', 'sleepObj', '8'],
    ['Objectif pas / jour', 'pasObj', '10000'], ['Objectif eau (L)', 'eauObj', '2.5'],
  ];

  const renderSection = () => {
    if (section === 'profil') {
      return (
        <View>
          <View style={styles.profileHeader}>
            <View style={[styles.avatarBig, { backgroundColor: accent + '22', borderColor: accent }]}>
              <Text style={{ fontSize: 34 }}>🎸</Text>
            </View>
            <Text style={styles.profileName}>{profil.prenom || profil.nom || 'Mon Profil'}</Text>
            <Text style={styles.profileSub}>{profil.ville || ''}</Text>
          </View>
          {PROFIL_FIELDS.map(([label, key, placeholder]) => (
            <View key={key} style={{ marginBottom: 12 }}>
              <Text style={styles.fieldLabel}>{label}</Text>
              <TextInput
                style={styles.input}
                placeholder={placeholder}
                placeholderTextColor="#555566"
                value={String(profil[key] || '')}
                onChangeText={t => setProfil({ ...profil, [key]: t })}
                keyboardType={['calObj', 'sleepObj', 'pasObj', 'eauObj'].includes(key) ? 'numeric' : 'default'}
              />
            </View>
          ))}
          <Text style={styles.infoSmall}>
            💡 Renseigne ta ville pour que le module Météo affiche les conditions réelles de chez toi.
          </Text>
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: accent }]} onPress={saveProfil}>
            <Text style={styles.saveBtnText}>💾 Enregistrer le profil</Text>
          </TouchableOpacity>
          {saved && <Text style={styles.savedText}>✅ Profil enregistré !</Text>}
        </View>
      );
    }

    if (section === 'apparence') {
      return (
        <View>
          <SectionLabel>Thème</SectionLabel>
          {/* LOT 88 — mode automatique : bascule entre Cosmos (jour, 7h-19h)
              et Sunset (soir/nuit) tout seul. Désactive la sélection manuelle
              tant qu'il est actif, pour éviter la confusion ("j'ai choisi
              Aurora, pourquoi ça change ?"). */}
          <View style={[styles.toggleRow, { marginBottom: 12 }]}>
            <Text style={styles.toggleLabel}>🌗 Thème automatique selon l'heure</Text>
            <Toggle value={!!prefs.themeAuto} onChange={v => updatePref('themeAuto', v)} color={accent} />
          </View>
          {prefs.themeAuto && (
            <Text style={[styles.infoSmall, { marginBottom: 10 }]}>
              Cosmos le jour (7h-19h), Sunset le soir — la sélection manuelle ci-dessous est
              momentanément ignorée.
            </Text>
          )}
          <View style={[styles.themeRow, prefs.themeAuto && { opacity: 0.4 }]} pointerEvents={prefs.themeAuto ? 'none' : 'auto'}>
            {Object.entries(THEMES).map(([key, th]) => (
              <TouchableOpacity
                key={key}
                style={[styles.themeChip, { borderColor: (prefs.theme || 'cosmos') === key ? th.accent : 'rgba(255,255,255,0.1)', backgroundColor: (prefs.theme || 'cosmos') === key ? th.accent + '22' : 'rgba(255,255,255,0.04)' }]}
                onPress={() => updatePref('theme', key)}
              >
                <View style={[styles.themeDot, { backgroundColor: th.accent }]} />
                <Text style={{ fontSize: 12, color: '#fff' }}>{th.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <SectionLabel style={{ marginTop: 18 }}>Couleur d'accent</SectionLabel>
          <View style={styles.colorRow}>
            {COULEURS_ACCENT.map(c => (
              <TouchableOpacity key={c} onPress={() => updatePref('accent', c)} style={[styles.colorDot, { backgroundColor: c, borderWidth: accent === c ? 3 : 0 }]} />
            ))}
          </View>
          <SectionLabel style={{ marginTop: 18 }}>Options visuelles</SectionLabel>
          {[['Animations météo (pluie, givre...)', 'weatherFx'], ['Fond aurore animé (accueil)', 'fondAnime'], ['Effet verre & lueurs colorées', 'effetsVerre'], ['Apparition animée des cartes', 'apparitionAnimee'], ['Anneaux de stats rapides', 'quickStats'], ['Dicton du jour', 'dicton']].map(([label, key]) => (
            <View key={key} style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{label}</Text>
              <Toggle value={prefs[key] !== false} onChange={v => updatePref(key, v)} color={accent} />
            </View>
          ))}

          {/* LOT 109 — Réglages du widget de l'écran d'accueil */}
          <SectionLabel style={{ marginTop: 22 }}>📱 Widget « Kira OS — Maxi »</SectionLabel>
          <Text style={styles.infoSmall}>
            Choisis ce que le widget affiche sur l'écran d'accueil de ton téléphone. Les
            changements s'appliquent aussitôt.
          </Text>
          {[['Santé (pas, eau, sommeil)', 'widgetSante'], ['Prochain rendez-vous', 'widgetAgenda'], ['Humeur du jour', 'widgetHumeur'], ['Prochain objectif', 'widgetObjectif'], ['Dicton du jour', 'widgetDicton'], ['Bouton « Parler à Kira »', 'widgetMicro']].map(([label, key]) => (
            <View key={key} style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{label}</Text>
              <Toggle value={prefs[key] !== false} onChange={v => updatePref(key, v)} color={accent} />
            </View>
          ))}
          <SectionLabel style={{ marginTop: 14 }}>Couleur du widget</SectionLabel>
          <View style={styles.colorRow}>
            <TouchableOpacity
              onPress={() => updatePref('widgetCouleur', 'auto')}
              style={[styles.colorDot, { backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center', borderWidth: (prefs.widgetCouleur || 'auto') === 'auto' ? 3 : 0 }]}
            >
              <Text style={{ fontSize: 14 }}>🎭</Text>
            </TouchableOpacity>
            {COULEURS_ACCENT.map(c => (
              <TouchableOpacity key={'w' + c} onPress={() => updatePref('widgetCouleur', c)} style={[styles.colorDot, { backgroundColor: c, borderWidth: prefs.widgetCouleur === c ? 3 : 0 }]} />
            ))}
          </View>
          <Text style={styles.infoSmall}>🎭 = la couleur suit l'humeur de Kira (rose Rush, violet Flow, vert Récup).</Text>
          <TouchableOpacity
            style={[styles.dangerBtn, { marginTop: 10, borderColor: accent + '55' }]}
            onPress={async () => { await refreshKiraWidget(); Alert.alert('Widget', 'Le widget a été redessiné.'); }}
          >
            <Text style={{ color: accent, fontWeight: '700', fontSize: 13, textAlign: 'center' }}>🔄 Redessiner le widget maintenant</Text>
          </TouchableOpacity>

          <VerreView style={[styles.notifCard, { borderColor: prefs.modeEco ? PALETTE.green + '35' : 'rgba(255,255,255,0.06)', marginTop: 14 }]}>
            <View style={styles.notifCardHeader}>
              <Text style={styles.toggleLabel}>🔋 Mode Économie de batterie</Text>
              <Toggle value={!!prefs.modeEco} onChange={v => updatePref('modeEco', v)} color={accent} />
            </View>
            <Text style={styles.infoSmall}>
              Coupe l'icône animée de Kira (pulsations, rotation, étincelles) et les animations
              météo à l'écran, partout dans l'app. Kira reste entièrement fonctionnelle — seul
              le superflu visuel est désactivé pour économiser de la batterie.
            </Text>
          </VerreView>

          {Platform.OS === 'android' && (
            <View style={{ marginTop: 20 }}>
              <SectionLabel>🖼️ Widget écran d'accueil</SectionLabel>
              <View style={[styles.securityBox, { borderColor: accent + '20', backgroundColor: accent + '10' }]}>
                <Text style={styles.securityTitle}>Kira OS — Maxi</Text>
                <Text style={styles.securityText}>
                  Pour l'ajouter : appuie longuement sur ton écran d'accueil Android → "Widgets"
                  → cherche "Kira OS" → fais glisser "Kira OS — Maxi" sur ton écran. Tu pourras
                  ensuite le redimensionner en tirant sur ses coins.{'\n\n'}
                  Android ne le limite pas à une petite case : à sa taille par défaut, il occupe
                  déjà une bonne partie voire la totalité d'une page d'accueil sur la plupart des
                  lanceurs — le plus proche d'un widget "plein écran" que le système permette.
                  {'\n\n'}
                  Il se met à jour tout seul (météo, agenda, forme du jour) à chaque fois que tu
                  ouvres Kira OS, et au minimum toutes les 30 minutes en arrière-plan. Le bouton
                  ci-dessous force une actualisation immédiate si besoin.
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.saveBtn, { backgroundColor: accent, marginTop: 10 }]}
                onPress={async () => {
                  await refreshKiraWidget();
                  setWidgetMsg('✅ Widget actualisé !');
                  setTimeout(() => setWidgetMsg(null), 2500);
                }}
              >
                <Text style={styles.saveBtnText}>🔄 Actualiser le widget maintenant</Text>
              </TouchableOpacity>
              {widgetMsg && <Text style={styles.savedText}>{widgetMsg}</Text>}
            </View>
          )}
          <SectionLabel style={{ marginTop: 18 }}>❤️ Cercles affichés dans Santé</SectionLabel>
          <Text style={styles.infoSmall}>Choisis quelles statistiques apparaissent en haut de l'écran Santé.</Text>
          {CERCLES_SANTE.map(c => {
            const on = cerclesSante.includes(c.id);
            return (
              <View key={c.id} style={[styles.moduleRow, { opacity: on ? 1 : 0.5 }]}>
                <Text style={{ fontSize: 16 }}>{c.icon}</Text>
                <Text style={styles.moduleLabel}>{c.label}</Text>
                <Toggle value={on} onChange={() => toggleCercleSante(c.id)} color={accent} />
              </View>
            );
          })}
        </View>
      );
    }

    if (section === 'modules') {
      return (
        <View>
          <Text style={styles.infoSmall}>Active ou désactive les modules visibles sur ton accueil.</Text>
          {TOUS_MODULES.map(m => {
            const on = modulesActifs.includes(m.id);
            return (
              <View key={m.id} style={[styles.moduleRow, { opacity: on ? 1 : 0.5 }]}>
                <Text style={{ fontSize: 16 }}>{m.icon}</Text>
                <Text style={styles.moduleLabel}>{m.label}</Text>
                <Toggle value={on} onChange={() => toggleModule(m.id)} color={accent} />
              </View>
            );
          })}

          <SectionLabel style={{ marginTop: 22 }}>✨ Mes modules personnalisés</SectionLabel>
          {modulesPersonnalises.length === 0 ? (
            <Text style={styles.infoSmall}>
              Tu n'as encore créé aucun module personnalisé. Crée le tien ci-dessous : une
              liste avec tes propres champs, comme Courses ou Notes, mais pour ce que tu veux
              (matériel de pêche, suivi d'entretien voiture, collection...).
            </Text>
          ) : (
            modulesPersonnalises.map(m => (
              <View key={m.id} style={[styles.moduleRow, { borderColor: m.color + '33', borderWidth: 1 }]}>
                <Text style={{ fontSize: 16 }}>{m.icon}</Text>
                <Text style={styles.moduleLabel}>{m.nom}</Text>
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]}
                  onPress={() => navigation.navigate('CreerModule', { moduleId: m.id })}
                >
                  <Text style={[styles.smallBtnText, { color: accent }]}>Modifier</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.smallBtnDanger}
                  onPress={() => {
                    Alert.alert(
                      '⚠️ Supprimer ce module',
                      `"${m.nom}" et toutes ses données seront définitivement supprimés.`,
                      [
                        { text: 'Annuler', style: 'cancel' },
                        {
                          text: 'Supprimer', style: 'destructive',
                          onPress: async () => { await supprimerCustomModule(m.id); chargerModulesPersonnalises(); },
                        },
                      ]
                    );
                  }}
                >
                  <Text style={styles.smallBtnDangerText}>Suppr.</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
          <TouchableOpacity style={[styles.createModuleBtn, { borderColor: accent + '40' }]} onPress={() => navigation.navigate('CreerModule')}>
            <Text style={{ color: accent, fontWeight: '600', fontSize: 13 }}>✨ Créer un module personnalisé</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // ── NOUVELLE SECTION : clés API ──
    if (section === 'api') {
      return (
        <View>
          <View style={[styles.securityBox, { borderColor: accent + '20', backgroundColor: accent + '10' }]}>
            <Text style={styles.securityTitle}>🔐 Tes clés restent sur ton téléphone</Text>
            <Text style={styles.securityText}>
              Chaque clé est envoyée uniquement au fournisseur correspondant quand Kira ou la
              météo en ont besoin. Rien n'est partagé ailleurs.
            </Text>
          </View>

          {/* ── Météo (fournisseur unique, clé simple) ── */}
          <SectionLabel style={{ marginTop: 18 }}>⛅ Météo en direct</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: apiKeys.openweathermap ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>{WEATHER_PROVIDER.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>{WEATHER_PROVIDER.nom}</Text>
                <Text style={styles.providerDesc}>{WEATHER_PROVIDER.description}</Text>
              </View>
              {apiKeys.openweathermap && <Text style={styles.connectedTag}>✓ Configuré</Text>}
            </View>
            {editingKey === 'openweathermap' ? (
              <View style={styles.editKeyBox}>
                <TextInput style={styles.keyInput} placeholder="Colle ta clé API ici..." placeholderTextColor="#555566" value={tempKeyValue} onChangeText={setTempKeyValue} autoCapitalize="none" autoCorrect={false} secureTextEntry />
                <View style={styles.editKeyActions}>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle('openweathermap')}><Text style={styles.smallBtnTextDark}>Enregistrer</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}><Text style={styles.smallBtnText}>Annuler</Text></TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.providerActions}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition('openweathermap')}>
                  <Text style={[styles.smallBtnText, { color: accent }]}>{apiKeys.openweathermap ? 'Modifier la clé' : '+ Ajouter ma clé'}</Text>
                </TouchableOpacity>
                {apiKeys.openweathermap && <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerCle('openweathermap')}><Text style={styles.smallBtnDangerText}>Supprimer</Text></TouchableOpacity>}
              </View>
            )}
            {keySaved === 'openweathermap' && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}
            <TouchableOpacity onPress={() => ouvrirLien(WEATHER_PROVIDER.lienCreationCle)}>
              <Text style={[styles.lienCreation, { color: accent }]}>🔗 Créer une clé gratuite sur {WEATHER_PROVIDER.nom} →</Text>
            </TouchableOpacity>
          </VerreView>

          {/* ── Picovoice : mot de réveil "Kira" (lot 43) ── */}
          <SectionLabel style={{ marginTop: 18 }}>🌟 Écoute permanente de Kira</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: apiKeys.picovoice ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>{PICOVOICE_PROVIDER.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>{PICOVOICE_PROVIDER.nom}</Text>
                <Text style={styles.providerDesc}>{PICOVOICE_PROVIDER.description}</Text>
              </View>
              {apiKeys.picovoice && <Text style={styles.connectedTag}>✓ Configuré</Text>}
            </View>
            {editingKey === 'picovoice' ? (
              <View style={styles.editKeyBox}>
                <TextInput style={styles.keyInput} placeholder="Colle ton AccessKey Picovoice ici..." placeholderTextColor="#555566" value={tempKeyValue} onChangeText={setTempKeyValue} autoCapitalize="none" autoCorrect={false} secureTextEntry />
                <View style={styles.editKeyActions}>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle('picovoice')}><Text style={styles.smallBtnTextDark}>Enregistrer</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}><Text style={styles.smallBtnText}>Annuler</Text></TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.providerActions}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition('picovoice')}>
                  <Text style={[styles.smallBtnText, { color: accent }]}>{apiKeys.picovoice ? 'Modifier la clé' : '+ Ajouter mon AccessKey'}</Text>
                </TouchableOpacity>
                {apiKeys.picovoice && <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerCle('picovoice')}><Text style={styles.smallBtnDangerText}>Supprimer</Text></TouchableOpacity>}
              </View>
            )}
            {keySaved === 'picovoice' && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}
            <Text style={styles.infoSmall}>
              💡 Active ensuite l'écoute dans l'onglet "🌟 Kira" une fois ta clé enregistrée
              (et après avoir suivi les étapes du guide d'installation pour créer le mot "Kira").
            </Text>
            <TouchableOpacity onPress={() => ouvrirLien(PICOVOICE_PROVIDER.lienCreationCle)}>
              <Text style={[styles.lienCreation, { color: accent }]}>🔗 Créer un compte gratuit sur Picovoice Console →</Text>
            </TouchableOpacity>
          </VerreView>

          {/* ── Traduction : PLUSIEURS fournisseurs possibles, un seul ACTIF à la fois ── */}
          <SectionLabel style={{ marginTop: 18 }}>🌍 Traduction — choisis ton fournisseur actif</SectionLabel>
          <Text style={styles.infoSmall}>
            LibreTranslate et MyMemory ne demandent aucune clé. DeepL demande une clé mais
            traduit plus naturellement.
          </Text>
          {TRADUCTION_PROVIDERS.map(provider => {
            const aUneCle = !provider.necessiteCle || !!apiKeys[provider.id];
            const estActif = traductionProviderActif === provider.id;
            return (
              <VerreView key={provider.id} style={[styles.providerCard, { borderColor: estActif ? accent + '50' : aUneCle ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
                <View style={styles.providerHeader}>
                  <Text style={{ fontSize: 20 }}>{provider.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.providerName}>{provider.nom}{!provider.necessiteCle ? ' · Sans clé' : ''}</Text>
                    <Text style={styles.providerDesc}>{provider.description}</Text>
                  </View>
                </View>
                {provider.necessiteCle && (
                  editingKey === provider.id ? (
                    <View style={styles.editKeyBox}>
                      <TextInput style={styles.keyInput} placeholder="Colle ta clé API ici..." placeholderTextColor="#555566" value={tempKeyValue} onChangeText={setTempKeyValue} autoCapitalize="none" autoCorrect={false} secureTextEntry />
                      <View style={styles.editKeyActions}>
                        <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle(provider.id)}><Text style={styles.smallBtnTextDark}>Enregistrer</Text></TouchableOpacity>
                        <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}><Text style={styles.smallBtnText}>Annuler</Text></TouchableOpacity>
                      </View>
                    </View>
                  ) : (
                    <View style={styles.providerActions}>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition(provider.id)}>
                        <Text style={[styles.smallBtnText, { color: accent }]}>{apiKeys[provider.id] ? 'Modifier' : '+ Ajouter ma clé'}</Text>
                      </TouchableOpacity>
                    </View>
                  )
                )}
                <View style={styles.providerActions}>
                  <TouchableOpacity
                    style={[styles.smallBtn, estActif ? { backgroundColor: accent } : { backgroundColor: 'rgba(255,255,255,0.08)' }, !aUneCle && { opacity: 0.4 }]}
                    onPress={() => aUneCle && choisirTraductionProvider(provider.id)}
                    disabled={!aUneCle}
                  >
                    <Text style={estActif ? styles.smallBtnTextDark : styles.smallBtnText}>{estActif ? '🌟 Actif' : 'Utiliser ce fournisseur'}</Text>
                  </TouchableOpacity>
                </View>
                {keySaved === provider.id && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}
                {provider.necessiteCle && (
                  <TouchableOpacity onPress={() => ouvrirLien(provider.lienCreationCle)}>
                    <Text style={[styles.lienCreation, { color: accent }]}>🔗 Créer une clé sur {provider.nom} →</Text>
                  </TouchableOpacity>
                )}
              </VerreView>
            );
          })}

          {/* ── Actualités : PLUSIEURS fournisseurs activables EN MÊME TEMPS (combinés) ── */}
          <SectionLabel style={{ marginTop: 18 }}>📰 Actualités — active un ou plusieurs fournisseurs</SectionLabel>
          <Text style={styles.infoSmall}>
            Active NewsAPI et GNews ensemble pour combiner leurs résultats et avoir plus d'articles.
          </Text>
          {ACTUALITES_PROVIDERS.map(provider => {
            const aUneCle = !!apiKeys[provider.id];
            const estActif = actualitesProvidersActifs.includes(provider.id);
            return (
              <VerreView key={provider.id} style={[styles.providerCard, { borderColor: estActif && aUneCle ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
                <View style={styles.providerHeader}>
                  <Text style={{ fontSize: 20 }}>{provider.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.providerName}>{provider.nom}</Text>
                    <Text style={styles.providerDesc}>{provider.description}</Text>
                  </View>
                  <Toggle value={estActif} onChange={() => toggleActualitesProvider(provider.id)} color={accent} />
                </View>
                {editingKey === provider.id ? (
                  <View style={styles.editKeyBox}>
                    <TextInput style={styles.keyInput} placeholder="Colle ta clé API ici..." placeholderTextColor="#555566" value={tempKeyValue} onChangeText={setTempKeyValue} autoCapitalize="none" autoCorrect={false} secureTextEntry />
                    <View style={styles.editKeyActions}>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle(provider.id)}><Text style={styles.smallBtnTextDark}>Enregistrer</Text></TouchableOpacity>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}><Text style={styles.smallBtnText}>Annuler</Text></TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.providerActions}>
                    <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition(provider.id)}>
                      <Text style={[styles.smallBtnText, { color: accent }]}>{aUneCle ? 'Modifier la clé' : '+ Ajouter ma clé'}</Text>
                    </TouchableOpacity>
                    {aUneCle && <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerCle(provider.id)}><Text style={styles.smallBtnDangerText}>Supprimer</Text></TouchableOpacity>}
                  </View>
                )}
                {keySaved === provider.id && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}
                <TouchableOpacity onPress={() => ouvrirLien(provider.lienCreationCle)}>
                  <Text style={[styles.lienCreation, { color: accent }]}>🔗 Créer une clé gratuite sur {provider.nom} →</Text>
                </TouchableOpacity>
              </VerreView>
            );
          })}

          {/* ── Google Agenda (OAuth — configuration différente des autres) ── */}
          <SectionLabel style={{ marginTop: 18 }}>📅 Google Agenda</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: googleClientId ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>📅</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Google Calendar API</Text>
                <Text style={styles.providerDesc}>
                  Nécessite un "Client ID" créé sur Google Cloud Console (pas une simple clé —
                  voir le guide d'installation pour la procédure complète).
                </Text>
              </View>
              {googleConnecte && <Text style={styles.connectedTag}>✓ Connecté</Text>}
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Client ID Android</Text>
            <TextInput
              style={styles.keyInput}
              placeholder="xxxxxxxx.apps.googleusercontent.com"
              placeholderTextColor="#555566"
              value={googleClientId}
              onChangeText={setGoogleClientIdState}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.providerActions}>
              <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={sauverGoogleClientId}>
                <Text style={styles.smallBtnTextDark}>Enregistrer</Text>
              </TouchableOpacity>
              {googleConnecte && (
                <TouchableOpacity style={styles.smallBtnDanger} onPress={deconnecterGoogleDepuisParams}>
                  <Text style={styles.smallBtnDangerText}>Déconnecter le compte</Text>
                </TouchableOpacity>
              )}
            </View>
            {googleClientIdSaved && <Text style={styles.savedKeyText}>✅ Client ID enregistré !</Text>}

            <Text style={styles.infoSmall}>
              💡 Une fois le Client ID enregistré ici, connecte ton compte directement depuis
              le module Agenda (bouton "Connecter →" en haut de l'écran).
            </Text>

            <TouchableOpacity onPress={() => ouvrirLien('https://console.cloud.google.com/')}>
              <Text style={[styles.lienCreation, { color: accent }]}>🔗 Ouvrir Google Cloud Console →</Text>
            </TouchableOpacity>
          </VerreView>

          {/* ── Health Connect (lot 45 — pas de clé, juste une autorisation système) ── */}
          <SectionLabel style={{ marginTop: 18 }}>🏃 Health Connect / Santé Connect (Fitbit, Garmin, Renpho...)</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: hcConnecte ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>🏃</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Health Connect (nommé "Santé Connect" en français)</Text>
                <Text style={styles.providerDesc}>
                  L'app santé centrale d'Android — même éditeur (Google), juste un nom traduit.
                  Si Fitbit, Garmin Connect, Samsung Health, ou l'app de ta montre/balance y
                  écrit déjà tes données (à activer une fois dans CETTE app-là, dans ses propres
                  réglages), Kira les récupère automatiquement.
                </Text>
              </View>
              {hcConnecte && <Text style={styles.connectedTag}>✓ Connecté</Text>}
            </View>
            <View style={styles.providerActions}>
              {hcConnecte ? (
                <TouchableOpacity style={styles.smallBtnDanger} onPress={async () => { await deconnecterHealthConnect(); setHcConnecteState(false); }}>
                  <Text style={styles.smallBtnDangerText}>Déconnecter</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: accent }]}
                  onPress={async () => {
                    const { succes, erreur } = await connecterHealthConnect();
                    if (!succes && erreur === 'NON_INSTALLE') {
                      Alert.alert(
                        'Santé Connect non installé',
                        "Installe l'app Santé Connect (Health Connect, gratuite, éditée par Google) depuis le Play Store, puis reviens ici.",
                        [{ text: 'Ouvrir le Play Store', onPress: ouvrirInstallationHealthConnect }, { text: 'Annuler', style: 'cancel' }]
                      );
                      return;
                    }
                    if (!succes && erreur === 'A_METTRE_A_JOUR') {
                      Alert.alert(
                        'Mise à jour requise',
                        "Santé Connect est installé mais doit être mis à jour depuis le Play Store avant de pouvoir être utilisé.",
                        [{ text: 'Ouvrir le Play Store', onPress: ouvrirInstallationHealthConnect }, { text: 'Annuler', style: 'cancel' }]
                      );
                      return;
                    }
                    if (!succes) {
                      Alert.alert('Connexion impossible', erreur || 'Erreur inconnue.');
                    }
                    setHcConnecteState(succes);
                  }}
                >
                  <Text style={styles.smallBtnTextDark}>Connecter</Text>
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.infoSmall}>
              💡 Pense à vérifier dans l'app de ta montre/balance/tracker (Réglages →
              "Health Connect" ou "Synchronisation") que le partage vers Health Connect est
              bien activé — c'est un réglage propre à chaque app, Kira ne peut pas l'activer à
              leur place. Certaines apps de marques génériques (ex: DeepFit) ne proposent pas
              toujours cette option — si elle est absente dans les réglages de ton app, il n'y a
              malheureusement pas de solution de contournement simple de notre côté.
            </Text>
          </VerreView>

          {/* ── Resend (envoi d'email — clé simple comme météo/traduction/actu) ── */}
          <SectionLabel style={{ marginTop: 18 }}>📧 Envoi d'email (PDF)</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: apiKeys.resend ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>📧</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Resend</Text>
                <Text style={styles.providerDesc}>
                  Gratuit jusqu'à 100 emails/jour. Permet à Kira de t'envoyer tes bilans
                  santé et suivis guitare en PDF par email.
                </Text>
              </View>
              {apiKeys.resend && <Text style={styles.connectedTag}>✓ Configuré</Text>}
            </View>

            {editingKey === 'resend' ? (
              <View style={styles.editKeyBox}>
                <TextInput style={styles.keyInput} placeholder="Colle ta clé API ici (re_xxxxx...)" placeholderTextColor="#555566" value={tempKeyValue} onChangeText={setTempKeyValue} autoCapitalize="none" autoCorrect={false} secureTextEntry />
                <View style={styles.editKeyActions}>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle('resend')}><Text style={styles.smallBtnTextDark}>Enregistrer</Text></TouchableOpacity>
                  <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}><Text style={styles.smallBtnText}>Annuler</Text></TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.providerActions}>
                <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition('resend')}>
                  <Text style={[styles.smallBtnText, { color: accent }]}>{apiKeys.resend ? 'Modifier la clé' : '+ Ajouter ma clé'}</Text>
                </TouchableOpacity>
                {apiKeys.resend && <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerCle('resend')}><Text style={styles.smallBtnDangerText}>Supprimer</Text></TouchableOpacity>}
              </View>
            )}
            {keySaved === 'resend' && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}

            <Text style={styles.infoSmall}>
              💡 Renseigne aussi ton email dans Paramètres → Profil — c'est l'adresse à
              laquelle Kira enverra tes documents.
            </Text>

            <TouchableOpacity onPress={() => ouvrirLien('https://resend.com/signup')}>
              <Text style={[styles.lienCreation, { color: accent }]}>🔗 Créer une clé gratuite sur Resend →</Text>
            </TouchableOpacity>
          </VerreView>

          {/* ── Philips Hue (appariement local, différent d'une clé API classique) ── */}
          <SectionLabel style={{ marginTop: 18 }}>💡 Philips Hue (Domotique)</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: hueConnecte ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>💡</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Philips Hue (Bridge local)</Text>
                <Text style={styles.providerDesc}>
                  Nécessite un Bridge Hue connecté à ton réseau Wi-Fi. Appariement en
                  appuyant sur le bouton physique du bridge — voir le guide d'installation.
                </Text>
              </View>
              {hueConnecte && <Text style={styles.connectedTag}>✓ Apparié</Text>}
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Adresse IP du Bridge</Text>
            <TextInput
              style={styles.keyInput}
              placeholder="192.168.1.XX"
              placeholderTextColor="#555566"
              value={hueBridgeIp}
              onChangeText={setHueBridgeIpState}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="numeric"
            />
            <View style={styles.providerActions}>
              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: accent }, hueAppairage && { opacity: 0.6 }]}
                onPress={apparierHue}
                disabled={hueAppairage}
              >
                {hueAppairage
                  ? <ActivityIndicator color="#000" size="small" />
                  : <Text style={styles.smallBtnTextDark}>{hueConnecte ? 'Réapparier' : 'Appuie sur le bouton du bridge, puis clique ici'}</Text>}
              </TouchableOpacity>
            </View>
            {hueMessage && <Text style={[styles.savedKeyText, hueMessage.startsWith('⚠️') && { color: PALETTE.pink }]}>{hueMessage}</Text>}

            <Text style={styles.infoSmall}>
              💡 Trouve l'adresse IP de ton bridge via l'app officielle Philips Hue
              (Réglages → Bridge Hue), ou via https://discovery.meethue.com/ depuis un
              navigateur connecté au même Wi-Fi.
            </Text>
          </VerreView>

          {/* ── Tuya / Smart Life (lot 46 — API cloud, 3 identifiants) ── */}
          <SectionLabel style={{ marginTop: 18 }}>🔵 Tuya / Smart Life (Domotique)</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: tuyaConfigure ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>🔵</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Tuya Cloud (Smart Life)</Text>
                <Text style={styles.providerDesc}>
                  Fonctionne aussi avec beaucoup de marques génériques (prises/ampoules pas
                  chères) qui utilisent la puce et le cloud Tuya en coulisses. Voir le guide
                  d'installation pour créer ton projet Tuya IoT et lier ton compte Smart Life.
                </Text>
              </View>
              {tuyaConfigure && <Text style={styles.connectedTag}>✓ Configuré</Text>}
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Région</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
              {[['eu', 'Europe'], ['us', 'Amériques'], ['cn', 'Chine'], ['in', 'Inde']].map(([code, label]) => (
                <TouchableOpacity
                  key={code}
                  onPress={() => setTuyaForm({ ...tuyaForm, region: code })}
                  style={[
                    styles.sonChipLike,
                    { borderColor: tuyaForm.region === code ? accent : 'rgba(255,255,255,0.1)', backgroundColor: tuyaForm.region === code ? accent + '22' : 'transparent' },
                  ]}
                >
                  <Text style={{ fontSize: 11, color: tuyaForm.region === code ? accent : '#888899' }}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.fieldLabel}>Client ID (Access ID)</Text>
            <TextInput style={styles.keyInput} placeholder="1KAD46OrT9HafiKd..." placeholderTextColor="#555566" value={tuyaForm.clientId} onChangeText={t => setTuyaForm({ ...tuyaForm, clientId: t })} autoCapitalize="none" autoCorrect={false} />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Client Secret (Access Secret)</Text>
            <TextInput style={styles.keyInput} placeholder="Secret du projet Tuya" placeholderTextColor="#555566" value={tuyaForm.clientSecret} onChangeText={t => setTuyaForm({ ...tuyaForm, clientSecret: t })} autoCapitalize="none" autoCorrect={false} secureTextEntry />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>UID (compte lié dans "Link Tuya App Account")</Text>
            <TextInput style={styles.keyInput} placeholder="UID affiché après liaison du compte" placeholderTextColor="#555566" value={tuyaForm.uid} onChangeText={t => setTuyaForm({ ...tuyaForm, uid: t })} autoCapitalize="none" autoCorrect={false} />

            <View style={styles.providerActions}>
              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: accent }]}
                onPress={async () => {
                  await setTuyaConfig(tuyaForm);
                  setTuyaConfigure(!!(tuyaForm.clientId && tuyaForm.clientSecret && tuyaForm.uid));
                  setTuyaMsg('✅ Configuration Tuya enregistrée !');
                  setTimeout(() => setTuyaMsg(null), 2500);
                }}
              >
                <Text style={styles.smallBtnTextDark}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
            {tuyaMsg && <Text style={styles.savedKeyText}>{tuyaMsg}</Text>}

            <Text style={styles.infoSmall}>
              💡 Une fois enregistré ici, active le driver "Tuya / Smart Life" dans le module
              Domotique (section "Écosystèmes disponibles") pour voir apparaître tes appareils.
            </Text>
          </VerreView>

          {/* ── Home Assistant (lot 80 — pont universel, 2 URLs + jeton) ── */}
          <SectionLabel style={{ marginTop: 18 }}>🏠 Home Assistant (Domotique)</SectionLabel>
          <VerreView style={[styles.providerCard, { borderColor: haConfigure ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
            <View style={styles.providerHeader}>
              <Text style={{ fontSize: 20 }}>🏠</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.providerName}>Serveur Home Assistant</Text>
                <Text style={styles.providerDesc}>
                  Expose tous les appareils déjà connectés à ton serveur (Zigbee, Wi-Fi, Hue,
                  Tuya...). L'adresse locale est essayée en premier (rapide, Wi-Fi maison
                  uniquement) ; l'adresse distante prend le relais automatiquement si besoin.
                </Text>
              </View>
              {haConfigure && <Text style={styles.connectedTag}>✓ Configuré</Text>}
            </View>

            <Text style={styles.fieldLabel}>Adresse locale (Wi-Fi maison)</Text>
            <TextInput
              style={styles.keyInput}
              placeholder="http://homeassistant.local:8123"
              placeholderTextColor="#555566"
              value={haForm.urlLocale}
              onChangeText={t => setHaForm({ ...haForm, urlLocale: t })}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Adresse distante (hors de chez toi — optionnel)</Text>
            <TextInput
              style={styles.keyInput}
              placeholder="https://xxxxx.ui.nabu.casa"
              placeholderTextColor="#555566"
              value={haForm.urlDistante}
              onChangeText={t => setHaForm({ ...haForm, urlDistante: t })}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
            <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Jeton d'accès longue durée</Text>
            <TextInput
              style={styles.keyInput}
              placeholder="eyJhbGciOiJIUzI1NiIs..."
              placeholderTextColor="#555566"
              value={haForm.token}
              onChangeText={t => setHaForm({ ...haForm, token: t })}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />

            <View style={styles.providerActions}>
              <TouchableOpacity
                style={[styles.smallBtn, { backgroundColor: accent }]}
                onPress={async () => {
                  await setHaConfig(haForm);
                  setHaConfigure(!!((haForm.urlLocale || haForm.urlDistante) && haForm.token));
                  setHaMsg('✅ Configuration Home Assistant enregistrée !');
                  setTimeout(() => setHaMsg(null), 2500);
                }}
              >
                <Text style={styles.smallBtnTextDark}>Enregistrer</Text>
              </TouchableOpacity>
            </View>
            {haMsg && <Text style={styles.savedKeyText}>{haMsg}</Text>}

            <Text style={styles.infoSmall}>
              💡 Le jeton se crée dans Home Assistant → clique sur ton profil (en bas à gauche)
              → tout en bas de la page → "Jetons d'accès longue durée" → "Créer un jeton".
              Une fois enregistré ici, active le driver "Home Assistant" dans le module
              Domotique pour voir apparaître tes appareils.
            </Text>
          </VerreView>

          {/* IA pour Kira */}
          <SectionLabel style={{ marginTop: 22 }}>🌟 Cerveau de Kira (IA)</SectionLabel>
          <Text style={styles.infoSmall}>
            Configure une ou plusieurs clés, puis choisis ton fournisseur préféré. Sans clé
            configurée, Kira répond avec des messages pré-écrits intelligents (mode hors-ligne).
          </Text>

          {AI_PROVIDERS.map(provider => {
            const aUneCle = !!apiKeys[provider.id];
            const estActif = providerActif === provider.id;
            return (
              <VerreView key={provider.id} style={[styles.providerCard, { borderColor: estActif ? accent + '50' : aUneCle ? PALETTE.green + '35' : 'rgba(255,255,255,0.07)' }]}>
                <View style={styles.providerHeader}>
                  <Text style={{ fontSize: 20 }}>{provider.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <View style={styles.providerNameRow}>
                      <Text style={styles.providerName}>{provider.nom}</Text>
                      {provider.gratuit && <Text style={styles.gratuitTag}>GRATUIT</Text>}
                    </View>
                    <Text style={styles.providerDesc}>{provider.description}</Text>
                  </View>
                  {aUneCle && <Text style={styles.connectedTag}>✓</Text>}
                </View>

                {editingKey === provider.id ? (
                  <View style={styles.editKeyBox}>
                    <TextInput
                      style={styles.keyInput}
                      placeholder="Colle ta clé API ici..."
                      placeholderTextColor="#555566"
                      value={tempKeyValue}
                      onChangeText={setTempKeyValue}
                      autoCapitalize="none"
                      autoCorrect={false}
                      secureTextEntry
                    />
                    <View style={styles.editKeyActions}>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent }]} onPress={() => sauverCle(provider.id)}>
                        <Text style={styles.smallBtnTextDark}>Enregistrer</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: 'rgba(255,255,255,0.08)' }]} onPress={() => setEditingKey(null)}>
                        <Text style={styles.smallBtnText}>Annuler</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <View style={styles.providerActions}>
                    <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent + '20', borderColor: accent + '40', borderWidth: 1 }]} onPress={() => commencerEdition(provider.id)}>
                      <Text style={[styles.smallBtnText, { color: accent }]}>{aUneCle ? 'Modifier' : '+ Ajouter ma clé'}</Text>
                    </TouchableOpacity>
                    {aUneCle && !estActif && (
                      <TouchableOpacity style={[styles.smallBtn, { backgroundColor: PALETTE.green + '20', borderColor: PALETTE.green + '40', borderWidth: 1 }]} onPress={() => choisirProviderActif(provider.id)}>
                        <Text style={[styles.smallBtnText, { color: PALETTE.green }]}>Utiliser pour Kira</Text>
                      </TouchableOpacity>
                    )}
                    {estActif && (
                      <View style={[styles.activeTag]}>
                        <Text style={styles.activeTagText}>🌟 Actif pour Kira</Text>
                      </View>
                    )}
                    {aUneCle && (
                      <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerCle(provider.id)}>
                        <Text style={styles.smallBtnDangerText}>Supprimer</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
                {keySaved === provider.id && <Text style={styles.savedKeyText}>✅ Clé enregistrée !</Text>}

                <TouchableOpacity onPress={() => ouvrirLien(provider.lienCreationCle)}>
                  <Text style={[styles.lienCreation, { color: accent }]}>
                    🔗 Créer une clé {provider.gratuit ? 'gratuite' : ''} sur {provider.nom} →
                  </Text>
                </TouchableOpacity>
              </VerreView>
            );
          })}

          <Text style={styles.comingSoon}>
            💡 Astuce : Gemini et Mistral sont les plus simples pour démarrer gratuitement, sans
            carte bancaire. Tu peux configurer plusieurs fournisseurs et changer celui qui est
            actif pour Kira à tout moment.
          </Text>

          {/* ── Voix de Kira (lot 82) ── */}
          <SectionLabel style={{ marginTop: 18 }}>🔊 Voix de Kira</SectionLabel>
          {apiKeys.gemini ? (
            <>
              <Text style={styles.infoSmall}>
                Une clé Gemini est configurée — Kira utilise sa voix naturelle (au lieu de la
                voix système du téléphone) partout où elle parle : chat, briefing matinal,
                Méditation, Écoute rapide. Choisis celle qui lui va le mieux :
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {VOIX_GEMINI_DISPONIBLES.map(v => {
                  const active = voixChoisie === v.id;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      onPress={async () => { setVoixChoisie(v.id); await setVoixGeminiChoisie(v.id); }}
                      style={[
                        styles.voixChip,
                        { borderColor: active ? accent : 'rgba(255,255,255,0.12)', backgroundColor: active ? accent + '22' : 'rgba(255,255,255,0.04)' },
                      ]}
                    >
                      <Text style={{ color: active ? accent : '#ccc', fontSize: 12, fontWeight: active ? '700' : '400' }}>{v.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <Text style={styles.infoSmall}>
              💡 Ajoute une clé Google Gemini ci-dessus pour donner à Kira une voix beaucoup
              plus naturelle (au lieu de la voix système un peu robotique du téléphone) — sans
              rien changer d'autre à ta configuration actuelle.
            </Text>
          )}
        </View>
      );
    }

    if (section === 'kira') {
      return (
        <View>
          <View style={[styles.kiraHeader, { backgroundColor: accent + '10', borderColor: accent + '20' }]}>
            <KiraIcon size={64} color={accent} iconId={kiraIconActive} />
            <Text style={styles.kiraTitle}>Kira — Coach IA</Text>
            <Text style={styles.kiraSubtitle}>
              {providerActif ? `Connectée via ${AI_PROVIDERS.find(p => p.id === providerActif)?.nom}` : 'Mode hors-ligne'}
            </Text>
          </View>

          <SectionLabel style={{ marginTop: 18 }}>Icône de Kira</SectionLabel>
          <Text style={styles.infoSmall}>Choisis l'icône qui représente Kira partout dans l'app (bouton flottant, headers, chat).</Text>
          <View style={styles.iconsGrid}>
            {KIRA_ICONS.map(icon => (
              <TouchableOpacity
                key={icon.id}
                style={[styles.iconOption, { borderColor: kiraIconActive === icon.id ? accent : 'rgba(255,255,255,0.08)', backgroundColor: kiraIconActive === icon.id ? accent + '15' : 'rgba(255,255,255,0.03)' }]}
                onPress={() => choisirKiraIcon(icon.id)}
              >
                <KiraIcon size={44} color={accent} iconId={icon.id} emojiSize={20} apercu />
                <Text style={[styles.iconOptionLabel, { color: kiraIconActive === icon.id ? '#fff' : '#888899' }]}>{icon.nom}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* LOT 63 — Rendu 3D expérimental (nécessite un rebuild natif, désactivé par défaut) */}
          <View style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.toggleLabel}>🔮 Rendu 3D (expérimental)</Text>
              <Text style={[styles.infoSmall, { marginTop: 2, marginBottom: 0 }]}>
                Remplace l'icône Kira par une vraie sphère 3D (relief et lumière calculés en
                temps réel). Nécessite d'avoir installé une nouvelle version de l'app avec ce
                module — n'active que si tu as bien rebuildé après le lot 63.
              </Text>
            </View>
            <Toggle value={rendu3DActif} onChange={toggleRendu3D} color={accent} />
          </View>

          <SectionLabel style={{ marginTop: 18 }}>🧠 Mémoire de Kira</SectionLabel>
          <Text style={styles.infoSmall}>
            Dis-lui par exemple "Kira, souviens-toi que..." dans le chat, et elle s'en souviendra
            à chaque conversation suivante — même sans IA configurée. Tu gardes le contrôle total
            de ce qu'elle retient ici.
          </Text>
          {faitsMemorises.length === 0 ? (
            <Text style={styles.infoSmall}>Kira ne retient encore aucune information particulière sur toi.</Text>
          ) : (
            faitsMemorises.map(f => (
              <View key={f.id} style={styles.moduleRow}>
                <Text style={{ fontSize: 16 }}>🧠</Text>
                <Text style={[styles.moduleLabel, { fontWeight: '400' }]} numberOfLines={2}>{f.texte}</Text>
                <TouchableOpacity style={styles.smallBtnDanger} onPress={() => supprimerFaitMemorise(f.id)}>
                  <Text style={styles.smallBtnDangerText}>Suppr.</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
          {faitsMemorises.length > 0 && (
            <TouchableOpacity style={styles.dangerBtn} onPress={confirmerOubliTotal}>
              <Text style={[styles.dangerBtnText, { color: PALETTE.pink }]}>🧹 Effacer toute la mémoire de Kira</Text>
            </TouchableOpacity>
          )}

          <SectionLabel style={{ marginTop: 18 }}>Comportement</SectionLabel>
          {[['Mode proactif (suggestions automatiques)', 'proactif'], ['Voix de Kira (synthèse vocale)', 'voix']].map(([label, key]) => (
            <View key={key} style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{label}</Text>
              <Toggle value={prefs[key] !== false} onChange={v => updatePref(key, v)} color={accent} />
            </View>
          ))}

          {/* ── Écoute permanente du mot "Kira" (lot 43) ── */}
          <VerreView style={[styles.notifCard, { borderColor: ecouteActive ? PALETTE.green + '35' : 'rgba(255,255,255,0.06)', marginTop: 4 }]}>
            <View style={styles.notifCardHeader}>
              <Text style={styles.toggleLabel}>Écoute du nom "Kira" (mains libres)</Text>
              {ecouteChargement ? (
                <ActivityIndicator color={accent} size="small" />
              ) : (
                <Toggle
                  value={ecouteActive}
                  color={accent}
                  onChange={async v => {
                    if (v) {
                      if (!apiKeys.picovoice) {
                        Alert.alert(
                          'Clé Picovoice requise',
                          "Configure d'abord ton AccessKey Picovoice dans l'onglet 🔑 API pour activer l'écoute permanente.",
                          [{ text: 'Aller aux clés API', onPress: () => setSection('api') }, { text: 'Annuler', style: 'cancel' }]
                        );
                        return;
                      }
                      setEcouteChargement(true);
                      const { succes, erreur } = await demarrerEcoutePermanente();
                      setEcouteChargement(false);
                      if (succes) {
                        setEcouteActive(true);
                        setEcouteMsg('✅ Kira écoute maintenant en permanence.');
                      } else {
                        Alert.alert('Impossible de démarrer l\'écoute', erreur || 'Erreur inconnue.');
                      }
                    } else {
                      setEcouteChargement(true);
                      await arreterEcoutePermanente();
                      setEcouteChargement(false);
                      setEcouteActive(false);
                      setEcouteMsg('Écoute permanente désactivée.');
                    }
                    setTimeout(() => setEcouteMsg(null), 3000);
                  }}
                />
              )}
            </View>
            {ecouteMsg && <Text style={styles.savedKeyText}>{ecouteMsg}</Text>}
            <Text style={styles.infoSmall}>
              Kira détecte son nom entièrement sur ton téléphone (aucun son envoyé sur
              internet). Une notification persistante "🌟 Kira écoute..." reste affichée tant
              que c'est actif — c'est Android qui l'impose, impossible de la masquer.
              Consomme plus de batterie qu'à l'habitude sur une journée complète.{'\n\n'}
              Si le téléphone est verrouillé au moment où tu dis "Kira", Android peut empêcher
              l'ouverture directe de l'app — une notification apparaît alors à la place, il
              suffit de taper dessus.
            </Text>
          </VerreView>

          {/* ── Géo-Kira : notification d'arrivée à la maison (lot 54) ── */}
          <SectionLabel style={{ marginTop: 18 }}>📍 Géo-Kira — Arrivée à la maison</SectionLabel>
          <GeoKiraCard accent={accent} />

          <TouchableOpacity style={[styles.linkToApi, { borderColor: accent + '30' }]} onPress={() => setSection('api')}>
            <Text style={{ color: accent, fontSize: 12, fontWeight: '600' }}>🔑 Configurer les clés API de Kira →</Text>
          </TouchableOpacity>
        </View>
      );
    }

    if (section === 'notifs') {
      return (
        <View>
          {!permissionNotifOk && (
            <TouchableOpacity style={styles.permissionBanner} onPress={demanderPermissionNotifSiBesoin}>
              <Text style={styles.permissionBannerText}>
                ⚠️ Notifications désactivées sur ce téléphone — active-les pour que les rappels de Kira sonnent réellement. Appuie ici pour autoriser.
              </Text>
            </TouchableOpacity>
          )}

          <Text style={styles.infoSmall}>
            Active un rappel et choisis son heure : Kira t'envoie alors une vraie notification, même si l'application est fermée.
          </Text>

          {!Array.isArray(NOTIFS_KIRA) && (
            <Text style={[styles.infoSmall, { color: PALETTE.orange }]}>
              ⚠️ Le fichier utils/notifications.js n'est pas à jour (version du lot 97 manquante) : recopie-le depuis le ZIP du lot 97, puis relance l'application.
            </Text>
          )}
          {(Array.isArray(NOTIFS_KIRA) ? NOTIFS_KIRA : []).map(notif => {
            const actif = prefs[notif.key] !== false && prefs[notif.key] !== undefined ? prefs[notif.key] : false;
            // Par défaut tout est désactivé tant que l'utilisateur n'a pas explicitement activé
            // (contrairement aux autres préférences visuelles qui sont activées par défaut) —
            // car on ne veut pas spammer de notifications sans consentement explicite.
            const estActif = prefs[notif.key] === true;
            const heureActuelle = prefs[`${notif.key}_heure`] || notif.heureDefaut;
            return (
              <VerreView key={notif.key} style={[styles.notifCard, { borderColor: estActif ? accent + '30' : 'rgba(255,255,255,0.06)' }]}>
                <View style={styles.notifCardHeader}>
                  <Text style={styles.toggleLabel}>{notif.label}</Text>
                  <Toggle value={estActif} onChange={v => toggleNotifKira(notif, v)} color={accent} />
                </View>
                {estActif && (
                  <View style={styles.heureRow}>
                    <Text style={styles.heureLabel}>Heure :</Text>
                    <TextInput
                      style={styles.heureInput}
                      placeholder="07:00"
                      placeholderTextColor="#555566"
                      value={heureActuelle}
                      onChangeText={t => saisirHeureNotifKira(notif, t)}
                      onEndEditing={e => validerHeureNotifKira(notif, e.nativeEvent.text)}
                      keyboardType="numbers-and-punctuation"
                      maxLength={5}
                    />
                    <Text style={styles.activeRealTag}>🔔 Programmée</Text>
                  </View>
                )}
              </VerreView>
            );
          })}

          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: accent, marginTop: 6, marginBottom: 14 }]} onPress={nettoyerNotifications}>
            <Text style={styles.saveBtnText}>🧹 Nettoyer et resynchroniser les rappels</Text>
          </TouchableOpacity>
          <Text style={styles.infoSmall}>
            À utiliser si Kira t'envoie un rappel à une heure inattendue ou alors qu'il est désactivé : tout est supprimé puis reprogrammé proprement.
          </Text>

          {[['Alertes météo', 'nMeteo'], ['Expiration ticket parking', 'nParking'], ['Liste de courses vide', 'nCourses']].map(([label, key]) => (
            <View key={key} style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>{label}</Text>
              <Toggle value={prefs[key] !== false} onChange={v => updatePref(key, v)} color={accent} />
            </View>
          ))}
          <Text style={styles.comingSoon}>
            🚧 Les alertes météo, parking et courses sont déclenchées par événement (pas à heure
            fixe) — leur version réelle arrivera avec les lots correspondants déjà connectés en live.
          </Text>
        </View>
      );
    }

    if (section === 'securite') {
      return (
        <View>
          <View style={[styles.securityBox, { borderColor: accent + '20', backgroundColor: accent + '10' }]}>
            <Text style={styles.securityTitle}>🔒 Vos données restent sur l'appareil</Text>
            <Text style={styles.securityText}>
              • Stockage local : AsyncStorage{'\n'}
              • Clés API stockées localement, jamais partagées sauf avec le fournisseur correspondant{'\n'}
              • Conformité avec ton exigence : rien sur Internet sauf les appels directs que tu as configurés toi-même
            </Text>
          </View>
          <SectionLabel style={{ marginTop: 18 }}>Gestion des données</SectionLabel>
          <TouchableOpacity style={styles.dangerBtn} onPress={lancerExportDonnees} disabled={exportEnCours}>
            <Text style={styles.dangerBtnText}>{exportEnCours ? '⏳ Export en cours...' : '💾 Exporter mes données (JSON)'}</Text>
          </TouchableOpacity>
          <Text style={styles.infoSmall}>
            {dateSauvegardeAuto
              ? `🕓 Sauvegarde automatique locale la plus récente : ${new Date(dateSauvegardeAuto).toLocaleDateString('fr-FR')} (silencieuse, une fois par semaine — un filet de sécurité en plus de l'export manuel ci-dessus).`
              : "🕓 Une sauvegarde automatique locale silencieuse aura lieu au prochain lancement de l'app (renouvelée chaque semaine)."}
          </Text>
          <TouchableOpacity style={styles.dangerBtn} onPress={() => setShowImport(!showImport)}>
            <Text style={styles.dangerBtnText}>📥 Importer une sauvegarde</Text>
          </TouchableOpacity>
          {showImport && (
            <VerreView style={styles.importBox}>
              <Text style={styles.infoSmall}>
                Choisis directement ton fichier .json exporté, ou colle son contenu ci-dessous.
              </Text>
              <TouchableOpacity style={[styles.smallBtn, { backgroundColor: accent, marginBottom: 10 }]} onPress={choisirFichierImport}>
                <Text style={styles.smallBtnTextDark}>📂 Choisir un fichier</Text>
              </TouchableOpacity>
              {fichierImportMsg && <Text style={[styles.savedKeyText, fichierImportMsg.startsWith('⚠️') && { color: PALETTE.pink }]}>{fichierImportMsg}</Text>}
              <TextInput
                style={styles.importInput}
                placeholder='{"exporteLe": "...", "donnees": { ... }}'
                placeholderTextColor="#555566"
                value={texteImport}
                onChangeText={setTexteImport}
                multiline
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={[styles.dangerBtn, { backgroundColor: 'rgba(255,101,132,0.12)', borderColor: 'rgba(255,101,132,0.3)', opacity: texteImport.trim() ? 1 : 0.5 }]}
                onPress={lancerImportDonnees}
                disabled={!texteImport.trim() || importEnCours}
              >
                <Text style={[styles.dangerBtnText, { color: PALETTE.pink }]}>
                  {importEnCours ? '⏳ Restauration...' : '⚠️ Restaurer cette sauvegarde'}
                </Text>
              </TouchableOpacity>
            </VerreView>
          )}
          {/* LOT 102 — Mises à jour en ligne */}
          <SectionLabel style={{ marginTop: 18 }}>Mises à jour de l'application</SectionLabel>
          {(() => {
            const info = infosMiseAJour();
            return (
              <VerreView style={[styles.notifCard, { borderColor: accent + '30' }]}>
                <Text style={styles.infoSmall}>
                  Kira peut recevoir de petites mises à jour par internet, sans réinstaller l'application.
                  Elle vérifie toute seule à l'ouverture ; tu peux aussi le faire à la main.
                </Text>
                <Text style={[styles.infoSmall, { marginTop: 6 }]}>
                  Canal : {info.canal}{'\n'}Version compatible : {info.runtime}{'\n'}
                  {info.versionIntegree ? 'Version installée : celle du build (aucune mise à jour en ligne appliquée)' : `Mise à jour en ligne appliquée : ${String(info.idMiseAJour).slice(0, 8)}`}
                </Text>
                <TouchableOpacity style={[styles.saveBtn, { backgroundColor: accent, marginTop: 10 }]} onPress={verifierMiseAJourManuel} disabled={majEnCours}>
                  <Text style={styles.saveBtnText}>{majEnCours ? '⏳ Recherche...' : '🔄 Rechercher une mise à jour'}</Text>
                </TouchableOpacity>
              </VerreView>
            );
          })()}
          <TouchableOpacity style={[styles.dangerBtn, { backgroundColor: 'rgba(255,101,132,0.12)', borderColor: 'rgba(255,101,132,0.3)' }]} onPress={confirmReset}>
            <Text style={[styles.dangerBtnText, { color: PALETTE.pink }]}>⚠️ Réinitialiser l'application</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return null;
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.bg }]}>
      <FondModule theme={{ ...theme, fondAnime: prefs.fondAnime !== false && !prefs.modeEco, effetsVerre: prefs.effetsVerre !== false }} />
      <View style={[styles.header, { borderColor: theme.border }]}>
        <BackButton onPress={() => navigation.goBack()} />
        <Text style={styles.headerTitle}>⚙️ Paramètres</Text>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow} style={styles.tabsScroll}>
        {SECTIONS.map(s => (
          <TouchableOpacity key={s.id} style={[styles.tabChip, { backgroundColor: section === s.id ? accent : 'rgba(255,255,255,0.06)' }]} onPress={() => setSection(s.id)}>
            <Text style={{ fontSize: 11, color: section === s.id ? '#000' : '#888899', fontWeight: section === s.id ? '700' : '400' }}>{s.l}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <ScrollView style={styles.contenuScroll} contentContainerStyle={{ padding: 16, paddingBottom: 60 }}><ErreurBoundary resetKey={section}>{renderSection()}</ErreurBoundary></ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 50, paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#fff' },
  // CORRECTIF : la barre d'onglets horizontale ne doit JAMAIS s'étirer —
  // flexGrow: 0 fige sa hauteur à son contenu naturel, pour qu'elle ne vole
  // pas d'espace à la zone de contenu en dessous.
  tabsScroll: { flexGrow: 0, flexShrink: 0 },
  tabsRow: { paddingHorizontal: 16, paddingVertical: 10, gap: 6 },
  // CORRECTIF : sans flex: 1 explicite ici, cette ScrollView (qui affiche
  // tout le contenu de chaque section : Profil, Apparence, API...) pouvait
  // se retrouver comprimée à une hauteur quasi nulle par le View racine en
  // flex: 1 — c'était la cause du bug "on ne voit que la partie supérieure".
  contenuScroll: { flex: 1 },
  tabChip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99 },
  profileHeader: { alignItems: 'center', paddingVertical: 16 },
  avatarBig: { width: 76, height: 76, borderRadius: 38, borderWidth: 2, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  profileName: { fontSize: 17, fontWeight: '700', color: '#fff' },
  profileSub: { fontSize: 11, color: '#666677', marginTop: 2 },
  fieldLabel: { fontSize: 10, fontWeight: '600', color: '#888899', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 },
  input: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 9, color: '#fff', fontSize: 13, padding: 10 },
  infoSmall: { fontSize: 11, color: '#444455', lineHeight: 17, marginBottom: 12, marginTop: 4 },
  saveBtn: { padding: 14, borderRadius: 12, alignItems: 'center', marginTop: 8 },
  saveBtnText: { color: '#000', fontWeight: '800', fontSize: 14 },
  savedText: { textAlign: 'center', color: PALETTE.green, fontSize: 12, marginTop: 10 },
  themeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  themeChip: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, paddingVertical: 9, borderRadius: 11, borderWidth: 2 },
  themeDot: { width: 11, height: 11, borderRadius: 6 },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorDot: { width: 30, height: 30, borderRadius: 15, borderColor: '#fff' },
  toggleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 9 },
  toggleLabel: { fontSize: 13, color: '#ccc' },
  moduleRow: { flexDirection: 'row', alignItems: 'center', gap: 11, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 11, padding: 11, marginBottom: 6 },
  createModuleBtn: { padding: 13, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', marginTop: 14 },
  moduleLabel: { flex: 1, fontSize: 12, fontWeight: '600', color: '#fff' },
  comingSoon: { fontSize: 11, color: '#333344', textAlign: 'center', marginTop: 14, lineHeight: 16 },
  kiraHeader: { alignItems: 'center', padding: 18, borderRadius: 16, borderWidth: 1 },
  kiraAvatar: { width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  kiraTitle: { fontSize: 15, fontWeight: '700', color: '#fff' },
  kiraSubtitle: { fontSize: 11, color: '#666677', marginTop: 3 },
  linkToApi: { marginTop: 18, padding: 12, borderRadius: 11, borderWidth: 1, alignItems: 'center' },
  securityBox: { borderRadius: 14, padding: 14, borderWidth: 1 },
  securityTitle: { fontSize: 13, fontWeight: '700', color: '#fff', marginBottom: 8 },
  securityText: { fontSize: 12, color: '#aaa', lineHeight: 19 },
  dangerBtn: { padding: 12, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: 8 },
  importBox: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: 12, padding: 12, marginBottom: 8 },
  importInput: { backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 9, color: '#fff', fontSize: 11, padding: 10, minHeight: 100, textAlignVertical: 'top', marginTop: 8, marginBottom: 10, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace' },
  dangerBtnText: { color: '#ccc', fontSize: 12 },
  // ── Styles section API ──
  providerCard: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 14, padding: 13, marginBottom: 12, borderWidth: 1 },
  voixChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 99, borderWidth: 1 },
  providerHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginBottom: 4 },
  providerNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  providerName: { fontSize: 13, fontWeight: '700', color: '#fff' },
  providerDesc: { fontSize: 11, color: '#666677', marginTop: 2, lineHeight: 15 },
  gratuitTag: { fontSize: 8, color: PALETTE.green, backgroundColor: PALETTE.green + '20', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4, fontWeight: '700' },
  connectedTag: { fontSize: 11, color: PALETTE.green, fontWeight: '700' },
  providerActions: { flexDirection: 'row', gap: 7, marginTop: 8, flexWrap: 'wrap' },
  smallBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99 },
  smallBtnText: { fontSize: 11, color: '#aaa', fontWeight: '600' },
  smallBtnTextDark: { fontSize: 11, color: '#000', fontWeight: '700' },
  smallBtnDanger: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: 'rgba(255,101,132,0.12)' },
  smallBtnDangerText: { fontSize: 11, color: PALETTE.pink, fontWeight: '600' },
  activeTag: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: 'rgba(108,99,255,0.15)' },
  sonChipLike: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 99, borderWidth: 1 },
  activeTagText: { fontSize: 11, color: PALETTE.violet, fontWeight: '700' },
  editKeyBox: { marginTop: 8 },
  keyInput: { backgroundColor: 'rgba(0,0,0,0.3)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 9, color: '#fff', fontSize: 12, padding: 10, marginBottom: 8 },
  editKeyActions: { flexDirection: 'row', gap: 7 },
  savedKeyText: { fontSize: 11, color: PALETTE.green, marginTop: 6, fontWeight: '600' },
  lienCreation: { fontSize: 11, fontWeight: '600', marginTop: 9 },
  iconsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 },
  iconOption: { width: '30%', alignItems: 'center', padding: 10, borderRadius: 14, borderWidth: 2, gap: 6 },
  iconOptionLabel: { fontSize: 10, textAlign: 'center' },
  // ── Styles section notifications ──
  permissionBanner: { backgroundColor: 'rgba(255,101,132,0.12)', borderRadius: 12, padding: 12, marginBottom: 14 },
  permissionBannerText: { fontSize: 11, color: PALETTE.pink, lineHeight: 16 },
  notifCard: { backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1 },
  notifCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heureRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  heureLabel: { fontSize: 11, color: '#888899' },
  heureInput: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderRadius: 8, color: '#fff', fontSize: 12, paddingHorizontal: 10, paddingVertical: 6, width: 70 },
  activeRealTag: { fontSize: 10, color: PALETTE.green, marginLeft: 'auto' },
});
