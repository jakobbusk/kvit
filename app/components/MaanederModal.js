// components/MaanederModal.js
// Popup til "Speciel …": et antal måneder, der ikke er en af knapperne,
// fx 18 måneders garanti eller 6 måneders reklamationsret på et brugt køb.

import { useEffect, useState } from 'react';
import { Modal, View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform } from 'react-native';

import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Over 20 år er næppe en garanti, men en tastefejl.
const MAKS_MAANEDER = 240;

export default function MaanederModal({ synlig, titel, forklaring, vaerdi, onGem, onLuk }) {
  const [tekst, setTekst] = useState('');

  // Start med den nuværende værdi, hver gang popuppen åbnes.
  useEffect(() => {
    if (synlig) setTekst(vaerdi ? String(vaerdi) : '');
  }, [synlig, vaerdi]);

  const maaneder = Number(tekst);
  const gyldig = Number.isInteger(maaneder) && maaneder >= 0 && maaneder <= MAKS_MAANEDER;

  return (
    <Modal visible={synlig} transparent animationType="fade" onRequestClose={onLuk}>
      <KeyboardAvoidingView
        style={styles.modalBaggrund}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalBoks}>
          <Text style={styles.overskrift}>{titel}</Text>
          {forklaring ? <Text style={styles.hjaelpetekst}>{forklaring}</Text> : null}

          <Text style={styles.label}>Antal måneder</Text>
          <TextInput
            style={styles.input}
            value={tekst}
            onChangeText={setTekst}
            keyboardType="number-pad"
            placeholder="Fx 18"
            placeholderTextColor={colors.muted2}
            autoFocus
          />
          {tekst.length > 0 && !gyldig && (
            <Text style={styles.advarselTekst}>Skriv et helt tal mellem 0 og {MAKS_MAANEDER}.</Text>
          )}

          <View style={[styles.knapRaekke, styles.modalKnapper]}>
            <Pressable
              style={({ pressed }) => [styles.knapHalv, styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
              onPress={onLuk}
            >
              <Text style={styles.knapSekundaerTekst}>Annullér</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.knapHalv,
                styles.knapPrimaer,
                pressed && styles.knapPrimaerPressed,
                !gyldig && styles.knapDeaktiveret,
              ]}
              onPress={() => onGem(maaneder)}
              disabled={!gyldig}
            >
              <Text style={styles.knapPrimaerTekst}>Gem</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
