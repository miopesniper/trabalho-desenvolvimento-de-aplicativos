export const colors = {
  primary: '#6C4CE0',
  primaryDark: '#4B32B5',
  primarySoft: '#EEE9FF',
  background: '#F5F5FA',
  surface: '#FFFFFF',
  text: '#1B1A2E',
  textMuted: '#6B6A80',
  border: '#E4E3EE',
  danger: '#E5484D',
  dangerSoft: '#FDECEC',
  success: '#2E9E6A',
  successSoft: '#E6F6EE',
  white: '#FFFFFF',
  overlay: 'rgba(27, 26, 46, 0.45)',
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 24, full: 999 } as const;

export const font = {
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  h2: { fontSize: 20, fontWeight: '700', color: colors.text },
  h3: { fontSize: 16, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text },
  small: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
} as const;

export const shadow = {
  shadowColor: '#1B1A2E',
  shadowOpacity: 0.08,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 3,
} as const;
