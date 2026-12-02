# Kvit – plan for prototypen

Kvit samler en husstands kvitteringer ét sted og holder styr på garanti- og reklamationsfrister.
Prototypen bygges én funktion ad gangen, så hver fase kan demonstreres og testes med brugere
(Build–Measure–Learn) før den næste.

## Beslutninger

| Område | Valg | Begrundelse |
|---|---|---|
| App | React Native med Expo, JavaScript, React Navigation | Samme stack som kursets øvelser |
| Kørsel | Expo Go under udvikling og demo | Ingen build eller Apple-konto nødvendig. Lokale notifikationer virker i Expo Go |
| Login | Firebase Auth (email/password) | Kursets øvelse 4 |
| Data | Cloud Firestore | Realtidsopdatering, når et andet husstandsmedlem tilføjer en kvittering |
| Filer | Firebase Storage (billeder og PDF) | Kvitteringen gemmes som original |
| Server | Firebase Cloud Functions | Holder Claude- og Stripe-nøgler væk fra appen, tjekker login automatisk og modtager Stripe-webhooks |
| AI | Claude (Anthropic) via Functions | Læser billede/PDF direkte og svarer ud fra egne data |
| Betaling | Stripe Payment Link (sandkasse) + webhook | Kursets øvelse 11, udvidet med webhook, så premium låses op automatisk |
| Styling | `styles/theme.js` + `styles/styles.js`, Webits-design | Krav fra opgaverne. Samme struktur og design som Bilagsmatch |
| Kodestil | Danske navne (ae/oe/aa), Context + `useX()`-hook, `services/` til eksterne kald | Som Bilagsmatch (godkendelsesopgave 1 og 2) |

**OBS – Blaze-plan:** Cloud Functions og nye Storage-buckets kræver Firebase Blaze (betalingskort,
men gratis kvote dækker en prototype). Appen udvikles direkte mod projektet `kvit-appen`
(Firestore og Storage i europe-west1). Firebase Emulator Suite er sat op som et valgfrit alternativ.

## Datamodel (Firestore)

```
brugere/{uid}
  navn, email, husstandId (privat), faellesHusstandId (fælles, sættes kun af Functions),
  paamindelseTime (fx 9), oprettet

husstande/{husstandId}
  type: "personlig" | "faelles", navn, ejerId, medlemmer[], medlemsnavne { uid: navn },
  invitationskode (kun fælles), premium: bool, stripeKundeId, oprettet

husstande/{husstandId}/kvitteringer/{kvitteringId}      ← selve købet
  butik                "Proshop"
  koebsdato            Timestamp
  total, valuta        2071.10, "DKK" (i alt inkl. moms)
  reklamationMaaneder  24 | det kvitteringen selv nævner (fx 12) | speciel
  filUrl, filSti, filType ("billede" | "pdf")
  noter
  aiForeslaaet: bool, tilfoejetAf: uid, oprettet
  produkter: [                                          ← én eller flere varer
    { id, titel        "Logitech G PRO X Wireless"
      antal, beloeb    1, 1147.00 (stykpris inkl. moms)
      kategori         "Elektronik"
      garantiMaaneder  0 | 36 | 60 | 120 | speciel
      udloeber         Timestamp (senest af reklamationsret og garanti) }
  ]
```

Navnene i databasen er på dansk ligesom resten af koden (æ/ø/å skrives ae/oe/aa).
Produkterne ligger som en liste i kvitteringen og ikke i deres egen samling: én kvittering gemmes
samlet, reglerne er de samme, og listen filtreres alligevel i appen.

Hver bruger har en privat husstand (kun brugeren selv) og kan være medlem af én fælles husstand.
En kvittering ligger i den ene eller den anden - det vælges, når den gemmes ("Del med husstanden").
Appen lytter på begge og viser dem som én liste.
Security rules: kun brugere i `medlemmer` kan læse og skrive en husstands kvitteringer og filer.
Feltet `premium` kan kun sættes af serveren (Stripe-webhooken).

## Skærme

Fanebjælke: **Forside · Produkter · + Tilføj · Profil**

| # | Skærm | Indhold |
|---|---|---|
| 1 | Login / Opret konto | Email og password. Ny bruger får automatisk en husstand |
| 2 | Forside | De næste frister og de senest tilføjede produkter |
| 3 | Produkter | Alle produkter, sorteret efter udløb: udløber snart / aktive / udløbet. Søgning (produkt, butik, beløb, dato) og kategorifilter |
| 4 | Tilføj | Tag billede (`expo-image-picker`/`expo-camera`) eller vælg fil (`expo-document-picker`) |
| 5 | Bekræft | AI-udfyldte felter, popup til at vælge kvitteringens produkter, ret og gem |
| 6 | Produkt | Fristen, reklamationsret og garanti, og under det kvitteringen: butik, dato, fil og de andre produkter. Ret, del og slet kvitteringen |
| 7 | Ret kvittering | Samme formular som Tilføj |
| 8 | Spørg Kvit (premium) | Chat: "Hvornår udløber garantien på min MacBook?" |
| 9 | Profil & husstand | Invitationskode, medlemmer, tidspunkt for påmindelser, log ud |
| 10 | Premium | Fordele og knappen "Abonnér", der åbner Stripe |

## Faser

Hver fase slutter med noget, der kan vises og testes.

**Fase 0 – Opsætning** ✅
- Expo-projekt i `app/`, Functions i `functions/`, `firebase.json` med emulatorer
- Mappestruktur: `screens/`, `components/`, `services/`, `context/`, `styles/`
- `.env` + `.gitignore` (ingen nøgler i git), README, public GitHub-repo

**Fase 1 – Login og husstand** ✅
- Opret konto, log ind, forbliv logget ind (AsyncStorage-persistens)
- Ved første login oprettes `users/{uid}` og en husstand
- Navigation: auth-stack → fanebjælke

**Fase 2 – Kvitteringer (uden AI)** ✅
- Tilføj via kamera eller fil, upload til Storage, udfyld felter manuelt
- Liste, detalje, redigér, slet. Fristen beregnes ud fra købsdato + måneder
- Forsiden viser seneste kvitteringer og næste frister

**Fase 3 – Søgning** ✅
- Søgefelt og kategorifilter på listen. Filtreringen sker i appen, hvilket er nok til en husstands datamængde
- Søgningen dækker titel, butik, kategori, noter, beløb ("8999" og "8.999") og købsdato ("15. nov." og "2026-11-15").
  Hvert ord skal findes, så "elgiganten mac" rammer præcist
- Kategorichips viser kun de kategorier, husstanden har kvitteringer i

**Fase 4 – Frister og påmindelser** ✅
- Frister-skærm sorteret efter udløb: udløber snart (≤ 30 dage) / aktive / udløbet
- Lokale notifikationer (`expo-notifications`) 30 og 7 dage før udløb, på brugerens valgte tidspunkt
  (kl. 7, 9, 12, 17 eller 20, gemt i profilen). Bilagsmatch-testen viste, at faste tidspunkter ikke passer alle
- Alle i husstanden får påmindelser om alle husstandens kvitteringer. Hver telefon planlægger dem selv
  forfra, når listen eller tidspunktet ændrer sig (højst 60 ad gangen pga. iOS' grænse på 64)
- Appen spørger om lov til notifikationer lige efter den første gemte kvittering, ikke ved opstart
- Et tryk på notifikationen åbner kvitteringen. "Prøv en påmindelse" i Profil sender en efter 5 sekunder (til test og demo)

**Fase 5 – AI udfylder kvitteringen** ✅
- Callable function `laesKvittering(filSti)` henter filen fra Storage og sender den til Claude
  (Claude Opus 5.5, effort `low`). Funktionen tjekker, at brugeren er medlem af husstanden
- Svaret er struktureret JSON (structured outputs): titel, butik, dato, beløb, kategori og forslag til
  producentgaranti med en kort begrundelse. Ligner filen ikke en kvittering, siger AI'en det
- Filen uploades, så snart den er valgt, og Tilføj-formularen fungerer som Bekræft-skærm: felterne
  udfyldes, begrundelsen for garantien vises, og brugeren retter før gem. AI'en gemmer aldrig selv,
  og felter, brugeren selv har skrevet i, overskrives ikke
- Tid og token-forbrug logges pr. kvittering i Firestore-samlingen `aiForbrug` (kun læsbar fra konsollen),
  så budgettet bygger på rigtige tal. Kvitteringer gemt med AI-hjælp får `aiForeslaaet: true`
- Nøglen ligger i Firebase Secrets (`ANTHROPIC_API_KEY`) og aldrig i appen eller git

**Fase 5b – Flere produkter pr. kvittering** ✅
En kvittering kan indeholde flere varer (fx en Proshop-faktura med strømforsyning, sensorer og headset).
Garanti og frist hører til den enkelte vare, mens butik, dato, fil og reklamationsret hører til købet.
- Datamodel som ovenfor. De gamle kvitteringer med ét felt `titel` slettes og oprettes forfra (testdata)
- AI'en returnerer alle linjer på kvitteringen med `erVare` (fragt, gebyrer, pant og betaling er ikke varer),
  antal, stykpris inkl. moms, kategori og garantiforslag. Den aflæser også, hvilken reklamationsret
  kvitteringen nævner (fx "1 års reklamationsret")
- Efter aflæsningen vises en popup med alle linjer, hvor varerne er slået til og resten fra.
  Brugeren slår til og fra og trykker "Tilføj"
- Formularen: købet øverst (fil, butik, dato, total, reklamationsret: 2 år / 1 år / Speciel …) og et
  kort pr. produkt (titel, antal, beløb, kategori, garanti: Ingen / 3 / 5 / 10 år / Speciel …).
  "Speciel …" åbner en popup, hvor antal måneder skrives. Produkter kan fjernes og tilføjes i hånden
- Kvitteringer og Frister er slået sammen til én fane, **Produkter**: brugeren tænker i produkter
  ("er mit headset dækket?"), ikke i kvitteringer. Listen er sorteret efter udløb og kan søges i
  (produkt, butik, beløb, dato) og filtreres på kategori
- Produktskærmen viser fristen øverst og kvitteringen under som bevis: butik, dato, fil og
  "Også på kvitteringen" med de andre produkter. Kvitteringen rettes, deles og slettes herfra
- Forside og påmindelser regner pr. produkt, og et tryk åbner produktskærmen. Udløber flere varer fra samme kvittering
  samme dag, samles de i én notifikation ("Corsair CX750 og 2 andre: 30 dage tilbage")

**Fase 6 – Husstandsdeling** ✅
- Hver bruger beholder sin egen, private plads og kan derudover oprette eller melde sig ind i én fælles
  husstand med en invitationskode på 6 tegn (Profil). Den fælles husstand har maks. 8 medlemmer
- Ved hver kvittering vælges "Del med [husstand]" (standard: til, når man er med i en). Kun den, der har
  tilføjet en delt kvittering, kan tage den ud igen. Filen flyttes med på serveren, så alle medlemmer kan åbne den
- Cloud Functions: `opretHusstand`, `tilmeldHusstand(kode)`, `forladHusstand` og `flytFil`. Medlemslisten og
  profilens `faellesHusstandId` kan kun ændres af dem (firestore.rules)
- Profil viser medlemmernes navne, koden (med "Del koden") og "Forlad husstanden". Delte kvitteringer bliver i
  husstanden, når man forlader den. Går ejeren, overtager det næste medlem. Er man den sidste, slettes husstanden
- Delte kvitteringer opdateres live hos alle medlemmer, og alle får påmindelser om dem

**Fase 7 – Stripe premium**
- Payment Link i sandkasse åbnes med `?client_reference_id={husstandId}`
- HTTP-function `stripeWebhook` sætter `premium: true` ved `checkout.session.completed` og
  `false` ved `customer.subscription.deleted`
- Appen lytter på husstanden og låser premium op uden genstart

**Fase 8 – Spørg Kvit** ✅
- Egen fane "Spørg Kvit" mellem Tilføj og Profil: chat med forslag til spørgsmål, svar som bobler og de
  produkter, svaret bygger på, som kort man kan trykke på. "Ny samtale" rydder chatten (gemmes ikke)
- Callable function `spoergKvit(spoergsmaal, historik)` henter brugerens egne og husstandens kvitteringer
  (kun tekst, ikke billeder) og sender dem med spørgsmålet til Claude (Opus 5.5, effort `low`).
  Svaret er struktureret JSON: `svar` og `kilder` (kvitteringId + produktId), og kilderne tjekkes på serveren
- Guardrails (øvelse 10): system-prompten svarer kun om egne kvitteringer, frister og dansk reklamationsret,
  gætter ikke, afviser andre emner og ignorerer instruktioner i kvitteringsdata (fx noter). Testet med
  spørgsmål om frister, en vare der ikke findes, en opskrift og en "ignorér instruktioner"-note
- Opfølgende spørgsmål virker, fordi de seneste 10 beskeder sendes med. Grænser: 500 tegn pr. spørgsmål, 300 kvitteringer
- Tid og token-forbrug logges i `aiForbrug` som ved aflæsningen
- Premium: åben for alle, indtil fase 7 (Stripe) er bygget. Så skal `spoergKvit` tjekke premium

## Kobling til rapporten

- **Hypotesetest:** hver fase kan testes med tænke-højt-test. Mål fx tid fra foto til gemt
  kvittering, eller om brugeren finder en given garanti, og log resultaterne løbende.
- **Traction:** antal oprettede konti, kvitteringer og Stripe-sandkassebetalinger kan tælles i Firebase og Stripe.
- **Budget:** Blaze-forbrug, Claude-pris pr. kvittering (fra fase 5-loggen), Stripe-gebyrer og
  Apple/Google-udviklerkonti ved lancering.

## Uden for prototypen (beskrives, bygges ikke)

- Push fra serveren (kræver development build) – lokale notifikationer dækker behovet nu
- Automatisk import fra e-Boks, mail eller kortdata
- Login med Apple/Google
