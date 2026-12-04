import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';

const LOCK_KEY = 'spendly.biometric_lock';

export interface BiometricAvailability {
  available: boolean;
  enrolled: boolean;
  label: string;
}

export async function getBiometricAvailability(): Promise<BiometricAvailability> {
  try {
    const [hasHardware, enrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const usesFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    return {
      available: hasHardware,
      enrolled,
      label: usesFace ? 'Face ID' : 'Fingerprint',
    };
  } catch {
    return { available: false, enrolled: false, label: 'Biometrics' };
  }
}

export async function authenticate(reason = 'Unlock Spendly'): Promise<boolean> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: reason,
      cancelLabel: 'Cancel',
      fallbackLabel: 'Use device passcode',
      disableDeviceFallback: false,
    });
    return result.success;
  } catch {
    return false;
  }
}

/** The lock marker lives in SecureStore, never in the SQLite ledger. */
export async function setLockEnabled(enabled: boolean): Promise<void> {
  try {
    if (enabled) {
      await SecureStore.setItemAsync(LOCK_KEY, 'enabled');
    } else {
      await SecureStore.deleteItemAsync(LOCK_KEY);
    }
  } catch {
    // SecureStore is unavailable on web — the setting simply stays off.
  }
}

export async function isLockEnabled(): Promise<boolean> {
  try {
    const value = await SecureStore.getItemAsync(LOCK_KEY);
    return value === 'enabled';
  } catch {
    return false;
  }
}

export async function clearLock(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(LOCK_KEY);
  } catch {
    // Ignore — nothing to clear.
  }
}
