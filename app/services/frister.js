// services/frister.js
// Beregning og visning af garanti- og reklamationsfrister.
//
// I Danmark har man som forbruger 2 års reklamationsret på alle varer
// (købeloven § 83). Nogle producenter giver derudover en længere garanti,
// fx 3 eller 5 år på hvidevarer. Den frist, der betyder noget for brugeren,
// er den der udløber sidst - så det er den, appen viser og minder om.
//
// Funktionerne her er rene beregninger uden Firebase, så de kan bruges
// alle steder i appen og testes for sig.

export const REKLAMATIONSRET_MAANEDER = 24;

// Antal dage før udløb, hvor en frist regnes som "snart". Samme grænse
// bruges senere til påmindelserne i fase 4.
export const SNART_DAGE = 30;

const MAANEDER = [
  'jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.',
  'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.',
];

// Lægger et antal måneder til en dato. Den 31. januar + 1 måned bliver den
// sidste dag i februar og ikke 3. marts, som Date ellers ville give.
export function laegMaanederTil(dato, maaneder) {
  const resultat = new Date(dato.getFullYear(), dato.getMonth() + maaneder, 1);
  const sidsteDag = new Date(resultat.getFullYear(), resultat.getMonth() + 1, 0).getDate();
  resultat.setDate(Math.min(dato.getDate(), sidsteDag));
  return resultat;
}

// Den seneste af reklamationsret og producentgaranti.
export function beregnUdloeb(koebsdato, reklamationMaaneder, garantiMaaneder) {
  const laengste = Math.max(reklamationMaaneder || 0, garantiMaaneder || 0);
  return laegMaanederTil(koebsdato, laengste);
}

// Hele dage fra i dag til datoen. Negativt tal betyder, at datoen er passeret.
export function dageTil(dato) {
  const idag = new Date();
  idag.setHours(0, 0, 0, 0);
  const slut = new Date(dato);
  slut.setHours(0, 0, 0, 0);
  return Math.round((slut - idag) / (24 * 60 * 60 * 1000));
}

// Status til badges og sortering: 'udloebet', 'snart' eller 'aktiv'.
export function fristStatus(udloeber) {
  const dage = dageTil(udloeber);
  if (dage < 0) return 'udloebet';
  if (dage <= SNART_DAGE) return 'snart';
  return 'aktiv';
}

// Kort tekst til listen, fx "Udløber om 12 dage" eller "Dækket til 3. mar. 2028".
export function fristTekst(udloeber) {
  const dage = dageTil(udloeber);
  if (dage < 0) return `Udløb ${formaterDato(udloeber)}`;
  if (dage === 0) return 'Udløber i dag';
  if (dage === 1) return 'Udløber i morgen';
  if (dage <= SNART_DAGE) return `Udløber om ${dage} dage`;
  return `Dækket til ${formaterDato(udloeber)}`;
}

// "3. mar. 2028". Formateres i hånden for ikke at afhænge af, hvilke sprog
// telefonens Intl-understøttelse har med.
export function formaterDato(dato) {
  const d = new Date(dato);
  return `${d.getDate()}. ${MAANEDER[d.getMonth()]} ${d.getFullYear()}`;
}

// Datoen som tekst i formularen: ÅÅÅÅ-MM-DD.
export function datoTilTekst(dato) {
  const d = new Date(dato);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

// Læser ÅÅÅÅ-MM-DD fra formularen. Returnerer null, hvis datoen ikke findes
// (fx 2026-02-30), så formularen kan sige det til brugeren.
export function tekstTilDato(tekst) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tekst.trim());
  if (!match) return null;
  const [, aar, maaned, dag] = match.map(Number);
  const dato = new Date(aar, maaned - 1, dag);
  if (dato.getMonth() !== maaned - 1 || dato.getDate() !== dag) return null;
  return dato;
}

// "8.999 kr." - punktum som tusindtalsseparator og komma som decimaltegn.
export function formaterBeloeb(beloeb) {
  if (beloeb == null || Number.isNaN(beloeb)) return '';
  const [hele, decimaler] = Number(beloeb).toFixed(2).split('.');
  const medPunktum = hele.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decimaler === '00' ? `${medPunktum} kr.` : `${medPunktum},${decimaler} kr.`;
}
