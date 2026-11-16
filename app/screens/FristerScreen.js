// screens/FristerScreen.js
// Skærm: alle frister sorteret efter, hvornår de udløber.
//
// Delt i tre grupper, fordi brugeren skal handle forskelligt på dem:
// "Udløber snart" skal tjekkes nu, "Aktive" er bare dækket, og "Udløbet"
// er med, så man kan se, at en garanti er brugt op, i stedet for at lede
// efter den. Grænsen for "snart" er den samme som den første påmindelse.

import { useCallback, useMemo, useState } from 'react';
import { View, Text, SectionList, Pressable, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { useKvitteringer } from '../context/KvitteringContext';
import { fejlTekst } from '../services/bruger';
import { hentTilladelse } from '../services/paamindelser';
import {
  PAAMINDELSE_DAGE,
  SNART_DAGE,
  formaterKlokken,
  fristStatus,
} from '../services/frister';
import KvitteringKort from '../components/KvitteringKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

export default function FristerScreen({ navigation }) {
  const { kvitteringer, indlaest, fejl, paamindelseTime } = useKvitteringer();
  const [tilladelse, setTilladelse] = useState(null);

  // Tjekkes, hver gang fanen vises, fordi brugeren kan have slået
  // notifikationer til eller fra i Profil eller i telefonens Indstillinger.
  useFocusEffect(
    useCallback(() => {
      hentTilladelse().then(setTilladelse).catch(() => {});
    }, [])
  );

  const sektioner = useMemo(() => {
    const snart = [];
    const aktive = [];
    const udloebne = [];
    for (const kvittering of kvitteringer) {
      if (!kvittering.udloeber) continue;
      const status = fristStatus(kvittering.udloeber);
      if (status === 'snart') snart.push(kvittering);
      else if (status === 'aktiv') aktive.push(kvittering);
      else udloebne.push(kvittering);
    }
    // Det, der udløber først, øverst. Blandt de udløbne er det seneste
    // øverst, fordi det er dem, man oftest stadig har brug for at finde.
    snart.sort((a, b) => a.udloeber - b.udloeber);
    aktive.sort((a, b) => a.udloeber - b.udloeber);
    udloebne.sort((a, b) => b.udloeber - a.udloeber);

    return [
      { titel: 'Udløber snart', data: snart },
      { titel: 'Aktive', data: aktive },
      { titel: 'Udløbet', data: udloebne },
    ].filter((sektion) => sektion.data.length > 0);
  }, [kvitteringer]);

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

  const dage = PAAMINDELSE_DAGE.join(' og ');

  return (
    <View style={styles.container}>
      <SectionList
        sections={sektioner}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollIndhold}
        ListHeaderComponent={
          kvitteringer.length > 0 ? (
            tilladelse === 'tilladt' ? (
              <Text style={styles.hjaelpetekst}>
                Du får en påmindelse {dage} dage før en frist udløber,{' '}
                {formaterKlokken(paamindelseTime)}.
              </Text>
            ) : tilladelse ? (
              <Pressable onPress={() => navigation.navigate('Profil')} accessibilityRole="button">
                <Text style={styles.hjaelpetekst}>
                  Påmindelser er slået fra.{' '}
                  <Text style={styles.sektionLink}>Slå dem til under Profil</Text>
                </Text>
              </Pressable>
            ) : null
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sektionRaekke}>
            <Text style={styles.overskrift}>{section.titel}</Text>
            <Text style={styles.sektionAntal}>{section.data.length}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <KvitteringKort
            kvittering={item}
            onPress={() => navigation.navigate('KvitteringDetalje', { id: item.id })}
          />
        )}
        ListEmptyComponent={
          <View style={styles.tomListe}>
            <Text style={styles.overskrift}>Ingen frister endnu</Text>
            <Text style={[styles.pladsholderTekst, styles.hjaelpetekst]}>
              Når du gemmer en kvittering, kan du se her, hvor længe den er dækket. Udløber den
              inden for {SNART_DAGE} dage, ligger den øverst.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
              onPress={() => navigation.navigate('Tilfoej')}
            >
              <Text style={[styles.knapPrimaerTekst, styles.knapTekstPolstret]}>Tilføj kvittering</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
