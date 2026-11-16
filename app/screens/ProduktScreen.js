// screens/ProduktScreen.js
// Skærm: ét produkt med sin frist - og kvitteringen, det står på.
//
// Det er her, man ender, når en garanti skal bruges: i butikken eller på
// telefonen med kundeservice. Derfor står fristen øverst, og lige under
// den kvitteringen som bevis: butik, dato, filen og de andre ting, der blev
// købt samtidig. Kvitteringen kan deles, rettes og slettes herfra.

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

import { useBruger } from '../context/BrugerContext';
import { useKvitteringer } from '../context/KvitteringContext';
import FristBadge from '../components/FristBadge';
import { fejlTekst } from '../services/bruger';
import {
  beregnUdloeb,
  formaterBeloeb,
  formaterDato,
  kvitteringTitel,
} from '../services/frister';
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

// "2 år", "1 år" eller "18 mdr."
function varighed(maaneder) {
  if (maaneder % 12 === 0) return `${maaneder / 12} år`;
  return `${maaneder} mdr.`;
}

export default function ProduktScreen({ route, navigation }) {
  // route.params svarer til useParams() i React Router. Uden produktId
  // (fx fra en påmindelse om flere ting) vises det første produkt.
  const { kvitteringId, produktId } = route.params;
  const { findKvittering, fjernKvittering, indlaest } = useKvitteringer();
  const { faellesHusstand } = useBruger();

  const kvittering = findKvittering(kvitteringId);
  const produkter = kvittering?.produkter ?? [];
  const produkt = produkter.find((p) => p.id === produktId) ?? produkter[0];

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
  if (!kvittering || !produkt) {
    return (
      <View style={styles.centreret}>
        <Text style={styles.pladsholderTekst}>Produktet findes ikke længere.</Text>
      </View>
    );
  }

  const andre = produkter.filter((p) => p.id !== produkt.id);
  const reklamationTil = beregnUdloeb(kvittering.koebsdato, kvittering.reklamationMaaneder, 0);
  const garantiTil =
    produkt.garantiMaaneder > 0
      ? beregnUdloeb(kvittering.koebsdato, 0, produkt.garantiMaaneder)
      : null;

  function aabnFil() {
    // Åbner billede eller PDF i appens indbyggede browser, hvor den kan
    // zoomes, gemmes eller printes.
    WebBrowser.openBrowserAsync(kvittering.filUrl);
  }

  async function del() {
    const linjer = [
      produkt.titel,
      kvittering.butik && `Købt hos ${kvittering.butik} ${formaterDato(kvittering.koebsdato)}`,
      produkt.beloeb != null && `Pris: ${formaterBeloeb(produkt.beloeb)}`,
      `Dækket til ${formaterDato(produkt.udloeber)}`,
      kvittering.filUrl && `Kvittering: ${kvittering.filUrl}`,
    ].filter(Boolean);

    await Share.share({ message: linjer.join('\n') });
  }

  function bekraeftSlet() {
    const besked =
      andre.length > 0
        ? `Hele kvitteringen slettes for husstanden - også de ${andre.length + 1} produkter på den og filen.`
        : 'Kvitteringen og filen slettes for hele husstanden.';
    Alert.alert('Slet kvittering', besked, [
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
      {/* ---------- Produktet ---------- */}
      <Text style={styles.kicker}>{produkt.kategori}</Text>
      <Text style={styles.display}>{produkt.titel}</Text>
      {produkt.beloeb != null && (
        <Text style={styles.detaljeBeloeb}>
          {formaterBeloeb(produkt.beloeb)}
          {produkt.antal > 1 ? ` × ${produkt.antal}` : ''}
        </Text>
      )}
      <FristBadge udloeber={produkt.udloeber} />

      <View style={styles.afstandStor} />

      <Raekke
        noegle={`Reklamationsret (${varighed(kvittering.reklamationMaaneder)})`}
        vaerdi={`til ${formaterDato(reklamationTil)}`}
      />
      <Raekke
        noegle={garantiTil ? `Producentgaranti (${varighed(produkt.garantiMaaneder)})` : 'Producentgaranti'}
        vaerdi={garantiTil ? `til ${formaterDato(garantiTil)}` : 'Ingen'}
      />

      {/* ---------- Kvitteringen ---------- */}
      <View style={styles.sektionRaekke}>
        <Text style={styles.overskrift}>Kvitteringen</Text>
        {faellesHusstand && (
          <Text style={styles.sektionAntal}>
            {kvittering.delt ? `Delt med ${faellesHusstand.navn}` : 'Kun dig'}
          </Text>
        )}
      </View>

      <View style={styles.kort}>
        <View style={styles.kortRaekke}>
          <Text style={[styles.kortTitel, styles.kortTitelRaekke]}>{kvitteringTitel(kvittering)}</Text>
          <Text style={styles.kortBeloeb}>{formaterBeloeb(kvittering.total)}</Text>
        </View>
        <Text style={styles.kortMeta}>Købt {formaterDato(kvittering.koebsdato)}</Text>
        {kvittering.noter ? <Text style={styles.kortMeta}>{kvittering.noter}</Text> : null}
      </View>

      {kvittering.filUrl &&
        (kvittering.filType === 'pdf' ? (
          <Pressable style={({ pressed }) => [styles.pdfKort, pressed && styles.kortPressed]} onPress={aabnFil}>
            <Ionicons name="document-text-outline" size={28} color={colors.mintDark} />
            <Text style={styles.pdfTekst}>Åbn PDF-kvittering</Text>
            <Ionicons name="open-outline" size={20} color={colors.muted2} />
          </Pressable>
        ) : (
          <Pressable onPress={aabnFil}>
            <Image source={{ uri: kvittering.filUrl }} style={styles.bilagBillede} resizeMode="contain" />
          </Pressable>
        ))}

      {andre.length > 0 && (
        <>
          <Text style={styles.label}>Også på kvitteringen</Text>
          {andre.map((p) => (
            <Pressable
              key={p.id}
              style={({ pressed }) => [styles.andetProdukt, pressed && styles.kortPressed]}
              // setParams i stedet for navigate, så Tilbage går til listen og
              // ikke gennem alle de produkter, man har kigget på.
              onPress={() => navigation.setParams({ produktId: p.id })}
              accessibilityRole="button"
            >
              <Text style={[styles.body, styles.linjeTekst]} numberOfLines={1}>
                {p.titel}
              </Text>
              <Text style={styles.kortMeta}>{formaterBeloeb(p.beloeb)}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.muted2} />
            </Pressable>
          ))}
        </>
      )}

      <View style={styles.afstandStor} />

      <View style={styles.knapRaekke}>
        <Pressable
          style={({ pressed }) => [styles.knapHalv, styles.knapPrimaer, pressed && styles.knapPrimaerPressed]}
          onPress={() => navigation.navigate('RedigerKvittering', { id: kvittering.id })}
        >
          <Text style={styles.knapPrimaerTekst}>Ret kvittering</Text>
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
