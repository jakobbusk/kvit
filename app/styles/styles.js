// styles/styles.js
// Al styling samlet her, adskilt fra skærmene (jf. øvelse 04_Styling).
// Alle værdier kommer fra theme.js - ingen hardkodede farver.

import { StyleSheet } from 'react-native';
import { colors, fonts, radius, spacing, type, tracking } from './theme';

export default StyleSheet.create({
  // ---------- Layout ----------
  container: {
    flex: 1,
    backgroundColor: colors.page,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  // Yderste flade på skærme uden header (fx log ind).
  sikkerFlade: {
    flex: 1,
    backgroundColor: colors.page,
  },
  // Til ScrollView, hvor indholdet skal kunne rulle helt fri af bunden.
  scrollIndhold: {
    paddingBottom: spacing.xxl,
  },
  centreret: {
    flex: 1,
    backgroundColor: colors.page,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  afstandStor: {
    height: spacing.xl,
  },
  // Luft under en linje, der ellers ville sidde tæt på det næste.
  afstandLille: {
    marginBottom: spacing.md,
  },
  // Tom liste: centreret indhold med luft over, inde i en FlatList.
  tomListe: {
    alignItems: 'center',
    paddingTop: spacing.xxl,
    paddingHorizontal: spacing.lg,
  },

  // ---------- Typografi ----------
  kicker: {
    fontFamily: fonts.bodySemi,
    fontSize: type.kicker,
    letterSpacing: tracking.kicker,
    textTransform: 'uppercase',
    color: colors.mintDark,
    marginBottom: spacing.sm,
  },
  display: {
    fontFamily: fonts.display,
    fontSize: type.display,
    letterSpacing: tracking.display,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  overskrift: {
    fontFamily: fonts.display,
    fontSize: type.heading,
    letterSpacing: tracking.heading,
    color: colors.ink,
    marginBottom: spacing.xs,
  },
  body: {
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.muted,
  },
  hjaelpetekst: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.muted,
    marginBottom: spacing.lg,
  },
  tekstLink: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.mintDark,
    textAlign: 'center',
    paddingVertical: spacing.sm,
  },

  // ---------- Header og faner ----------
  headerKnap: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.mintDark,
  },
  faneLabel: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.kicker,
  },
  faneBjaelke: {
    backgroundColor: colors.page,
    borderTopColor: colors.line,
  },

  // ---------- Knapper ----------
  knapPrimaer: {
    backgroundColor: colors.ink,
    paddingVertical: 15,
    borderRadius: radius.pill,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  knapPrimaerPressed: {
    backgroundColor: colors.jet,
  },
  knapPrimaerTekst: {
    fontFamily: fonts.bodySemi,
    fontSize: type.body,
    color: colors.white,
  },
  knapSekundaer: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 15,
    borderRadius: radius.pill,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  knapSekundaerPressed: {
    borderColor: colors.ink,
  },
  knapSekundaerTekst: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.body,
    color: colors.ink,
  },
  // Til knapper, der ikke fylder hele bredden (fx i en tom liste).
  knapTekstPolstret: {
    paddingHorizontal: spacing.xl,
  },
  // Knappen er nedtonet, mens et kald til Firebase er i gang.
  knapDeaktiveret: {
    opacity: 0.5,
  },

  // ---------- Kort ----------
  kort: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  kortTitel: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.body,
    color: colors.ink,
  },
  kortMeta: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.muted2,
    marginTop: spacing.xs,
  },

  // ---------- Formular ----------
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.ink,
    marginBottom: spacing.sm,
    marginTop: spacing.md,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: 14,
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.ink,
    marginBottom: spacing.sm,
  },

  // ---------- Segmenteret valg ----------
  segmentRaekke: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  segmentValgt: {
    borderColor: colors.mintDark,
    backgroundColor: colors.mintSoft,
  },
  segmentTekst: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.muted,
  },
  segmentTekstValgt: {
    color: colors.mintDark,
  },

  // ---------- Detaljevisning ----------
  detaljeRaekke: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  detaljeNoegle: {
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.muted,
  },
  detaljeVaerdi: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.body,
    color: colors.ink,
    flexShrink: 1,
    textAlign: 'right',
    paddingLeft: spacing.md,
  },

  // ---------- Invitationskode ----------
  // Koden vises stort og med luft mellem tegnene, så den er nem at læse
  // højt eller skrive af fra en andens skærm.
  kode: {
    fontFamily: fonts.displayBold,
    fontSize: 32,
    letterSpacing: 6,
    color: colors.ink,
    textAlign: 'center',
    paddingVertical: spacing.md,
  },
  // Feltet, hvor en kode skrives - samme stil som koden selv, bare mindre.
  kodeFelt: {
    fontFamily: fonts.bodySemi,
    letterSpacing: 4,
  },
  kodeFlade: {
    backgroundColor: colors.mintSoft,
    borderRadius: radius.card,
    marginVertical: spacing.md,
  },

  // ---------- Knaprækker ----------
  knapRaekke: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  knapHalv: {
    flex: 1,
    marginBottom: 0,
  },

  // ---------- Kvitteringskort i listen ----------
  kortPressed: {
    borderColor: colors.ink,
  },
  kortRaekke: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  kortTitelRaekke: {
    flexShrink: 1,
    paddingRight: spacing.md,
  },
  kortBeloeb: {
    fontFamily: fonts.bodySemi,
    fontSize: type.body,
    color: colors.ink,
  },

  // ---------- Fristbadge ----------
  // Mint bruges som punktuering: kun som badge-tekst og mintSoft-flade,
  // aldrig som stor farveflade.
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginTop: spacing.md,
  },
  badgeAktiv: {
    backgroundColor: colors.mintSoft,
  },
  badgeSnart: {
    backgroundColor: colors.advarselSoft,
  },
  badgeUdloebet: {
    backgroundColor: colors.pageAlt,
  },
  badgeTekst: {
    fontFamily: fonts.bodySemi,
    fontSize: type.kicker,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  badgeTekstAktiv: {
    color: colors.mintDark,
  },
  badgeTekstSnart: {
    color: colors.advarsel,
  },
  badgeTekstUdloebet: {
    color: colors.muted,
  },

  // ---------- Sektioner på forsiden ----------
  sektionRaekke: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  sektionLink: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.mintDark,
  },
  // Som sektionRaekke, men med mindre luft over - til lister, hvor
  // overskriften står lige under søgefeltet.
  sektionRaekkeTaet: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  sektionAntal: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.muted2,
  },

  // ---------- Fil på kvitteringen ----------
  bilagPlaceholder: {
    height: 160,
    borderRadius: radius.card,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.line,
    backgroundColor: colors.pageAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  bilagBillede: {
    width: '100%',
    height: 220,
    borderRadius: radius.card,
    backgroundColor: colors.pageAlt,
    marginBottom: spacing.lg,
  },
  pdfKort: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  pdfTekst: {
    flex: 1,
    fontFamily: fonts.bodyMedium,
    fontSize: type.body,
    color: colors.ink,
  },

  // ---------- Valg med chips (kategori og garanti) ----------
  chipRaekke: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },

  // ---------- Søgning og filter på kvitteringslisten ----------
  soegeRaekke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  soegeFelt: {
    flex: 1,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.ink,
  },
  ryd: {
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
  },
  rydPressed: {
    borderColor: colors.ink,
  },
  rydTekst: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    color: colors.ink,
  },
  // Chipsene ruller vandret helt ud til skærmkanten i stedet for at stoppe
  // ved containerens margen. flexGrow: 0 holder rækken i sin egen højde.
  filterRulle: {
    flexGrow: 0,
    marginHorizontal: -spacing.lg,
    marginBottom: spacing.md,
  },
  filterRaekke: {
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  soegeResultat: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.muted2,
    marginBottom: spacing.md,
  },

  // ---------- Beregnet frist i formularen ----------
  fristBoks: {
    backgroundColor: colors.mintSoft,
    borderRadius: radius.card,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  // AI-status under billedet på Tilføj-skærmen.
  aiRaekke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  aiBegrundelse: {
    marginTop: spacing.xs,
  },
  advarselBoks: {
    backgroundColor: colors.advarselSoft,
  },
  advarselTekst: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.advarsel,
  },
  fristBoksTekst: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.ink,
  },

  // ---------- Detaljevisning ----------
  detaljeBeloeb: {
    fontFamily: fonts.display,
    fontSize: 40,
    letterSpacing: -0.72,
    color: colors.ink,
    marginBottom: spacing.xs,
  },

  // ---------- Produkter i formularen ----------
  // To felter ved siden af hinanden, fx antal og pris.
  feltRaekke: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  feltSmal: {
    width: 80,
  },
  feltBred: {
    flex: 1,
  },

  // De andre produkter på samme kvittering, som en kort liste med pil.
  andetProdukt: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },

  // Tekst til venstre og en kontakt til højre, fx "Del med husstanden".
  skifteRaekke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.lg,
  },

  // ---------- Popups ----------
  // Lille popup midt på skærmen (fx "Speciel …").
  modalBaggrund: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalBoks: {
    backgroundColor: colors.page,
    borderRadius: radius.card,
    padding: spacing.lg,
  },
  // Ark, der glider op fra bunden (fx kvitteringens linjer).
  modalBaggrundBund: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalArk: {
    backgroundColor: colors.page,
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    maxHeight: '85%',
  },
  modalListe: {
    flexGrow: 0,
  },
  modalKnapper: {
    marginTop: spacing.lg,
  },
  // Én linje fra kvitteringen med en kontakt.
  linjeRaekke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  linjeTekst: {
    flex: 1,
  },

  // ---------- Spørg Kvit ----------
  // Beskeder som bobler: brugerens til højre i ink, Kvits til venstre i hvid.
  boble: {
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
    maxWidth: '88%',
  },
  bobleBruger: {
    alignSelf: 'flex-end',
    backgroundColor: colors.ink,
    marginTop: spacing.md,
  },
  bobleKvit: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
  bobleTekstBruger: {
    fontFamily: fonts.body,
    fontSize: type.body,
    lineHeight: 22,
    color: colors.white,
  },
  bobleTekstKvit: {
    fontFamily: fonts.body,
    fontSize: type.body,
    lineHeight: 22,
    color: colors.ink,
  },
  // Kvits svar med produktkortene under, fra venstre kant.
  kvitSvar: {
    marginTop: spacing.sm,
  },
  // Forslag på den tomme skærm.
  forslag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    marginBottom: spacing.sm,
  },
  // Feltet og send-knappen nederst.
  spoergRaekke: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.page,
  },
  spoergFelt: {
    maxHeight: 120,
    paddingTop: 12,
  },
  sendKnap: {
    width: 46,
    height: 46,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerKnapHoejre: {
    marginRight: spacing.lg,
    color: colors.mintDark,
  },

  // ---------- Pladsholder for skærme i senere faser ----------
  pladsholderFase: {
    fontFamily: fonts.bodySemi,
    fontSize: type.kicker,
    letterSpacing: tracking.kicker,
    textTransform: 'uppercase',
    color: colors.muted2,
    marginBottom: spacing.sm,
  },
  pladsholderTekst: {
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.muted,
    textAlign: 'center',
  },

  // ---------- Forsiden som dashboard ----------
  // Spørgefeltet øverst: samme pille-form som søgefeltet, med send-knappen
  // inde i feltet, så det ligner Spørg Kvit-fanen.
  forsideSpoerg: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingLeft: spacing.lg,
    paddingRight: 6,
    paddingVertical: 6,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  forsideSpoergFelt: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: type.body,
    color: colors.ink,
    paddingVertical: spacing.sm,
  },
  forsideSendKnap: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipTekst: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.ink,
  },

  // De tre tal. Fladerne bruger de samme bløde farver som fristbadgen, så
  // rav altid betyder "udløber snart".
  statusRaekke: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  statusFelt: {
    flex: 1,
    borderRadius: radius.card,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  statusFeltPressed: {
    borderColor: colors.ink,
  },
  statusSnart: {
    backgroundColor: colors.advarselSoft,
  },
  statusAktiv: {
    backgroundColor: colors.mintSoft,
  },
  statusUdloebet: {
    backgroundColor: colors.pageAlt,
  },
  statusTal: {
    fontFamily: fonts.display,
    fontSize: type.display,
    color: colors.ink,
  },
  statusTekst: {
    fontFamily: fonts.bodyMedium,
    fontSize: type.small,
    marginTop: 2,
  },
  statusTekstSnart: {
    color: colors.advarsel,
  },
  statusTekstAktiv: {
    color: colors.mintDark,
  },
  statusTekstUdloebet: {
    color: colors.muted,
  },

  // Tidslinjen: dato til venstre, en prik på en lodret streg og produktet til
  // højre. Strækningen mellem prikkerne viser, at fristerne kommer i rækkefølge.
  tidslinjeRaekke: {
    flexDirection: 'row',
    gap: spacing.md,
    minHeight: 64,
  },
  tidslinjePressed: {
    opacity: 0.6,
  },
  tidslinjeDato: {
    width: 52,
    paddingTop: 2,
  },
  tidslinjeDag: {
    fontFamily: fonts.bodySemi,
    fontSize: type.body,
    color: colors.ink,
  },
  tidslinjeMaaned: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.muted,
  },
  tidslinjeSpor: {
    width: 12,
    alignItems: 'center',
  },
  tidslinjePrik: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.mint,
    marginTop: 6,
  },
  tidslinjePrikSnart: {
    backgroundColor: colors.advarsel,
  },
  tidslinjePrikTom: {
    width: 12,
    height: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    marginTop: 4,
  },
  tidslinjeStreg: {
    flex: 1,
    width: 1,
    backgroundColor: colors.line,
  },
  tidslinjeIndhold: {
    flex: 1,
    paddingBottom: spacing.lg,
  },
  tidslinjeMeta: {
    fontFamily: fonts.body,
    fontSize: type.small,
    color: colors.muted,
    marginTop: 2,
  },
  tidslinjeMetaSnart: {
    fontFamily: fonts.bodyMedium,
    color: colors.advarsel,
  },

  // Husstandens seneste kvitteringer: hvem, hvad og hvornår.
  aktivitetRaekke: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
  },
  aktivitetSkille: {
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.pageAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarAnden: {
    backgroundColor: colors.mintSoft,
  },
  avatarTekst: {
    fontFamily: fonts.bodySemi,
    fontSize: type.small,
    color: colors.ink,
  },
  aktivitetTekst: {
    flex: 1,
  },
  aktivitetNavn: {
    fontFamily: fonts.bodyMedium,
    color: colors.ink,
  },
});
