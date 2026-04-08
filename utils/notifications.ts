import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTIF_ID_KEY = '@popit_notif_id';

// Silent, low-priority delivery — no sound, no vibration
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('rhythm', {
    name: 'Rhythm reminders',
    importance: Notifications.AndroidImportance.LOW,
    sound: null,
    enableVibrate: false,
    vibrationPattern: null,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  await setupNotificationChannel();
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedule a discreet reminder for the predicted next visit.
 * Cancels any previously scheduled reminder first.
 * Does nothing if nextMs is less than 60 seconds away.
 */
export async function scheduleRhythmNotification(
  nextMs: number,
  title: string,
  body: string,
): Promise<void> {
  await cancelRhythmNotification();

  const secondsUntil = Math.floor((nextMs - Date.now()) / 1000);
  if (secondsUntil < 60) return;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: false,
      priority: Notifications.AndroidNotificationPriority.LOW,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: secondsUntil,
      repeats: false,
    },
  });

  await AsyncStorage.setItem(NOTIF_ID_KEY, id);
}

export async function cancelRhythmNotification(): Promise<void> {
  const id = await AsyncStorage.getItem(NOTIF_ID_KEY);
  if (id) {
    try {
      await Notifications.cancelScheduledNotificationAsync(id);
    } catch {
      // Already fired or invalid — ignore
    }
    await AsyncStorage.removeItem(NOTIF_ID_KEY);
  }
}
