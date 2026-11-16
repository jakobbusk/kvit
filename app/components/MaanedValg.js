// components/MaanedValg.js
// Knapper til et antal måneder (reklamationsret eller garanti) med de
// almindelige værdier og "Speciel …" til alt andet. Er den valgte værdi
// ikke en af knapperne, står den på Speciel-knappen, fx "Speciel: 18 mdr.".

import { View, Text, Pressable } from 'react-native';

import styles from '../styles/styles';

export default function MaanedValg({ valg, vaerdi, onVaelg, onSpeciel }) {
  const erSpeciel = !valg.some((v) => v.maaneder === vaerdi);

  return (
    <View style={styles.chipRaekke}>
      {valg.map((v) => {
        const valgt = v.maaneder === vaerdi;
        return (
          <Pressable
            key={v.maaneder}
            style={[styles.chip, valgt && styles.segmentValgt]}
            onPress={() => onVaelg(v.maaneder)}
            accessibilityRole="button"
            accessibilityState={{ selected: valgt }}
          >
            <Text style={[styles.segmentTekst, valgt && styles.segmentTekstValgt]}>{v.tekst}</Text>
          </Pressable>
        );
      })}
      <Pressable
        style={[styles.chip, erSpeciel && styles.segmentValgt]}
        onPress={onSpeciel}
        accessibilityRole="button"
        accessibilityState={{ selected: erSpeciel }}
      >
        <Text style={[styles.segmentTekst, erSpeciel && styles.segmentTekstValgt]}>
          {erSpeciel ? `Speciel: ${vaerdi} mdr.` : 'Speciel …'}
        </Text>
      </Pressable>
    </View>
  );
}
