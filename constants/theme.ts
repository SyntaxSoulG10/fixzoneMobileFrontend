// FixZone design tokens — the single source of truth for colors, spacing,
// radii and type sizes. Read them in components through `useTheme()`
// (context/theme_context.tsx); `COLORS` in constants/colors.ts is the static
// light palette for code that cannot use hooks.

export interface ThemeColors {
  // Brand
  primary: string;
  primaryDark: string;
  /** Tinted brand background (icon circles, selected chips). */
  primaryLight: string;
  /** Very light brand wash (banners, highlighted cards). */
  primarySoft: string;
  onPrimary: string;
  primaryDisabled: string;
  /** Subtle brand-tinted outline. */
  primaryBorder: string;

  // Surfaces
  background: string;
  card: string;
  surface: string;
  surfaceMuted: string;
  overlay: string;

  // Text
  text: string;
  textSecondary: string;
  textMuted: string;

  // Lines
  border: string;
  borderStrong: string;
  divider: string;

  // Status
  success: string;
  successSoft: string;
  /** High-contrast text on successSoft. */
  successStrong: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  /** High-contrast text on errorSoft. */
  errorStrong: string;
  info: string;
  infoSoft: string;

  // Misc
  skeleton: string;
  shadow: string;
  tabBarActive: string;
  tabBarInactive: string;
}

export const lightColors: ThemeColors = {
  primary: '#E84E0F',
  primaryDark: '#C23E0A',
  primaryLight: '#FDEEE8',
  primarySoft: '#FFF7ED',
  onPrimary: '#FFFFFF',
  primaryDisabled: '#F4A07A',
  primaryBorder: '#FDBA74',

  background: '#FFFFFF',
  card: '#FFFFFF',
  surface: '#F9FAFB',
  surfaceMuted: '#F3F4F6',
  overlay: 'rgba(0, 0, 0, 0.5)',

  text: '#111827',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',

  border: '#E5E7EB',
  borderStrong: '#D1D5DB',
  divider: '#F3F4F6',

  success: '#16A34A',
  successSoft: '#ECFDF5',
  successStrong: '#166534',
  warning: '#D97706',
  warningSoft: '#FFFBEB',
  error: '#DC2626',
  errorSoft: '#FEF2F2',
  errorStrong: '#991B1B',
  info: '#3B82F6',
  infoSoft: '#EFF6FF',

  skeleton: '#E5E7EB',
  shadow: '#0F172A',
  tabBarActive: '#000000',
  tabBarInactive: '#6B7280',
};

export const darkColors: ThemeColors = {
  primary: '#F0611F',
  primaryDark: '#E84E0F',
  primaryLight: '#3A2116',
  primarySoft: '#2D1E17',
  onPrimary: '#FFFFFF',
  primaryDisabled: '#7A3A1C',
  primaryBorder: '#7A3A1C',

  background: '#0B1220',
  card: '#111827',
  surface: '#1F2937',
  surfaceMuted: '#273244',
  overlay: 'rgba(0, 0, 0, 0.65)',

  text: '#F9FAFB',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',

  border: '#374151',
  borderStrong: '#4B5563',
  divider: '#1F2937',

  success: '#34D399',
  successSoft: '#0F2E25',
  successStrong: '#6EE7B7',
  warning: '#FBBF24',
  warningSoft: '#33270C',
  error: '#F87171',
  errorSoft: '#3B1616',
  errorStrong: '#FCA5A5',
  info: '#60A5FA',
  infoSoft: '#132743',

  skeleton: '#273244',
  shadow: '#000000',
  tabBarActive: '#F9FAFB',
  tabBarInactive: '#9CA3AF',
};

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

export const fontSize = {
  caption: 12,
  small: 13,
  body: 14,
  bodyLarge: 16,
  title: 18,
  heading: 22,
  display: 28,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extraBold: '800',
} as const;

export type ColorScheme = 'light' | 'dark';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontWeight: typeof fontWeight;
}

export const themes: Record<ColorScheme, Theme> = {
  light: { scheme: 'light', colors: lightColors, spacing, radius, fontSize, fontWeight },
  dark: { scheme: 'dark', colors: darkColors, spacing, radius, fontSize, fontWeight },
};
