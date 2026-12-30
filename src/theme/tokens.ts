export const spacing = { xxs: 4, xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 32, xxxl: 40 } as const;

export const radii = { sm: 6, md: 10, lg: 16, xl: 22, pill: 999 } as const;

export const typography = {
  size: { caption: 12, small: 14, body: 15, label: 16, section: 20, title: 26, display: 32 },
  weight: { regular: '400', medium: '500', semibold: '600', bold: '700', heavy: '800' },
  lineHeight: { body: 22, compact: 18, heading: 32 },
} as const;

export const controls = { touchTarget: 44, inputHeight: 48, buttonHeight: 48, iconSize: 20 } as const;

export const lightColors = {
  background: '#f5f2e9',
  surface: '#fffefa',
  surfaceMuted: '#ece9df',
  primary: '#245844',
  primaryDeep: '#173f30',
  secondary: '#b5654e',
  heading: '#202922',
  body: '#4d5a50',
  muted: '#788078',
  border: '#deded2',
  success: '#39745c',
  warning: '#91652e',
  danger: '#a33e38',
  onPrimary: '#ffffff',
} as const;

export const darkColors = {
  background: '#1d1b19',
  surface: '#282623',
  surfaceMuted: '#33302c',
  primary: '#a6b69b',
  primaryDeep: '#bac9af',
  secondary: '#d38a70',
  heading: '#f4efe7',
  body: '#d1c9bf',
  muted: '#a79e94',
  border: '#413d37',
  success: '#9ab69a',
  warning: '#d4aa72',
  danger: '#e99084',
  onPrimary: '#211d19',
} as const;

export const elevation = {
  card: { boxShadow: '0px 4px 12px rgba(24, 22, 18, 0.07)', elevation: 2 },
} as const;

export type AppColors = typeof lightColors;
