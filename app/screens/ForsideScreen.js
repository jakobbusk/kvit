// screens/ForsideScreen.js
// Skærm: forsiden som et lille dashboard.
//
// Øverst kan man spørge Kvit direkte, fordi det er det hurtigste svar på
// "er jeg stadig dækket?". Så kommer tre tal - udløber snart, aktive og
// udløbet - som hver åbner Produkter med kun den gruppe. Tidslinjen viser de
// næste frister, og til sidst ser man, hvad der senest er kommet til i
// husstanden, så man kan se, at de andre også bruger appen.
//
// Fristerne står højt, fordi det er dem, appen findes for: man åbner ikke
// appen for at se en kvittering, men fordi noget er gået i stykker, eller
// fordi man har fået besked om, at en garanti snart udløber.

import { useMemo, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import {
  formaterBeloeb,
  fristGrupper,
  fristStatus,
  hvornaar,
  produktNavne,
  tidTil,
  tidslinjeDato,
} from '../services/frister';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Hvor mange linjer tidslinjen og husstandens aktivitet viser.
const ANTAL_FRISTER = 3;
const ANTAL_NYE = 3;

// Forslag under spørgefeltet, så man kan se, hvad Kvit kan svare på.
const FORSLAG = ['Hvad udløber snart?', 'Hvordan reklamerer jeg?', 'Hvad har jeg købt i år?'];

// De tre tal. Rækkefølgen er den, brugeren skal handle i.
const STATUS = [
  { noegle: 'snart', tekst: 'Udløber snart', flade: 'statusSnart', farve: 'statusTekstSnart' },
  { noegle: 'aktiv', tekst: 'Aktive', flade: 'statusAktiv', farve: 'statusTekstAktiv' },
  { noegle: 'udloebet', tekst: 'Udløbet', flade: 'statusUdloebet', farve: 'statusTekstUdloebet' },
];

// "JB" af "Jakob Busk". Bruges som lille avatar i husstandens aktivitet.
function initialer(navn) {
  return (navn ?? '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((ord) => ord[0].toUpperCase())
    .join('');
}

// "Headset og Strømforsyning" - to navne kan stå fuldt ud, flere forkortes.
function gruppeNavn(produkter) {
  if (produkter.length === 2) return `${produkter[0].titel} og ${produkter[1].titel}`;
  return produktNavne(produkter);
}

export default function ForsideScreen({ navigation }) {
  const { bruger, profil, faellesHusstand } = useBruger();
  const { kvitteringer, produkter, kommendeFrister, indlaest } = useKvitteringer();
  const [spoergsmaal, setSpoergsmaal] = useState('');

  const fornavn = profil?.navn?.split(' ')[0];

  // Antal produkter i hver gruppe til de tre tal.
  const antal = useMemo(() => {
    const t = { snart: 0, aktiv: 0, udloebet: 0 };
    for (const p of produkter) if (p.udloeber) t[fristStatus(p.udloeber)] += 1;
    return t;
  }, [produkter]);

  const grupper = useMemo(() => fristGrupper(kommendeFrister), [kommendeFrister]);
  const visteGrupper = grupper.slice(0, ANTAL_FRISTER);
  const flere = kommendeFrister.length - visteGrupper.reduce((sum, g) => sum + g.produkter.length, 0);

  // Er man med i en fælles husstand, vises det, der er delt med den. Ellers -
  // eller hvis intet er delt endnu - ens egne seneste køb. Kvitteringer uden
  // produkter springes over, fordi der ikke er noget at åbne.
  const { nyeTitel, nye } = useMemo(() => {
    const medProdukter = kvitteringer.filter((k) => k.produkter?.length > 0);
    const nyesteFoerst = (liste) => [...liste].sort((a, b) => b.oprettet - a.oprettet).slice(0, ANTAL_NYE);
    const delte = medProdukter.filter((k) => k.delt);
    if (faellesHusstand && delte.length > 0) {
      return { nyeTitel: 'Nyt i husstanden', nye: nyesteFoerst(delte) };
    }
    return { nyeTitel: 'Senest tilføjet', nye: nyesteFoerst(medProdukter) };
  }, [kvitteringer, faellesHusstand]);

  // Hvem der tilføjede kvitteringen. Navnene ligger på den fælles husstand;
  // har personen forladt husstanden, står der bare "Et medlem".
  function tilfoejetAf(kvittering) {
    if (kvittering.tilfoejetAf === bruger?.uid) return { navn: 'Du', fuldtNavn: profil?.navn, mig: true };
    const navn = faellesHusstand?.medlemsnavne?.[kvittering.tilfoejetAf];
    return { navn: navn?.split(' ')[0] ?? 'Et medlem', fuldtNavn: navn, mig: false };
  }

  function aabn(kvittering, produkt) {
    navigation.navigate('Produkt', { kvitteringId: kvittering.id, produktId: produkt.id });
  }

  // Spørgsmålet sendes videre til Spørg Kvit, som stiller det med det samme.
  function spoerg(tekst) {
    const ren = tekst.trim();
    if (!ren) return;
    setSpoergsmaal('');
    navigation.navigate('Spoerg', { spoergsmaal: ren });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollIndhold}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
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

      {indlaest && produkter.length > 0 && (
        <>
          {/* Spørg Kvit */}
          <View style={styles.forsideSpoerg}>
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={colors.mintDark} />
            <TextInput
              style={styles.forsideSpoergFelt}
              value={spoergsmaal}
              onChangeText={setSpoergsmaal}
              placeholder="Spørg Kvit om dine køb"
              placeholderTextColor={colors.muted}
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={() => spoerg(spoergsmaal)}
              accessibilityLabel="Spørg Kvit"
            />
            <Pressable
              style={({ pressed }) => [
                styles.forsideSendKnap,
                pressed && styles.knapPrimaerPressed,
                !spoergsmaal.trim() && styles.knapDeaktiveret,
              ]}
              onPress={() => spoerg(spoergsmaal)}
              disabled={!spoergsmaal.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send spørgsmål"
            >
              <Ionicons name="arrow-up" size={18} color={colors.white} />
            </Pressable>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.filterRulle}
            contentContainerStyle={styles.filterRaekke}
          >
            {FORSLAG.map((f) => (
              <Pressable
                key={f}
                style={({ pressed }) => [styles.chip, pressed && styles.kortPressed]}
                onPress={() => spoerg(f)}
                accessibilityRole="button"
              >
                <Text style={styles.chipTekst}>{f}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* De tre tal */}
          <View style={styles.statusRaekke}>
            {STATUS.map((s) => (
              <Pressable
                key={s.noegle}
                style={({ pressed }) => [styles.statusFelt, styles[s.flade], pressed && styles.statusFeltPressed]}
                onPress={() => navigation.navigate('Produkter', { status: s.noegle })}
                // Et tal på 0 ville åbne en tom liste, så det kan ikke trykkes på.
                disabled={antal[s.noegle] === 0}
                accessibilityRole="button"
                accessibilityLabel={`${antal[s.noegle]} ${s.tekst.toLowerCase()}`}
              >
                <Text style={styles.statusTal}>{antal[s.noegle]}</Text>
                <Text style={[styles.statusTekst, styles[s.farve]]}>{s.tekst}</Text>
              </Pressable>
            ))}
          </View>

          {/* Tidslinjen med de næste frister */}
          {visteGrupper.length > 0 && (
            <>
              <View style={styles.sektionRaekke}>
                <Text style={styles.overskrift}>De næste frister</Text>
                <Text style={styles.sektionLink} onPress={() => navigation.navigate('Produkter', { status: 'alle' })}>
                  Alle produkter
                </Text>
              </View>
              {visteGrupper.map((g, i) => {
                const { dag, maaned } = tidslinjeDato(g.udloeber);
                const snart = fristStatus(g.udloeber) === 'snart';
                const sidste = i === visteGrupper.length - 1 && flere <= 0;
                const beloeb = g.produkter.reduce((sum, p) => sum + (p.beloeb ?? 0), 0);
                const meta = [
                  tidTil(g.udloeber),
                  g.kvittering.butik,
                  g.produkter.length > 1 && `${g.produkter.length} produkter`,
                ]
                  .filter(Boolean)
                  .join(' · ');
                return (
                  <Pressable
                    key={g.noegle}
                    style={({ pressed }) => [styles.tidslinjeRaekke, pressed && styles.tidslinjePressed]}
                    onPress={() => aabn(g.kvittering, g.produkter[0])}
                    accessibilityRole="button"
                  >
                    <View style={styles.tidslinjeDato}>
                      <Text style={styles.tidslinjeDag}>{dag}</Text>
                      <Text style={styles.tidslinjeMaaned}>{maaned}</Text>
                    </View>
                    <View style={styles.tidslinjeSpor}>
                      <View style={[styles.tidslinjePrik, snart && styles.tidslinjePrikSnart]} />
                      {!sidste && <View style={styles.tidslinjeStreg} />}
                    </View>
                    <View style={styles.tidslinjeIndhold}>
                      <View style={styles.kortRaekke}>
                        <Text style={[styles.kortTitel, styles.kortTitelRaekke]}>{gruppeNavn(g.produkter)}</Text>
                        <Text style={styles.kortBeloeb}>{formaterBeloeb(beloeb)}</Text>
                      </View>
                      <Text style={[styles.tidslinjeMeta, snart && styles.tidslinjeMetaSnart]}>{meta}</Text>
                    </View>
                  </Pressable>
                );
              })}
              {flere > 0 && (
                <Pressable
                  style={styles.tidslinjeRaekke}
                  onPress={() => navigation.navigate('Produkter', { status: 'alle' })}
                  accessibilityRole="button"
                >
                  <View style={styles.tidslinjeDato} />
                  <View style={styles.tidslinjeSpor}>
                    <View style={styles.tidslinjePrikTom} />
                  </View>
                  <Text style={[styles.sektionLink, styles.tidslinjeIndhold]}>
                    Se {flere} {flere === 1 ? 'produkt' : 'produkter'} mere
                  </Text>
                </Pressable>
              )}
            </>
          )}

          {/* Husstandens seneste kvitteringer */}
          {nye.length > 0 && (
            <>
              <View style={styles.sektionRaekke}>
                <Text style={styles.overskrift}>{nyeTitel}</Text>
              </View>
              {nye.map((k, i) => {
                const hvem = tilfoejetAf(k);
                return (
                  <Pressable
                    key={k.id}
                    style={({ pressed }) => [
                      styles.aktivitetRaekke,
                      i < nye.length - 1 && styles.aktivitetSkille,
                      pressed && styles.tidslinjePressed,
                    ]}
                    onPress={() => aabn(k, k.produkter[0])}
                    accessibilityRole="button"
                  >
                    <View style={[styles.avatar, !hvem.mig && styles.avatarAnden]}>
                      <Text style={styles.avatarTekst}>{initialer(hvem.fuldtNavn)}</Text>
                    </View>
                    <View style={styles.aktivitetTekst}>
                      <Text style={styles.body} numberOfLines={2}>
                        <Text style={styles.aktivitetNavn}>{hvem.navn}</Text> tilføjede{' '}
                        {gruppeNavn(k.produkter)}
                      </Text>
                      <Text style={styles.kortMeta}>
                        {[hvornaar(k.oprettet), k.butik].filter(Boolean).join(' · ')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </>
          )}
        </>
      )}
    </ScrollView>
  );
}
