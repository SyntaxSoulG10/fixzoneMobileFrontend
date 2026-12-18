import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Toast, { ToastConfig, ToastConfigParams } from 'react-native-toast-message';
import { Theme } from '../../constants/theme';
import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';

type ToastKind = 'info' | 'success' | 'warning' | 'error';

function getKindColors(
  kind: ToastKind,
  colors: Theme['colors']
): { icon: keyof typeof Ionicons.glyphMap; color: string; bg: string } {
  switch (kind) {
    case 'success':
      return { icon: 'checkmark-circle', color: colors.success, bg: colors.successSoft };
    case 'warning':
      return { icon: 'alert-circle', color: colors.warning, bg: colors.warningSoft };
    case 'error':
      return { icon: 'close-circle', color: colors.error, bg: colors.errorSoft };
    default:
      return { icon: 'notifications', color: colors.info, bg: colors.infoSoft };
  }
}

function ToastCard({ kind, text1, text2, onPress }: ToastConfigParams<unknown> & { kind: ToastKind }) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const { icon, color, bg } = getKindColors(kind, colors);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={[styles.container, { borderLeftColor: color }]}
      accessibilityRole="alert"
    >
      <View style={[styles.iconContainer, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>

      <View style={styles.textContainer}>
        {!!text1 && <Text style={styles.title} numberOfLines={1}>{text1}</Text>}
        {!!text2 && <Text style={styles.message} numberOfLines={2}>{text2}</Text>}
      </View>

      <TouchableOpacity
        style={styles.closeButton}
        onPress={() => Toast.hide()}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        hitSlop={8}
      >
        <Ionicons name="close" size={18} color={colors.textMuted} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const makeStyles = makeThemedStyles(({ colors, radius, fontSize }) => ({
  container: {
    width: '92%',
    backgroundColor: colors.card,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 5,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 8,
    marginTop: 8,
  },
  iconContainer: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
    paddingRight: 8,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  message: {
    fontSize: fontSize.small,
    fontWeight: '500',
    color: colors.textSecondary,
    lineHeight: 18,
  },
  closeButton: {
    padding: 4,
    marginLeft: 4,
  },
}));

/** Pass to <Toast config={toastConfig} /> at the app root. */
export const toastConfig: ToastConfig = {
  info: props => <ToastCard {...props} kind="info" />,
  success: props => <ToastCard {...props} kind="success" />,
  warning: props => <ToastCard {...props} kind="warning" />,
  error: props => <ToastCard {...props} kind="error" />,
};
