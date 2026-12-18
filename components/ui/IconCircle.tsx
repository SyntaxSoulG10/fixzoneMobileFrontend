import React from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';
interface IconCircleProps {
  iconName: keyof typeof Ionicons.glyphMap;
  size?: number;
  iconSize?: number;
}

const IconCircle: React.FC<IconCircleProps> = ({
  iconName,
  size = 80,
  iconSize = 36,
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}>
      <Ionicons name={iconName} size={iconSize} color={colors.primary} />
    </View>
  );
};

const makeStyles = makeThemedStyles(({ colors }) => ({
  circle: {
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: colors.primaryBorder, // Subtle stroke around the circle based on design
  },
}));

export default IconCircle;
