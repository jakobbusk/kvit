// screens/TilfoejScreen.js
// Skærm: tilføj en kvittering - eller ret en eksisterende.
//
// Samme skærm bruges til begge dele: under fanen "Tilføj" er den tom, og
// åbnes den fra en kvittering med { id }, er felterne udfyldt på forhånd.
//
// I fase 2 udfylder brugeren felterne selv. Billedet kommer alligevel først,
// fordi det var den rækkefølge, der virkede i Bilagsmatch: i fase 5 læser
// AI'en billedet og udfylder felterne, og så skal flowet ikke vendes om igen.

import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';

import { useKvitteringer } from '../context/KvitteringContext';
import { KATEGORIER } from '../services/kvitteringer';
import {
  REKLAMATIONSRET_MAANEDER,
  beregnUdloeb,
  datoTilTekst,
  formaterDato,
  tekstTilDato,
} from '../services/frister';
import { fejlTekst } from '../services/bruger';
import { bedOmTilladelse } from '../services/paamindelser';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Producentgaranti ud over de 2 års reklamationsret. 3 og 5 år er de mest
// almindelige på elektronik og hvidevarer, 10 år ses fx på møbler og cykelstel.
const GARANTI_VALG = [
  { maaneder: 0, tekst: 'Ingen' },
  { maaneder: 36, tekst: '3 år' },
  { maaneder: 60, tekst: '5 år' },
  { maaneder: 120, tekst: '10 år' },
];

export default function TilfoejScreen({ navigation, route }) {
  const { tilfoejKvittering, redigerKvittering, findKvittering, opdaterPaamindelser } =
    useKvitteringer();

  // Findes der et id, rettes en eksisterende kvittering.
  const redigerId = route.params?.id;
  const eksisterende = redigerId ? findKvittering(redigerId) : null;

  const [fil, setFil] = useState(null); // ny fil valgt på telefonen: { uri, mimeType, navn }
  const [titel, setTitel] = useState('');
  const [butik, setButik] = useState('');
  const [beloeb, setBeloeb] = useState('');
  const [dato, setDato] = useState(datoTilTekst(new Date()));
  const [kategori, setKategori] = useState(null);
  const [garantiMaaneder, setGarantiMaaneder] = useState(0);
  const [noter, setNoter] = useState('');
  const [gemmer, setGemmer] = useState(false);

  // Udfyld felterne, når en eksisterende kvittering åbnes.
  useEffect(() => {
    if (!eksisterende) return;
    setTitel(eksisterende.titel ?? '');
    setButik(eksisterende.butik ?? '');
    setBeloeb(eksisterende.beloeb != null ? String(eksisterende.beloeb).replace('.', ',') : '');
    setDato(datoTilTekst(eksisterende.koebsdato));
    setKategori(eksisterende.kategori ?? null);
    setGarantiMaaneder(eksisterende.garantiMaaneder ?? 0);
    setNoter(eksisterende.noter ?? '');
    // Kun når en ny kvittering åbnes - ikke hver gang listen opdateres,
    // ellers ville brugerens rettelser blive overskrevet undervejs.
  }, [redigerId]);

  function nulstil() {
    setFil(null);
    setTitel('');
    setButik('');
    setBeloeb('');
    setDato(datoTilTekst(new Date()));
    setKategori(null);
    setGarantiMaaneder(0);
    setNoter('');
  }

  async function tagBillede() {
    // Kameraet kræver brugerens tilladelse første gang.
    const tilladelse = await ImagePicker.requestCameraPermissionsAsync();
    if (!tilladelse.granted) {
      Alert.alert('Adgang nægtet', 'Appen har brug for adgang til kameraet.');
      return;
    }

    const resultat = await ImagePicker.launchCameraAsync({ quality: 0.6 });
    if (resultat.canceled) return;
    const billede = resultat.assets[0];
    setFil({ uri: billede.uri, mimeType: billede.mimeType || 'image/jpeg' });
  }

  // Kvitteringen er ofte allerede fotograferet, modtaget som skærmbillede
  // eller sendt som PDF på mail - derfor både billeder og filer.
  function vaelgFil() {
    Alert.alert('Vælg kvittering', 'Hvor ligger kvitteringen?', [
      { text: 'Billeder', onPress: vaelgFraBilleder },
      { text: 'Filer (PDF)', onPress: vaelgFraFiler },
      { text: 'Annullér', style: 'cancel' },
    ]);
  }

  // Ingen tilladelse nødvendig: telefonens egen billedvælger bruges, så
  // appen kun får det ene billede, brugeren vælger - ikke hele fotoalbummet.
  async function vaelgFraBilleder() {
    const resultat = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.6,
    });
    if (resultat.canceled) return;
    const billede = resultat.assets[0];
    setFil({ uri: billede.uri, mimeType: billede.mimeType || 'image/jpeg' });
  }

  async function vaelgFraFiler() {
    const resultat = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (resultat.canceled) return;

    const valgt = resultat.assets[0];
    setFil({ uri: valgt.uri, mimeType: valgt.mimeType || 'image/jpeg', navn: valgt.name });
  }

  async function gem() {
    const koebsdato = tekstTilDato(dato);

    if (!titel.trim()) {
      Alert.alert('Manglende titel', 'Skriv hvad du har købt, fx "Vaskemaskine".');
      return;
    }
    if (!koebsdato) {
      Alert.alert('Ugyldig dato', 'Skriv købsdatoen som ÅÅÅÅ-MM-DD, fx 2026-11-15.');
      return;
    }
    if (!kategori) {
      Alert.alert('Vælg kategori', 'Vælg den kategori, der passer bedst.');
      return;
    }

    const tal = beloeb.trim() ? Number(beloeb.replace(/\./g, '').replace(',', '.')) : null;
    if (tal != null && Number.isNaN(tal)) {
      Alert.alert('Ugyldigt beløb', 'Skriv beløbet som et tal, fx 4999 eller 4.999,95.');
      return;
    }

    const felter = {
      titel: titel.trim(),
      butik: butik.trim(),
      beloeb: tal,
      koebsdato,
      kategori,
      reklamationMaaneder: REKLAMATIONSRET_MAANEDER,
      garantiMaaneder,
      noter: noter.trim(),
    };

    setGemmer(true);
    try {
      if (eksisterende) {
        await redigerKvittering(eksisterende, felter, fil);
        navigation.goBack();
      } else {
        const id = await tilfoejKvittering(felter, fil);
        nulstil();
        navigation.navigate('KvitteringDetalje', { id });

        // Lige efter den første gemte kvittering spørger vi om lov til
        // påmindelser. Her giver det mening for brugeren, hvad de skal bruges
        // til - ved første opstart ville spørgsmålet komme ud af det blå.
        // Har brugeren allerede svaret, sker der ingenting.
        bedOmTilladelse()
          .then((svar) => svar === 'tilladt' && opdaterPaamindelser())
          .catch(() => {});
      }
    } catch (fejl) {
      Alert.alert('Kunne ikke gemme kvitteringen', fejlTekst(fejl));
    } finally {
      setGemmer(false);
    }
  }

  // Den fil, der vises: en ny valgt fil, ellers den der allerede er gemt.
  const visFil = fil
    ? { uri: fil.uri, erPdf: fil.mimeType === 'application/pdf', navn: fil.navn }
    : eksisterende?.filUrl
      ? { uri: eksisterende.filUrl, erPdf: eksisterende.filType === 'pdf', navn: 'Gemt PDF' }
      : null;

  // Fristen beregnes løbende, så brugeren kan se effekten af garantien.
  const koebsdato = tekstTilDato(dato);
  const udloeber = koebsdato
    ? beregnUdloeb(koebsdato, REKLAMATIONSRET_MAANEDER, garantiMaaneder)
    : null;

  return (
    <KeyboardAvoidingView
      style={styles.sikkerFlade}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollIndhold}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.kicker}>{eksisterende ? 'Ret kvittering' : 'Ny kvittering'}</Text>
        <Text style={styles.hjaelpetekst}>
          Tag et billede af kvitteringen, eller vælg et billede eller en PDF, du allerede har.
        </Text>

        {visFil ? (
          visFil.erPdf ? (
            <View style={styles.pdfKort}>
              <Ionicons name="document-text-outline" size={28} color={colors.mintDark} />
              <Text style={styles.pdfTekst} numberOfLines={1}>
                {visFil.navn || 'PDF-kvittering'}
              </Text>
            </View>
          ) : (
            <Image source={{ uri: visFil.uri }} style={styles.bilagBillede} resizeMode="cover" />
          )
        ) : (
          <View style={styles.bilagPlaceholder}>
            <Ionicons name="receipt-outline" size={32} color={colors.muted2} />
            <Text style={styles.body}>Ingen kvittering endnu</Text>
          </View>
        )}

        <View style={styles.knapRaekke}>
          <Pressable
            style={({ pressed }) => [styles.knapHalv, styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
            onPress={tagBillede}
          >
            <Text style={styles.knapPrimaerTekst}>{visFil ? 'Tag nyt' : 'Tag billede'}</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.knapHalv, styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
            onPress={vaelgFil}
          >
            <Text style={styles.knapSekundaerTekst}>Vælg fil</Text>
          </Pressable>
        </View>

        <Text style={styles.label}>Hvad har du købt?</Text>
        <TextInput
          style={styles.input}
          value={titel}
          onChangeText={setTitel}
          placeholder="Fx Vaskemaskine eller MacBook Air"
          placeholderTextColor={colors.muted2}
        />

        <Text style={styles.label}>Butik</Text>
        <TextInput
          style={styles.input}
          value={butik}
          onChangeText={setButik}
          placeholder="Fx Elgiganten"
          placeholderTextColor={colors.muted2}
        />

        <Text style={styles.label}>Beløb (kr.)</Text>
        <TextInput
          style={styles.input}
          value={beloeb}
          onChangeText={setBeloeb}
          keyboardType="decimal-pad"
          placeholder="Fx 4999"
          placeholderTextColor={colors.muted2}
        />

        <Text style={styles.label}>Købsdato</Text>
        <TextInput
          style={styles.input}
          value={dato}
          onChangeText={setDato}
          placeholder="ÅÅÅÅ-MM-DD"
          placeholderTextColor={colors.muted2}
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.label}>Kategori</Text>
        <View style={styles.chipRaekke}>
          {KATEGORIER.map((navn) => (
            <Pressable
              key={navn}
              style={[styles.chip, kategori === navn && styles.segmentValgt]}
              onPress={() => setKategori(navn)}
              accessibilityRole="button"
            >
              <Text style={[styles.segmentTekst, kategori === navn && styles.segmentTekstValgt]}>
                {navn}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Producentgaranti</Text>
        <View style={styles.chipRaekke}>
          {GARANTI_VALG.map((valg) => (
            <Pressable
              key={valg.maaneder}
              style={[styles.chip, garantiMaaneder === valg.maaneder && styles.segmentValgt]}
              onPress={() => setGarantiMaaneder(valg.maaneder)}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.segmentTekst,
                  garantiMaaneder === valg.maaneder && styles.segmentTekstValgt,
                ]}
              >
                {valg.tekst}
              </Text>
            </Pressable>
          ))}
        </View>

        {udloeber && (
          <View style={styles.fristBoks}>
            <Text style={styles.fristBoksTekst}>
              {garantiMaaneder > REKLAMATIONSRET_MAANEDER
                ? `Dækket af producentgaranti til ${formaterDato(udloeber)}.`
                : `Dækket af 2 års reklamationsret til ${formaterDato(udloeber)}.`}
            </Text>
          </View>
        )}

        <Text style={styles.label}>Noter</Text>
        <TextInput
          style={styles.input}
          value={noter}
          onChangeText={setNoter}
          placeholder="Fx serienummer eller hvor varen står"
          placeholderTextColor={colors.muted2}
          multiline
        />

        <View style={styles.afstandStor} />

        <Pressable
          style={({ pressed }) => [
            styles.knapPrimaer,
            pressed && styles.knapPrimaerPressed,
            gemmer && styles.knapDeaktiveret,
          ]}
          onPress={gem}
          disabled={gemmer}
        >
          {gemmer ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.knapPrimaerTekst}>
              {eksisterende ? 'Gem ændringer' : 'Gem kvittering'}
            </Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
