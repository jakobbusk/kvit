// services/kvitteringer.js
// Kvitteringer i Firestore og selve filen (billede eller PDF) i Storage.
//
// En kvittering er ét køb (butik, dato, fil, reklamationsret) med et eller
// flere produkter i listen `produkter`. Se datamodellen i PLAN.md.
//
// Kvitteringen ligger under husstanden: husstande/{id}/kvitteringer/{id},
// og filen under samme sti i Storage. Så sørger de samme sikkerhedsregler
// for, at kun husstandens medlemmer kan se både data og fil.

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { httpsCallable } from 'firebase/functions';

import { db, storage, functions } from './firebase';
import { beregnUdloeb } from './frister';

export const KATEGORIER = [
  'Elektronik',
  'Hvidevarer',
  'Møbler',
  'Tøj og sko',
  'Sport og fritid',
  'Værktøj og have',
  'Andet',
];

function kvitteringerRef(husstandId) {
  return collection(db, 'husstande', husstandId, 'kvitteringer');
}

// Henter filen fra telefonen som en blob, så Firebase kan uploade den.
// XMLHttpRequest frem for fetch, fordi det er den metode Expo selv anbefaler
// til lokale filer i React Native.
function hentBlob(uri) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.onload = () => resolve(xhr.response);
    xhr.onerror = () => reject(new Error('Kunne ikke læse filen på telefonen.'));
    xhr.responseType = 'blob';
    xhr.open('GET', uri, true);
    xhr.send(null);
  });
}

// Uploader billede eller PDF og returnerer, hvor den ligger.
export async function uploadFil(husstandId, fil) {
  const erPdf = fil.mimeType === 'application/pdf';
  const contentType = fil.mimeType || 'image/jpeg';
  const endelse = erPdf ? 'pdf' : contentType.split('/')[1] || 'jpg';
  // Tidsstempel + tilfældigt suffiks, så to filer aldrig får samme navn.
  const filnavn = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${endelse}`;
  const filSti = `husstande/${husstandId}/kvitteringer/${filnavn}`;

  const blob = await hentBlob(fil.uri);
  try {
    await uploadBytes(ref(storage, filSti), blob, { contentType });
  } finally {
    // Frigiver hukommelsen i React Native, når blob'en er brugt.
    blob.close?.();
  }

  const filUrl = await getDownloadURL(ref(storage, filSti));
  return { filUrl, filSti, filType: erPdf ? 'pdf' : 'billede' };
}

// Sletter en fil, der er uploadet, men ikke blev brugt - fx når brugeren
// vælger et andet billede, efter AI'en har læst det første.
export async function sletFil(filSti) {
  await deleteObject(ref(storage, filSti));
}

// Et kort, tilfældigt id til et produkt. Produkterne ligger i en liste i
// kvitteringen og har derfor ikke deres eget Firestore-id, men skal kunne
// kendes igen, fx når en påmindelse åbner dem.
export function nytProduktId() {
  return Math.random().toString(36).slice(2, 10);
}

// Gør formularens felter klar til databasen og beregner fristen for hvert
// produkt: reklamationsretten er fælles for købet, garantien er pr. vare.
function tilDokument(felter) {
  const produkter = felter.produkter.map((produkt) => ({
    id: produkt.id || nytProduktId(),
    titel: produkt.titel,
    antal: produkt.antal || 1,
    beloeb: produkt.beloeb ?? null,
    kategori: produkt.kategori,
    garantiMaaneder: produkt.garantiMaaneder || 0,
    udloeber: Timestamp.fromDate(
      beregnUdloeb(felter.koebsdato, felter.reklamationMaaneder, produkt.garantiMaaneder)
    ),
  }));

  return {
    butik: felter.butik || null,
    koebsdato: Timestamp.fromDate(felter.koebsdato),
    total: felter.total ?? null,
    valuta: 'DKK',
    reklamationMaaneder: felter.reklamationMaaneder,
    noter: felter.noter || null,
    produkter,
  };
}

export async function gemKvittering(husstandId, uid, felter, fil) {
  const dokument = {
    ...tilDokument(felter),
    filUrl: fil?.filUrl ?? null,
    filSti: fil?.filSti ?? null,
    filType: fil?.filType ?? null,
    // true, når AI'en har udfyldt felterne og brugeren har gemt dem. Gør
    // det muligt at tælle, hvor mange kvitteringer AI'en hjælper med.
    aiForeslaaet: Boolean(felter.aiForeslaaet),
    tilfoejetAf: uid,
    oprettet: serverTimestamp(),
  };

  const nyRef = await addDoc(kvitteringerRef(husstandId), dokument);
  return nyRef.id;
}

// Opdaterer felterne. Er der valgt en ny fil, erstatter den den gamle.
export async function opdaterKvittering(husstandId, kvittering, felter, nyFil) {
  const aendringer = tilDokument(felter);
  if (nyFil) {
    Object.assign(aendringer, nyFil);
  }

  await updateDoc(doc(db, 'husstande', husstandId, 'kvitteringer', kvittering.id), aendringer);

  if (nyFil && kvittering.filSti) {
    await deleteObject(ref(storage, kvittering.filSti)).catch(() => {});
  }
}

// Flytter filen til en anden husstand på serveren (Cloud Function flytFil).
// Filens sti afgør, hvem der må åbne den, så den skal følge med, når en
// kvittering deles med eller tages ud af den fælles husstand.
const flytFilKald = httpsCallable(functions, 'flytFil');

export async function flytFil(fil, tilHusstandId) {
  const { data } = await flytFilKald({ filSti: fil.filSti, tilHusstandId });
  const filUrl = await getDownloadURL(ref(storage, data.filSti));
  return { ...fil, filSti: data.filSti, filUrl };
}

// Flytter en kvittering til en anden husstand (privat <-> fælles) med samme
// id, så påmindelser og links stadig peger på den. Den skrives i den nye
// husstand, før den slettes i den gamle, så den aldrig forsvinder helt.
export async function flytKvittering(kvittering, tilHusstandId, felter, fil) {
  const dokument = {
    ...tilDokument(felter),
    filUrl: fil?.filUrl ?? null,
    filSti: fil?.filSti ?? null,
    filType: fil?.filType ?? null,
    aiForeslaaet: Boolean(kvittering.aiForeslaaet),
    tilfoejetAf: kvittering.tilfoejetAf,
    oprettet: Timestamp.fromDate(kvittering.oprettet),
  };
  await setDoc(doc(db, 'husstande', tilHusstandId, 'kvitteringer', kvittering.id), dokument);
  await deleteDoc(doc(db, 'husstande', kvittering.husstandId, 'kvitteringer', kvittering.id));
}

export async function sletKvittering(husstandId, kvittering) {
  await deleteDoc(doc(db, 'husstande', husstandId, 'kvitteringer', kvittering.id));
  // Filen slettes bagefter. Mislykkes det, er kvitteringen væk fra appen
  // alligevel, og en efterladt fil er bedre end en kvittering uden fil.
  if (kvittering.filSti) {
    await deleteObject(ref(storage, kvittering.filSti)).catch(() => {});
  }
}

// Firestore-dokumentet med datoer som almindelige Date-objekter. husstandId
// kommer med, fordi appen viser kvitteringer fra både den private og den
// fælles husstand, og ændringer skal skrives det rigtige sted.
function fraDokument(snapshot, husstandId) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    husstandId,
    ...data,
    koebsdato: data.koebsdato?.toDate() ?? null,
    oprettet: data.oprettet?.toDate() ?? new Date(),
    produkter: (data.produkter ?? []).map((produkt) => ({
      ...produkt,
      udloeber: produkt.udloeber?.toDate() ?? null,
    })),
  };
}

// Lytter på alle husstandens kvitteringer, nyeste køb først.
export function lytTilKvitteringer(husstandId, vedAendring, vedFejl) {
  return onSnapshot(
    query(kvitteringerRef(husstandId), orderBy('koebsdato', 'desc')),
    (snapshot) => vedAendring(snapshot.docs.map((d) => fraDokument(d, husstandId))),
    vedFejl
  );
}
