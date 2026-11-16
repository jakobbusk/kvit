// components/ProduktFelter.js
// Felterne for ét produkt i Tilføj-formularen: navn, antal, pris,
// kategori og producentgaranti. Fristen vises løbende, så brugeren kan se,
// hvad garantien betyder for netop denne vare.

import { View, Text, TextInput, Pressable } from 'react-native';

import MaanedValg from './MaanedValg';
import { KATEGORIER } from '../services/kvitteringer';
import { beregnUdloeb, formaterDato } from '../services/frister';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

// Producentgaranti ud over reklamationsretten. 3 og 5 år er de mest
// almindelige på elektronik og hvidevarer, 10 år ses fx på møbler og cykelstel.
export const GARANTI_VALG = [
  { maaneder: 0, tekst: 'Ingen' },
  { maaneder: 36, tekst: '3 år' },
  { maaneder: 60, tekst: '5 år' },
  { maaneder: 120, tekst: '10 år' },
];

export default function ProduktFelter({
  produkt,
  nummer,
  koebsdato,
  reklamationMaaneder,
  onAendr,
  onSpecielGaranti,
  onFjern,
}) {
  const udloeber = koebsdato
    ? beregnUdloeb(koebsdato, reklamationMaaneder, produkt.garantiMaaneder)
    : null;

  return (
    <View style={styles.kort}>
      <View style={styles.kortRaekke}>
        <Text style={styles.kicker}>Produkt {nummer}</Text>
        {onFjern && (
          <Pressable onPress={onFjern} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.sektionLink}>Fjern</Text>
          </Pressable>
        )}
      </View>

      <Text style={styles.label}>Hvad har du købt?</Text>
      <TextInput
        style={styles.input}
        value={produkt.titel}
        onChangeText={(v) => onAendr('titel', v)}
        placeholder="Fx Vaskemaskine eller MacBook Air"
        placeholderTextColor={colors.muted2}
      />

      <View style={styles.feltRaekke}>
        <View style={styles.feltSmal}>
          <Text style={styles.label}>Antal</Text>
          <TextInput
            style={styles.input}
            value={produkt.antal}
            onChangeText={(v) => onAendr('antal', v)}
            keyboardType="number-pad"
            placeholder="1"
            placeholderTextColor={colors.muted2}
          />
        </View>
        <View style={styles.feltBred}>
          <Text style={styles.label}>Pris pr. stk. (kr.)</Text>
          <TextInput
            style={styles.input}
            value={produkt.beloeb}
            onChangeText={(v) => onAendr('beloeb', v)}
            keyboardType="decimal-pad"
            placeholder="Fx 4999"
            placeholderTextColor={colors.muted2}
          />
        </View>
      </View>

      <Text style={styles.label}>Kategori</Text>
      <View style={styles.chipRaekke}>
        {KATEGORIER.map((navn) => (
          <Pressable
            key={navn}
            style={[styles.chip, produkt.kategori === navn && styles.segmentValgt]}
            onPress={() => onAendr('kategori', navn)}
            accessibilityRole="button"
          >
            <Text style={[styles.segmentTekst, produkt.kategori === navn && styles.segmentTekstValgt]}>
              {navn}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Producentgaranti</Text>
      <MaanedValg
        valg={GARANTI_VALG}
        vaerdi={produkt.garantiMaaneder}
        onVaelg={(m) => onAendr('garantiMaaneder', m)}
        onSpeciel={onSpecielGaranti}
      />
      {produkt.garantiBegrundelse ? (
        <Text style={styles.kortMeta}>Kvit: {produkt.garantiBegrundelse}</Text>
      ) : null}

      {udloeber && (
        <View style={styles.fristBoks}>
          <Text style={styles.fristBoksTekst}>
            {produkt.garantiMaaneder > reklamationMaaneder
              ? `Dækket af producentgaranti til ${formaterDato(udloeber)}.`
              : `Dækket af reklamationsretten til ${formaterDato(udloeber)}.`}
          </Text>
        </View>
      )}
    </View>
  );
}
