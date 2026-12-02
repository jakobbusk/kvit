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
// bruges til den første påmindelse.
export const SNART_DAGE = 30;

// Påmindelser sendes 30 og 7 dage før udløb: én i god tid til at nå at
// teste varen, og én sidste chance.
export const PAAMINDELSE_DAGE = [SNART_DAGE, 7];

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

// ---------- Produkter på kvitteringer ----------
// En kvittering kan have flere produkter, og hvert produkt har sin egen frist
// (samme reklamationsret, men måske forskellig producentgaranti). Lister som
// Frister og påmindelserne arbejder derfor med produkter, mens Kvitteringer-
// fanen viser selve købene.

// Alle produkter fra alle kvitteringer i én liste. Hvert produkt får købet
// med, så det kan vises og åbnes for sig.
export function alleProdukter(kvitteringer) {
  return kvitteringer.flatMap((kvittering) =>
    (kvittering.produkter ?? []).map((produkt) => ({
      ...produkt,
      noegle: `${kvittering.id}-${produkt.id}`,
      kvittering,
    }))
  );
}

// Den frist på kvitteringen, der er mest relevant at vise: den næste, der
// udløber, eller - hvis alt er udløbet - den sidste, der udløb.
export function naesteUdloeb(kvittering) {
  const datoer = (kvittering.produkter ?? []).map((p) => p.udloeber).filter(Boolean);
  if (datoer.length === 0) return null;
  const idag = new Date();
  idag.setHours(0, 0, 0, 0);
  const kommende = datoer.filter((d) => d >= idag).sort((a, b) => a - b);
  return kommende[0] ?? datoer.sort((a, b) => b - a)[0];
}

// Navnet, kvitteringen vises med: butikken, ellers det første produkt.
export function kvitteringTitel(kvittering) {
  return kvittering.butik || kvittering.produkter?.[0]?.titel || 'Kvittering';
}

// "Corsair CX750 og 2 andre" - bruges, hvor der kun er plads til én linje.
export function produktNavne(produkter) {
  if (!produkter?.length) return '';
  const resten = produkter.length - 1;
  if (resten === 0) return produkter[0].titel;
  return `${produkter[0].titel} og ${resten} ${resten === 1 ? 'anden' : 'andre'}`;
}

// Alle påmindelser, der ligger ude i fremtiden, med den første øverst.
// Hvert produkt giver op til to: 30 og 7 dage før udløb, klokken `time`
// den dag. Er fristen allerede tættere på end 30 dage, kommer kun den
// sidste - og er den tættere på end 7 dage, kommer ingen. Så viser
// Frister-skærmen den stadig som "udløber snart".
//
// Produkter fra samme kvittering, der udløber samme dag (typisk alt uden
// ekstra garanti), samles i én påmindelse i stedet for én pr. vare.
export function beregnPaamindelser(kvitteringer, time, nu = new Date()) {
  const paamindelser = [];
  for (const kvittering of kvitteringer) {
    const grupper = new Map();
    for (const produkt of kvittering.produkter ?? []) {
      if (!produkt.udloeber) continue;
      const dag = datoTilTekst(produkt.udloeber);
      if (!grupper.has(dag)) grupper.set(dag, []);
      grupper.get(dag).push(produkt);
    }

    for (const [dag, produkter] of grupper) {
      const udloeber = new Date(produkter[0].udloeber);
      for (const dage of PAAMINDELSE_DAGE) {
        const dato = new Date(
          udloeber.getFullYear(),
          udloeber.getMonth(),
          udloeber.getDate() - dage,
          time
        );
        if (dato > nu) {
          paamindelser.push({ noegle: `${kvittering.id}-${dag}-${dage}`, kvittering, produkter, udloeber, dage, dato });
        }
      }
    }
  }
  return paamindelser.sort((a, b) => a.dato - b.dato);
}

// "kl. 9.00" - danske klokkeslæt skrives med punktum.
export function formaterKlokken(time) {
  return `kl. ${time}.00`;
}

// ---------- Forsiden ----------

// Hvor langt der er til fristen, i den enhed der er nemmest at forholde sig
// til: dage den første måned, så måneder og til sidst år.
export function tidTil(udloeber) {
  const dage = dageTil(udloeber);
  if (dage < 0) return 'Udløbet';
  if (dage === 0) return 'I dag';
  if (dage === 1) return 'I morgen';
  if (dage <= SNART_DAGE) return `Om ${dage} dage`;
  const maaneder = Math.round(dage / 30.4);
  if (maaneder < 12) return `Om ${maaneder} ${maaneder === 1 ? 'måned' : 'måneder'}`;
  const aar = Math.round(dage / 365);
  return `Om ${aar} år`;
}

// Datoen delt i dag og måned til tidslinjen: { dag: '28.', maaned: 'dec.' }.
// Året kommer kun med, når det ikke er i år, fx 'mar. 27'.
export function tidslinjeDato(dato) {
  const d = new Date(dato);
  const iAar = d.getFullYear() === new Date().getFullYear();
  const maaned = MAANEDER[d.getMonth()];
  return {
    dag: `${d.getDate()}.`,
    maaned: iAar ? maaned : `${maaned} ${String(d.getFullYear()).slice(2)}`,
  };
}

// "I dag", "I går" eller "18. nov." - til husstandens seneste aktivitet.
export function hvornaar(dato) {
  const dage = -dageTil(dato);
  if (dage <= 0) return 'I dag';
  if (dage === 1) return 'I går';
  const d = new Date(dato);
  return d.getFullYear() === new Date().getFullYear()
    ? `${d.getDate()}. ${MAANEDER[d.getMonth()]}`
    : formaterDato(d);
}

// Samler de kommende frister, så produkter fra samme kvittering, der
// udløber samme dag, står som én linje på tidslinjen - ligesom påmindelserne.
// Rækkefølgen bevares, så den første frist stadig står øverst.
export function fristGrupper(frister) {
  const grupper = new Map();
  for (const produkt of frister) {
    const noegle = `${produkt.kvittering.id}-${datoTilTekst(produkt.udloeber)}`;
    if (!grupper.has(noegle)) {
      grupper.set(noegle, { noegle, kvittering: produkt.kvittering, udloeber: produkt.udloeber, produkter: [] });
    }
    grupper.get(noegle).produkter.push(produkt);
  }
  return [...grupper.values()];
}
