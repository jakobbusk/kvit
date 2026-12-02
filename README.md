# Kvit

Kvit samler en husstands kvitteringer ét sted og holder styr på garanti- og reklamationsfrister.
Brugeren tager et billede af kvitteringen, AI udfylder felterne, og appen minder om fristerne, før de udløber.

Udviklet som eksamensprojekt i *Innovation og ny teknologi* (CBS, E26). Plan og faser: [PLAN.md](PLAN.md).

**Demovideo:** _kommer_

## Teknologi

- **App:** React Native med Expo (JavaScript), React Navigation (native stack + faner)
- **Backend:** Firebase – Authentication, Cloud Firestore, Cloud Storage, Cloud Functions
- **AI:** Claude (Anthropic), kaldt fra Cloud Functions, så nøglen aldrig ligger i appen
- **Betaling:** Stripe Payment Link (sandkasse) + webhook
- **Design:** Webits' design-system (mint/ink, IBM Plex Serif/Sans via `@expo-google-fonts`)

Koden er skrevet på dansk (æ/ø/å skrives ae/oe/aa i navne), også felterne i databasen.

## Mappestruktur

```
app/                       Expo-appen
  App.js                   fonte, BrugerProvider og navigation (log ind / faner)
  context/BrugerContext.js delt state: indlogget bruger, profil og husstand
  context/KvitteringContext.js  delt state: husstandens kvitteringer (live fra Firestore)
  services/firebase.js     forbindelsen til Firebase
  services/bruger.js       login, konto og husstand
  services/kvitteringer.js kvitteringer i Firestore og filer i Storage
  services/frister.js      beregning af reklamationsret, garanti, datoer og hvornår der skal mindes om hvad
  services/paamindelser.js lokale notifikationer om frister (expo-notifications)
  services/ai.js           kald til Kvits AI (Cloud Functions laesKvittering og spoergKvit)
  screens/                 én fil pr. skærm
  components/              små dele, der bruges på flere skærme: produktkort, fristbadge, husstandskort,
                           produktfelter, månedsvalg og popups (vælg linjer, "Speciel …")
  styles/theme.js          design-tokens (farver, fonte, afstande)
  styles/styles.js         al styling
functions/                 Cloud Functions: laesKvittering (Claude læser kvitteringen), opretHusstand,
                           tilmeldHusstand, forladHusstand og flytFil (fælles husstand), spoergKvit
                           (Spørg Kvit), senere Stripe
firestore.rules      Sikkerhedsregler for databasen
storage.rules        Sikkerhedsregler for filer
firebase.json        Firebase- og emulatoropsætning
```

## Kom i gang

Kræver Node 22+ og Expo Go på telefonen.

1. Installér afhængigheder:

   ```bash
   npm run setup
   ```

2. Opret `app/.env` ud fra eksemplet, og indsæt API-nøglen fra Firebase-projektet `kvit-appen`:

   ```bash
   cp app/.env.example app/.env
   ```

   ```bash
   npx firebase apps:sdkconfig WEB --project kvit-appen
   ```

3. Start appen, og scan QR-koden med Expo Go:

   ```bash
   npm run app
   ```

Appen kører direkte mod Firebase-projektet `kvit-appen` (Firestore og Storage i europe-west1).

### Valgfrit: lokale emulatorer

Vil du teste uden at røre de rigtige data, kan Firebase Emulator Suite bruges. Det kræver Java 21+.
Sæt `EXPO_PUBLIC_USE_EMULATORS=true` og `EXPO_PUBLIC_EMULATOR_HOST` (computerens IP, `ipconfig getifaddr en0`)
i `app/.env`, og start emulatorerne i en separat terminal. Telefon og computer skal være på samme wifi.

```bash
npm run emulators
```

Emulator UI: http://localhost:4000

## Hemmeligheder

Nøgler må aldrig committes. `app/.env` indeholder kun Firebase' offentlige web-config.
Claude- og Stripe-nøgler gemmes som Firebase Secrets og bruges kun i `functions/`.

Claude-nøglen sættes én gang (værdien indtastes skjult i terminalen), og derefter deployes functions:

```bash
npx firebase functions:secrets:set ANTHROPIC_API_KEY --project kvit-appen
```

```bash
npm run deploy:functions
```

## Hvem har kodet hvad

| Del | Ansvarlig |
|---|---|
| Fase 0 – opsætning | |
| Fase 1 – login og husstand | |
| Fase 2 – kvitteringer | |
| Fase 3 – søgning | |
| Fase 4 – frister og påmindelser | |
| Fase 5 – AI udfylder kvittering | |
| Fase 6 – husstandsdeling | |
| Fase 7 – Stripe premium | |
| Fase 8 – Spørg Kvit | |
