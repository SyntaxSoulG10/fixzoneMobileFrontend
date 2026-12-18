import { lightColors } from './theme';

/**
 * Static light-palette colors, derived from the design tokens in ./theme.
 * Prefer `useTheme().colors` in components so they follow the active theme;
 * use COLORS only where hooks are unavailable (e.g. module-level StyleSheets
 * that have not been migrated yet).
 */
export const COLORS = {
  primary: lightColors.primary,
  primaryLight: lightColors.primaryLight,
  primaryDark: lightColors.primaryDark,

  text: lightColors.text,
  textSecondary: lightColors.textSecondary,
  textMuted: lightColors.textMuted,

  border: lightColors.border,
  borderFocused: lightColors.primary,

  background: lightColors.background,
  surface: lightColors.surface,

  success: lightColors.success,
  error: lightColors.error,
  warning: lightColors.warning,

  strengthWeak: lightColors.error,
  strengthFair: lightColors.warning,
  strengthGood: lightColors.success,
  strengthBar: lightColors.border,
};
