export const Colors = {
  // Backgrounds — pure white
  background: '#FFFFFF',
  surface: '#FAFAF9',             // barely warm white
  surfaceElevated: '#FFFFFF',

  // Brand — very dark espresso brown (glossy feel)
  primary: '#2A1309',             // dark espresso
  primaryLight: '#BFA898',        // soft warm taupe
  primaryDark: '#140904',         // near-black brown

  // Health indicators (deep, muted)
  healthy: '#3D6B42',             // deep sage
  healthyLight: '#A8C8AA',
  caution: '#9A6E28',             // deep amber
  cautionLight: '#DEC080',
  warning: '#7D3028',             // deep brick
  warningLight: '#CFA0A0',

  // Accent
  accent: '#5C3A28',              // warm dark brown
  accentMuted: '#DDD0C8',

  // Text
  textPrimary: '#100A06',         // near-black warm
  textSecondary: '#6A5E58',       // warm mid-gray
  textTertiary: '#B0A89E',        // light warm gray
  textInverse: '#FFFFFF',

  // UI
  border: '#ECE8E4',
  borderLight: '#F4F1EE',
  borderDot: '#D8D2CC',           // slightly darker for dot track
  shadow: 'rgba(16, 10, 6, 0.06)',
  shadowStrong: 'rgba(16, 10, 6, 0.12)',

  // Stool colors (semantic)
  stoolColors: {
    'brown':       '#C4785A',
    'dark-brown':  '#7A4E35',
    'light-brown': '#D4A07A',
    'yellow':      '#D4B85A',
    'green':       '#7A9E7E',
    'red':         '#C45A5A',
    'black':       '#3A3A3A',
  },

  // Bristol type health mapping — 4-tier ranking
  bristolHealth: {
    4: '#8B5E3C',  // Gold Standard — warm light brown (ideal, natural, reassuring)
    3: '#A0724E',  // Gold Standard — slightly deeper warm brown (excellent)
    5: '#B8893A',  // Acceptable    — golden amber (mild, needs small tweak)
    2: '#C49A2E',  // Acceptable    — warm yellow-amber (mild constipation, hydration)
    6: '#B85A2A',  // Problematic   — orange-brick (alert yellow, early diarrhoea)
    1: '#C4401E',  // Problematic   — deeper brick-red (severe constipation, pain)
    7: '#8C1A14',  // Worst         — dark urgent red (liquid, diarrhoea risk)
  } as Record<number, string>,
} as const;
