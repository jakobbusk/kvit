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
  navn, email, husstandId, paamindelseTime (fx 9), oprettet

husstande/{husstandId}
  navn, ejerId, medlemmer[], invitationskode, premium: bool, stripeKundeId, oprettet

husstande/{husstandId}/kvitteringer/{kvitteringId}
  titel                "MacBook Air 13\""
  butik                "Elgiganten"
  koebsdato            Timestamp
  beloeb, valuta       8999, "DKK"
  kategori             "Elektronik" | "Hvidevarer" | "Tøj" | "Møbler" | "Andet" ...
  reklamationMaaneder  24   (reklamationsret, standard 24 i DK)
  garantiMaaneder      12   (producentgaranti, AI-forslag)
  udloeber             Timestamp (beregnet: senest udløbende frist)
  filUrl, filSti, filType ("billede" | "pdf")
  noter
  aiForeslaaet: bool, tilfoejetAf: uid, oprettet
```

Navnene i databasen er på dansk ligesom resten af koden (æ/ø/å skrives ae/oe/aa).
Security rules: kun brugere i `medlemmer` kan læse og skrive en husstands kvitteringer og filer.
Feltet `premium` kan kun sættes af serveren (Stripe-webhooken).

## Skærme

Fanebjælke: **Forside · Kvitteringer · + Tilføj · Frister · Profil**

| # | Skærm | Indhold |
|---|---|---|
| 1 | Login / Opret konto | Email og password. Ny bruger får automatisk en husstand |
| 2 | Forside | Seneste kvitteringer og de næste frister |
| 3 | Kvitteringer | Liste med søgning (titel, butik, kategori, beløb, dato) og kategorifilter |
| 4 | Tilføj | Tag billede (`expo-image-picker`/`expo-camera`) eller vælg fil (`expo-document-picker`) |
| 5 | Bekræft | AI-udfyldte felter, som brugeren retter og gemmer |
| 6 | Detalje | Billede/PDF, felter, frister, redigér, slet og del (Share Sheet) |
| 7 | Frister | Kvitteringer sorteret efter udløb: udløber snart / aktive / udløbet |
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

**Fase 6 – Husstandsdeling**
- Invitationskode på Profil. Callable function `tilmeldHusstand(kode)` tilføjer brugeren
- Kvitteringer opdateres live hos alle medlemmer

**Fase 7 – Stripe premium**
- Payment Link i sandkasse åbnes med `?client_reference_id={husstandId}`
- HTTP-function `stripeWebhook` sætter `premium: true` ved `checkout.session.completed` og
  `false` ved `customer.subscription.deleted`
- Appen lytter på husstanden og låser premium op uden genstart

**Fase 8 – Spørg Kvit (premium)**
- Callable function `spoergKvit(spoergsmaal)` tjekker premium på serveren og sender husstandens
  kvitteringsdata (ikke billeder) og spørgsmålet til Claude
- Guardrails (øvelse 10): system-prompten svarer kun om egne kvitteringer, frister og
  dansk reklamationsret, og svaret henviser til de kvitteringer, det bygger på
- Chat-UI med `react-native-gifted-chat` eller en simpel egen liste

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
