// screens/ForsideScreen.js
// Skærm: forsiden. I fase 2 viser den de seneste kvitteringer og de næste
// frister. Indtil da hilser den på brugeren, så login kan ses virke.

import { View, Text } from 'react-native';

import { useBruger } from '../context/BrugerContext';
import styles from '../styles/styles';

export default function ForsideScreen() {
  const { profil, husstand } = useBruger();

  return (
    <View style={styles.container}>
      <Text style={styles.kicker}>{husstand?.navn}</Text>
      <Text style={styles.display}>Hej {profil?.navn}</Text>
      <Text style={styles.hjaelpetekst}>
        Her kommer et overblik over de seneste kvitteringer og de garantier, der snart udløber.
      </Text>

      <View style={styles.centreret}>
        <Text style={styles.pladsholderFase}>Kommer i fase 2</Text>
        <Text style={styles.pladsholderTekst}>Ingen kvitteringer endnu.</Text>
      </View>
    </View>
  );
}
