import { createTelemetryDeck, TelemetryDeckReactSDK } from '@typedigital/telemetrydeck-react';
export type { TelemetryDeckReactSDK };
import { expoPlugin } from 'telemetrydeck-expo-plugin';
import AsyncStorage from '@react-native-async-storage/async-storage';

const APP_ID = '871ADC74-39C1-4638-8964-FD81E4CA309A'; // Reemplaza con tu App ID de telemetrydeck.com
const USER_ID_KEY = 'td_user_id';

let _td: TelemetryDeckReactSDK | null = null;

function generateUserId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export async function initTelemetryDeck(): Promise<TelemetryDeckReactSDK> {
  let userId = await AsyncStorage.getItem(USER_ID_KEY);
  if (!userId) {
    userId = generateUserId();
    await AsyncStorage.setItem(USER_ID_KEY, userId);
  }

  _td = createTelemetryDeck({
    appID: APP_ID,
    clientUser: userId,
    testMode: __DEV__,
    plugins: [expoPlugin],
  });

  return _td;
}

export function getTelemetryDeck(): TelemetryDeckReactSDK | null {
  return _td;
}

export function signal(type: string, payload?: Record<string, unknown>): void {
  _td?.signal(type, payload).catch(() => { });
}
