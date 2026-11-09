// screens/FristerScreen.js
// Skærm: Frister - pladsholder indtil fase 4 (se PLAN.md).

import { View, Text } from 'react-native';

import styles from '../styles/styles';

export default function FristerScreen() {
  return (
    <View style={styles.centreret}>
      <Text style={styles.pladsholderFase}>Kommer i fase 4</Text>
      <Text style={styles.overskrift}>Frister</Text>
      <Text style={styles.pladsholderTekst}>Garanti- og reklamationsfrister sorteret efter, hvornår de udløber.</Text>
    </View>
  );
}
