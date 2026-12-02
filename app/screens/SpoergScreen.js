// screens/SpoergScreen.js
// Skærm: Spørg Kvit - stil spørgsmål om dine kvitteringer på almindeligt dansk.
//
// Eksempel: "Hvornår udløber garantien på mit headset?" Kvit (Claude via Cloud
// Function spoergKvit) svarer ud fra brugerens egne og husstandens kvitteringer
// og viser de produkter, svaret bygger på, som kort, man kan trykke på. Så kan
// brugeren selv tjekke svaret - AI'en kan tage fejl.
//
// Samtalen gemmes ikke. Den lever, så længe appen er åben, og kan startes forfra.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  FlatList,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useKvitteringer } from '../context/KvitteringContext';
import { spoergKvit } from '../services/ai';
import { fejlTekst } from '../services/bruger';
import ProduktKort from '../components/ProduktKort';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Forslag på den tomme skærm, så man kan se, hvad man kan spørge om.
const FORSLAG = [
  'Hvad udløber inden for et halvt år?',
  'Hvornår udløber garantien på min dyreste ting?',
  'Hvad har jeg købt i Proshop?',
  'Hvordan reklamerer jeg over en fejl?',
];

const MAKS_TEGN = 500;

export default function SpoergScreen({ navigation, route }) {
  const { produkter } = useKvitteringer();
  // { id, rolle: 'bruger' | 'kvit', tekst, kilder?, fejl? }
  const [beskeder, setBeskeder] = useState([]);
  const [tekst, setTekst] = useState('');
  const [venter, setVenter] = useState(false);
  const liste = useRef(null);

  // "Ny samtale" i headeren, når der er noget at rydde.
  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () =>
        beskeder.length > 0 && !venter ? (
          <Pressable onPress={() => setBeskeder([])} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.headerKnap, styles.headerKnapHoejre]}>Ny samtale</Text>
          </Pressable>
        ) : null,
    });
  }, [navigation, beskeder.length, venter]);

  async function send(spoergsmaal) {
    const ren = spoergsmaal.trim();
    if (!ren || venter) return;

    // Kun rigtige svar sendes med som historik - ikke fejlbeskeder.
    const historik = beskeder.filter((b) => !b.fejl).map(({ rolle, tekst: t }) => ({ rolle, tekst: t }));
    setBeskeder((nu) => [...nu, { id: `${Date.now()}-b`, rolle: 'bruger', tekst: ren }]);
    setTekst('');
    setVenter(true);

    try {
      const { svar, kilder } = await spoergKvit(ren, historik);
      setBeskeder((nu) => [...nu, { id: `${Date.now()}-k`, rolle: 'kvit', tekst: svar, kilder }]);
    } catch (fejl) {
      setBeskeder((nu) => [
        ...nu,
        { id: `${Date.now()}-f`, rolle: 'kvit', tekst: fejlTekst(fejl), fejl: true },
      ]);
    } finally {
      setVenter(false);
    }
  }

  // Et spørgsmål stillet fra forsiden kommer med som parameter og sendes med
  // det samme. Parameteren ryddes bagefter, så samme spørgsmål kan stilles
  // igen - og så det ikke sendes en gang til, når man kommer tilbage til fanen.
  // Er Kvit i gang med et svar, lægges spørgsmålet i feltet i stedet.
  const fraForsiden = route.params?.spoergsmaal;
  useEffect(() => {
    if (!fraForsiden) return;
    navigation.setParams({ spoergsmaal: undefined });
    if (venter) setTekst(fraForsiden);
    else send(fraForsiden);
    // send og venter læses kun, når et nyt spørgsmål kommer ind.
  }, [fraForsiden]);

  // Kilderne som produkter fra listen i appen, så kortet viser den nyeste
  // udgave og kan åbnes. Er et produkt slettet siden, vises det ikke.
  // Hvert produkt vises kun én gang, selvom svaret nævner det flere gange.
  function kildeProdukter(kilder = []) {
    const set = new Set();
    return kilder
      .map((k) => produkter.find((p) => p.kvittering.id === k.kvitteringId && p.id === k.produktId))
      .filter((p) => p && !set.has(p.noegle) && set.add(p.noegle));
  }

  function aabn(produkt) {
    navigation.navigate('Produkt', { kvitteringId: produkt.kvittering.id, produktId: produkt.id });
  }

  function renderBesked({ item }) {
    if (item.rolle === 'bruger') {
      return (
        <View style={[styles.boble, styles.bobleBruger]}>
          <Text style={styles.bobleTekstBruger}>{item.tekst}</Text>
        </View>
      );
    }
    return (
      <View style={styles.kvitSvar}>
        <View style={[styles.boble, styles.bobleKvit, item.fejl && styles.advarselBoks]}>
          <Text style={item.fejl ? styles.advarselTekst : styles.bobleTekstKvit}>{item.tekst}</Text>
        </View>
        {kildeProdukter(item.kilder).map((p) => (
          <ProduktKort key={p.noegle} produkt={p} onPress={() => aabn(p)} />
        ))}
      </View>
    );
  }

  const tom = beskeder.length === 0;

  return (
    <KeyboardAvoidingView
      style={styles.sikkerFlade}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <FlatList
        ref={liste}
        style={styles.container}
        contentContainerStyle={styles.scrollIndhold}
        data={beskeder}
        keyExtractor={(b) => b.id}
        renderItem={renderBesked}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onContentSizeChange={() => liste.current?.scrollToEnd({ animated: true })}
        ListHeaderComponent={
          tom ? (
            <View>
              <Text style={styles.kicker}>Spørg Kvit</Text>
              <Text style={styles.display}>Hvad vil du vide om dine køb?</Text>
              <Text style={styles.hjaelpetekst}>
                Kvit svarer ud fra dine egne og husstandens kvitteringer og viser de produkter, svaret
                bygger på. Tjek altid svaret på produktet - Kvit kan tage fejl.
              </Text>
              {FORSLAG.map((f) => (
                <Pressable
                  key={f}
                  style={({ pressed }) => [styles.forslag, pressed && styles.kortPressed]}
                  onPress={() => send(f)}
                  accessibilityRole="button"
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={18} color={colors.mintDark} />
                  <Text style={[styles.body, styles.linjeTekst]}>{f}</Text>
                </Pressable>
              ))}
            </View>
          ) : null
        }
        ListFooterComponent={
          venter ? (
            <View style={[styles.boble, styles.bobleKvit, styles.aiRaekke]}>
              <ActivityIndicator color={colors.mintDark} />
              <Text style={styles.bobleTekstKvit}>Kvit kigger i dine kvitteringer …</Text>
            </View>
          ) : null
        }
      />

      <View style={styles.spoergRaekke}>
        <TextInput
          style={[styles.soegeFelt, styles.spoergFelt]}
          value={tekst}
          onChangeText={setTekst}
          placeholder="Spørg om en garanti eller frist"
          placeholderTextColor={colors.muted2}
          maxLength={MAKS_TEGN}
          multiline
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={() => send(tekst)}
        />
        <Pressable
          style={({ pressed }) => [
            styles.sendKnap,
            pressed && styles.knapPrimaerPressed,
            (!tekst.trim() || venter) && styles.knapDeaktiveret,
          ]}
          onPress={() => send(tekst)}
          disabled={!tekst.trim() || venter}
          accessibilityRole="button"
          accessibilityLabel="Send spørgsmål"
        >
          <Ionicons name="arrow-up" size={22} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}
