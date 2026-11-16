// components/VaelgLinjerModal.js
// Popup efter AI-aflæsningen: alle linjer på kvitteringen med en kontakt
// ved hver. Varer er slået til, fragt, gebyrer og betaling er slået fra.
// Brugeren bestemmer selv, hvilke produkter der skal gemmes - fx kun
// headsettet og strømforsyningen, men ikke de to små sensorer.

import { useEffect, useState } from 'react';
import { Modal, View, Text, Pressable, ScrollView, Switch } from 'react-native';

import { formaterBeloeb } from '../services/frister';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

export default function VaelgLinjerModal({ synlig, linjer, onTilfoej, onLuk }) {
  const [valgt, setValgt] = useState([]);

  // Hver gang en ny kvittering er læst, starter valget forfra.
  useEffect(() => {
    if (synlig) setValgt(linjer.map((linje) => linje.erVare));
  }, [synlig, linjer]);

  const antalValgt = valgt.filter(Boolean).length;

  function skift(index) {
    setValgt((nu) => nu.map((v, i) => (i === index ? !v : v)));
  }

  return (
    <Modal visible={synlig} transparent animationType="slide" onRequestClose={onLuk}>
      <View style={styles.modalBaggrundBund}>
        <View style={styles.modalArk}>
          <Text style={styles.overskrift}>Hvad vil du gemme?</Text>
          <Text style={styles.hjaelpetekst}>
            Kvit fandt {linjer.length} {linjer.length === 1 ? 'linje' : 'linjer'} på kvitteringen.
            Slå de produkter til, der skal holdes styr på.
          </Text>

          <ScrollView style={styles.modalListe}>
            {linjer.map((linje, index) => (
              <Pressable key={index} style={styles.linjeRaekke} onPress={() => skift(index)}>
                <View style={styles.linjeTekst}>
                  <Text style={styles.body}>{linje.titel}</Text>
                  <Text style={styles.kortMeta}>
                    {[
                      linje.antal > 1 && `${linje.antal} stk.`,
                      linje.beloeb != null && formaterBeloeb(linje.beloeb),
                      !linje.erVare && 'ikke en vare',
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </Text>
                </View>
                <Switch
                  value={Boolean(valgt[index])}
                  onValueChange={() => skift(index)}
                  trackColor={{ true: colors.mint, false: colors.line }}
                />
              </Pressable>
            ))}
          </ScrollView>

          <View style={[styles.knapRaekke, styles.modalKnapper]}>
            <Pressable
              style={({ pressed }) => [styles.knapHalv, styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
              onPress={onLuk}
            >
              <Text style={styles.knapSekundaerTekst}>Spring over</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.knapHalv,
                styles.knapPrimaer,
                pressed && styles.knapPrimaerPressed,
                antalValgt === 0 && styles.knapDeaktiveret,
              ]}
              onPress={() => onTilfoej(linjer.filter((_, i) => valgt[i]))}
              disabled={antalValgt === 0}
            >
              <Text style={styles.knapPrimaerTekst}>
                Tilføj {antalValgt} {antalValgt === 1 ? 'produkt' : 'produkter'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
