// screens/KvitteringDetaljeScreen.js
// Skærm: én kvittering med fil, beløb, frister og handlinger.
//
// Det er her, man ender, når en garanti skal bruges: i butikken eller på
// telefonen med kundeservice. Derfor står fristen og købsdatoen øverst,
// og kvitteringen kan deles videre direkte herfra.

import {
  View,
  Text,
  Pressable,
  ScrollView,
  Image,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';

import { useKvitteringer } from '../context/KvitteringContext';
import FristBadge from '../components/FristBadge';
import { fejlTekst } from '../services/bruger';
import { beregnUdloeb, formaterBeloeb, formaterDato } from '../services/frister';
import styles from '../styles/styles';
import { colors } from '../styles/theme';

function Raekke({ noegle, vaerdi }) {
  if (!vaerdi) return null;
  return (
    <View style={styles.detaljeRaekke}>
      <Text style={styles.detaljeNoegle}>{noegle}</Text>
      <Text style={styles.detaljeVaerdi}>{vaerdi}</Text>
    </View>
  );
}

export default function KvitteringDetaljeScreen({ route, navigation }) {
  // route.params svarer til useParams() i React Router.
  const { id } = route.params;
  const { findKvittering, fjernKvittering, indlaest } = useKvitteringer();

  const kvittering = findKvittering(id);

  // Åbnes skærmen fra en påmindelse, mens appen starter, er listen måske
  // ikke hentet endnu. Så venter vi i stedet for at sige, at den mangler.
  if (!indlaest) {
    return (
      <View style={styles.centreret}>
        <ActivityIndicator color={colors.mintDark} />
      </View>
    );
  }

  // Kan ske, hvis et andet medlem af husstanden har slettet kvitteringen.
  if (!kvittering) {
    return (
      <View style={styles.centreret}>
        <Text style={styles.pladsholderTekst}>Kvitteringen findes ikke længere.</Text>
      </View>
    );
  }

  const reklamationTil = beregnUdloeb(kvittering.koebsdato, kvittering.reklamationMaaneder, 0);
  const garantiTil =
    kvittering.garantiMaaneder > 0
      ? beregnUdloeb(kvittering.koebsdato, 0, kvittering.garantiMaaneder)
      : null;

  function aabnFil() {
    // Åbner billede eller PDF i appens indbyggede browser, hvor den kan
    // zoomes, gemmes eller printes.
    WebBrowser.openBrowserAsync(kvittering.filUrl);
  }

  async function del() {
    const linjer = [
      kvittering.titel,
      kvittering.butik && `Købt hos ${kvittering.butik} ${formaterDato(kvittering.koebsdato)}`,
      kvittering.beloeb != null && `Pris: ${formaterBeloeb(kvittering.beloeb)}`,
      `Dækket til ${formaterDato(kvittering.udloeber)}`,
      kvittering.filUrl && `Kvittering: ${kvittering.filUrl}`,
    ].filter(Boolean);

    await Share.share({ message: linjer.join('\n') });
  }

  function bekraeftSlet() {
    Alert.alert('Slet kvittering', 'Kvitteringen og filen slettes for hele husstanden.', [
      { text: 'Annullér', style: 'cancel' },
      {
        text: 'Slet',
        style: 'destructive',
        onPress: async () => {
          try {
            await fjernKvittering(kvittering);
            navigation.goBack();
          } catch (fejl) {
            Alert.alert('Kunne ikke slette', fejlTekst(fejl));
          }
        },
      },
    ]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollIndhold}>
      <Text style={styles.kicker}>{kvittering.kategori}</Text>
      <Text style={styles.display}>{kvittering.titel}</Text>
      {kvittering.beloeb != null && (
        <Text style={styles.detaljeBeloeb}>{formaterBeloeb(kvittering.beloeb)}</Text>
      )}
      <FristBadge udloeber={kvittering.udloeber} />

      <View style={styles.afstandStor} />

      {kvittering.filUrl &&
        (kvittering.filType === 'pdf' ? (
          <Pressable style={({ pressed }) => [styles.pdfKort, pressed && styles.kortPressed]} onPress={aabnFil}>
            <Ionicons name="document-text-outline" size={28} color={colors.mintDark} />
            <Text style={styles.pdfTekst}>Åbn PDF-kvittering</Text>
            <Ionicons name="open-outline" size={20} color={colors.muted2} />
          </Pressable>
        ) : (
          <Pressable onPress={aabnFil}>
            <Image source={{ uri: kvittering.filUrl }} style={styles.bilagBillede} resizeMode="cover" />
          </Pressable>
        ))}

      <Raekke noegle="Butik" vaerdi={kvittering.butik} />
      <Raekke noegle="Købt" vaerdi={formaterDato(kvittering.koebsdato)} />
      <Raekke noegle="Reklamationsret til" vaerdi={formaterDato(reklamationTil)} />
      <Raekke noegle="Producentgaranti til" vaerdi={garantiTil && formaterDato(garantiTil)} />
      <Raekke noegle="Noter" vaerdi={kvittering.noter} />

      <View style={styles.afstandStor} />

      <View style={styles.knapRaekke}>
        <Pressable
          style={({ pressed }) => [styles.knapHalv, styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
          onPress={() => navigation.navigate('RedigerKvittering', { id: kvittering.id })}
        >
          <Text style={styles.knapPrimaerTekst}>Ret</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [styles.knapHalv, styles.knapSekundaer, pressed && styles.knapSekundaerPressed]}
          onPress={del}
        >
          <Text style={styles.knapSekundaerTekst}>Del</Text>
        </Pressable>
      </View>

      <Text style={styles.tekstLink} onPress={bekraeftSlet}>
        Slet kvittering
      </Text>
    </ScrollView>
  );
}
