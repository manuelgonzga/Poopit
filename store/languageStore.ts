import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Language = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'zh' | 'ja';

export const LANGUAGE_META: Record<Language, { label: string; native: string; flag: string }> = {
  en: { label: 'English',    native: 'English',    flag: '🇬🇧' },
  es: { label: 'Spanish',    native: 'Español',    flag: '🇪🇸' },
  pt: { label: 'Portuguese', native: 'Português',  flag: '🇧🇷' },
  fr: { label: 'French',     native: 'Français',   flag: '🇫🇷' },
  de: { label: 'German',     native: 'Deutsch',    flag: '🇩🇪' },
  zh: { label: 'Chinese',    native: '中文',        flag: '🇨🇳' },
  ja: { label: 'Japanese',   native: '日本語',      flag: '🇯🇵' },
};

const STORAGE_KEY = '@poopit_language';

interface LanguageStore {
  language: Language;
  setLanguage: (lang: Language) => Promise<void>;
  loadLanguage: () => Promise<void>;
}

export const useLanguageStore = create<LanguageStore>((set) => ({
  language: 'en',
  setLanguage: async (lang) => {
    set({ language: lang });
    await AsyncStorage.setItem(STORAGE_KEY, lang);
  },
  loadLanguage: async () => {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved) set({ language: saved as Language });
  },
}));
