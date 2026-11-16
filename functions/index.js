// functions/index.js
// Kvits Cloud Functions.
// Her ligger alt, der kræver hemmelige nøgler (Claude, Stripe) eller ikke må styres af appen selv
// (fx at sætte en husstand til premium). Functions kommer til fase for fase, se PLAN.md:
//   fase 5: laesKvittering    – Claude læser kvitteringen
//   fase 6: opretHusstand, tilmeldHusstand, forladHusstand, flytFil – fælles husstand
//   fase 7: stripeWebhook     – Stripe låser premium op
//   fase 8: spoergKvit        – spørg Kvit (premium)
const { setGlobalOptions } = require('firebase-functions/options');
const { onCall, HttpsError } = require('firebase-functions/https');
const { defineSecret } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
const Anthropic = require('@anthropic-ai/sdk');

initializeApp();

// Alle functions kører i EU og maks. 10 instanser, så en fejl ikke kan løbe op i store regninger.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

// Nøglen ligger i Google Secret Manager og aldrig i koden eller appen.
// Sættes med: npx firebase functions:secrets:set ANTHROPIC_API_KEY
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');

// Testfunktion fra fase 0: bekræfter at appen kan kalde Functions som logget ind bruger.
exports.ping = onCall((request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Du skal være logget ind.');
  }
  return { ok: true, uid: request.auth.uid, time: new Date().toISOString() };
});

// ---------------------------------------------------------------------------
// Fase 5: laesKvittering
// ---------------------------------------------------------------------------
// Appen uploader kvitteringen til Storage og kalder denne funktion med stien.
// Funktionen henter filen, sender den til Claude og får felterne tilbage som
// JSON. Svaret er kun et forslag: appen viser det i formularen, og brugeren
// retter og gemmer selv. AI'en skriver aldrig selv i databasen.

// Samme liste som KATEGORIER i app/services/kvitteringer.js - ret begge steder.
const KATEGORIER = [
  'Elektronik',
  'Hvidevarer',
  'Møbler',
  'Tøj og sko',
  'Sport og fritid',
  'Værktøj og have',
  'Andet',
];

// Producentgaranti og reklamationsret er hele måneder. Appen har knapper til
// de almindelige værdier og "Speciel …" til resten, så AI'en må foreslå
// det, kvitteringen faktisk siger.

// Claude Opus 5.5 på lav "effort": det er en ren aflæsning, så modellen skal
// ikke tænke længe, men den skal kunne læse krøllede fotos og danske kvitteringer.
const MODEL = 'claude-opus-5-5';

// Billedformater, Claude kan læse. iPhones HEIC er ikke med, men billedvælgeren
// i appen gemmer altid som JPEG.
const BILLEDTYPER = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
// Claude tager imod billeder på op til 5 MB.
const MAKS_BILLEDE_BYTES = 5 * 1024 * 1024;

// Tal, der må mangle på kvitteringen.
const TAL_ELLER_NULL = { anyOf: [{ type: 'number' }, { type: 'null' }] };

// Én linje på kvitteringen. Også linjer, der ikke er varer (fragt, gebyr),
// kommer med, så brugeren kan se dem i appen og selv slå dem til.
const LINJE_SKEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['titel', 'antal', 'beloeb', 'erVare', 'kategori', 'garantiMaaneder', 'garantiBegrundelse'],
  properties: {
    titel: {
      type: 'string',
      description: 'Kort, læsbart navn på linjen, fx "Logitech G PRO X Wireless headset".',
    },
    antal: { type: 'integer', description: 'Antal stk. på linjen (1 hvis det ikke står).' },
    beloeb: {
      ...TAL_ELLER_NULL,
      description: 'Pris pr. stk. i kroner INKL. moms. null hvis den ikke fremgår.',
    },
    erVare: {
      type: 'boolean',
      description:
        'true for en fysisk vare med garanti/reklamationsret. false for fragt, levering, gebyrer, pant, rabat, betalingslinjer og ydelser.',
    },
    kategori: { type: 'string', enum: KATEGORIER },
    garantiMaaneder: {
      type: 'integer',
      description: 'Producentgaranti i måneder ud over reklamationsretten. 0 hvis ingen.',
    },
    garantiBegrundelse: {
      type: 'string',
      description: 'Én kort sætning på dansk om, hvorfor garantien er sat som den er.',
    },
  },
};

// Svaret skal følge dette skema. Structured outputs garanterer, at det er
// gyldig JSON med præcis disse felter, så appen ikke skal gætte.
const SVAR_SKEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'erKvittering',
    'butik',
    'koebsdato',
    'total',
    'reklamationMaaneder',
    'reklamationBegrundelse',
    'linjer',
  ],
  properties: {
    erKvittering: {
      type: 'boolean',
      description: 'true hvis filen er en kvittering, faktura eller ordrebekræftelse på et køb.',
    },
    butik: {
      anyOf: [{ type: 'string' }, { type: 'null' }],
      description: 'Butikkens navn, fx "Proshop". null hvis det ikke fremgår.',
    },
    koebsdato: {
      anyOf: [{ type: 'string', format: 'date' }, { type: 'null' }],
      description: 'Købs- eller fakturadato som ÅÅÅÅ-MM-DD. null hvis den ikke fremgår.',
    },
    total: {
      ...TAL_ELLER_NULL,
      description: 'Beløb i alt inkl. moms i kroner. null hvis det ikke fremgår.',
    },
    reklamationMaaneder: {
      type: 'integer',
      description:
        'Reklamationsret i måneder: det kvitteringen selv nævner, ellers 24.',
    },
    reklamationBegrundelse: {
      type: 'string',
      description: 'Én kort sætning på dansk om, hvorfor reklamationsretten er sat som den er.',
    },
    linjer: { type: 'array', items: LINJE_SKEMA },
  },
};

const SYSTEM = `Du aflæser danske kvitteringer og fakturaer for appen Kvit, som holder styr på garanti og reklamationsret.

Tag alle linjer på kvitteringen med, også fragt, gebyrer og betaling, men marker kun fysiske varer med erVare: true.
Gæt ikke: står butik, dato eller beløb ikke på kvitteringen, så brug null.
Datoer på danske kvitteringer skrives typisk DD-MM-ÅÅÅÅ eller DD.MM.ÅÅ - returnér dem som ÅÅÅÅ-MM-DD.

Beløb skal altid være inkl. moms. Nogle fakturaer viser linjerne uden moms og lægger 25 % moms
til til sidst - så skal du lægge 25 % til hver linjepris. Er linjerne allerede inkl. moms, så brug dem som de står.

Reklamationsret: forbrugere har 24 måneder. Nævner kvitteringen selv en anden reklamationsret
(fx "1 års reklamationsret"), så brug den.

Producentgaranti er noget andet end reklamationsretten. Sæt garantiMaaneder til 0, medmindre kvitteringen
selv nævner en længere garanti, eller producenten er almindelig kendt for at give en længere garanti på netop
den type vare. Vær hellere for forsigtig end for optimistisk: brugeren ser forslaget og kan rette det.

Er filen ikke en kvittering, så sæt erKvittering til false og returnér en tom liste af linjer.`;

// Henter filen fra Storage og laver den om til det, Claude skal have.
async function hentFilTilClaude(filSti) {
  const fil = getStorage().bucket().file(filSti);
  const [findes] = await fil.exists();
  if (!findes) {
    throw new HttpsError('not-found', 'Filen findes ikke.');
  }

  const [metadata] = await fil.getMetadata();
  const contentType = metadata.contentType;
  const [indhold] = await fil.download();
  const data = indhold.toString('base64');

  if (contentType === 'application/pdf') {
    return {
      filType: 'pdf',
      blok: { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } },
    };
  }
  if (BILLEDTYPER.includes(contentType)) {
    if (indhold.length > MAKS_BILLEDE_BYTES) {
      throw new HttpsError('invalid-argument', 'Billedet er for stort til at blive læst automatisk.');
    }
    return {
      filType: 'billede',
      blok: { type: 'image', source: { type: 'base64', media_type: contentType, data } },
    };
  }
  throw new HttpsError('invalid-argument', 'Filtypen kan ikke læses automatisk.');
}

exports.laesKvittering = onCall(
  { secrets: [ANTHROPIC_API_KEY], timeoutSeconds: 120, memory: '512MiB' },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Du skal være logget ind.');
    }
    const uid = request.auth.uid;
    const filSti = request.data?.filSti;

    // Stien skal pege på en kvitteringsfil i en husstand ...
    const match = /^husstande\/([^/]+)\/kvitteringer\/[^/]+$/.exec(filSti ?? '');
    if (!match) {
      throw new HttpsError('invalid-argument', 'Ugyldig filsti.');
    }
    const husstandId = match[1];

    // ... som brugeren er medlem af. Functions kører med admin-rettigheder og
    // springer security rules over, så tjekket skal laves her.
    const db = getFirestore();
    const husstand = await db.collection('husstande').doc(husstandId).get();
    if (!husstand.exists || !husstand.data().medlemmer?.includes(uid)) {
      throw new HttpsError('permission-denied', 'Du har ikke adgang til den fil.');
    }

    const { filType, blok } = await hentFilTilClaude(filSti);

    const client = new Anthropic({ apiKey: ANTHROPIC_API_KEY.value() });
    const start = Date.now();

    let svar;
    try {
      svar = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        system: SYSTEM,
        output_config: {
          effort: 'low',
          format: { type: 'json_schema', schema: SVAR_SKEMA },
        },
        // Afviser modellen af sikkerhedshensyn (meget usandsynligt for en
        // kvittering), prøver API'et automatisk igen med en anden model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        messages: [
          {
            role: 'user',
            content: [blok, { type: 'text', text: 'Aflæs denne kvittering.' }],
          },
        ],
      });
    } catch (fejl) {
      console.error('Claude-kald fejlede', fejl);
      if (fejl instanceof Anthropic.RateLimitError) {
        throw new HttpsError('resource-exhausted', 'For mange forespørgsler. Prøv igen om lidt.');
      }
      throw new HttpsError('unavailable', 'Kvit kunne ikke læse kvitteringen lige nu.');
    }
    const ms = Date.now() - start;

    // Tid og token-forbrug gemmes for hver kvittering, så budgettet i
    // rapporten bygger på rigtige tal. Samlingen kan kun læses fra konsollen
    // (der er ingen regel for den i firestore.rules, så appen har ikke adgang).
    await db
      .collection('aiForbrug')
      .add({
        funktion: 'laesKvittering',
        husstandId,
        uid,
        model: svar.model,
        filType,
        inputTokens: svar.usage.input_tokens,
        outputTokens: svar.usage.output_tokens,
        ms,
        stopReason: svar.stop_reason,
        tidspunkt: FieldValue.serverTimestamp(),
      })
      .catch((fejl) => console.error('Kunne ikke gemme forbrug', fejl));

    if (svar.stop_reason !== 'end_turn') {
      console.warn('Uventet stop_reason', svar.stop_reason, svar.stop_details);
      throw new HttpsError('internal', 'Kvit kunne ikke læse kvitteringen. Udfyld felterne selv.');
    }

    const tekst = svar.content.find((b) => b.type === 'text')?.text;
    try {
      return JSON.parse(tekst);
    } catch {
      console.error('Svaret var ikke gyldig JSON', tekst);
      throw new HttpsError('internal', 'Kvit kunne ikke læse kvitteringen. Udfyld felterne selv.');
    }
  }
);

// ---------------------------------------------------------------------------
// Fase 6: Fælles husstand
// ---------------------------------------------------------------------------
// Hver bruger har sin egen, private husstand (oprettes i appen ved første
// login) og kan derudover være medlem af én fælles husstand. Ved hver
// kvittering vælger brugeren, om den skal deles med den fælles husstand.
//
// Oprettelse, tilmelding og udmeldelse sker her og ikke i appen, fordi de
// ændrer andres data (medlemslisten) og kræver, at koden er rigtig. Functions
// kører med admin-rettigheder, så reglerne i firestore.rules gælder ikke her -
// derfor tjekker hver funktion selv, hvem der kalder.

// Tegn uden forvekslinger (ingen 0/O og 1/I/L) - samme som i appen.
const KODE_TEGN = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
// En husstand er en familie eller et bofællesskab, ikke en hel opgang.
const MAKS_MEDLEMMER = 8;

function lavInvitationskode() {
  let kode = '';
  for (let i = 0; i < 6; i += 1) {
    kode += KODE_TEGN[Math.floor(Math.random() * KODE_TEGN.length)];
  }
  return kode;
}

// Dansk ejefald: "Jakobs husstand", men "Jonas' husstand".
function ejefald(navn) {
  return /[sxz]$/i.test(navn) ? `${navn}'` : `${navn}s`;
}

function kraevLogin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Du skal være logget ind.');
  }
  return request.auth.uid;
}

async function hentProfil(db, uid) {
  const profil = await db.collection('brugere').doc(uid).get();
  if (!profil.exists) {
    throw new HttpsError('failed-precondition', 'Din profil findes ikke.');
  }
  return profil.data();
}

// En kode, som ingen anden fælles husstand bruger. Med 31^6 (ca. 900 mio.)
// muligheder er en kollision usandsynlig, men det koster kun et opslag at tjekke.
async function unikKode(db) {
  for (let forsoeg = 0; forsoeg < 5; forsoeg += 1) {
    const kode = lavInvitationskode();
    const findes = await db.collection('husstande').where('invitationskode', '==', kode).limit(1).get();
    if (findes.empty) return kode;
  }
  throw new HttpsError('internal', 'Kunne ikke lave en ny kode. Prøv igen.');
}

// Opretter en fælles husstand med brugeren som ejer og eneste medlem.
exports.opretHusstand = onCall(async (request) => {
  const uid = kraevLogin(request);
  const db = getFirestore();
  const profil = await hentProfil(db, uid);

  if (profil.faellesHusstandId) {
    throw new HttpsError('failed-precondition', 'Du er allerede med i en husstand. Forlad den først.');
  }

  const navn = String(request.data?.navn ?? '').trim() || `${ejefald(profil.navn)} husstand`;
  const husstandRef = db.collection('husstande').doc();
  const batch = db.batch();
  batch.set(husstandRef, {
    navn: navn.slice(0, 60),
    type: 'faelles',
    ejerId: uid,
    medlemmer: [uid],
    medlemsnavne: { [uid]: profil.navn },
    invitationskode: await unikKode(db),
    premium: false,
    oprettet: FieldValue.serverTimestamp(),
  });
  batch.update(db.collection('brugere').doc(uid), { faellesHusstandId: husstandRef.id });
  await batch.commit();

  return { husstandId: husstandRef.id };
});

// Melder brugeren ind i den fælles husstand, der har koden.
exports.tilmeldHusstand = onCall(async (request) => {
  const uid = kraevLogin(request);
  const kode = String(request.data?.kode ?? '').trim().toUpperCase().replace(/\s/g, '');
  if (!/^[A-Z0-9]{6}$/.test(kode)) {
    throw new HttpsError('invalid-argument', 'Koden skal være på 6 tegn.');
  }

  const db = getFirestore();
  const fundne = await db
    .collection('husstande')
    .where('invitationskode', '==', kode)
    .where('type', '==', 'faelles')
    .limit(1)
    .get();
  if (fundne.empty) {
    throw new HttpsError('not-found', 'Der findes ingen husstand med den kode.');
  }
  const husstandRef = fundne.docs[0].ref;
  const profilRef = db.collection('brugere').doc(uid);

  // Transaktion, så to, der melder sig ind samtidig, ikke overskriver hinanden.
  await db.runTransaction(async (tx) => {
    const [husstand, profil] = await Promise.all([tx.get(husstandRef), tx.get(profilRef)]);
    if (!profil.exists) {
      throw new HttpsError('failed-precondition', 'Din profil findes ikke.');
    }
    const eksisterende = profil.data().faellesHusstandId;
    if (eksisterende === husstandRef.id) return;
    if (eksisterende) {
      throw new HttpsError('failed-precondition', 'Du er allerede med i en husstand. Forlad den først.');
    }
    const medlemmer = husstand.data().medlemmer ?? [];
    if (medlemmer.length >= MAKS_MEDLEMMER) {
      throw new HttpsError('resource-exhausted', `Husstanden har allerede ${MAKS_MEDLEMMER} medlemmer.`);
    }

    tx.update(husstandRef, {
      medlemmer: FieldValue.arrayUnion(uid),
      [`medlemsnavne.${uid}`]: profil.data().navn,
    });
    tx.update(profilRef, { faellesHusstandId: husstandRef.id });
  });

  return { husstandId: husstandRef.id };
});

// Melder brugeren ud af den fælles husstand. Delte kvitteringer bliver i
// husstanden, så de andre medlemmer ikke mister dem. Er brugeren den sidste,
// slettes husstanden med alle kvitteringer og filer.
exports.forladHusstand = onCall(async (request) => {
  const uid = kraevLogin(request);
  const db = getFirestore();
  const profilRef = db.collection('brugere').doc(uid);
  const profil = await hentProfil(db, uid);
  const husstandId = profil.faellesHusstandId;
  if (!husstandId) return { ok: true };

  const husstandRef = db.collection('husstande').doc(husstandId);
  let sidste = false;

  await db.runTransaction(async (tx) => {
    const husstand = await tx.get(husstandRef);
    tx.update(profilRef, { faellesHusstandId: FieldValue.delete() });
    if (!husstand.exists) return;

    const tilbage = (husstand.data().medlemmer ?? []).filter((m) => m !== uid);
    if (tilbage.length === 0) {
      sidste = true;
      return;
    }
    tx.update(husstandRef, {
      medlemmer: FieldValue.arrayRemove(uid),
      [`medlemsnavne.${uid}`]: FieldValue.delete(),
      // Går ejeren, overtager det medlem, der har været med længst.
      ...(husstand.data().ejerId === uid ? { ejerId: tilbage[0] } : {}),
    });
  });

  if (sidste) {
    await getStorage().bucket().deleteFiles({ prefix: `husstande/${husstandId}/` });
    await db.recursiveDelete(husstandRef);
  }
  return { ok: true };
});

// Flytter en kvitterings fil til en anden husstand, brugeren er medlem af.
// Bruges, når en kvittering deles med (eller tages ud af) den fælles husstand:
// filens sti afgør, hvem der må åbne den (storage.rules), så den skal med.
exports.flytFil = onCall(async (request) => {
  const uid = kraevLogin(request);
  const filSti = String(request.data?.filSti ?? '');
  const tilHusstandId = String(request.data?.tilHusstandId ?? '');

  const match = /^husstande\/([^/]+)\/kvitteringer\/([^/]+)$/.exec(filSti);
  if (!match || !tilHusstandId) {
    throw new HttpsError('invalid-argument', 'Ugyldig filsti.');
  }
  const [, fraHusstandId, filnavn] = match;
  if (fraHusstandId === tilHusstandId) return { filSti };

  const db = getFirestore();
  const [fra, til] = await Promise.all([
    db.collection('husstande').doc(fraHusstandId).get(),
    db.collection('husstande').doc(tilHusstandId).get(),
  ]);
  for (const husstand of [fra, til]) {
    if (!husstand.exists || !husstand.data().medlemmer?.includes(uid)) {
      throw new HttpsError('permission-denied', 'Du har ikke adgang til begge husstande.');
    }
  }

  const nySti = `husstande/${tilHusstandId}/kvitteringer/${filnavn}`;
  await getStorage().bucket().file(filSti).move(nySti);
  return { filSti: nySti };
});
