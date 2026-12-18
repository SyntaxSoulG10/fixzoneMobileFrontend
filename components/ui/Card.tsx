import React from 'react';
import { StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import { makeThemedStyles, useThemedStyles } from '../../context/theme_context';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Makes the whole card pressable. */
  onPress?: () => void;
  accessibilityLabel?: string;
}

/** Standard surface for grouped content: rounded, bordered, lightly shadowed. */
export default function Card({ children, style, onPress, accessibilityLabel }: CardProps) {
  const styles = useThemedStyles(makeStyles);

  if (onPress) {
    return (
      <TouchableOpacity
        style={[styles.card, style]}
        onPress={onPress}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {children}
      </TouchableOpacity>
    );
  }

  return <View style={[styles.card, style]}>{children}</View>;
}

const makeStyles = makeThemedStyles(({ colors, spacing, radius }) => ({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: spacing.lg,
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
}));
