import { Alert, Platform } from 'react-native';

export function showAlert(title, message, buttons) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }

  if (typeof window === 'undefined') return;

  const text = [title, message].filter(Boolean).join('\n\n');
  if (buttons?.length > 1) {
    const cancelButton = buttons.find((button) => button.style === 'cancel');
    const actionButton =
      buttons.find((button) => button !== cancelButton) || buttons[buttons.length - 1];
    if (window.confirm(text)) {
      actionButton?.onPress?.();
    } else {
      cancelButton?.onPress?.();
    }
    return;
  }

  window.alert(text);
  buttons?.[0]?.onPress?.();
}
