// screens/LogIndScreen.js
// Skærm: log ind eller opret konto.
//
// Én skærm med et valg øverst frem for to skærme, fordi felterne næsten er
// de samme. Ved oprettelse spørges kun om navn, e-mail og adgangskode -
// husstanden laves automatisk, så brugeren kommer direkte ind i appen.

import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useBruger } from '../context/BrugerContext';
import { fejlTekst } from '../services/bruger';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

export default function LogIndScreen() {
  const { logInd, opretKonto, nulstilAdgangskode } = useBruger();

  const [nyKonto, setNyKonto] = useState(false);
  const [navn, setNavn] = useState('');
  const [email, setEmail] = useState('');
  const [adgangskode, setAdgangskode] = useState('');
  const [arbejder, setArbejder] = useState(false);

  async function indsend() {
    const renEmail = email.trim();

    if (!renEmail || !adgangskode) {
      Alert.alert('Manglende felter', 'Skriv både e-mail og adgangskode.');
      return;
    }
    if (nyKonto && !navn.trim()) {
      Alert.alert('Manglende navn', 'Skriv dit navn, så husstanden kan se, hvem der tilføjer hvad.');
      return;
    }

    setArbejder(true);
    try {
      if (nyKonto) {
        await opretKonto({ navn: navn.trim(), email: renEmail, adgangskode });
      } else {
        await logInd(renEmail, adgangskode);
      }
      // Ingen navigation her: når Firebase melder brugeren logget ind,
      // skifter App.js selv til fanerne.
    } catch (fejl) {
      Alert.alert(nyKonto ? 'Kunne ikke oprette konto' : 'Kunne ikke logge ind', fejlTekst(fejl));
    } finally {
      setArbejder(false);
    }
  }

  async function glemtAdgangskode() {
    const renEmail = email.trim();
    if (!renEmail) {
      Alert.alert('Skriv din e-mail', 'Skriv din e-mail i feltet ovenfor, så sender vi et link.');
      return;
    }

    try {
      await nulstilAdgangskode(renEmail);
      Alert.alert('Tjek din indbakke', `Vi har sendt et link til ${renEmail}.`);
    } catch (fejl) {
      Alert.alert('Kunne ikke sende linket', fejlTekst(fejl));
    }
  }

  return (
    // Skærmen har ingen header, så SafeAreaView holder indholdet fri af
    // statusbaren og "øen" øverst på telefonen.
    <SafeAreaView style={styles.sikkerFlade} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollIndhold}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.afstandStor} />
          <Text style={styles.kicker}>Kvit</Text>
          <Text style={styles.display}>Alle husstandens kvitteringer ét sted</Text>
          <Text style={styles.hjaelpetekst}>
            Gem kvitteringen, når du køber noget, og få besked, før garantien udløber.
          </Text>

          <View style={styles.segmentRaekke}>
            <Pressable
              style={[styles.segment, !nyKonto && styles.segmentValgt]}
              onPress={() => setNyKonto(false)}
              accessibilityRole="button"
            >
              <Text style={[styles.segmentTekst, !nyKonto && styles.segmentTekstValgt]}>
                Log ind
              </Text>
            </Pressable>

            <Pressable
              style={[styles.segment, nyKonto && styles.segmentValgt]}
              onPress={() => setNyKonto(true)}
              accessibilityRole="button"
            >
              <Text style={[styles.segmentTekst, nyKonto && styles.segmentTekstValgt]}>
                Opret konto
              </Text>
            </Pressable>
          </View>

          {nyKonto && (
            <>
              <Text style={styles.label}>Navn</Text>
              <TextInput
                style={styles.input}
                value={navn}
                onChangeText={setNavn}
                placeholder="Fx Jakob"
                placeholderTextColor={colors.muted2}
                autoComplete="name"
                textContentType="name"
              />
            </>
          )}

          <Text style={styles.label}>E-mail</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="navn@eksempel.dk"
            placeholderTextColor={colors.muted2}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
          />

          <Text style={styles.label}>Adgangskode</Text>
          <TextInput
            style={styles.input}
            value={adgangskode}
            onChangeText={setAdgangskode}
            placeholder={nyKonto ? 'Mindst 6 tegn' : 'Din adgangskode'}
            placeholderTextColor={colors.muted2}
            secureTextEntry
            autoCapitalize="none"
            autoComplete={nyKonto ? 'new-password' : 'current-password'}
            textContentType={nyKonto ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={indsend}
          />

          <View style={styles.afstandStor} />

          <Pressable
            style={({ pressed }) => [
              styles.knapPrimaer,
              pressed && styles.knapPrimaerPressed,
              arbejder && styles.knapDeaktiveret,
            ]}
            onPress={indsend}
            disabled={arbejder}
          >
            {arbejder ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.knapPrimaerTekst}>{nyKonto ? 'Opret konto' : 'Log ind'}</Text>
            )}
          </Pressable>

          {!nyKonto && (
            <Text style={styles.tekstLink} onPress={glemtAdgangskode}>
              Glemt adgangskode?
            </Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
