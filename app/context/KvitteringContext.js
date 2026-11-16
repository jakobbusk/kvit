// context/KvitteringContext.js
// Delt state: husstandens kvitteringer.
//
// Listen hentes med onSnapshot, så en kvittering et andet medlem af
// husstanden gemmer, dukker op med det samme. Forside, Kvitteringer og
// Frister læser alle fra samme liste, så de aldrig viser noget forskelligt.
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
} from '../services/kvitteringer';
import { planlaegPaamindelser, fjernPaamindelser } from '../services/paamindelser';
import { STANDARD_PAAMINDELSE_TIME } from '../services/bruger';

const KvitteringContext = createContext(null);

export function KvitteringProvider({ children }) {
  const { bruger, profil, husstand } = useBruger();
  const husstandId = husstand?.id;
  const paamindelseTime = profil?.paamindelseTime ?? STANDARD_PAAMINDELSE_TIME;

  const [kvitteringer, setKvitteringer] = useState([]);
  const [indlaest, setIndlaest] = useState(false);
  const [fejl, setFejl] = useState(null);
  // De planlagte påmindelser (tom, hvis brugeren ikke har givet tilladelse).
  // Profil viser den næste, så man kan se, at det virker.
  const [paamindelser, setPaamindelser] = useState([]);

  useEffect(() => {
    if (!husstandId) return undefined;
    setIndlaest(false);
    return lytTilKvitteringer(
      husstandId,
      (liste) => {
        setKvitteringer(liste);
        setIndlaest(true);
        setFejl(null);
      },
      (e) => {
        setFejl(e);
        setIndlaest(true);
      }
    );
  }, [husstandId]);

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

  // Kvitteringer der stadig er dækket, med den der udløber først øverst.
  // Bruges af Forside.
  const kommendeFrister = useMemo(() => {
    const idag = new Date();
    idag.setHours(0, 0, 0, 0);
    return kvitteringer
      .filter((k) => k.udloeber && k.udloeber >= idag)
      .sort((a, b) => a.udloeber - b.udloeber);
  }, [kvitteringer]);

  // Uploader filen med det samme, så AI'en kan læse den, før kvitteringen
  // er gemt. Returnerer { filUrl, filSti, filType }.
  async function forberedFil(fil) {
    return uploadFil(husstandId, fil);
  }

  // Fjerner en uploadet fil, som alligevel ikke blev brugt.
  async function fjernUbrugtFil(filSti) {
    await sletFil(filSti).catch(() => {});
  }

  // Uploader filen først, så kvitteringen aldrig gemmes med en fil, der
  // ikke findes. Er filen allerede uploadet (har den filSti), bruges den.
  async function tilfoejKvittering(felter, fil) {
    const gemtFil = fil?.filSti ? fil : fil ? await uploadFil(husstandId, fil) : null;
    return gemKvittering(husstandId, bruger.uid, felter, gemtFil);
  }

  async function redigerKvittering(kvittering, felter, nyFil) {
    const gemtFil = nyFil ? await uploadFil(husstandId, nyFil) : null;
    await opdaterKvittering(husstandId, kvittering, felter, gemtFil);
  }

  async function fjernKvittering(kvittering) {
    await sletKvittering(husstandId, kvittering);
  }

  function findKvittering(id) {
    return kvitteringer.find((k) => k.id === id);
  }

  return (
    <KvitteringContext.Provider
      value={{
        kvitteringer,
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
