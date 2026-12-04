// ═══════════════════════════════════════════
//  KIRAMAXIWIDGET.JS — Le widget Android plein écran de Kira (lot 41)
//
//  IMPORTANT : ce fichier n'utilise PAS les composants habituels de
//  l'app (View, Text de react-native) mais des composants spéciaux
//  fournis par react-native-android-widget (FlexWidget, TextWidget).
//  Ils ressemblent à du React Native classique mais sont convertis en
//  vraies "RemoteViews" Android, ce qui permet à ce composant de
//  s'afficher sur l'écran d'accueil du téléphone, même app fermée.
//
//  Conséquence pratique : on ne peut PAS réutiliser Shared.js, theme.js
//  (styles trop riches) ni les icônes SVG habituelles ici — ce fichier
//  redéclare une palette de couleurs minimale cohérente avec le thème
//  "cosmos" du reste de l'app.
// ═══════════════════════════════════════════

import * as React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';

// LOT 107 — widget « premium » : dégradés, bordures lumineuses, pastilles et
// tuiles en verre teintées. Uniquement des propriétés officielles de
// react-native-android-widget (backgroundGradient, borderColor, flexGap,
// textShadow…) — mêmes données et mêmes liens qu'avant (lot 41/76).
// Couleurs en #RRGGBBAA (les 2 derniers chiffres = transparence).

const C = {
  white: '#f2f2ff',
  muted: '#a9aac8',
  faint: '#8e8fb0',
  accent: '#6C63FF',
};

const KIRA_STATE_COLORS = { rush: '#FF6584', flow: '#6C63FF', recovery: '#43D9AD' };
const KIRA_STATE_LABELS = { rush: '⚡ Rush', flow: '🌊 Flow', recovery: '🌙 Récup' };

// Tuile verre teintée (dégradé diagonal + liseré de la même couleur)
const verre = (couleur, fort = '40', faible = '0d', bord = '66') => ({
  backgroundGradient: { from: `${couleur}${fort}`, to: `${couleur}${faible}`, orientation: 'TL_BR' },
  borderColor: `${couleur}${bord}`,
  borderWidth: 1,
});

// ── Tuile santé : valeur + barre dégradée ──
function Tuile({ value, max, color, icone, texte }) {
  const pct = Math.max(0.04, Math.min(1, (value || 0) / Math.max(max || 1, 1)));
  return (
    <FlexWidget
      style={{
        flex: 1,
        flexDirection: 'column',
        borderRadius: 16,
        padding: 10,
        ...verre(color, '45', '0d', '77'),
      }}
    >
      <TextWidget text={icone} style={{ fontSize: 15 }} />
      <TextWidget text={texte} style={{ fontSize: 13, color: C.white, fontWeight: 'bold', marginTop: 2 }} />
      <FlexWidget style={{ width: 'match_parent', height: 6, backgroundColor: '#ffffff22', borderRadius: 3, marginTop: 8 }}>
        <FlexWidget
          style={{
            width: `${Math.round(pct * 100)}%`,
            height: 6,
            borderRadius: 3,
            backgroundGradient: { from: color, to: `${color}99`, orientation: 'LEFT_RIGHT' },
          }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}

/**
 * data attendu (voir utils/widgetUpdater.js → getKiraWidgetSnapshot) :
 * { heure, date, kiraState, sante: {pas,oP,eau,oEau,som,oSom},
 *   prochainEvenement: {heure, titre} | null, meteo: {temp, icon}, dicton: {t} }
 */
export function KiraMaxiWidget({ data }) {
  const d = data || {};
  const r = d.reglages || {};
  const kColor = r.couleur && r.couleur !== 'auto' ? r.couleur : (KIRA_STATE_COLORS[d.kiraState] || KIRA_STATE_COLORS.flow);
  const kLabel = KIRA_STATE_LABELS[d.kiraState] || KIRA_STATE_LABELS.flow;
  const s = d.sante || {};
  const meteo = d.meteo || {};

  // LOT 108 — une salutation à la place de la grosse horloge : un widget Android
  // ne peut pas se redessiner chaque minute (minimum 30 min), l'heure aurait du retard.
  const h = parseInt(String(d.heure || '12').slice(0, 2), 10);
  const mot = h >= 5 && h < 12 ? 'Bonjour' : h >= 12 && h < 18 ? 'Bon après-midi' : h >= 18 && h < 22 ? 'Bonsoir' : 'Bonne nuit';
  const salutation = d.prenom ? `${mot} ${d.prenom}` : mot;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        flexDirection: 'column',
        borderRadius: 28,
        padding: 16,
        backgroundGradient: { from: '#1b1756', to: '#05050f', orientation: 'TL_BR' },
        borderColor: `${kColor}99`,
        borderWidth: 1,
      }}
    >
      <FlexWidget style={{ flexDirection: 'column', flex: 1, width: 'match_parent' }}>
        {/* ── En-tête : humeur + heure à gauche, météo à droite ── */}
        <FlexWidget style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', width: 'match_parent' }}>
          <FlexWidget style={{ flexDirection: 'column' }}>
            <FlexWidget
              style={{
                borderRadius: 99,
                paddingHorizontal: 10,
                paddingVertical: 3,
                backgroundGradient: { from: `${kColor}66`, to: `${kColor}14`, orientation: 'LEFT_RIGHT' },
                borderColor: `${kColor}99`,
                borderWidth: 1,
              }}
            >
              <TextWidget text={`KIRA OS · ${kLabel}`} style={{ fontSize: 10, color: '#ffffff', fontWeight: 'bold', letterSpacing: 1 }} />
            </FlexWidget>
            <TextWidget
              text={salutation}
              maxLines={2}
              style={{
                fontSize: 23,
                color: '#ffffff',
                fontWeight: 'bold',
                marginTop: 6,
                textShadowColor: kColor,
                textShadowRadius: 14,
                textShadowOffset: { width: 0, height: 0 },
              }}
            />
            <TextWidget text={d.date || ''} style={{ fontSize: 13, color: C.white, marginTop: 2 }} />
            <TextWidget text={`actualisé à ${d.heure || '--:--'}`} style={{ fontSize: 10, color: C.faint, marginTop: 2 }} />
          </FlexWidget>

          <FlexWidget
            clickAction="OPEN_URI"
            clickActionData={{ uri: 'kiraosclean://meteo' }}
            style={{
              flexDirection: 'column',
              alignItems: 'center',
              borderRadius: 20,
              paddingVertical: 10,
              paddingHorizontal: 16,
              ...verre('#4FC3F7', '55', '14', '99'),
            }}
          >
            <TextWidget text={meteo.icon || '⛅'} style={{ fontSize: 28 }} />
            <TextWidget
              text={meteo.temp !== null && meteo.temp !== undefined ? `${meteo.temp}°` : '—'}
              style={{ fontSize: 17, color: '#ffffff', fontWeight: 'bold' }}
            />
          </FlexWidget>
        </FlexWidget>

        {/* ── Santé : trois tuiles en verre ── */}
        {r.sante !== false && (
        <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', marginTop: 16, flexGap: 8 }}>
          <Tuile value={s.pas} max={s.oP} color="#4FC3F7" icone="👟" texte={`${s.pas || 0}`} />
          <Tuile value={s.eau} max={s.oEau} color="#43D9AD" icone="💧" texte={`${s.eau || 0} L`} />
          <Tuile value={s.som} max={s.oSom} color="#A78BFA" icone="😴" texte={`${s.som || 0} h`} />
        </FlexWidget>
        )}

        {/* ── Prochain évènement ── */}
        {r.agenda !== false && (
        <FlexWidget
          clickAction="OPEN_URI"
          clickActionData={{ uri: 'kiraosclean://agenda' }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            width: 'match_parent',
            marginTop: 12,
            borderRadius: 18,
            padding: 12,
            backgroundGradient: { from: '#6C63FF55', to: '#6C63FF0f', orientation: 'LEFT_RIGHT' },
            borderColor: '#6C63FF99',
            borderWidth: 1,
          }}
        >
          <FlexWidget
            style={{
              width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginRight: 10,
              backgroundGradient: { from: '#8B87FF', to: '#6C63FF', orientation: 'TL_BR' },
            }}
          >
            <TextWidget text="📅" style={{ fontSize: 16 }} />
          </FlexWidget>
          <TextWidget
            text={d.prochainEvenement ? `${d.prochainEvenement.heure} · ${d.prochainEvenement.titre}` : "Rien de prévu pour l'instant"}
            style={{ fontSize: 13, color: C.white, fontWeight: 'bold', flex: 1 }}
            maxLines={2}
          />
        </FlexWidget>
        )}

        {/* ── Humeur du jour + prochain objectif (si renseignés) ── */}
        {((d.humeurDuJour && r.humeur !== false) || (d.prochainObjectif && r.objectif !== false)) && (
          <FlexWidget style={{ flexDirection: 'row', width: 'match_parent', marginTop: 10, flexGap: 8 }}>
            {d.humeurDuJour && r.humeur !== false && (
              <FlexWidget
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1, borderRadius: 16, padding: 10, ...verre('#FF6584', '40', '0d', '77') }}
              >
                <TextWidget text={d.humeurDuJour.emoji} style={{ fontSize: 18, marginRight: 6 }} />
                <TextWidget text={d.humeurDuJour.label} style={{ fontSize: 11, color: C.white }} />
              </FlexWidget>
            )}
            {d.prochainObjectif && r.objectif !== false && (
              <FlexWidget
                clickAction="OPEN_URI"
                clickActionData={{ uri: 'kiraosclean://objectifs' }}
                style={{ flexDirection: 'row', alignItems: 'center', flex: 1, borderRadius: 16, padding: 10, ...verre('#FBBF24', '40', '0d', '77') }}
              >
                <TextWidget text="🎯" style={{ fontSize: 16, marginRight: 6 }} />
                <TextWidget text={`${d.prochainObjectif.titre} (${d.prochainObjectif.progres}%)`} style={{ fontSize: 11, color: C.white, flex: 1 }} maxLines={2} />
              </FlexWidget>
            )}
          </FlexWidget>
        )}

        {/* ── Dicton du jour ── */}
        {d.dicton?.t && r.dicton !== false ? (
          <FlexWidget
            style={{
              width: 'match_parent',
              marginTop: 12,
              borderRadius: 14,
              padding: 10,
              backgroundColor: '#ffffff0d',
              borderLeftWidth: 3,
              borderLeftColor: kColor,
            }}
          >
            <TextWidget text={`"${d.dicton.t}"`} style={{ fontSize: 11, color: C.muted, fontStyle: 'italic' }} maxLines={3} />
          </FlexWidget>
        ) : null}
      </FlexWidget>

      {/* ── Bouton micro ── */}
      {r.micro !== false && (
      <FlexWidget
        clickAction="OPEN_URI"
        clickActionData={{ uri: 'kiraosclean://ecoute' }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          width: 'match_parent',
          marginTop: 10,
          borderRadius: 99,
          paddingVertical: 13,
          backgroundGradient: { from: '#6C63FF', to: '#B04BFF', orientation: 'LEFT_RIGHT' },
          borderColor: '#ffffff66',
          borderWidth: 1,
        }}
      >
        <TextWidget
          text="🎤 Parler à Kira"
          style={{ fontSize: 14, color: '#ffffff', fontWeight: 'bold', textShadowColor: '#000000', textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } }}
        />
      </FlexWidget>
      )}
    </FlexWidget>
  );
}
