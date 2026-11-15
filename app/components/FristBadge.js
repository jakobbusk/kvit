// components/FristBadge.js
// Lille badge med kvitteringens frist: mint når den er dækket, rav når den
// udløber inden for 30 dage, og grå når den er udløbet.

import { View, Text } from 'react-native';

import { fristStatus, fristTekst } from '../services/frister';
import styles from '../styles/styles';

const FLADE = {
  aktiv: styles.badgeAktiv,
  snart: styles.badgeSnart,
  udloebet: styles.badgeUdloebet,
};

const TEKST = {
  aktiv: styles.badgeTekstAktiv,
  snart: styles.badgeTekstSnart,
  udloebet: styles.badgeTekstUdloebet,
};

export default function FristBadge({ udloeber }) {
  if (!udloeber) return null;
  const status = fristStatus(udloeber);

  return (
    <View style={[styles.badge, FLADE[status]]}>
      <Text style={[styles.badgeTekst, TEKST[status]]}>{fristTekst(udloeber)}</Text>
    </View>
  );
}
