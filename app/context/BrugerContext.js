// context/BrugerContext.js
// Delt state: hvem der er logget ind, deres profil, deres private husstand og
// den fælles husstand, de er medlem af (hvis nogen).
//
// Firebase fortæller selv, når brugeren logger ind eller ud (onAuthStateChanged),
// og login huskes mellem genstarter. Profil og husstand hentes med onSnapshot,
// så ændringer - fx et nyt medlem i husstanden - vises med det samme uden
// at appen skal genindlæses.

import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from '../services/firebase';
import {
  opretKonto as opretKontoIFirebase,
  opretHusstand,
  logInd,
  logUd,
  nulstilAdgangskode,
  lytTilProfil,
  lytTilHusstand,
  opretFaellesHusstand,
  tilmeldHusstand,
  forladHusstand,
} from '../services/bruger';

const BrugerContext = createContext(null);

export function BrugerProvider({ children }) {
  const [bruger, setBruger] = useState(null);
  const [profil, setProfil] = useState(null);
  const [husstand, setHusstand] = useState(null);
  // Den fælles husstand, kvitteringer kan deles med. null, hvis brugeren
  // ikke er med i en.
  const [faellesHusstand, setFaellesHusstand] = useState(null);
  // true, når Firebase har svaret på, om nogen er logget ind.
  const [indlaest, setIndlaest] = useState(false);
  const [fejl, setFejl] = useState(null);

  // Sættes, mens en ny konto oprettes. Så ved lytteren på profilen, at en
  // manglende profil er forventet og ikke skal oprettes en gang til.
  const opretterKonto = useRef(false);

  // 1) Hvem er logget ind?
  useEffect(() => {
    const stop = onAuthStateChanged(auth, (nyBruger) => {
      setBruger(nyBruger);
      setIndlaest(true);
    });
    return stop;
  }, []);

  // 2) Brugerens profil. Findes den ikke, er kontoen oprettet uden for appen
  //    (fx i Firebase Console), og så får brugeren en husstand her.
  useEffect(() => {
    // En fejl fra den forrige bruger (fx afvist adgang lige efter log ud) skal ikke hænge ved.
    setFejl(null);
    if (!bruger) {
      setProfil(null);
      return undefined;
    }

    return lytTilProfil(
      bruger.uid,
      (nyProfil) => {
        if (nyProfil) {
          setProfil(nyProfil);
          return;
        }
        if (opretterKonto.current) return;

        opretterKonto.current = true;
        const navn = bruger.displayName || bruger.email.split('@')[0];
        opretHusstand(bruger, navn)
          .catch((e) => setFejl(e))
          .finally(() => {
            opretterKonto.current = false;
          });
      },
      (e) => setFejl(e)
    );
  }, [bruger]);

  // 3) Husstanden, som profilen peger på.
  const husstandId = profil?.husstandId;
  useEffect(() => {
    if (!husstandId) {
      setHusstand(null);
      return undefined;
    }
    return lytTilHusstand(husstandId, setHusstand, (e) => setFejl(e));
  }, [husstandId]);

  // 4) Den fælles husstand, hvis brugeren er med i en. Sættes og fjernes af
  //    Cloud Functions, så appen skal bare følge profilen.
  const faellesId = profil?.faellesHusstandId;
  useEffect(() => {
    if (!faellesId) {
      setFaellesHusstand(null);
      return undefined;
    }
    return lytTilHusstand(
      faellesId,
      setFaellesHusstand,
      // Lige efter udmeldelse kan lytteren nå at blive afvist, før profilen
      // er opdateret. Det er ikke en fejl, brugeren skal se.
      () => setFaellesHusstand(null)
    );
  }, [faellesId]);

  async function opretKonto(oplysninger) {
    opretterKonto.current = true;
    try {
      await opretKontoIFirebase(oplysninger);
    } finally {
      opretterKonto.current = false;
    }
  }

  return (
    <BrugerContext.Provider
      value={{
        bruger,
        profil,
        husstand,
        faellesHusstand,
        indlaest,
        fejl,
        opretKonto,
        logInd,
        logUd,
        nulstilAdgangskode,
        opretFaellesHusstand,
        tilmeldHusstand,
        forladHusstand,
      }}
    >
      {children}
    </BrugerContext.Provider>
  );
}

export function useBruger() {
  const context = useContext(BrugerContext);
  if (!context) {
    throw new Error('useBruger skal bruges inde i en BrugerProvider');
  }
  return context;
}
