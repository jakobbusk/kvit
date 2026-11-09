# Receiptly

Receiptly samler en husstands kvitteringer ét sted og holder styr på garanti- og reklamationsfrister.
Brugeren tager et billede af kvitteringen, AI udfylder felterne, og appen minder om fristerne, før de udløber.

Udviklet som eksamensprojekt i *Innovation og ny teknologi* (CBS, E26). Plan og faser: [PLAN.md](PLAN.md).

**Demovideo:** _kommer_

## Teknologi

- **App:** React Native med Expo (JavaScript), React Navigation
- **Backend:** Firebase – Authentication, Cloud Firestore, Cloud Storage, Cloud Functions
- **AI:** Claude (Anthropic), kaldt fra Cloud Functions, så nøglen aldrig ligger i appen
- **Betaling:** Stripe Payment Link (sandkasse) + webhook

## Mappestruktur

```
app/                 Expo-appen
  App.js
  src/
    config/          Firebase-opsætning
    navigation/      Navigatorer (stack + fanebjælke)
    screens/         Skærme
    components/      Genbrugelige komponenter
    services/        Kald til Firebase og Functions
    context/         Delt tilstand (login, husstand)
    styles/          theme.js og fælles styles
    utils/           Hjælpefunktioner (fx beregning af frister)
functions/           Cloud Functions (AI, Stripe, husstande)
firestore.rules      Sikkerhedsregler for databasen
storage.rules        Sikkerhedsregler for filer
firebase.json        Firebase- og emulatoropsætning
```

## Kom i gang

Kræver Node 22+, Java 21+ (til Firebase-emulatorerne) og Expo Go på telefonen.

1. Installér afhængigheder:

   ```bash
   npm run setup
   ```

2. Opret `app/.env` ud fra eksemplet, og sæt `EXPO_PUBLIC_EMULATOR_HOST` til computerens IP:

   ```bash
   cp app/.env.example app/.env
   ```

   ```bash
   ipconfig getifaddr en0
   ```

3. Start Firebase-emulatorerne (terminal 1). Data gemmes i `emulator-data/` mellem kørsler:

   ```bash
   npm run emulators
   ```

   Emulator UI: http://localhost:4000

4. Start appen (terminal 2), og scan QR-koden med Expo Go. Telefon og computer skal være på samme wifi:

   ```bash
   npm run app
   ```

## Hemmeligheder

Nøgler må aldrig committes. `app/.env` indeholder kun Firebase' offentlige web-config.
Claude- og Stripe-nøgler gemmes som Firebase Secrets og bruges kun i `functions/`.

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
| Fase 8 – Spørg Receiptly | |
