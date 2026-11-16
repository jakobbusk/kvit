// services/paamindelser.js
// Lokale notifikationer om frister, der er ved at udløbe.
//
// Påmindelserne gælder produkter. Udløber flere varer fra samme kvittering
// samme dag, samles de i én påmindelse (se beregnPaamindelser).
//
// Påmindelserne planlægges på telefonen selv (expo-notifications), ikke fra
// en server. Det virker i Expo Go, kræver ingen push-opsætning og virker,
// selvom telefonen er offline den dag. Prisen er, at hver telefon selv skal
// planlægge dem - derfor planlægger alle medlemmers telefoner påmindelser
// for hele husstandens kvitteringer, hver gang listen ændrer sig.
//
// Selve beregningen af, hvornår der skal mindes om hvad, ligger i
// services/frister.js, så den kan testes uden en telefon.

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { beregnPaamindelser, formaterDato, produktNavne } from './frister';

// iOS gemmer højst 64 planlagte notifikationer pr. app og smider resten væk.
// Vi planlægger de 60 første, så der er plads til en testpåmindelse. De
// senere kommer med, efterhånden som de første er sendt og listen planlægges igen.
const MAKS_PLANLAGTE = 60;

const KANAL = 'frister';

// Påmindelserne om frister får et id, der starter med dette, så de kan
// fjernes uden at tage en testpåmindelse med, der er på vej.
const PRAEFIKS = 'frist-';

async function fjernFristPaamindelser() {
  const planlagte = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    planlagte
      .filter((n) => n.identifier.startsWith(PRAEFIKS))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
}

// Notifikationer vises også, mens appen er åben. Ellers ville en påmindelse
// forsvinde stille, hvis brugeren tilfældigvis har appen fremme kl. 9.
export function opsaetNotifikationer() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  // Android kræver en kanal, som brugeren kan slå til og fra i indstillingerne.
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync(KANAL, {
      name: 'Frister',
      importance: Notifications.AndroidImportance.HIGH,
    });
  }
}

// 'tilladt', 'afvist' (brugeren har sagt nej og skal i Indstillinger) eller
// 'ukendt' (vi har ikke spurgt endnu).
export async function hentTilladelse() {
  const status = await Notifications.getPermissionsAsync();
  if (status.granted || status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) {
    return 'tilladt';
  }
  return status.canAskAgain ? 'ukendt' : 'afvist';
}

// Spørger kun, hvis brugeren ikke allerede har svaret. iOS viser dialogen
// én gang - et nej kan kun ændres i telefonens Indstillinger.
export async function bedOmTilladelse() {
  const nu = await hentTilladelse();
  if (nu !== 'ukendt') return nu;
  await Notifications.requestPermissionsAsync();
  return hentTilladelse();
}

// En påmindelse dækker et eller flere produkter fra samme kvittering, der
// udløber samme dag: { kvittering, produkter, udloeber }.
function indhold({ kvittering, produkter, udloeber }, dage) {
  return {
    // Kort titel, så den ikke bliver klippet af på låseskærmen.
    title: `${produktNavne(produkter)}: ${dage} dage tilbage`,
    body: `Dækket til ${formaterDato(udloeber)}. Virker noget ikke, som det skal, så reklamér inden da.`,
    // Bruges, når der trykkes på notifikationen, til at åbne produktet.
    // Gælder den flere produkter, åbnes det første.
    data: { kvitteringId: kvittering.id, produktId: produkter[0]?.id },
  };
}

// Erstatter alle planlagte påmindelser med nye ud fra den aktuelle liste.
// Det er enklere og mere robust end at holde styr på, hvilke der er
// ændret, og det tager kun et øjeblik for en husstands kvitteringer.
//
// Kaldene sættes i kø, så to hurtige ændringer i træk ikke planlægger
// oveni hinanden og giver dobbelte notifikationer.
let koe = Promise.resolve();

export function planlaegPaamindelser(kvitteringer, time) {
  koe = koe
    .catch(() => {})
    .then(async () => {
      if ((await hentTilladelse()) !== 'tilladt') return [];

      await fjernFristPaamindelser();
      const paamindelser = beregnPaamindelser(kvitteringer, time).slice(0, MAKS_PLANLAGTE);

      for (const paamindelse of paamindelser) {
        await Notifications.scheduleNotificationAsync({
          identifier: `${PRAEFIKS}${paamindelse.noegle}`,
          content: indhold(paamindelse, paamindelse.dage),
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: paamindelse.dato,
            channelId: KANAL,
          },
        });
      }
      return paamindelser;
    });
  return koe;
}

// Fjerner alle påmindelser, fx når brugeren logger ud, så den næste, der
// logger ind på telefonen, ikke får den forriges frister. Går gennem samme
// kø, så en planlægning, der er i gang, ikke lægger dem ind igen bagefter.
export function fjernPaamindelser() {
  koe = koe
    .catch(() => {})
    .then(() => Notifications.cancelAllScheduledNotificationsAsync());
  return koe;
}

// Sender en påmindelse om få sekunder. Til brugertest og demo, så man kan
// se, hvordan en påmindelse ser ud, uden at vente 30 dage.
export async function sendTestpaamindelse(paamindelse, dage = 30) {
  await Notifications.scheduleNotificationAsync({
    content: indhold(paamindelse, dage),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: KANAL,
    },
  });
}
