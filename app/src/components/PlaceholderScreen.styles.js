import { StyleSheet } from 'react-native';
import { colors, spacing } from '../styles/theme';

export default StyleSheet.create({
  phase: {
    marginTop: spacing.sm,
    color: colors.primary,
    fontWeight: '600',
  },
  description: {
    marginTop: spacing.md,
    textAlign: 'center',
    color: colors.textMuted,
  },
});
