import { Alert } from '@/platform/alert';

interface ConfirmOptions {
  title: string;
  /** Everything that will change or be lost. */
  message: string;
  /** Names the action, such as "Delete subject". */
  confirmLabel: string;
  destructive?: boolean;
}

/** Asks before something that cannot be undone. Resolves to false when dismissed in any way. */
export function confirmAction({ title, message, confirmLabel, destructive = false }: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}
