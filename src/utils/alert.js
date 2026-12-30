import { Alert, Platform } from 'react-native';

let webAlertHandler = null;

/**
 * Register a React-rendered alert host for web. react-native-web's Alert.alert
 * is a no-op, so web needs an in-app toast/dialog to surface messages.
 */
export function registerWebAlert(handler) {
  webAlertHandler = handler;
}

export function showAlert(title, message, buttons) {
  if (Platform.OS !== 'web') {
    return Alert.alert(title, message, buttons);
  }
  if (webAlertHandler) {
    return webAlertHandler(title, message, buttons);
  }
  // Fallback before AlertHost mounts.
  if (typeof window !== 'undefined') {
    if (buttons?.length) {
      const action = buttons.find((b) => b.style !== 'cancel') || buttons[buttons.length - 1];
      if (window.confirm(`${title}\n\n${message || ''}`) && action?.onPress) {
        action.onPress();
      }
    } else {
      window.alert(`${title}\n\n${message || ''}`);
    }
  }
  return undefined;
}
