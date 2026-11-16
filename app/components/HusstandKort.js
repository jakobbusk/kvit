// components/HusstandKort.js
// Den fælles husstand i Profil: opret en, meld dig ind med en kode, se
// medlemmerne og forlad den igen.
//
// Hver bruger har altid sin egen, private plads til kvitteringer. Den fælles
// husstand er et ekstra sted, hvor kvitteringer kan deles med fx en kæreste
// eller et bofællesskab. Hvad der deles, vælges ved hver kvittering.

import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, Share, ActivityIndicator } from 'react-native';

import { useBruger } from '../context/BrugerContext';
import { fejlTekst } from '../services/bruger';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

export default function HusstandKort() {
  const { bruger, faellesHusstand, opretFaellesHusstand, tilmeldHusstand, forladHusstand } =
    useBruger();
  const [kode, setKode] = useState('');
  const [arbejder, setArbejder] = useState(null); // 'opret' | 'tilmeld' | 'forlad'

  async function udfoer(handling, fn) {
    setArbejder(handling);
    try {
      await fn();
      setKode('');
    } catch (fejl) {
      Alert.alert('Det lykkedes ikke', fejlTekst(fejl));
    } finally {
      setArbejder(null);
    }
  }

  // ---------- Ikke med i en husstand ----------
  if (!faellesHusstand) {
    const gyldigKode = kode.trim().length === 6;
    return (
      <View style={styles.kort}>
        <Text style={styles.kortTitel}>Del kvitteringer med din husstand</Text>
        <Text style={[styles.kortMeta, styles.afstandLille]}>
          Opret en husstand, og giv koden til fx din kæreste. I vælger selv ved hver kvittering, om
          den skal deles - resten er kun din.
        </Text>

        <Pressable
          style={({ pressed }) => [
            styles.knapPrimaer,
            pressed && styles.knapPrimaerPressed,
            arbejder && styles.knapDeaktiveret,
          ]}
          onPress={() => udfoer('opret', () => opretFaellesHusstand())}
          disabled={Boolean(arbejder)}
        >
          {arbejder === 'opret' ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.knapPrimaerTekst}>Opret husstand</Text>
          )}
        </Pressable>

        <Text style={styles.label}>Har du fået en kode?</Text>
        <View style={styles.soegeRaekke}>
          <TextInput
            style={[styles.soegeFelt, styles.kodeFelt]}
            value={kode}
            onChangeText={(v) => setKode(v.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            placeholder="ABC123"
            placeholderTextColor={colors.muted2}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
            returnKeyType="done"
          />
          <Pressable
            style={({ pressed }) => [
              styles.ryd,
              pressed && styles.rydPressed,
              (!gyldigKode || arbejder) && styles.knapDeaktiveret,
            ]}
            onPress={() => udfoer('tilmeld', () => tilmeldHusstand(kode))}
            disabled={!gyldigKode || Boolean(arbejder)}
            accessibilityRole="button"
          >
            {arbejder === 'tilmeld' ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <Text style={styles.rydTekst}>Tilmeld</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  // ---------- Med i en husstand ----------
  const medlemmer = Object.entries(faellesHusstand.medlemsnavne ?? {});
  const erSidste = (faellesHusstand.medlemmer?.length ?? 1) <= 1;

  function delKode() {
    Share.share({
      message: `Del kvitteringer med mig i Kvit. Gå til Profil, og skriv koden ${faellesHusstand.invitationskode}`,
    });
  }

  function bekraeftForlad() {
    Alert.alert(
      'Forlad husstanden',
      erSidste
        ? 'Du er det sidste medlem, så husstanden og alle delte kvitteringer slettes. Dine egne kvitteringer bliver.'
        : 'De kvitteringer, du har delt, bliver i husstanden, så de andre stadig har dem. Dine egne kvitteringer bliver hos dig.',
      [
        { text: 'Annullér', style: 'cancel' },
        { text: 'Forlad', style: 'destructive', onPress: () => udfoer('forlad', forladHusstand) },
      ]
    );
  }

  return (
    <View style={styles.kort}>
      <Text style={styles.kortTitel}>{faellesHusstand.navn}</Text>
      <Text style={styles.kortMeta}>
        {medlemmer.length} {medlemmer.length === 1 ? 'medlem' : 'medlemmer'}
      </Text>

      <View style={styles.afstandLille} />
      {medlemmer.map(([uid, navn]) => (
        <View key={uid} style={styles.detaljeRaekke}>
          <Text style={styles.detaljeNoegle}>
            {navn}
            {uid === bruger.uid ? ' (dig)' : ''}
          </Text>
          <Text style={styles.detaljeVaerdi}>{uid === faellesHusstand.ejerId ? 'Oprettede husstanden' : ''}</Text>
        </View>
      ))}

      <View style={styles.kodeFlade}>
        <Text style={styles.kode}>{faellesHusstand.invitationskode}</Text>
      </View>
      <Text style={styles.hjaelpetekst}>
        Invitationskode. Andre kan skrive den under Profil for at komme med i husstanden.
      </Text>

      <Pressable
        style={({ pressed }) => [styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
        onPress={delKode}
      >
        <Text style={styles.knapSekundaerTekst}>Del koden</Text>
      </Pressable>

      {arbejder === 'forlad' ? (
        <ActivityIndicator color={colors.mintDark} style={styles.afstandLille} />
      ) : (
        <Text style={styles.tekstLink} onPress={bekraeftForlad}>
          Forlad husstanden
        </Text>
      )}
    </View>
  );
}
