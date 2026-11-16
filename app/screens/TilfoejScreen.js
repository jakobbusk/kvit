// screens/TilfoejScreen.js
// Skærm: tilføj en kvittering - eller ret en eksisterende.
//
// Samme skærm bruges til begge dele: under fanen "Tilføj" er den tom, og
// åbnes den fra en kvittering med { id }, er felterne udfyldt på forhånd.
//
// Billedet kommer først, fordi det var den rækkefølge, der virkede i
// Bilagsmatch. Ved en ny kvittering uploades filen med det samme, og Kvits AI
// (Claude via Cloud Functions) udfylder felterne. Formularen fungerer derefter
// som bekræftelse: brugeren ser forslaget, retter og gemmer selv.
// AI'en gemmer aldrig noget af sig selv.

import { useEffect, useRef, useState } from 'react';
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
import { laesKvittering } from '../services/ai';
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
  const {
    tilfoejKvittering,
    redigerKvittering,
    findKvittering,
    opdaterPaamindelser,
    forberedFil,
    fjernUbrugtFil,
  } = useKvitteringer();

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

  // AI-aflæsning af en ny kvittering:
  // null | 'laeser' | 'udfyldt' | 'ikkeKvittering' | 'fejl'
  const [aiStatus, setAiStatus] = useState(null);
  const [aiForslag, setAiForslag] = useState(null);
  // Filen, når den er uploadet: { filUrl, filSti, filType }.
  const [uploadet, setUploadet] = useState(null);
  // Tæller op for hver ny fil, så svaret på en gammel fil ignoreres, hvis
  // brugeren har nået at vælge en anden imens.
  const laesningNr = useRef(0);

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
    laesningNr.current += 1;
    setAiStatus(null);
    setAiForslag(null);
    setUploadet(null);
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
    nyFilValgt({ uri: billede.uri, mimeType: billede.mimeType || 'image/jpeg' });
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
    nyFilValgt({ uri: billede.uri, mimeType: billede.mimeType || 'image/jpeg' });
  }

  async function vaelgFraFiler() {
    const resultat = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (resultat.canceled) return;

    const valgt = resultat.assets[0];
    nyFilValgt({ uri: valgt.uri, mimeType: valgt.mimeType || 'image/jpeg', navn: valgt.name });
  }

  // Ved en ny kvittering uploades filen med det samme og læses af AI'en.
  // Ved rettelser uploades en ny fil først, når der trykkes gem - som før.
  async function nyFilValgt(nyFil) {
    setFil(nyFil);
    if (eksisterende) return;

    const nr = ++laesningNr.current;
    // Den forrige fil blev aldrig brugt, så den skal ikke ligge i Storage.
    if (uploadet) fjernUbrugtFil(uploadet.filSti);
    setUploadet(null);
    setAiForslag(null);
    setAiStatus('laeser');

    try {
      const gemt = await forberedFil(nyFil);
      if (nr !== laesningNr.current) {
        fjernUbrugtFil(gemt.filSti);
        return;
      }
      setUploadet(gemt);

      const forslag = await laesKvittering(gemt.filSti);
      if (nr !== laesningNr.current) return;

      if (!forslag.erKvittering) {
        setAiStatus('ikkeKvittering');
        return;
      }
      udfyldFraForslag(forslag);
      setAiForslag(forslag);
      setAiStatus('udfyldt');
    } catch (fejl) {
      if (nr !== laesningNr.current) return;
      console.warn('AI-aflæsning fejlede', fejl?.code, fejl?.message);
      setAiStatus('fejl');
    }
  }

  // Lægger AI'ens forslag ind i felterne. Et felt, brugeren selv har
  // skrevet i, overskrives ikke - kun tomme felter, standardværdier og
  // værdier fra et tidligere forslag.
  function udfyldFraForslag(forslag) {
    const forrige = aiForslag ?? {};
    const idag = datoTilTekst(new Date());
    const uroert = (nu, standard, forrigeVaerdi) =>
      nu === standard || (forrigeVaerdi != null && nu === forrigeVaerdi);

    if (forslag.titel) {
      setTitel((nu) => (uroert(nu, '', forrige.titel) ? forslag.titel : nu));
    }
    if (forslag.butik) {
      setButik((nu) => (uroert(nu, '', forrige.butik) ? forslag.butik : nu));
    }
    if (forslag.beloeb != null) {
      const tekst = String(forslag.beloeb).replace('.', ',');
      const forrigeTekst = forrige.beloeb != null ? String(forrige.beloeb).replace('.', ',') : null;
      setBeloeb((nu) => (uroert(nu, '', forrigeTekst) ? tekst : nu));
    }
    // Datoen bruges kun, hvis den er gyldig og ikke ligger i fremtiden.
    const dato = forslag.koebsdato ? tekstTilDato(forslag.koebsdato) : null;
    if (dato && dato <= new Date()) {
      setDato((nu) => (uroert(nu, idag, forrige.koebsdato) ? forslag.koebsdato : nu));
    }
    if (KATEGORIER.includes(forslag.kategori)) {
      setKategori((nu) => (uroert(nu, null, forrige.kategori) ? forslag.kategori : nu));
    }
    if (GARANTI_VALG.some((valg) => valg.maaneder === forslag.garantiMaaneder)) {
      setGarantiMaaneder((nu) =>
        uroert(nu, 0, forrige.garantiMaaneder) ? forslag.garantiMaaneder : nu
      );
    }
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
      aiForeslaaet: aiStatus === 'udfyldt',
    };

    setGemmer(true);
    try {
      if (eksisterende) {
        await redigerKvittering(eksisterende, felter, fil);
        navigation.goBack();
      } else {
        // Er filen allerede uploadet til AI'en, genbruges den.
        const id = await tilfoejKvittering(felter, uploadet ?? fil);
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

        {aiStatus === 'laeser' && (
          <View style={[styles.fristBoks, styles.aiRaekke]}>
            <ActivityIndicator color={colors.mintDark} />
            <Text style={styles.fristBoksTekst}>Kvit læser kvitteringen …</Text>
          </View>
        )}
        {aiStatus === 'udfyldt' && (
          <View style={styles.fristBoks}>
            <Text style={styles.fristBoksTekst}>
              Kvit har udfyldt felterne. Tjek dem, før du gemmer.
            </Text>
            {aiForslag?.garantiBegrundelse ? (
              <Text style={[styles.kortMeta, styles.aiBegrundelse]}>
                Garanti: {aiForslag.garantiBegrundelse}
              </Text>
            ) : null}
          </View>
        )}
        {(aiStatus === 'fejl' || aiStatus === 'ikkeKvittering') && (
          <View style={[styles.fristBoks, styles.advarselBoks]}>
            <Text style={styles.advarselTekst}>
              {aiStatus === 'fejl'
                ? 'Kvit kunne ikke læse kvitteringen. Udfyld felterne selv.'
                : 'Det ligner ikke en kvittering. Udfyld felterne selv, eller vælg en anden fil.'}
            </Text>
          </View>
        )}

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
            (gemmer || aiStatus === 'laeser') && styles.knapDeaktiveret,
          ]}
          onPress={gem}
          // Mens AI'en læser, er filen måske ikke uploadet endnu.
          disabled={gemmer || aiStatus === 'laeser'}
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
