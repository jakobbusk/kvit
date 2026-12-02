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

// Returnerer AI'ens aflæsning af kvitteringen: købet (butik, dato, total,
// reklamationsret) og alle linjer med erVare, antal, pris, kategori og
// garantiforslag. Se skemaet i functions/index.js.
export async function laesKvittering(filSti) {
  const { data } = await laes({ filSti });
  return data;
}

// Spørg Kvit: et spørgsmål om brugerens egne kvitteringer. historik er de
// forrige beskeder i samtalen ({ rolle: 'bruger' | 'kvit', tekst }), så man
// kan stille opfølgende spørgsmål. Returnerer { svar, kilder: [{ kvitteringId,
// produktId }] } - de produkter, svaret bygger på.
const spoerg = httpsCallable(functions, 'spoergKvit', { timeout: 120000 });

export async function spoergKvit(spoergsmaal, historik) {
  const { data } = await spoerg({ spoergsmaal, historik });
  return data;
}
