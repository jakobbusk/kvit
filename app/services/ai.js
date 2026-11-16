// services/ai.js
// Kald til Kvits AI i Cloud Functions.
//
// Appen taler aldrig selv med Claude. Nøglen ligger kun på serveren, og
// serveren tjekker, at brugeren er logget ind og må se filen. Se
// functions/index.js for selve prompten og skemaet for svaret.

import { httpsCallable } from 'firebase/functions';

import { functions } from './firebase';

// Et foto af en kvittering tager typisk 5-15 sekunder at læse. Grænsen er
// sat højt, så et langsomt netværk ikke giver en fejl, der ikke er en fejl.
const laes = httpsCallable(functions, 'laesKvittering', { timeout: 120000 });

// Returnerer AI'ens forslag til felterne:
// { erKvittering, titel, butik, koebsdato ("ÅÅÅÅ-MM-DD" | null), beloeb,
//   kategori, garantiMaaneder, garantiBegrundelse }
export async function laesKvittering(filSti) {
  const { data } = await laes({ filSti });
  return data;
}
