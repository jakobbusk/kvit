// screens/TilfoejScreen.js
// Skærm: tilføj en kvittering - eller ret en eksisterende.
//
// Samme skærm bruges til begge dele: under fanen "Tilføj" er den tom, og
// åbnes den fra en kvittering med { id }, er felterne udfyldt på forhånd.
//
// En kvittering er ét køb med et eller flere produkter. Købet (butik, dato,
// reklamationsret) står øverst, og under det et kort pr. produkt, fordi
// garantien kan være forskellig på varerne.
//
// Billedet kommer først, fordi det var den rækkefølge, der virkede i
// Bilagsmatch. Ved en ny kvittering uploades filen med det samme, og Kvits AI
// (Claude via Cloud Functions) læser den. Brugeren vælger i en popup, hvilke
// linjer der er produkter, og formularen fungerer derefter som bekræftelse:
// brugeren retter og gemmer selv. AI'en gemmer aldrig noget af sig selv.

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
  Switch,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Ionicons } from '@expo/vector-icons';

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import { KATEGORIER, nytProduktId } from '../services/kvitteringer';
import {
  REKLAMATIONSRET_MAANEDER,
  datoTilTekst,
  tekstTilDato,
} from '../services/frister';
import { fejlTekst } from '../services/bruger';
import { bedOmTilladelse } from '../services/paamindelser';
import { laesKvittering } from '../services/ai';
import ProduktFelter from '../components/ProduktFelter';
import MaanedValg from '../components/MaanedValg';
import MaanederModal from '../components/MaanederModal';
import VaelgLinjerModal from '../components/VaelgLinjerModal';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Forbrugere har 2 års reklamationsret. Nogle kvitteringer nævner en kortere
// (fx "1 års reklamationsret" på en faktura), og resten klares med "Speciel …".
const REKLAMATION_VALG = [
  { maaneder: REKLAMATIONSRET_MAANEDER, tekst: '2 år' },
  { maaneder: 12, tekst: '1 år' },
];

// Beløb vises med komma i felterne, som man skriver dem i Danmark.
function beloebTilTekst(beloeb) {
  return beloeb != null ? String(Math.round(beloeb * 100) / 100).replace('.', ',') : '';
}

// "4.999,95" eller "4999" -> 4999.95. Tomt felt -> null, ugyldigt -> NaN.
function tekstTilBeloeb(tekst) {
  if (!tekst.trim()) return null;
  return Number(tekst.replace(/\./g, '').replace(',', '.'));
}

// Et produkt, som formularen holder det: tekstfelter som tekst.
// fraAi markerer produkter fra AI'en, så de kan erstattes, hvis brugeren
// vælger linjer igen - uden at røre dem, brugeren selv har tilføjet.
function nytProdukt(felter = {}) {
  return {
    id: nytProduktId(),
    titel: '',
    antal: '1',
    beloeb: '',
    kategori: null,
    garantiMaaneder: 0,
    garantiBegrundelse: '',
    fraAi: false,
    ...felter,
  };
}

export default function TilfoejScreen({ navigation, route }) {
  const {
    tilfoejKvittering,
    redigerKvittering,
    findKvittering,
    opdaterPaamindelser,
    forberedFil,
    fjernUbrugtFil,
  } = useKvitteringer();
  const { bruger, faellesHusstand } = useBruger();

  // Findes der et id, rettes en eksisterende kvittering.
  const redigerId = route.params?.id;
  const eksisterende = redigerId ? findKvittering(redigerId) : null;

  const [fil, setFil] = useState(null); // ny fil valgt på telefonen: { uri, mimeType, navn }

  // Købet
  const [butik, setButik] = useState('');
  const [dato, setDato] = useState(datoTilTekst(new Date()));
  const [total, setTotal] = useState('');
  const [reklamationMaaneder, setReklamationMaaneder] = useState(REKLAMATIONSRET_MAANEDER);
  const [noter, setNoter] = useState('');
  // Del med den fælles husstand. Er man med i en, er det standard - det er
  // jo derfor, man har en. Kun vist, når man er med i en husstand.
  const [delt, setDelt] = useState(Boolean(faellesHusstand));

  // Produkterne på kvitteringen
  const [produkter, setProdukter] = useState([nytProdukt()]);

  const [gemmer, setGemmer] = useState(false);

  // AI-aflæsning af en ny kvittering:
  // null | 'laeser' | 'udfyldt' | 'ikkeKvittering' | 'fejl'
  const [aiStatus, setAiStatus] = useState(null);
  const [aiForslag, setAiForslag] = useState(null);
  // Popuppen med kvitteringens linjer
  const [visLinjer, setVisLinjer] = useState(false);
  // Popuppen til "Speciel …": { type: 'reklamation' } eller { type: 'garanti', id }
  const [speciel, setSpeciel] = useState(null);
  // Filen, når den er uploadet: { filUrl, filSti, filType }.
  const [uploadet, setUploadet] = useState(null);
  // Tæller op for hver ny fil, så svaret på en gammel fil ignoreres, hvis
  // brugeren har nået at vælge en anden imens.
  const laesningNr = useRef(0);

  // Tilføj-fanen lever hele tiden, så standardvalget følger med, når man
  // melder sig ind i eller ud af en husstand.
  const faellesId = faellesHusstand?.id;
  useEffect(() => {
    if (!redigerId) setDelt(Boolean(faellesId));
  }, [faellesId, redigerId]);

  // Udfyld felterne, når en eksisterende kvittering åbnes.
  useEffect(() => {
    if (!eksisterende) return;
    setButik(eksisterende.butik ?? '');
    setDato(datoTilTekst(eksisterende.koebsdato));
    setTotal(beloebTilTekst(eksisterende.total));
    setReklamationMaaneder(eksisterende.reklamationMaaneder ?? REKLAMATIONSRET_MAANEDER);
    setNoter(eksisterende.noter ?? '');
    setDelt(Boolean(eksisterende.delt));
    setProdukter(
      (eksisterende.produkter ?? []).map((p) =>
        nytProdukt({
          id: p.id,
          titel: p.titel ?? '',
          antal: String(p.antal ?? 1),
          beloeb: beloebTilTekst(p.beloeb),
          kategori: p.kategori ?? null,
          garantiMaaneder: p.garantiMaaneder ?? 0,
        })
      )
    );
    // Kun når en ny kvittering åbnes - ikke hver gang listen opdateres,
    // ellers ville brugerens rettelser blive overskrevet undervejs.
  }, [redigerId]);

  function nulstil() {
    laesningNr.current += 1;
    setAiStatus(null);
    setAiForslag(null);
    setVisLinjer(false);
    setUploadet(null);
    setFil(null);
    setButik('');
    setDato(datoTilTekst(new Date()));
    setTotal('');
    setReklamationMaaneder(REKLAMATIONSRET_MAANEDER);
    setNoter('');
    setDelt(Boolean(faellesHusstand));
    setProdukter([nytProdukt()]);
  }

  // ---------- Produkter ----------

  function aendrProdukt(id, felt, vaerdi) {
    setProdukter((nu) => nu.map((p) => (p.id === id ? { ...p, [felt]: vaerdi } : p)));
  }

  function fjernProdukt(id) {
    setProdukter((nu) => nu.filter((p) => p.id !== id));
  }

  function tilfoejProdukt() {
    setProdukter((nu) => [...nu, nytProdukt()]);
  }

  // Linjerne, brugeren slog til i popuppen, bliver til produkter. Tomme
  // produkter og tidligere AI-produkter erstattes, mens produkter, brugeren
  // selv har skrevet, bliver stående.
  function tilfoejLinjer(linjer) {
    const nye = linjer.map((linje) =>
      nytProdukt({
        titel: linje.titel,
        antal: String(linje.antal || 1),
        beloeb: beloebTilTekst(linje.beloeb),
        kategori: KATEGORIER.includes(linje.kategori) ? linje.kategori : 'Andet',
        garantiMaaneder: linje.garantiMaaneder || 0,
        garantiBegrundelse: linje.garantiBegrundelse,
        fraAi: true,
      })
    );
    setProdukter((nu) => [...nu.filter((p) => !p.fraAi && p.titel.trim()), ...nye]);
    setVisLinjer(false);
  }

  // ---------- Speciel reklamationsret eller garanti ----------

  function gemSpeciel(maaneder) {
    if (speciel?.type === 'reklamation') setReklamationMaaneder(maaneder);
    if (speciel?.type === 'garanti') aendrProdukt(speciel.id, 'garantiMaaneder', maaneder);
    setSpeciel(null);
  }

  // ---------- Fil og AI ----------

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
      udfyldKoeb(forslag);
      setAiForslag(forslag);
      setAiStatus('udfyldt');
      if (forslag.linjer?.length > 0) setVisLinjer(true);
    } catch (fejl) {
      if (nr !== laesningNr.current) return;
      console.warn('AI-aflæsning fejlede', fejl?.code, fejl?.message);
      setAiStatus('fejl');
    }
  }

  // Lægger AI'ens forslag til købet ind i felterne. Et felt, brugeren selv
  // har skrevet i, overskrives ikke - kun tomme felter, standardværdier og
  // værdier fra et tidligere forslag.
  function udfyldKoeb(forslag) {
    const forrige = aiForslag ?? {};
    const idag = datoTilTekst(new Date());
    const uroert = (nu, standard, forrigeVaerdi) =>
      nu === standard || (forrigeVaerdi != null && nu === forrigeVaerdi);

    if (forslag.butik) {
      setButik((nu) => (uroert(nu, '', forrige.butik) ? forslag.butik : nu));
    }
    if (forslag.total != null) {
      const forrigeTekst = forrige.total != null ? beloebTilTekst(forrige.total) : null;
      setTotal((nu) => (uroert(nu, '', forrigeTekst) ? beloebTilTekst(forslag.total) : nu));
    }
    // Datoen bruges kun, hvis den er gyldig og ikke ligger i fremtiden.
    const koebsdato = forslag.koebsdato ? tekstTilDato(forslag.koebsdato) : null;
    if (koebsdato && koebsdato <= new Date()) {
      setDato((nu) => (uroert(nu, idag, forrige.koebsdato) ? forslag.koebsdato : nu));
    }
    if (forslag.reklamationMaaneder > 0) {
      setReklamationMaaneder((nu) =>
        uroert(nu, REKLAMATIONSRET_MAANEDER, forrige.reklamationMaaneder)
          ? forslag.reklamationMaaneder
          : nu
      );
    }
  }

  // ---------- Gem ----------

  async function gem() {
    const koebsdato = tekstTilDato(dato);
    if (!koebsdato) {
      Alert.alert('Ugyldig dato', 'Skriv købsdatoen som ÅÅÅÅ-MM-DD, fx 2026-11-15.');
      return;
    }

    const totalTal = tekstTilBeloeb(total);
    if (Number.isNaN(totalTal)) {
      Alert.alert('Ugyldigt beløb', 'Skriv beløbet i alt som et tal, fx 4999 eller 4.999,95.');
      return;
    }

    if (produkter.length === 0) {
      Alert.alert('Ingen produkter', 'Tilføj mindst ét produkt fra kvitteringen.');
      return;
    }

    const gemteProdukter = [];
    for (const [index, p] of produkter.entries()) {
      const navn = p.titel.trim() || `produkt ${index + 1}`;
      if (!p.titel.trim()) {
        Alert.alert('Manglende navn', `Skriv hvad ${navn} er, fx "Vaskemaskine".`);
        return;
      }
      if (!p.kategori) {
        Alert.alert('Vælg kategori', `Vælg en kategori til ${navn}.`);
        return;
      }
      const antal = p.antal.trim() ? Number(p.antal) : 1;
      if (!Number.isInteger(antal) || antal < 1) {
        Alert.alert('Ugyldigt antal', `Skriv antallet af ${navn} som et helt tal.`);
        return;
      }
      const beloeb = tekstTilBeloeb(p.beloeb);
      if (Number.isNaN(beloeb)) {
        Alert.alert('Ugyldig pris', `Skriv prisen på ${navn} som et tal, fx 4999 eller 4.999,95.`);
        return;
      }
      gemteProdukter.push({
        id: p.id,
        titel: p.titel.trim(),
        antal,
        beloeb,
        kategori: p.kategori,
        garantiMaaneder: p.garantiMaaneder,
      });
    }

    // Er beløbet i alt ikke udfyldt, bruges summen af produkterne.
    const sum = gemteProdukter.reduce((s, p) => s + (p.beloeb ?? 0) * p.antal, 0);

    const felter = {
      butik: butik.trim(),
      koebsdato,
      total: totalTal ?? (sum > 0 ? Math.round(sum * 100) / 100 : null),
      reklamationMaaneder,
      noter: noter.trim(),
      aiForeslaaet: aiStatus === 'udfyldt',
      produkter: gemteProdukter,
    };

    setGemmer(true);
    try {
      if (eksisterende) {
        await redigerKvittering(eksisterende, felter, fil, delt);
        navigation.goBack();
      } else {
        // Er filen allerede uploadet til AI'en, genbruges den.
        const id = await tilfoejKvittering(felter, uploadet ?? fil, delt);
        nulstil();
        navigation.navigate('Produkt', { kvitteringId: id, produktId: gemteProdukter[0].id });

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

  const koebsdato = tekstTilDato(dato);
  const specielProdukt =
    speciel?.type === 'garanti' ? produkter.find((p) => p.id === speciel.id) : null;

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
            <Image source={{ uri: visFil.uri }} style={styles.bilagBillede} resizeMode="contain" />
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
            {aiForslag?.linjer?.length > 0 && (
              <Pressable onPress={() => setVisLinjer(true)} accessibilityRole="button">
                <Text style={[styles.sektionLink, styles.aiBegrundelse]}>
                  Vælg produkter fra kvitteringen igen
                </Text>
              </Pressable>
            )}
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

        {/* ---------- Købet ---------- */}
        <View style={styles.sektionRaekke}>
          <Text style={styles.overskrift}>Købet</Text>
        </View>

        <Text style={styles.label}>Butik</Text>
        <TextInput
          style={styles.input}
          value={butik}
          onChangeText={setButik}
          placeholder="Fx Elgiganten"
          placeholderTextColor={colors.muted2}
        />

        <View style={styles.feltRaekke}>
          <View style={styles.feltBred}>
            <Text style={styles.label}>Købsdato</Text>
            <TextInput
              style={styles.input}
              value={dato}
              onChangeText={setDato}
              placeholder="ÅÅÅÅ-MM-DD"
              placeholderTextColor={colors.muted2}
              keyboardType="numbers-and-punctuation"
            />
          </View>
          <View style={styles.feltBred}>
            <Text style={styles.label}>I alt (kr.)</Text>
            <TextInput
              style={styles.input}
              value={total}
              onChangeText={setTotal}
              keyboardType="decimal-pad"
              placeholder="Fx 4999"
              placeholderTextColor={colors.muted2}
            />
          </View>
        </View>

        <Text style={styles.label}>Reklamationsret</Text>
        <MaanedValg
          valg={REKLAMATION_VALG}
          vaerdi={reklamationMaaneder}
          onVaelg={setReklamationMaaneder}
          onSpeciel={() => setSpeciel({ type: 'reklamation' })}
        />
        {aiForslag?.reklamationBegrundelse ? (
          <Text style={styles.kortMeta}>Kvit: {aiForslag.reklamationBegrundelse}</Text>
        ) : null}

        {/* ---------- Produkter ---------- */}
        <View style={styles.sektionRaekke}>
          <Text style={styles.overskrift}>Produkter</Text>
          <Text style={styles.sektionAntal}>{produkter.length}</Text>
        </View>

        {produkter.map((produkt, index) => (
          <ProduktFelter
            key={produkt.id}
            produkt={produkt}
            nummer={index + 1}
            koebsdato={koebsdato}
            reklamationMaaneder={reklamationMaaneder}
            onAendr={(felt, vaerdi) => aendrProdukt(produkt.id, felt, vaerdi)}
            onSpecielGaranti={() => setSpeciel({ type: 'garanti', id: produkt.id })}
            onFjern={produkter.length > 1 ? () => fjernProdukt(produkt.id) : null}
          />
        ))}

        <Pressable
          style={({ pressed }) => [styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
          onPress={tilfoejProdukt}
        >
          <Text style={[styles.knapSekundaerTekst, styles.knapTekstPolstret]}>Tilføj produkt</Text>
        </Pressable>

        {/* Kun den, der har tilføjet en delt kvittering, kan tage den ud af
            husstanden igen - de andre medlemmer har den jo også. */}
        {faellesHusstand && (!eksisterende || eksisterende.tilfoejetAf === bruger.uid) && (
          <View style={styles.skifteRaekke}>
            <View style={styles.linjeTekst}>
              <Text style={styles.body}>Del med {faellesHusstand.navn}</Text>
              <Text style={styles.kortMeta}>
                {delt
                  ? 'Alle i husstanden kan se kvitteringen og får påmindelser om den.'
                  : 'Kun du kan se kvitteringen.'}
              </Text>
            </View>
            <Switch
              value={delt}
              onValueChange={setDelt}
              trackColor={{ true: colors.mint, false: colors.line }}
            />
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

      <VaelgLinjerModal
        synlig={visLinjer}
        linjer={aiForslag?.linjer ?? []}
        onTilfoej={tilfoejLinjer}
        onLuk={() => setVisLinjer(false)}
      />

      <MaanederModal
        synlig={speciel !== null}
        titel={speciel?.type === 'reklamation' ? 'Speciel reklamationsret' : 'Speciel garanti'}
        forklaring={
          speciel?.type === 'reklamation'
            ? 'Hvor mange måneder efter købet kan der reklameres?'
            : `Hvor mange måneders producentgaranti har ${specielProdukt?.titel || 'produktet'}?`
        }
        vaerdi={speciel?.type === 'reklamation' ? reklamationMaaneder : specielProdukt?.garantiMaaneder}
        onGem={gemSpeciel}
        onLuk={() => setSpeciel(null)}
      />
    </KeyboardAvoidingView>
  );
}
