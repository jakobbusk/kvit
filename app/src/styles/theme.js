// Fælles designværdier for hele appen. Skærme og komponenter henter farver,
// afstande og typografi herfra, så udtrykket er ens og nemt at ændre ét sted.
export const colors = {
  primary: '#2F5BEA',
  primaryDark: '#1E3FB0',
  primaryLight: '#E8EEFE',
  background: '#F6F7FB',
  surface: '#FFFFFF',
  text: '#14161F',
  textMuted: '#6B7083',
  border: '#E3E5EE',
  success: '#1F9D63',
  warning: '#E8A317',
  danger: '#D93F3F',
  white: '#FFFFFF',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 20,
  pill: 999,
};

export const typography = {
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  heading: { fontSize: 20, fontWeight: '600', color: colors.text },
  body: { fontSize: 16, color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
};

export default { colors, spacing, radius, typography };
