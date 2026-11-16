// components/ProduktKort.js
// Ét produkt med sin frist. Bruges på Frister, forsiden og på
// kvitteringens detaljeskærm, hvor fristen hører til den enkelte vare.
//
// visKoeb: vis butik og dato under navnet. Slås fra på detaljeskærmen,
// hvor købet allerede står øverst.

import { View, Text, Pressable } from 'react-native';

import FristBadge from './FristBadge';
import { formaterBeloeb, formaterDato } from '../services/frister';
import styles from '../styles/styles';

export default function ProduktKort({ produkt, onPress, visKoeb = true }) {
  const koeb = produkt.kvittering;
  const meta = [
    visKoeb && koeb?.butik,
    visKoeb && koeb?.koebsdato && formaterDato(koeb.koebsdato),
    produkt.kategori,
    produkt.antal > 1 && `${produkt.antal} stk.`,
    koeb?.delt && 'Delt',
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      style={({ pressed }) => [styles.kort, pressed && onPress && styles.kortPressed]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.kortRaekke}>
        <Text style={[styles.kortTitel, styles.kortTitelRaekke]}>{produkt.titel}</Text>
        <Text style={styles.kortBeloeb}>{formaterBeloeb(produkt.beloeb)}</Text>
      </View>
      {meta.length > 0 && <Text style={styles.kortMeta}>{meta}</Text>}
      <FristBadge udloeber={produkt.udloeber} />
    </Pressable>
  );
}
