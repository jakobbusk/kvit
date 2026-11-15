// components/KvitteringKort.js
// Én kvittering i en liste. Bruges både på forsiden og under Kvitteringer,
// så en kvittering altid ser ens ud, uanset hvor man finder den.

import { View, Text, Pressable } from 'react-native';

import FristBadge from './FristBadge';
import { formaterBeloeb, formaterDato } from '../services/frister';
import styles from '../styles/styles';

export default function KvitteringKort({ kvittering, onPress }) {
  const meta = [kvittering.butik, kvittering.koebsdato && formaterDato(kvittering.koebsdato), kvittering.kategori]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable style={({ pressed }) => [styles.kort, pressed && styles.kortPressed]} onPress={onPress}>
      <View style={styles.kortRaekke}>
        <Text style={[styles.kortTitel, styles.kortTitelRaekke]}>{kvittering.titel}</Text>
        <Text style={styles.kortBeloeb}>{formaterBeloeb(kvittering.beloeb)}</Text>
      </View>
      {meta.length > 0 && <Text style={styles.kortMeta}>{meta}</Text>}
      <FristBadge udloeber={kvittering.udloeber} />
    </Pressable>
  );
}
