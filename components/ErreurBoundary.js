// ═══════════════════════════════════════════
//  ERREURBOUNDARY.JS — LOT 99
//  Évite l'écran blanc : si une partie d'un écran plante, on affiche
//  le message d'erreur (utile pour me le renvoyer) et un bouton
//  « Réessayer » au lieu de devoir redémarrer l'application.
// ═══════════════════════════════════════════

import { Component } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

export default class ErreurBoundary extends Component {
  state = { erreur: null };

  static getDerivedStateFromError(erreur) {
    return { erreur };
  }

  componentDidCatch(erreur, info) {
    console.warn('[ErreurBoundary]', erreur?.message, info?.componentStack);
  }

  componentDidUpdate(prevProps) {
    // Changer d'onglet remet l'écran à zéro automatiquement.
    if (prevProps.resetKey !== this.props.resetKey && this.state.erreur) {
      this.setState({ erreur: null });
    }
  }

  render() {
    if (!this.state.erreur) return this.props.children;
    const message = String(this.state.erreur?.message || this.state.erreur);
    const pile = String(this.state.erreur?.stack || '').split('\n').slice(0, 6).join('\n');
    return (
      <View style={{ padding: 16, borderRadius: 14, borderWidth: 1, borderColor: '#FF6584', backgroundColor: 'rgba(255,101,132,0.10)' }}>
        <Text style={{ color: '#FF6584', fontWeight: '800', fontSize: 14, marginBottom: 6 }}>⚠️ Cette section a rencontré un problème</Text>
        <Text style={{ color: '#f2f2ff', fontSize: 12, marginBottom: 10 }}>
          Le reste de l'application fonctionne. Envoie-moi une capture de ce message :
        </Text>
        <ScrollView style={{ maxHeight: 180 }} nestedScrollEnabled>
          <Text selectable style={{ color: '#ffd0da', fontSize: 11 }}>{message}{pile ? `\n\n${pile}` : ''}</Text>
        </ScrollView>
        <TouchableOpacity
          onPress={() => this.setState({ erreur: null })}
          style={{ alignSelf: 'flex-start', marginTop: 12, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: '#FF6584' }}
        >
          <Text style={{ color: '#000', fontWeight: '700', fontSize: 12 }}>Réessayer</Text>
        </TouchableOpacity>
      </View>
    );
  }
}
