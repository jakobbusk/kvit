// screens/KvitteringerScreen.js
// Skærm: alle husstandens kvitteringer, nyeste køb først.
//
// Søgning og filtre kommer i fase 3. Listen er den samme, som andre
// medlemmer af husstanden ser, og opdateres med det samme, når nogen
// tilføjer en kvittering.

import { View, Text, FlatList, Pressable, ActivityIndicator } from 'react-native';

import { useKvitteringer } from '../context/KvitteringContext';
import { fejlTekst } from '../services/bruger';
import KvitteringKort from '../components/KvitteringKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

export default function KvitteringerScreen({ navigation }) {
  const { kvitteringer, indlaest, fejl } = useKvitteringer();

  // Vises, mens listen hentes fra Firestore.
  if (!indlaest) {
    return (
      <View style={styles.centreret}>
        <ActivityIndicator color={colors.mintDark} />
      </View>
    );
  }

  if (fejl) {
    return (
      <View style={styles.centreret}>
        <Text style={styles.pladsholderTekst}>{fejlTekst(fejl)}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={kvitteringer}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollIndhold}
        ListHeaderComponent={
          kvitteringer.length > 0 ? (
            <Text style={styles.hjaelpetekst}>
              {kvitteringer.length} {kvitteringer.length === 1 ? 'kvittering' : 'kvitteringer'}
            </Text>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.tomListe}>
            <Text style={styles.overskrift}>Ingen kvitteringer endnu</Text>
            <Text style={[styles.pladsholderTekst, styles.hjaelpetekst]}>
              Gem den første, næste gang du køber noget med garanti.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
              onPress={() => navigation.navigate('Tilfoej')}
            >
              <Text style={[styles.knapPrimaerTekst, styles.knapTekstPolstret]}>Tilføj kvittering</Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <KvitteringKort
            kvittering={item}
            // Kun id'et sendes med - detaljeskærmen henter selv den nyeste udgave.
            onPress={() => navigation.navigate('KvitteringDetalje', { id: item.id })}
          />
        )}
      />
    </View>
  );
}
