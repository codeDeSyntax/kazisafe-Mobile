export const palettes = {
  light: {
    text: '#141416', background: '#f5f5f7', primary: '#cf0a2c',
    secondary: '#fbe7ea', deepPurple: '#2b2d31', accent: '#ef2344', surface: '#ffffff',
    subtle: '#eceef0', muted: '#595c61', border: '#dfe1e4',
    onPrimary: '#ffffff', onSecondary: '#a80722', onAccent: '#ffffff',
    info: '#3f4650', infoSurface: '#eceef1', infoText: '#272b30', onInfo: '#ffffff',
    danger: '#b91c1c', dangerSurface: '#fee2e2', onDanger: '#ffffff',
    success: '#f5efe6', successText: '#7a4f16',
    warning: '#fbeae2', warningText: '#9f3615', warningSolid: '#d45124', onWarning: '#ffffff',
  },
  dark: {
    text: '#f2f2f5', background: '#0a0a0b', primary: '#e61938',
    secondary: '#38141c', deepPurple: '#d4d6dc', accent: '#ff3b5c', surface: '#151517',
    subtle: '#222226', muted: '#9a9ca3', border: '#2c2d32',
    onPrimary: '#ffffff', onSecondary: '#ff8fa1', onAccent: '#ffffff',
    info: '#a1a8b3', infoSurface: '#25282e', infoText: '#d5dae0', onInfo: '#14161a',
    danger: '#f87171', dangerSurface: '#3b151c', onDanger: '#1b090c',
    success: '#292014', successText: '#e6bf83',
    warning: '#361d14', warningText: '#f79c78', warningSolid: '#ef6d42', onWarning: '#ffffff',
  },
} as const;

export type Palette = { [K in keyof typeof palettes.light]: string };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
