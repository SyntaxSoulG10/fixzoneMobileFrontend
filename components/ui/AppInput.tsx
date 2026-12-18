import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  TextInputProps,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { makeThemedStyles, useTheme, useThemedStyles } from '../../context/theme_context';
interface AppInputProps extends TextInputProps {
  label?: string;
  leftElement?: React.ReactNode;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightIcon?: keyof typeof Ionicons.glyphMap;
  onRightIconPress?: () => void;
  /** Screen-reader label for the right icon button. */
  rightIconLabel?: string;
  error?: string;
  isPassword?: boolean;
}

const AppInput: React.FC<AppInputProps> = ({
  label,
  leftElement,
  leftIcon,
  rightIcon,
  onRightIconPress,
  error,
  rightIconLabel,
  isPassword = false,
  style,
  ...rest
}) => {
  const { colors } = useTheme();
  const styles = useThemedStyles(makeStyles);
  const [focused, setFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const togglePassword = () => setShowPassword((prev) => !prev);

  return (
    <View style={styles.wrapper}>
      {label && <Text style={styles.label}>{label}</Text>}

      <View
        style={[
          styles.inputContainer,
          focused && styles.inputFocused,
          !!error && styles.inputError,
        ]}
      >
        {leftElement}
        
        {leftIcon && (
          <Ionicons name={leftIcon} size={20} color={colors.textMuted} style={{ marginRight: 10 }} />
        )}

        <TextInput
          style={[styles.input, style]}
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword && !showPassword}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          accessibilityLabel={label}
          accessibilityHint={error || undefined}
          {...rest}
        />

        {/* Password toggle icon */}
        {isPassword && (
          <TouchableOpacity
            onPress={togglePassword}
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            hitSlop={8}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.primary}
            />
          </TouchableOpacity>
        )}

        {/* Custom right icon (non-password) */}
        {!isPassword && rightIcon && (
          <TouchableOpacity
            onPress={onRightIconPress}
            style={styles.iconBtn}
            disabled={!onRightIconPress}
            accessibilityRole="button"
            accessibilityLabel={rightIconLabel}
            accessibilityElementsHidden={!onRightIconPress}
            importantForAccessibility={onRightIconPress ? 'auto' : 'no-hide-descendants'}
          >
            <Ionicons name={rightIcon} size={20} color={colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
};

const makeStyles = makeThemedStyles(({ colors }) => ({
  wrapper: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    height: 54,
  },
  inputFocused: {
    borderColor: colors.primary,
  },
  inputError: {
    borderColor: colors.error,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  iconBtn: {
    padding: 4,
  },
  errorText: {
    color: colors.error,
    fontSize: 12,
    marginTop: 4,
  },
}));

export default AppInput;
