import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PREF_KEY = '@popit_notif_enabled';

interface NotificationStore {
  enabled: boolean;
  loaded: boolean;
  load: () => Promise<void>;
  setEnabled: (v: boolean) => Promise<void>;
}

export const useNotificationStore = create<NotificationStore>((set) => ({
  enabled: false,
  loaded: false,

  load: async () => {
    const val = await AsyncStorage.getItem(PREF_KEY);
    set({ enabled: val === 'true', loaded: true });
  },

  setEnabled: async (v) => {
    set({ enabled: v });
    await AsyncStorage.setItem(PREF_KEY, v ? 'true' : 'false');
  },
}));
