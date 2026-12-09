export const rawColors = {
  'color-1': '#1D1B18',
  'color-2': '#7D241D',
  'color-3': '#5F584F',
  'color-4': '#6F6961',
  'color-5': '#2F8A43',
  'color-6': '#8B847A',
  'color-7': '#8F877C',
  'color-8': '#8F887E',
  'color-9': '#B6AC9F',
  'color-17': '#CFE3B2',
  'color-18': '#F8D5CF',
  'color-19': '#E7DDF5',
  'color-20': '#EBE3F1',
  'color-21': '#F6E6C9',
  'color-22': '#F1E8DB',
  'color-23': '#DFF0DE',
  'color-24': '#F4EBE0',
  'color-25': '#F7EFE4',
  'color-26': '#F8F0E6',
  'color-27': '#F9F2E8',
} as const;

export const semanticColors = {
  background: {
    primary: rawColors['color-25'],
    secondary: rawColors['color-26'],
    alternate: rawColors['color-27'],
  },
  surface: {
    positive: rawColors['color-17'],
    warning: rawColors['color-18'],
    database: rawColors['color-19'],
    supporting: rawColors['color-20'],
    processing: rawColors['color-21'],
    neutral: rawColors['color-22'],
    success: rawColors['color-23'],
    code: rawColors['color-24'],
  },
  text: {
    primary: rawColors['color-1'],
    danger: rawColors['color-2'],
    secondary: rawColors['color-4'],
    muted: rawColors['color-6'],
    subtle: rawColors['color-8'],
  },
  border: {
    strong: rawColors['color-3'],
    default: rawColors['color-7'],
    subtle: rawColors['color-9'],
  },
  status: {
    success: rawColors['color-5'],
    error: rawColors['color-2'],
  },
} as const;

export const typography = {
  fonts: {
    editorial: '"Times New Roman", Times, Georgia, serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  },
  referenceScale: {
    'text-xs': '9px',
    'text-sm': '10px',
    'text-base': '12px',
    'text-lg': '13px',
    'text-xl': '16px',
    'text-2xl': '19px',
    'text-3xl': '30px',
  },
  // Accessible rem-based tokens for long-form educational reading (WCAG 2.2 AA)
  accessibleScale: {
    caption: '0.75rem',     // 12px
    label: '0.8125rem',     // 13px
    body: '1rem',           // 16px (deviates from 12px reference for readable prose)
    bodyLg: '1.125rem',     // 18px
    headingSm: '1.1875rem', // 19px
    headingMd: '1.5rem',    // 24px
    headingLg: '1.875rem',  // 30px
    headingXl: '2.25rem',   // 36px
  },
  weights: [400, 500, 600, 700, 800] as const,
} as const;

export const spacing = {
  'space-1': '1px',
  'space-2': '2px',
  'space-3': '3px',
  'space-4': '4px',
  'space-5': '5px',
  'space-6': '6px',
  'space-7': '7px',
  'space-8': '8px',
  'space-9': '9px',
  'space-10': '10px',
  'space-11': '11px',
  'space-12': '12px',
  'space-13': '13px',
  'space-14': '14px',
  'space-15': '15px',
  'space-16': '16px',
  'space-17': '18px',
  'space-18': '24px',
  'space-19': '112px',
  'space-20': '325px',
  // Accessible layout & touch-target tokens (44px min touch target)
  'layout-touch': '44px',
  'layout-gutter': '24px',
  'layout-section': '48px',
} as const;

export const radii = {
  'radius-sm': '3px',
  'radius-md': '4px',
  'radius-lg': '5px',
  'radius-xl': '8px',
  'radius-9': '9px',
  'radius-10': '10px',
  'radius-11': '11px',
  'radius-12': '12px',
  'radius-13': '13px',
  'radius-14': '14px',
  'radius-circle': '50%',
} as const;

export const shadows = {
  'shadow-sm': 'rgba(29, 27, 24, 0.35) 1.5px 2px 0px 0px',
  'shadow-md': 'rgba(255, 255, 255, 0.6) 0px 1px 0px 0px inset, rgb(52, 48, 43) 0px 1.5px 0px 0px',
  'shadow-lg': 'rgb(29, 27, 24) 1px 1.5px 0px 0px',
  'shadow-xl': 'rgba(255, 255, 255, 0.7) 0px 1px 0px 0px inset, rgba(80, 60, 35, 0.08) 0px 1px 0px 0px',
  'shadow-5': 'rgb(52, 48, 43) 0px 1.5px 0px 0px',
  'shadow-6': 'rgba(255, 255, 255, 0.55) 0px 1px 0px 0px inset, rgb(29, 27, 24) 1.5px 2.5px 0px 0px',
  'shadow-7': 'rgba(255, 255, 255, 0.65) 0px 1px 0px 0px inset, rgba(80, 60, 35, 0.06) 0px 1px 0px 0px, rgba(80, 60, 35, 0.35) 0px 10px 22px -16px',
  'shadow-8': 'rgba(80, 60, 35, 0.08) 0px 1px 0px 0px',
  'shadow-9': 'rgba(255, 255, 255, 0.8) 0px 1px 0px 0px inset, rgba(80, 60, 35, 0.05) 0px 1px 0px 0px, rgba(80, 60, 35, 0.45) 0px 18px 40px -30px',
} as const;

export const motion = {
  durations: {
    fast: '150ms',
    standard: '250ms',
    complex: '360ms',
    deliberate: '450ms',
    progress: '700ms',
  },
  easings: {
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    guide: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
    progress: 'cubic-bezier(0.65, 0, 0.35, 1)',
  },
} as const;

export const wksIllustrationTokens = {
  colors: {
    'color-1': '#182C2A',
    'color-2': '#334544',
    'color-3': '#673512',
    'color-4': '#176658',
    'color-5': '#8C4C23',
    'color-6': '#526260',
    'color-7': '#556B68',
    'color-8': '#C0392B',
    'color-9': '#B25252',
    'color-10': '#8F877C',
    'color-11': '#9A9286',
    'color-14': '#FFCD8F',
    'color-16': '#CFE3B2',
    'color-17': '#E7DDF5',
    'color-18': '#F6E6C9',
    'color-19': '#DFF0DE',
    'color-20': '#E4F0E8',
    'color-21': '#FFF1D8',
    'color-22': '#FAF5EE',
    'color-23': '#FFFEF9',
  },
  shadows: {
    'shadow-sm': 'rgba(255, 255, 255, 0.7) 0px 1px 0px 0px inset, rgba(80, 60, 35, 0.08) 0px 1px 0px 0px',
    'shadow-md': 'rgb(51, 69, 68) 0px 1.5px 0px 0px',
    'shadow-lg': 'rgba(255, 255, 255, 0.55) 0px 1px 0px 0px inset, rgb(24, 44, 42) 1.5px 2.5px 0px 0px',
    'shadow-xl': 'rgba(255, 255, 255, 0.6) 0px 1px 0px 0px inset, rgb(51, 69, 68) 0px 1.5px 0px 0px',
    'shadow-5': 'rgba(80, 60, 35, 0.08) 0px 1px 0px 0px',
    'shadow-6': 'rgba(24, 44, 42, 0.04) 0px 3px 10px 0px',
  },
  motion: {
    hover: '150ms',
    fade: '250ms',
    disclosure: '340ms',
    value: '420ms',
    stroke: '500ms',
    easeDisclosure: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
  },
} as const;
