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
const { initializeApp } = require('firebase-admin/app');

initializeApp();

// Alle functions kører i EU og maks. 10 instanser, så en fejl ikke kan løbe op i store regninger.
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

// Testfunktion fra fase 0: bekræfter at appen kan kalde Functions som logget ind bruger.
exports.ping = onCall((request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Du skal være logget ind.');
  }
  return { ok: true, uid: request.auth.uid, time: new Date().toISOString() };
});
