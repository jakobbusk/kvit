// Genbrugelige styles, som flere skærme deler.
import { StyleSheet } from 'react-native';
import { colors, spacing, radius, typography } from './theme';

export default StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    backgroundColor: colors.background,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  title: typography.title,
  heading: typography.heading,
  body: typography.body,
  caption: typography.caption,
});
