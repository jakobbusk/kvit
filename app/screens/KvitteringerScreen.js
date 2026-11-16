// screens/KvitteringerScreen.js
// Skærm: alle husstandens kvitteringer, nyeste køb først, med søgning og
// kategorifilter.
//
// Filtreringen sker her i appen og ikke i Firestore. En husstand har højst
// nogle hundrede kvitteringer, som allerede ligger i hukommelsen via
// KvitteringContext, så det er hurtigere end en ny forespørgsel og kræver
// ingen indeks. Firestore kan heller ikke søge på dele af en tekst.
//
// Listen er den samme, som andre medlemmer af husstanden ser, og opdateres
// med det samme, når nogen tilføjer en kvittering.

import { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';

import { useKvitteringer } from '../context/KvitteringContext';
import { fejlTekst } from '../services/bruger';
import { KATEGORIER } from '../services/kvitteringer';
import { datoTilTekst, formaterBeloeb, formaterDato } from '../services/frister';
import KvitteringKort from '../components/KvitteringKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Al tekst, man kan søge i, samlet i én streng. Beløb og dato findes i flere
// formater, så både "8999", "8.999", "15. nov." og "2026-11-15" giver hit.
function soegeTekst(kvittering) {
  return [
    kvittering.titel,
    kvittering.butik,
    kvittering.kategori,
    kvittering.noter,
    kvittering.beloeb != null && String(kvittering.beloeb),
    kvittering.beloeb != null && formaterBeloeb(kvittering.beloeb),
    kvittering.koebsdato && formaterDato(kvittering.koebsdato),
    kvittering.koebsdato && datoTilTekst(kvittering.koebsdato),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export default function KvitteringerScreen({ navigation }) {
  const { kvitteringer, indlaest, fejl } = useKvitteringer();
  const [soegning, setSoegning] = useState('');
  const [valgtKategori, setValgtKategori] = useState(null);

  // Kun kategorier, husstanden faktisk har kvitteringer i, så et tryk på en
  // chip aldrig giver en tom liste. Rækkefølgen følger KATEGORIER.
  const kategorier = useMemo(() => {
    const brugte = new Set(kvitteringer.map((k) => k.kategori));
    return KATEGORIER.filter((navn) => brugte.has(navn));
  }, [kvitteringer]);

  // Slettes den sidste kvittering i den valgte kategori, forsvinder chippen,
  // og så skal filteret heller ikke længere gælde.
  const aktivKategori = kategorier.includes(valgtKategori) ? valgtKategori : null;

  // useMemo, så listen kun filtreres igen, når data, søgetekst eller kategori
  // ændrer sig. Hvert ord skal findes et sted i kvitteringen, så
  // "elgiganten mac" finder MacBook'en fra Elgiganten.
  const resultater = useMemo(() => {
    const ord = soegning.trim().toLowerCase().split(/\s+/).filter(Boolean);

    return kvitteringer.filter((kvittering) => {
      if (aktivKategori && kvittering.kategori !== aktivKategori) return false;
      if (ord.length === 0) return true;
      const tekst = soegeTekst(kvittering);
      return ord.every((et) => tekst.includes(et));
    });
  }, [kvitteringer, soegning, aktivKategori]);

  const filtreret = soegning.trim().length > 0 || aktivKategori !== null;

  function rydFiltre() {
    setSoegning('');
    setValgtKategori(null);
  }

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

  // Ingen kvitteringer overhovedet: søgning og filtre giver ingen mening endnu.
  if (kvitteringer.length === 0) {
    return (
      <View style={styles.container}>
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
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Søgefelt med knap til at rydde søgningen igen */}
      <View style={styles.soegeRaekke}>
        <TextInput
          style={styles.soegeFelt}
          value={soegning}
          onChangeText={setSoegning}
          placeholder="Søg på vare, butik, beløb eller dato"
          placeholderTextColor={colors.muted2}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          clearButtonMode="never"
        />

        {soegning.length > 0 && (
          <Pressable
            style={({ pressed }) => [styles.ryd, pressed && styles.rydPressed]}
            onPress={() => setSoegning('')}
            accessibilityLabel="Ryd søgning"
          >
            <Text style={styles.rydTekst}>Ryd</Text>
          </Pressable>
        )}
      </View>

      {/* Kategorifilter. Kun vist, når der er mere end én kategori at vælge
          imellem - ellers ville "Alle" og den ene kategori vise det samme. */}
      {kategorier.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          style={styles.filterRulle}
          contentContainerStyle={styles.filterRaekke}
        >
          {[null, ...kategorier].map((navn) => {
            const valgt = aktivKategori === navn;
            return (
              <Pressable
                key={navn ?? 'alle'}
                style={[styles.chip, valgt && styles.segmentValgt]}
                // Et tryk på den valgte kategori slår filteret fra igen.
                onPress={() => setValgtKategori(valgt ? null : navn)}
                accessibilityRole="button"
                accessibilityState={{ selected: valgt }}
              >
                <Text style={[styles.segmentTekst, valgt && styles.segmentTekstValgt]}>
                  {navn ?? 'Alle'}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}

      <Text style={styles.soegeResultat}>
        {filtreret
          ? `${resultater.length} af ${kvitteringer.length} kvitteringer`
          : `${kvitteringer.length} ${kvitteringer.length === 1 ? 'kvittering' : 'kvitteringer'}`}
      </Text>

      <FlatList
        data={resultater}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.scrollIndhold}
        ListEmptyComponent={
          <View style={styles.tomListe}>
            <Text style={[styles.pladsholderTekst, styles.hjaelpetekst]}>
              Ingen kvitteringer matcher søgningen.
            </Text>
            <Pressable onPress={rydFiltre} accessibilityRole="button">
              <Text style={styles.tekstLink}>Ryd søgning og filtre</Text>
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
