// screens/ProdukterScreen.js
// Skærm: husstandens produkter med søgning, kategorifilter og frister.
//
// Produkterne er det, brugeren tænker i: "mit headset er gået i stykker -
// er jeg stadig dækket?" Derfor er listen produkter og ikke kvitteringer,
// og kvitteringen ligger ét tryk væk på produktskærmen.
//
// Listen er delt i tre grupper, fordi brugeren skal handle forskelligt på
// dem: "Udløber snart" skal tjekkes nu, "Aktive" er bare dækket, og
// "Udløbet" er med, så man kan se, at en garanti er brugt op, i stedet for
// at lede efter den. Grænsen for "snart" er den samme som den første påmindelse.
//
// Filtreringen sker her i appen og ikke i Firestore. En husstand har højst
// nogle hundrede produkter, som allerede ligger i hukommelsen via
// KvitteringContext, så det er hurtigere end en ny forespørgsel og kræver
// ingen indeks. Firestore kan heller ikke søge på dele af en tekst.

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  SectionList,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { useKvitteringer } from '../context/KvitteringContext';
import { fejlTekst } from '../services/bruger';
import { KATEGORIER } from '../services/kvitteringer';
import { hentTilladelse } from '../services/paamindelser';
import {
  PAAMINDELSE_DAGE,
  SNART_DAGE,
  datoTilTekst,
  formaterBeloeb,
  formaterDato,
  formaterKlokken,
  fristStatus,
} from '../services/frister';
import ProduktKort from '../components/ProduktKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Al tekst, man kan søge i, samlet i én streng: produktet og købet, det
// kommer fra. Beløb og dato findes i flere formater, så både "1147",
// "1.147", "5. feb." og "2025-02-05" giver hit - og "proshop" finder alt,
// der er købt i Proshop.
function soegeTekst(produkt) {
  const koeb = produkt.kvittering;
  return [
    produkt.titel,
    produkt.kategori,
    produkt.beloeb != null && String(produkt.beloeb),
    produkt.beloeb != null && formaterBeloeb(produkt.beloeb),
    koeb.butik,
    koeb.noter,
    koeb.koebsdato && formaterDato(koeb.koebsdato),
    koeb.koebsdato && datoTilTekst(koeb.koebsdato),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

// Fordeler produkterne i de tre grupper. Det, der udløber først, står
// øverst. Blandt de udløbne står det seneste øverst, fordi det er dem, man
// oftest stadig har brug for at finde.
function iSektioner(produkter) {
  const snart = [];
  const aktive = [];
  const udloebne = [];
  for (const produkt of produkter) {
    if (!produkt.udloeber) continue;
    const status = fristStatus(produkt.udloeber);
    if (status === 'snart') snart.push(produkt);
    else if (status === 'aktiv') aktive.push(produkt);
    else udloebne.push(produkt);
  }
  snart.sort((a, b) => a.udloeber - b.udloeber);
  aktive.sort((a, b) => a.udloeber - b.udloeber);
  udloebne.sort((a, b) => b.udloeber - a.udloeber);

  return [
    { status: 'snart', titel: 'Udløber snart', data: snart },
    { status: 'aktiv', titel: 'Aktive', data: aktive },
    { status: 'udloebet', titel: 'Udløbet', data: udloebne },
  ].filter((sektion) => sektion.data.length > 0);
}

// Navnet på gruppen, når listen er filtreret fra et af tallene på forsiden.
const STATUS_TITEL = { snart: 'Udløber snart', aktiv: 'Aktive', udloebet: 'Udløbet' };

export default function ProdukterScreen({ navigation, route }) {
  const { produkter, indlaest, fejl, paamindelseTime } = useKvitteringer();
  const [soegning, setSoegning] = useState('');
  const [valgtKategori, setValgtKategori] = useState(null);
  const [tilladelse, setTilladelse] = useState(null);
  // Én af de tre grupper, når man kommer fra et tal på forsiden.
  const [valgtStatus, setValgtStatus] = useState(null);

  // Forsiden sender gruppen med som parameter ('alle' fjerner filteret).
  // Den flyttes over i state og ryddes, så filteret ikke kommer igen, næste
  // gang man trykker på fanen.
  const statusFraForsiden = route.params?.status;
  useEffect(() => {
    if (!statusFraForsiden) return;
    setValgtStatus(statusFraForsiden === 'alle' ? null : statusFraForsiden);
    navigation.setParams({ status: undefined });
  }, [statusFraForsiden, navigation]);

  // Tjekkes, hver gang fanen vises, fordi brugeren kan have slået
  // notifikationer til eller fra i Profil eller i telefonens Indstillinger.
  useFocusEffect(
    useCallback(() => {
      hentTilladelse().then(setTilladelse).catch(() => {});
    }, [])
  );

  // Kun kategorier, husstanden faktisk har produkter i, så et tryk på en
  // chip aldrig giver en tom liste. Rækkefølgen følger KATEGORIER.
  const kategorier = useMemo(() => {
    const brugte = new Set(produkter.map((p) => p.kategori));
    return KATEGORIER.filter((navn) => brugte.has(navn));
  }, [produkter]);

  // Slettes det sidste produkt i den valgte kategori, forsvinder chippen,
  // og så skal filteret heller ikke længere gælde.
  const aktivKategori = kategorier.includes(valgtKategori) ? valgtKategori : null;

  // Hvert ord skal findes et sted i produktet eller købet, så
  // "proshop headset" finder headsettet fra Proshop.
  const resultater = useMemo(() => {
    const ord = soegning.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return produkter.filter((produkt) => {
      if (aktivKategori && produkt.kategori !== aktivKategori) return false;
      if (ord.length === 0) return true;
      const tekst = soegeTekst(produkt);
      return ord.every((et) => tekst.includes(et));
    });
  }, [produkter, soegning, aktivKategori]);

  const sektioner = useMemo(() => {
    const alle = iSektioner(resultater);
    return valgtStatus ? alle.filter((s) => s.status === valgtStatus) : alle;
  }, [resultater, valgtStatus]);
  const antalViste = sektioner.reduce((sum, s) => sum + s.data.length, 0);
  const filtreret = soegning.trim().length > 0 || aktivKategori !== null || valgtStatus !== null;

  function rydFiltre() {
    setSoegning('');
    setValgtKategori(null);
    setValgtStatus(null);
  }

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

  // Ingen produkter overhovedet: søgning og filtre giver ingen mening endnu.
  if (produkter.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.tomListe}>
          <Text style={styles.overskrift}>Ingen produkter endnu</Text>
          <Text style={[styles.pladsholderTekst, styles.hjaelpetekst]}>
            Gem kvitteringen, næste gang du køber noget med garanti. Så kan du se her, hvor længe
            det er dækket. Udløber det inden for {SNART_DAGE} dage, ligger det øverst.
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

  const dage = PAAMINDELSE_DAGE.join(' og ');

  return (
    <View style={styles.container}>
      {/* Søgefelt med knap til at rydde søgningen igen */}
      <View style={styles.soegeRaekke}>
        <TextInput
          style={styles.soegeFelt}
          value={soegning}
          onChangeText={setSoegning}
          placeholder="Søg på produkt, butik, beløb eller dato"
          placeholderTextColor={colors.muted2}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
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

      <SectionList
        sections={sektioner}
        keyExtractor={(item) => item.noegle}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={styles.scrollIndhold}
        ListHeaderComponent={
          filtreret ? (
            <Text style={styles.soegeResultat}>
              {antalViste} af {produkter.length} produkter
              {valgtStatus && (
                <>
                  {` · ${STATUS_TITEL[valgtStatus]} · `}
                  <Text style={styles.sektionLink} onPress={() => setValgtStatus(null)}>
                    Vis alle
                  </Text>
                </>
              )}
            </Text>
          ) : tilladelse === 'tilladt' ? (
            <Text style={styles.soegeResultat}>
              Du får en påmindelse {dage} dage før en frist udløber, {formaterKlokken(paamindelseTime)}.
            </Text>
          ) : tilladelse ? (
            <Pressable onPress={() => navigation.navigate('Profil')} accessibilityRole="button">
              <Text style={styles.soegeResultat}>
                Påmindelser er slået fra.{' '}
                <Text style={styles.sektionLink}>Slå dem til under Profil</Text>
              </Text>
            </Pressable>
          ) : null
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.sektionRaekkeTaet}>
            <Text style={styles.overskrift}>{section.titel}</Text>
            <Text style={styles.sektionAntal}>{section.data.length}</Text>
          </View>
        )}
        renderItem={({ item }) => (
          <ProduktKort
            produkt={item}
            onPress={() =>
              navigation.navigate('Produkt', { kvitteringId: item.kvittering.id, produktId: item.id })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.tomListe}>
            <Text style={[styles.pladsholderTekst, styles.hjaelpetekst]}>
              Ingen produkter matcher søgningen.
            </Text>
            <Pressable onPress={rydFiltre} accessibilityRole="button">
              <Text style={styles.tekstLink}>Ryd søgning og filtre</Text>
            </Pressable>
          </View>
        }
      />
    </View>
  );
}
