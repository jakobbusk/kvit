// services/bruger.js
// Login, konto og husstand mod Firebase.
//
// Kvitteringer hører til en husstand og ikke til den enkelte bruger, fordi
// det er husstanden, der deler køb, garantier og frister. Derfor får hver ny
// bruger sin egen husstand med det samme. I fase 6 kan man i stedet melde
// sig ind i en anden husstand med en invitationskode.
//
// Datamodellen er beskrevet i PLAN.md, og firestore.rules sikrer, at kun
// husstandens medlemmer kan læse dens data.

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';

import { httpsCallable } from 'firebase/functions';

import { auth, db, functions } from './firebase';

// Tegn uden forvekslinger (ingen 0/O og 1/I/L), så koden kan læses højt.
const KODE_TEGN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

// Standardtidspunkt for påmindelser. Ved test af Bilagsmatch foretrak
// brugeren morgenen frem for kl. 16, og det kan ændres i Profil.
export const STANDARD_PAAMINDELSE_TIME = 9;

// Laver en kode på seks tegn til at invitere andre ind i husstanden.
// Math.random er godt nok til en prototype. Om koden er unik, tjekkes først,
// når nogen bruger den (fase 6).
function lavInvitationskode() {
  let kode = '';
  for (let i = 0; i < 6; i += 1) {
    kode += KODE_TEGN[Math.floor(Math.random() * KODE_TEGN.length)];
  }
  return kode;
}

// Dansk ejefald: "Jakobs husstand", men "Jonas' husstand" og "Max' husstand".
function ejefald(navn) {
  return /[sxz]$/i.test(navn) ? `${navn}'` : `${navn}s`;
}

// Opretter en husstand med brugeren som eneste medlem og knytter brugeren til den.
// Begge dokumenter skrives i én batch: enten lykkes begge, eller ingen af dem.
// Det kræves også af firestore.rules, som tjekker husstanden i samme skrivning.
export async function opretHusstand(bruger, navn) {
  const husstandRef = doc(collection(db, 'husstande'));
  const batch = writeBatch(db);

  batch.set(husstandRef, {
    navn: `${ejefald(navn)} husstand`,
    ejerId: bruger.uid,
    medlemmer: [bruger.uid],
    invitationskode: lavInvitationskode(),
    premium: false,
    oprettet: serverTimestamp(),
  });

  batch.set(doc(db, 'brugere', bruger.uid), {
    navn,
    email: bruger.email,
    husstandId: husstandRef.id,
    paamindelseTime: STANDARD_PAAMINDELSE_TIME,
    oprettet: serverTimestamp(),
  });

  await batch.commit();
  return husstandRef.id;
}

export async function opretKonto({ navn, email, adgangskode }) {
  const { user } = await createUserWithEmailAndPassword(auth, email, adgangskode);

  try {
    await updateProfile(user, { displayName: navn });
    await opretHusstand(user, navn);
  } catch (fejl) {
    // Uden husstand kan kontoen ikke bruges til noget. Den slettes igen, så
    // brugeren kan prøve forfra med samme e-mail i stedet for at sidde fast.
    await user.delete().catch(() => {});
    throw fejl;
  }
}

export async function logInd(email, adgangskode) {
  await signInWithEmailAndPassword(auth, email, adgangskode);
}

export async function logUd() {
  await signOut(auth);
}

export async function nulstilAdgangskode(email) {
  await sendPasswordResetEmail(auth, email);
}

// Gemmer, hvornår på dagen brugeren vil have påmindelser (time 0-23).
// Ligger i profilen og ikke på telefonen, så valget følger med til en ny telefon.
export async function gemPaamindelseTime(uid, time) {
  await updateDoc(doc(db, 'brugere', uid), { paamindelseTime: time });
}

// Lytter på brugerens profil. Kaldes igen ved hver ændring, og returnerer en
// funktion der stopper lytningen - ligesom cleanup i useEffect.
export function lytTilProfil(uid, vedAendring, vedFejl) {
  return onSnapshot(
    doc(db, 'brugere', uid),
    (snapshot) => vedAendring(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null),
    vedFejl
  );
}

// Lytter på husstanden, så fx et nyt medlem dukker op uden at genstarte appen.
export function lytTilHusstand(husstandId, vedAendring, vedFejl) {
  return onSnapshot(
    doc(db, 'husstande', husstandId),
    (snapshot) => vedAendring(snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null),
    vedFejl
  );
}

// ---------- Fælles husstand (fase 6) ----------
// Ændringer i medlemslisten sker på serveren (Cloud Functions), fordi de
// rører andres data og kræver, at koden er rigtig. Appen lytter bare på
// profilen og opdager selv, når faellesHusstandId ændrer sig.

export async function opretFaellesHusstand(navn) {
  await httpsCallable(functions, 'opretHusstand')({ navn });
}

export async function tilmeldHusstand(kode) {
  await httpsCallable(functions, 'tilmeldHusstand')({ kode });
}

export async function forladHusstand() {
  await httpsCallable(functions, 'forladHusstand')({});
}

// Firebase' fejlkoder oversat til noget, brugeren kan handle på.
export function fejlTekst(fejl) {
  switch (fejl?.code) {
    case 'auth/invalid-email':
      return 'E-mailadressen er ikke gyldig.';
    case 'auth/missing-password':
      return 'Skriv en adgangskode.';
    case 'auth/weak-password':
      return 'Adgangskoden skal være på mindst 6 tegn.';
    case 'auth/email-already-in-use':
      return 'Der findes allerede en konto med den e-mail. Log ind i stedet.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Forkert e-mail eller adgangskode.';
    case 'auth/too-many-requests':
      return 'For mange forsøg. Vent lidt, og prøv igen.';
    case 'auth/network-request-failed':
    case 'unavailable':
      return 'Ingen forbindelse. Tjek internettet, og prøv igen.';
    case 'permission-denied':
      return 'Du har ikke adgang til de data.';
    // Fejl fra vores egne Cloud Functions har allerede en dansk besked.
    case 'functions/not-found':
    case 'functions/failed-precondition':
    case 'functions/invalid-argument':
    case 'functions/resource-exhausted':
    case 'functions/permission-denied':
      return fejl.message;
    default:
      return 'Noget gik galt. Prøv igen.';
  }
}
