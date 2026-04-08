import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { format } from 'date-fns';
import { LogEntry, BristolType, StoolColor, StoolQuantity } from '@/types';

interface LogsState {
  logs: LogEntry[];
  isLoading: boolean;
  loadLogs: () => Promise<void>;
  addLog: (entry: Omit<LogEntry, 'id' | 'timestamp'>, timestamp?: number) => Promise<void>;
  deleteLog: (id: string) => Promise<void>;
  clearAllLogs: () => Promise<void>;
  getLogsForDate: (date: string) => LogEntry[];
  getTodayLogs: () => LogEntry[];
  getWeekLogs: () => LogEntry[];
}

const STORAGE_KEY = '@popit_logs';

function generateId(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}


export const useLogsStore = create<LogsState>((set, get) => ({
  logs: [],
  isLoading: true,

  loadLogs: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      const logs: LogEntry[] = raw ? JSON.parse(raw) : [];
      set({ logs, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  addLog: async (entry, timestamp) => {
    const newLog: LogEntry = {
      ...entry,
      id: generateId(),
      timestamp: timestamp ?? Date.now(),
    };
    const updated = [newLog, ...get().logs];
    set({ logs: updated });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  deleteLog: async (id) => {
    const updated = get().logs.filter((l) => l.id !== id);
    set({ logs: updated });
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  },

  clearAllLogs: async () => {
    set({ logs: [] });
    await AsyncStorage.removeItem(STORAGE_KEY);
  },

  getLogsForDate: (date: string) => {
    return get().logs.filter(
      (l) => format(new Date(l.timestamp), 'yyyy-MM-dd') === date
    );
  },

  getTodayLogs: () => {
    const today = format(new Date(), 'yyyy-MM-dd');
    return get().getLogsForDate(today);
  },

  getWeekLogs: () => {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    return get().logs.filter((l) => l.timestamp >= weekAgo);
  },
}));
