// functions/index.js
// Kvits Cloud Functions.
// Her ligger alt, der kræver hemmelige nøgler (Claude, Stripe) eller ikke må styres af appen selv
// (fx at sætte en husstand til premium). Functions kommer til fase for fase, se PLAN.md:
//   fase 5: laesKvittering    – Claude læser kvitteringen
//   fase 6: tilmeldHusstand   – tilmeld husstand med invitationskode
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

// Samme valg som GARANTI_VALG i app/screens/TilfoejScreen.js.
const GARANTI_MAANEDER = [0, 36, 60, 120];

// Claude Opus 5.5 på lav "effort": det er en ren aflæsning, så modellen skal
// ikke tænke længe, men den skal kunne læse krøllede fotos og danske kvitteringer.
const MODEL = 'claude-opus-5-5';

// Billedformater, Claude kan læse. iPhones HEIC er ikke med, men billedvælgeren
// i appen gemmer altid som JPEG.
const BILLEDTYPER = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
// Claude tager imod billeder på op til 5 MB.
const MAKS_BILLEDE_BYTES = 5 * 1024 * 1024;

// Svaret skal følge dette skema. Structured outputs garanterer, at det er
// gyldig JSON med præcis disse felter, så appen ikke skal gætte.
const SVAR_SKEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'erKvittering',
    'titel',
    'butik',
    'koebsdato',
    'beloeb',
    'kategori',
    'garantiMaaneder',
    'garantiBegrundelse',
  ],
  properties: {
    erKvittering: {
      type: 'boolean',
      description: 'true hvis filen er en kvittering, faktura eller ordrebekræftelse på et køb.',
    },
    titel: {
      type: 'string',
      description:
        'Kort navn på den vare, kvitteringen handler om, fx "Vaskemaskine Bosch Serie 6". Står der flere varer, den dyreste.',
    },
    butik: {
      anyOf: [{ type: 'string' }, { type: 'null' }],
      description: 'Butikkens navn, fx "Elgiganten". null hvis det ikke fremgår.',
    },
    koebsdato: {
      anyOf: [{ type: 'string', format: 'date' }, { type: 'null' }],
      description: 'Købsdato som ÅÅÅÅ-MM-DD. null hvis den ikke fremgår.',
    },
    beloeb: {
      anyOf: [{ type: 'number' }, { type: 'null' }],
      description: 'Pris i kroner inkl. moms for varen i titel. null hvis den ikke fremgår.',
    },
    kategori: { type: 'string', enum: KATEGORIER },
    garantiMaaneder: {
      type: 'integer',
      enum: GARANTI_MAANEDER,
      description: 'Producentgaranti i måneder ud over den lovpligtige reklamationsret.',
    },
    garantiBegrundelse: {
      type: 'string',
      description: 'Én kort sætning på dansk om, hvorfor garantien er sat som den er.',
    },
  },
};

const SYSTEM = `Du aflæser danske kvitteringer for appen Kvit, som holder styr på garanti og reklamationsret.

Udfyld felterne ud fra filen. Gæt ikke: står butik, dato eller beløb ikke på kvitteringen, så brug null.
Datoer på danske kvitteringer skrives typisk DD-MM-ÅÅÅÅ eller DD.MM.ÅÅ - returnér dem som ÅÅÅÅ-MM-DD.

Producentgaranti er noget andet end de 2 års reklamationsret, som altid gælder i Danmark.
Sæt garantiMaaneder til 0, medmindre kvitteringen selv nævner en længere garanti (fx "5 års garanti"),
eller producenten er almindelig kendt for at give en længere garanti på netop den type vare.
Vær hellere for forsigtig end for optimistisk: brugeren ser forslaget og kan rette det.

Er filen ikke en kvittering, så sæt erKvittering til false og udfyld resten så godt det giver mening.`;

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
