// screens/ProfilScreen.js
// Skærm: konto og husstand.
//
// Invitationskoden vises allerede nu, selvom tilmelding med koden først
// kommer i fase 6. Så kan vi i brugertesten se, om folk forstår, at
// kvitteringerne deles med husstanden.

import { View, Text, Pressable, ScrollView, Alert } from 'react-native';

import { useBruger } from '../context/BrugerContext';
import styles from '../styles/styles';

export default function ProfilScreen() {
  const { bruger, profil, husstand, logUd } = useBruger();

  const antalMedlemmer = husstand?.medlemmer?.length ?? 1;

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
