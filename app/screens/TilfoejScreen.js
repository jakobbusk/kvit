// screens/TilfoejScreen.js
// Skærm: Tilføj kvittering - pladsholder indtil fase 2 (se PLAN.md).

import { View, Text } from 'react-native';

import styles from '../styles/styles';

export default function TilfoejScreen() {
  return (
    <View style={styles.centreret}>
      <Text style={styles.pladsholderFase}>Kommer i fase 2</Text>
      <Text style={styles.overskrift}>Tilføj kvittering</Text>
      <Text style={styles.pladsholderTekst}>Tag et billede eller vælg en fil, og gem kvitteringen.</Text>
    </View>
  );
}
