import { envHelper } from '../env/envHelper';

const isSupported = (): boolean => typeof window !== 'undefined' && 'Notification' in window;

const isEnabled = (): boolean =>
  envHelper.isEnabled(import.meta.env.VITE_NOTIFICATIONS_ENABLED) && isSupported();

/**
 * Asked for when a timer is started rather than on page load: a permission prompt that arrives
 * before the user has done anything is the one people click away.
 */
const requestPermission = async (): Promise<void> => {
  if (!isEnabled() || Notification.permission !== 'default') {
    return;
  }

  try {
    await Notification.requestPermission();
  } catch {
    // Older browsers use the callback form and reject the promise. Not worth a polyfill.
  }
};

const notify = (title: string, body: string): void => {
  if (!isEnabled() || Notification.permission !== 'granted') {
    return;
  }

  try {
    new Notification(title, { body, tag: 'pomodoro-session' });
  } catch {
    // Some browsers refuse to construct one outside a service worker. The in page banner has
    // already told the user, so this is genuinely optional.
  }
};

export const notificationHelper = {
  isSupported,
  isEnabled,
  requestPermission,
  notify,
};
