import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { Keyboard } from '@capacitor/keyboard';
import { PushNotifications } from '@capacitor/push-notifications';

export interface NativeCapabilities {
  isNative: boolean;
  platform: 'web' | 'android' | 'ios';
}

export function getNativeCapabilities(): NativeCapabilities {
  const platform = Capacitor.getPlatform() as 'web' | 'android' | 'ios';
  return {
    isNative: Capacitor.isNativePlatform(),
    platform,
  };
}

export async function initializeCapacitorBridge(options: {
  onDeepLink?: (path: string) => void;
  onPushToken?: (token: string) => void;
  onPushReceived?: (title: string, body: string) => void;
}): Promise<() => void> {
  const { isNative } = getNativeCapabilities();
  if (!isNative) {
    return () => {};
  }

  const removers: Array<() => void> = [];

  try {
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0B192C' });
  } catch {
    // StatusBar unavailable on current platform
  }

  try {
    const showHandle = await Keyboard.addListener('keyboardWillShow', (info) => {
      document.documentElement.style.setProperty('--keyboard-height', `${info.keyboardHeight}px`);
      document.body.classList.add('keyboard-open');
    });
    const hideHandle = await Keyboard.addListener('keyboardWillHide', () => {
      document.documentElement.style.setProperty('--keyboard-height', '0px');
      document.body.classList.remove('keyboard-open');
    });
    removers.push(() => {
      void showHandle.remove();
      void hideHandle.remove();
    });
  } catch {
    // Keyboard plugin unavailable
  }

  try {
    const urlHandle = await CapApp.addListener('appUrlOpen', (event) => {
      try {
        const parsed = new URL(event.url);
        if (parsed.pathname && options.onDeepLink) {
          options.onDeepLink(parsed.pathname + parsed.search);
        }
      } catch {
        // Ignore malformed deep link
      }
    });
    removers.push(() => {
      void urlHandle.remove();
    });
  } catch {
    // App plugin unavailable
  }

  try {
    const perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'granted') {
      await PushNotifications.register();
    }
    const regHandle = await PushNotifications.addListener('registration', (token) => {
      options.onPushToken?.(token.value);
    });
    const recvHandle = await PushNotifications.addListener('pushNotificationReceived', (notification) => {
      options.onPushReceived?.(notification.title || 'Tender Update', notification.body || '');
    });
    removers.push(() => {
      void regHandle.remove();
      void recvHandle.remove();
    });
  } catch {
    // Push notifications require native FCM/APNs credentials
  }

  return () => {
    removers.forEach((fn) => fn());
  };
}

export async function requestMobilePushPermission(): Promise<'granted' | 'denied' | 'unsupported'> {
  if (!Capacitor.isNativePlatform()) {
    return 'unsupported';
  }
  try {
    const result = await PushNotifications.requestPermissions();
    if (result.receive === 'granted') {
      await PushNotifications.register();
      return 'granted';
    }
    return 'denied';
  } catch {
    return 'unsupported';
  }
}
