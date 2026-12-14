export const palettes = {
  light: {
    text: '#020d04', background: '#eefdf1', primary: '#29e648',
    secondary: '#7cefbb', deepPurple: '#0d5c3b', accent: '#4deac3', surface: '#ffffff',
    subtle: '#e1f7e7', muted: '#3d5c45', border: '#bce7c8',
    onPrimary: '#020d04', onSecondary: '#020d04', onAccent: '#020d04',
    info: '#2563eb', infoSurface: '#e8f1ff', infoText: '#1e40af', onInfo: '#ffffff',
    danger: '#c81e3a', dangerSurface: '#fde8ec', onDanger: '#ffffff',
    success: '#d8fae0', successText: '#0a6b24',
    warning: '#fef3c7', warningText: '#92400e', warningSolid: '#d97706', onWarning: '#ffffff',
  },
  dark: {
    text: '#ecfdf0', background: '#030f06', primary: '#29e648',
    secondary: '#165e3e', deepPurple: '#7cefbb', accent: '#4deac3', surface: '#0b1b10',
    subtle: '#132a1a', muted: '#99c4a4', border: '#22462d',
    onPrimary: '#020d04', onSecondary: '#ecfdf0', onAccent: '#020d04',
    info: '#60a5fa', infoSurface: '#10233d', infoText: '#bfdbfe', onInfo: '#04132b',
    danger: '#f87171', dangerSurface: '#3b151c', onDanger: '#1b090c',
    success: '#10351c', successText: '#80f499',
    warning: '#3b2608', warningText: '#fcd34d', warningSolid: '#fbbf24', onWarning: '#1f1302',
  },
} as const;

export type Palette = { [K in keyof typeof palettes.light]: string };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
