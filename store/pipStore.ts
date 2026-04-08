import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@popit_pip_intro';

export type IntroStatus = 'idle' | 'pending' | 'done';

interface PipState {
  introStatus: IntroStatus;
  introStep: number;
  setIntroStep: (step: number) => void;
  load: () => Promise<void>;
  startIntro: () => Promise<void>;
  finishIntro: () => Promise<void>;
}

export const usePipStore = create<PipState>((set) => ({
  introStatus: 'idle',
  introStep: 0,
  
  setIntroStep: (step) => set({ introStep: step }),

  load: async () => {
    const val = await AsyncStorage.getItem(KEY);
    set({ introStatus: (val as IntroStatus) ?? 'idle' });
  },

  startIntro: async () => {
    await AsyncStorage.setItem(KEY, 'pending');
    set({ introStatus: 'pending', introStep: 0 });
  },

  finishIntro: async () => {
    await AsyncStorage.setItem(KEY, 'done');
    set({ introStatus: 'done' });
  },
}));
