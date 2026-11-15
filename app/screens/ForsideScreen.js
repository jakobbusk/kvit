// screens/ForsideScreen.js
// Skærm: forsiden med de frister, der udløber først, og de seneste
// kvitteringer.
//
// Fristerne står øverst, fordi det er dem, appen findes for: man åbner
// ikke appen for at se en kvittering, men fordi noget er gået i stykker,
// eller fordi man har fået besked om, at en garanti snart udløber.

import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import KvitteringKort from '../components/KvitteringKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Hvor mange kvitteringer hver sektion viser, før man skal videre til listen.
const ANTAL = 3;

export default function ForsideScreen({ navigation }) {
  const { profil, husstand } = useBruger();
  const { kvitteringer, kommendeFrister, indlaest } = useKvitteringer();

  const fornavn = profil?.navn?.split(' ')[0];

  // Seneste = senest gemt i appen, ikke nødvendigvis senest købt.
  const seneste = [...kvitteringer].sort((a, b) => b.oprettet - a.oprettet).slice(0, ANTAL);

  function aabn(id) {
    navigation.navigate('KvitteringDetalje', { id });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollIndhold}>
      <Text style={styles.kicker}>{husstand?.navn}</Text>
      <Text style={styles.display}>Hej {fornavn}</Text>

      {!indlaest && <ActivityIndicator color={colors.mintDark} />}

      {indlaest && kvitteringer.length === 0 && (
        <>
          <Text style={styles.hjaelpetekst}>
            Gem kvitteringen, næste gang du køber noget med garanti. Så holder Kvit styr på,
            hvornår garantien udløber.
          </Text>
          <Pressable
            style={({ pressed }) => [styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
            onPress={() => navigation.navigate('Tilfoej')}
          >
            <Text style={styles.knapPrimaerTekst}>Tilføj din første kvittering</Text>
          </Pressable>
        </>
      )}

      {kommendeFrister.length > 0 && (
        <>
          <View style={styles.sektionRaekke}>
            <Text style={styles.overskrift}>Næste frister</Text>
            <Text style={styles.sektionLink} onPress={() => navigation.navigate('Frister')}>
              Alle frister
            </Text>
          </View>
          {kommendeFrister.slice(0, ANTAL).map((k) => (
            <KvitteringKort key={k.id} kvittering={k} onPress={() => aabn(k.id)} />
          ))}
        </>
      )}

      {seneste.length > 0 && (
        <>
          <View style={styles.sektionRaekke}>
            <Text style={styles.overskrift}>Seneste kvitteringer</Text>
            <Text style={styles.sektionLink} onPress={() => navigation.navigate('Kvitteringer')}>
              Se alle
            </Text>
          </View>
          {seneste.map((k) => (
            <KvitteringKort key={k.id} kvittering={k} onPress={() => aabn(k.id)} />
          ))}
        </>
      )}
    </ScrollView>
  );
}
