import { Alert } from '@/platform/alert';
import { authenticateAsync, hasHardwareAsync, isEnrolledAsync } from '@/platform/localAuthentication';
import { useSettingsStore } from '@/stores';

const canAuthenticate = async () => (await hasHardwareAsync()) && (await isEnrolledAsync());

/** Turning the lock on or off needs the same unlock as opening the app, so nobody else can switch it off. */
export function useAppLock() {
  const enabled = useSettingsStore((s) => s.appLockEnabled);
  const toggleAppLock = useSettingsStore((s) => s.toggleAppLock);

  const setEnabled = async (on: boolean) => {
    if (!(await canAuthenticate())) {
      // Without a screen lock on the phone the app can't lock either, so turning it off needs no proof.
      if (!on) toggleAppLock();
      else Alert.alert('Set up a screen lock first', "Add a passcode, fingerprint or face in your phone's settings, then turn on App lock.");
      return;
    }
    const { success } = await authenticateAsync({ promptMessage: on ? 'Turn on App lock' : 'Turn off App lock', fallbackLabel: 'Use passcode' });
    if (success) toggleAppLock();
  };

  return { enabled, setEnabled: (on: boolean) => void setEnabled(on) };
}
