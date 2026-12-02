// context/KvitteringContext.js
// Delt state: husstandens kvitteringer.
//
// Listen hentes med onSnapshot, så en kvittering et andet medlem af
// husstanden gemmer, dukker op med det samme. Forside, Kvitteringer og
// Frister læser alle fra samme liste, så de aldrig viser noget forskelligt.
//
// Brugeren har sin egen, private husstand og kan også være med i en fælles.
// Kvitteringerne fra begge hentes og vises som én liste, og hver kvittering
// ved selv, hvilken husstand den ligger i (husstandId) og om den er delt.
//
// Påmindelserne planlægges også herfra: hver gang listen eller brugerens
// valgte tidspunkt ændrer sig, planlægges de forfra. Så får alle i
// husstanden besked om alle frister - også om ting, andre har købt.

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { useBruger } from './BrugerContext';
import {
  lytTilKvitteringer,
  gemKvittering,
  opdaterKvittering,
  sletKvittering,
  sletFil,
  uploadFil,
  flytFil,
  flytKvittering,
} from '../services/kvitteringer';
import { planlaegPaamindelser, fjernPaamindelser } from '../services/paamindelser';
import { STANDARD_PAAMINDELSE_TIME } from '../services/bruger';
import { alleProdukter } from '../services/frister';

const KvitteringContext = createContext(null);

export function KvitteringProvider({ children }) {
  const { bruger, profil, husstand, faellesHusstand } = useBruger();
  const husstandId = husstand?.id;
  const faellesId = faellesHusstand?.id ?? null;
  const paamindelseTime = profil?.paamindelseTime ?? STANDARD_PAAMINDELSE_TIME;

  // Kvitteringerne pr. husstand: { [husstandId]: [...] }. Holdes adskilt,
  // så hver lytter kun erstatter sin egen del.
  const [pr, setPr] = useState({});
  const [fejl, setFejl] = useState(null);
  // De planlagte påmindelser (tom, hvis brugeren ikke har givet tilladelse).
  // Profil viser den næste, så man kan se, at det virker.
  const [paamindelser, setPaamindelser] = useState([]);

  // Én lytter pr. husstand. Melder brugeren sig ud af den fælles, stopper
  // lytteren, og dens kvitteringer forsvinder fra listen.
  useEffect(() => {
    const ider = [husstandId, faellesId].filter(Boolean);
    setPr((nu) => Object.fromEntries(Object.entries(nu).filter(([id]) => ider.includes(id))));
    const stop = ider.map((id) =>
      lytTilKvitteringer(
        id,
        (liste) => {
          setPr((nu) => ({ ...nu, [id]: liste }));
          setFejl(null);
        },
        (e) => {
          // Den fælles husstand kan afvise lige efter udmeldelse - ikke en fejl.
          if (id !== husstandId) {
            setPr((nu) => ({ ...nu, [id]: [] }));
            return;
          }
          setFejl(e);
          setPr((nu) => ({ ...nu, [id]: [] }));
        }
      )
    );
    return () => stop.forEach((s) => s());
  }, [husstandId, faellesId]);

  // Indlæst, når begge husstande har svaret.
  const indlaest = Boolean(husstandId && pr[husstandId] && (!faellesId || pr[faellesId]));

  // Én samlet liste, nyeste køb først. delt = ligger i den fælles husstand.
  //
  // Hver kvittering tages kun med én gang. Når en kvittering flyttes mellem
  // den private og den fælles husstand, skrives den nyt sted, før den slettes
  // det gamle - så et øjeblik findes den begge steder med samme id.
  const kvitteringer = useMemo(() => {
    const efterId = new Map();
    for (const k of Object.values(pr).flat()) {
      if (!efterId.has(k.id)) efterId.set(k.id, { ...k, delt: k.husstandId === faellesId });
    }
    return [...efterId.values()].sort((a, b) => (b.koebsdato ?? 0) - (a.koebsdato ?? 0));
  }, [pr, faellesId]);

  // Planlægger påmindelserne forfra. Kaldes også fra Profil og Tilføj lige
  // efter, at brugeren har givet tilladelse til notifikationer.
  //
  // Læser altid den nyeste liste via en ref. Ellers kunne et kald fra en
  // skærm, der blev tegnet før den nye kvittering kom, planlægge ud fra en
  // gammel liste og fjerne påmindelsen om den nye.
  const seneste = useRef({ kvitteringer, paamindelseTime });
  seneste.current = { kvitteringer, paamindelseTime };

  const opdaterPaamindelser = useCallback(async () => {
    const { kvitteringer: liste, paamindelseTime: time } = seneste.current;
    const planlagte = await planlaegPaamindelser(liste, time);
    setPaamindelser(planlagte);
  }, []);

  useEffect(() => {
    if (!indlaest) return;
    opdaterPaamindelser().catch(() => {});
  }, [indlaest, kvitteringer, paamindelseTime, opdaterPaamindelser]);

  // KvitteringProvider findes kun, mens nogen er logget ind. Forsvinder den,
  // er brugeren logget ud, og så skal påmindelserne heller ikke komme mere.
  useEffect(() => () => {
    fjernPaamindelser().catch(() => {});
  }, []);

  // Alle produkter på tværs af kvitteringerne. Frister og påmindelser
  // regner pr. produkt, fordi garantien kan være forskellig på varerne.
  const produkter = useMemo(() => alleProdukter(kvitteringer), [kvitteringer]);

  // Produkter, der stadig er dækket, med den der udløber først øverst.
  // Bruges af Forside.
  const kommendeFrister = useMemo(() => {
    const idag = new Date();
    idag.setHours(0, 0, 0, 0);
    return produkter
      .filter((p) => p.udloeber && p.udloeber >= idag)
      .sort((a, b) => a.udloeber - b.udloeber);
  }, [produkter]);

  // Uploader filen med det samme, så AI'en kan læse den, før kvitteringen
  // er gemt. Den lægges i den private husstand og flyttes, hvis kvitteringen
  // ender med at blive delt. Returnerer { filUrl, filSti, filType }.
  async function forberedFil(fil) {
    return uploadFil(husstandId, fil);
  }

  // Den husstand, en kvittering skal ligge i.
  function maalFor(delt) {
    return delt && faellesId ? faellesId : husstandId;
  }

  // Sørger for, at filen ligger i målhusstanden: uploader en ny fil der,
  // eller flytter en allerede uploadet på serveren.
  async function filI(maal, fil) {
    if (!fil) return null;
    if (!fil.filSti) return uploadFil(maal, fil);
    return fil.filSti.startsWith(`husstande/${maal}/`) ? fil : flytFil(fil, maal);
  }

  // Fjerner en uploadet fil, som alligevel ikke blev brugt.
  async function fjernUbrugtFil(filSti) {
    await sletFil(filSti).catch(() => {});
  }

  // Filen er på plads, før kvitteringen gemmes, så den aldrig peger på en
  // fil, der ikke findes. delt: gem i den fælles husstand.
  async function tilfoejKvittering(felter, fil, delt) {
    const maal = maalFor(delt);
    const gemtFil = await filI(maal, fil);
    return gemKvittering(maal, bruger.uid, felter, gemtFil);
  }

  // Skifter "delt", flyttes kvitteringen og filen til den anden husstand.
  async function redigerKvittering(kvittering, felter, nyFil, delt) {
    const maal = maalFor(delt);
    if (maal === kvittering.husstandId) {
      const gemtFil = nyFil ? await uploadFil(maal, nyFil) : null;
      await opdaterKvittering(maal, kvittering, felter, gemtFil);
      return;
    }
    const nuvaerende = kvittering.filSti
      ? { filUrl: kvittering.filUrl, filSti: kvittering.filSti, filType: kvittering.filType }
      : null;
    const gemtFil = nyFil ? await uploadFil(maal, nyFil) : await filI(maal, nuvaerende);
    await flytKvittering(kvittering, maal, felter, gemtFil);
    // Er der valgt en ny fil, er den gamle ikke længere i brug.
    if (nyFil && kvittering.filSti) await sletFil(kvittering.filSti).catch(() => {});
  }

  async function fjernKvittering(kvittering) {
    await sletKvittering(kvittering.husstandId, kvittering);
  }

  function findKvittering(id) {
    return kvitteringer.find((k) => k.id === id);
  }

  return (
    <KvitteringContext.Provider
      value={{
        kvitteringer,
        produkter,
        kommendeFrister,
        paamindelser,
        paamindelseTime,
        opdaterPaamindelser,
        indlaest,
        fejl,
        forberedFil,
        fjernUbrugtFil,
        tilfoejKvittering,
        redigerKvittering,
        fjernKvittering,
        findKvittering,
      }}
    >
      {children}
    </KvitteringContext.Provider>
  );
}

export function useKvitteringer() {
  const context = useContext(KvitteringContext);
  if (!context) {
    throw new Error('useKvitteringer skal bruges inde i en KvitteringProvider');
  }
  return context;
}
