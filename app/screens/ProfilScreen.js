// screens/ProfilScreen.js
// Skærm: konto, påmindelser og husstand.
//
// Invitationskoden vises allerede nu, selvom tilmelding med koden først
// kommer i fase 6. Så kan vi i brugertesten se, om folk forstår, at
// kvitteringerne deles med husstanden.
//
// Påmindelsernes tidspunkt kan vælges her, fordi testen af Bilagsmatch
// viste, at ét fast tidspunkt ikke passer alle.

import { useCallback, useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert, Linking } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import { fejlTekst, gemPaamindelseTime } from '../services/bruger';
import { bedOmTilladelse, hentTilladelse, sendTestpaamindelse } from '../services/paamindelser';
import { PAAMINDELSE_DAGE, formaterDato, formaterKlokken } from '../services/frister';
import styles from '../styles/styles';

// Tidspunkter at vælge imellem: morgen, frokost, efter arbejde og aften.
const TIDSPUNKTER = [7, 9, 12, 17, 20];

export default function ProfilScreen() {
  const { bruger, profil, husstand, logUd } = useBruger();
  const { paamindelser, paamindelseTime, opdaterPaamindelser, kommendeFrister } = useKvitteringer();

  const [tilladelse, setTilladelse] = useState(null);
  const [testSendt, setTestSendt] = useState(false);

  const antalMedlemmer = husstand?.medlemmer?.length ?? 1;
  const naeste = paamindelser[0];

  // Brugeren kan have ændret tilladelsen i telefonens Indstillinger, mens
  // appen lå i baggrunden. Er den givet nu, planlægges påmindelserne.
  useFocusEffect(
    useCallback(() => {
      hentTilladelse()
        .then((svar) => {
          setTilladelse(svar);
          if (svar === 'tilladt') opdaterPaamindelser();
        })
        .catch(() => {});
    }, [opdaterPaamindelser])
  );

  async function slaaPaamindelserTil() {
    const svar = await bedOmTilladelse();
    setTilladelse(svar);
    if (svar === 'tilladt') {
      await opdaterPaamindelser();
      return;
    }
    // iOS spørger kun én gang. Har brugeren sagt nej, kan det kun ændres
    // i Indstillinger, så vi sender dem derhen i stedet for at gøre ingenting.
    Alert.alert(
      'Notifikationer er slået fra',
      'Slå notifikationer til for Kvit i telefonens Indstillinger for at få påmindelser.',
      [
        { text: 'Annullér', style: 'cancel' },
        { text: 'Åbn Indstillinger', onPress: () => Linking.openSettings() },
      ]
    );
  }

  // Gemmes i profilen. KvitteringContext opdager ændringen og planlægger
  // påmindelserne forfra med det nye tidspunkt.
  async function vaelgTidspunkt(time) {
    if (time === paamindelseTime) return;
    try {
      await gemPaamindelseTime(bruger.uid, time);
    } catch (fejl) {
      Alert.alert('Kunne ikke gemme tidspunktet', fejlTekst(fejl));
    }
  }

  async function proevPaamindelse() {
    const kvittering = naeste?.kvittering ?? kommendeFrister[0];
    if (!kvittering) {
      Alert.alert('Ingen frister', 'Tilføj en kvittering først, så der er noget at minde om.');
      return;
    }
    await sendTestpaamindelse(kvittering, naeste?.dage);
    setTestSendt(true);
    setTimeout(() => setTestSendt(false), 6000);
  }

  function bekraeftLogUd() {
    Alert.alert('Log ud', 'Du kan logge ind igen med samme e-mail og adgangskode.', [
      { text: 'Annullér', style: 'cancel' },
      { text: 'Log ud', style: 'destructive', onPress: () => logUd() },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollIndhold}>
      <Text style={styles.kicker}>Konto</Text>
      <Text style={styles.display}>{profil?.navn ?? bruger?.displayName}</Text>
      <Text style={styles.hjaelpetekst}>{bruger?.email}</Text>

      <View style={styles.afstandStor} />

      <Text style={styles.kicker}>Påmindelser</Text>
      <View style={styles.kort}>
        <Text style={styles.kortTitel}>
          {PAAMINDELSE_DAGE.join(' og ')} dage før en frist udløber
        </Text>
        <Text style={[styles.kortMeta, styles.afstandLille]}>
          For alle husstandens kvitteringer
        </Text>

        <Text style={styles.label}>Tidspunkt</Text>
        <View style={styles.chipRaekke}>
          {TIDSPUNKTER.map((time) => {
            const valgt = time === paamindelseTime;
            return (
              <Pressable
                key={time}
                style={[styles.chip, valgt && styles.segmentValgt]}
                onPress={() => vaelgTidspunkt(time)}
                accessibilityRole="button"
                accessibilityState={{ selected: valgt }}
              >
                <Text style={[styles.segmentTekst, valgt && styles.segmentTekstValgt]}>
                  {formaterKlokken(time)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {tilladelse === 'tilladt' ? (
          <>
            <Text style={styles.hjaelpetekst}>
              {naeste
                ? `Næste: ${naeste.kvittering.titel}, ${formaterDato(naeste.dato)} ${formaterKlokken(naeste.dato.getHours())}.`
                : 'Ingen påmindelser planlagt lige nu.'}
            </Text>
            <Pressable onPress={proevPaamindelse} accessibilityRole="button" disabled={testSendt}>
              <Text style={styles.tekstLink}>
                {testSendt ? 'Kommer om 5 sekunder …' : 'Prøv en påmindelse'}
              </Text>
            </Pressable>
          </>
        ) : tilladelse ? (
          <Pressable
            style={({ pressed }) => [styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
            onPress={slaaPaamindelserTil}
          >
            <Text style={styles.knapPrimaerTekst}>Slå påmindelser til</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.afstandStor} />

      <Text style={styles.kicker}>Husstand</Text>
      <View style={styles.kort}>
        <Text style={styles.kortTitel}>{husstand?.navn}</Text>
        <Text style={styles.kortMeta}>
          {antalMedlemmer} {antalMedlemmer === 1 ? 'medlem' : 'medlemmer'}
        </Text>

        <View style={styles.kodeFlade}>
          <Text style={styles.kode}>{husstand?.invitationskode}</Text>
        </View>
        <Text style={styles.hjaelpetekst}>
          Invitationskode. Snart kan andre i husstanden bruge koden til at se og tilføje de samme
          kvitteringer.
        </Text>
      </View>

      <View style={styles.afstandStor} />

      <Pressable
        style={({ pressed }) => [styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
        onPress={bekraeftLogUd}
      >
        <Text style={styles.knapSekundaerTekst}>Log ud</Text>
      </Pressable>
    </ScrollView>
  );
}
