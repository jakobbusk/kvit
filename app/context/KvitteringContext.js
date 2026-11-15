// context/KvitteringContext.js
// Delt state: husstandens kvitteringer.
//
// Listen hentes med onSnapshot, så en kvittering et andet medlem af
// husstanden gemmer, dukker op med det samme. Forside, Kvitteringer og
// Frister læser alle fra samme liste, så de aldrig viser noget forskelligt.

import { createContext, useContext, useEffect, useMemo, useState } from 'react';

import { useBruger } from './BrugerContext';
import {
  lytTilKvitteringer,
  gemKvittering,
  opdaterKvittering,
  sletKvittering,
  uploadFil,
} from '../services/kvitteringer';

const KvitteringContext = createContext(null);

export function KvitteringProvider({ children }) {
  const { bruger, husstand } = useBruger();
  const husstandId = husstand?.id;

  const [kvitteringer, setKvitteringer] = useState([]);
  const [indlaest, setIndlaest] = useState(false);
  const [fejl, setFejl] = useState(null);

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

  // Kvitteringer der stadig er dækket, med den der udløber først øverst.
  // Bruges af Forside nu og af Frister i fase 4.
  const kommendeFrister = useMemo(() => {
    const idag = new Date();
    idag.setHours(0, 0, 0, 0);
    return kvitteringer
      .filter((k) => k.udloeber && k.udloeber >= idag)
      .sort((a, b) => a.udloeber - b.udloeber);
  }, [kvitteringer]);

  // Uploader filen først, så kvitteringen aldrig gemmes med en fil,
  // der ikke findes.
  async function tilfoejKvittering(felter, fil) {
    const gemtFil = fil ? await uploadFil(husstandId, fil) : null;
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
        indlaest,
        fejl,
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
