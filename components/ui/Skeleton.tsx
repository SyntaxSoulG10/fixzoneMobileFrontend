import React, { useEffect, useRef } from 'react';
import { Animated, DimensionValue, StyleProp, View, ViewStyle } from 'react-native';
import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';

interface SkeletonProps {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

/** A pulsing placeholder block shown while content loads. */
export default function Skeleton({ width = '100%', height = 16, borderRadius, style }: SkeletonProps) {
  const { colors, theme } = useTheme();
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        { width, height, borderRadius: borderRadius ?? theme.radius.sm, backgroundColor: colors.skeleton, opacity },
        style,
      ]}
    />
  );
}

/** Placeholder for a typical list row: thumbnail plus two lines of text. */
export function SkeletonListItem({ thumbnailSize = 56 }: { thumbnailSize?: number }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Skeleton width={thumbnailSize} height={thumbnailSize} borderRadius={12} />
      <View style={styles.lines}>
        <Skeleton width="70%" height={14} />
        <Skeleton width="45%" height={12} style={styles.secondLine} />
      </View>
    </View>
  );
}

/** Placeholder for a card with an image on top and text below. */
export function SkeletonCard({ imageHeight = 140, style }: { imageHeight?: number; style?: StyleProp<ViewStyle> }) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={[styles.card, style]}>
      <Skeleton height={imageHeight} borderRadius={12} />
      <Skeleton width="60%" height={16} style={styles.cardTitle} />
      <Skeleton width="40%" height={12} style={styles.secondLine} />
    </View>
  );
}

/** Loading state for a whole list. Announces "Loading" to screen readers. */
export function SkeletonList({ count = 4, variant = 'row' }: { count?: number; variant?: 'row' | 'card' }) {
  return (
    <View accessible accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) =>
        variant === 'card' ? <SkeletonCard key={i} /> : <SkeletonListItem key={i} />
      )}
    </View>
  );
}

const makeStyles = makeThemedStyles(({ colors, spacing, radius }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  lines: {
    flex: 1,
    marginLeft: spacing.md,
  },
  secondLine: {
    marginTop: spacing.sm,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.divider,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  cardTitle: {
    marginTop: spacing.md,
  },
}));
