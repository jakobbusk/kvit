// screens/KvitteringerScreen.js
// Skærm: Kvitteringer - pladsholder indtil fase 2 (se PLAN.md).

import { View, Text } from 'react-native';

import styles from '../styles/styles';

export default function KvitteringerScreen() {
  return (
    <View style={styles.centreret}>
      <Text style={styles.pladsholderFase}>Kommer i fase 2</Text>
      <Text style={styles.overskrift}>Kvitteringer</Text>
      <Text style={styles.pladsholderTekst}>Alle husstandens kvitteringer med søgning og filtre.</Text>
    </View>
  );
}
