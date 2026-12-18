import React from 'react';
import { StyleProp, Text, TouchableOpacity, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../../context/theme_context';
import { makeStateStyles } from './EmptyState';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Shown when content failed to load, with an optional Retry button. */
export default function ErrorState({
  title = 'Something went wrong',
  message = 'We couldn’t load this. Check your connection and try again.',
  onRetry,
  style,
}: ErrorStateProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStateStyles);

  return (
    <View style={[styles.container, style]} accessibilityRole="alert">
      <View style={[styles.iconCircle, { backgroundColor: colors.errorSoft }]}>
        <Ionicons name="cloud-offline-outline" size={36} color={colors.error} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {!!message && <Text style={styles.message}>{message}</Text>}
      {!!onRetry && (
        <TouchableOpacity style={styles.button} onPress={onRetry} accessibilityRole="button">
          <Text style={styles.buttonText}>Try again</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}
