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
  kodeFlade: {
    backgroundColor: colors.mintSoft,
    borderRadius: radius.card,
    marginVertical: spacing.md,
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
});
