export const palettes = {
  light: {
    text: '#051110', background: '#f3fcfa', primary: '#3dcbc0',
    secondary: '#dd93e2', deepPurple: '#671d6d', accent: '#d86c99', surface: '#ffffff',
    subtle: '#e5f5f1', muted: '#526965', border: '#c9e2dc',
    onPrimary: '#051110', onSecondary: '#051110', onAccent: '#051110',
    danger: '#a9234b', dangerSurface: '#fce7ee', onDanger: '#ffffff',
    success: '#d8f5ef', successText: '#16574e',
    warning: '#fff0d9', warningText: '#76520d',
  },
  dark: {
    text: '#effaf9', background: '#030c0a', primary: '#33c1b6',
    secondary: '#671d6d', deepPurple: '#671d6d', accent: '#912753', surface: '#0d1d19',
    subtle: '#142d27', muted: '#a4c1b9', border: '#28463e',
    onPrimary: '#030c0a', onSecondary: '#effaf9', onAccent: '#effaf9',
    danger: '#f59ab9', dangerSurface: '#3a1725', onDanger: '#030c0a',
    success: '#113b31', successText: '#99e4d3',
    warning: '#322a17', warningText: '#f0cd8c',
  },
} as const;
export type Palette = { [K in keyof typeof palettes.light]: string };
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;
