import Toast from 'react-native-toast-message';

/**
 * Non-blocking user feedback. Use these for success messages and recoverable
 * errors; keep Alert.alert for confirmations that need a decision
 * (destructive actions, permissions).
 */
export function showSuccess(title: string, message?: string) {
  Toast.show({ type: 'success', text1: title, text2: message });
}

export function showError(title: string, message?: string) {
  Toast.show({ type: 'error', text1: title, text2: message, visibilityTime: 5000 });
}

export function showInfo(title: string, message?: string) {
  Toast.show({ type: 'info', text1: title, text2: message });
}
