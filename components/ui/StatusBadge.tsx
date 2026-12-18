import React from 'react';
import { View, Text } from 'react-native';
import { isServiceCenterOpen } from '../../utils/businessHours';

import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';
interface StatusBadgeProps {
  openingHours?: string;
}

export default function StatusBadge({ openingHours }: StatusBadgeProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const status = isServiceCenterOpen(openingHours);

  let bgColor = colors.surfaceMuted;
  let textColor = colors.textSecondary;
  let text = 'Hours unavailable';

  if (status === true) {
    bgColor = colors.successSoft;
    textColor = colors.successStrong;
    text = 'OPEN';
  } else if (status === false) {
    bgColor = colors.errorSoft;
    textColor = colors.errorStrong;
    text = 'CLOSED';
  }

  return (
    <View style={styles.container}>
      <View style={[styles.badge, { backgroundColor: bgColor }]}>
        <Text style={[styles.badgeText, { color: textColor }]}>{text}</Text>
      </View>
      {openingHours ? (
        <Text style={styles.hoursText}>{openingHours}</Text>
      ) : null}
    </View>
  );
}

const makeStyles = makeThemedStyles(({ colors }) => ({
  container: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  hoursText: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
}));
