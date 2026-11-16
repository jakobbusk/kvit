// screens/ForsideScreen.js
// Skærm: forsiden med de frister, der udløber først, og de produkter, der
// senest er tilføjet.
//
// Fristerne står øverst, fordi det er dem, appen findes for: man åbner
// ikke appen for at se en kvittering, men fordi noget er gået i stykker,
// eller fordi man har fået besked om, at en garanti snart udløber.

import { useMemo } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import ProduktKort from '../components/ProduktKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Hvor mange produkter hver sektion viser, før man skal videre til listen.
const ANTAL = 3;

export default function ForsideScreen({ navigation }) {
  const { profil, faellesHusstand } = useBruger();
  const { produkter, kommendeFrister, indlaest } = useKvitteringer();

  const fornavn = profil?.navn?.split(' ')[0];

  // Senest tilføjet = senest gemt i appen, ikke nødvendigvis senest købt.
  const seneste = useMemo(
    () => [...produkter].sort((a, b) => b.kvittering.oprettet - a.kvittering.oprettet).slice(0, ANTAL),
    [produkter]
  );

  function aabn(produkt) {
    navigation.navigate('Produkt', { kvitteringId: produkt.kvittering.id, produktId: produkt.id });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollIndhold}>
      {/* Den private husstand har intet navn, brugeren ser - kun den fælles. */}
      <Text style={styles.kicker}>{faellesHusstand?.navn ?? 'Dine kvitteringer'}</Text>
      <Text style={styles.display}>Hej {fornavn}</Text>

      {!indlaest && <ActivityIndicator color={colors.mintDark} />}

      {indlaest && produkter.length === 0 && (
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
            <Text style={styles.sektionLink} onPress={() => navigation.navigate('Produkter')}>
              Alle produkter
            </Text>
          </View>
          {kommendeFrister.slice(0, ANTAL).map((p) => (
            <ProduktKort key={p.noegle} produkt={p} onPress={() => aabn(p)} />
          ))}
        </>
      )}

      {seneste.length > 0 && (
        <>
          <View style={styles.sektionRaekke}>
            <Text style={styles.overskrift}>Senest tilføjet</Text>
          </View>
          {seneste.map((p) => (
            <ProduktKort key={p.noegle} produkt={p} onPress={() => aabn(p)} />
          ))}
        </>
      )}
    </ScrollView>
  );
}
