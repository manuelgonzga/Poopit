import { create } from 'zustand';
import { CustomerInfo } from 'react-native-purchases';
import { getCustomerInfo, isPremiumCustomer } from '@/utils/purchases';

interface PurchasesStore {
  isPremium: boolean;
  customerInfo: CustomerInfo | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  setCustomerInfo: (info: CustomerInfo) => void;
  setPremium: (isPremium: boolean) => void;
}

export const usePurchasesStore = create<PurchasesStore>((set) => ({
  isPremium: false,
  customerInfo: null,
  isLoading: true,

  refresh: async () => {
    try {
      set({ isLoading: true });
      const info = await getCustomerInfo();
      set({ customerInfo: info, isPremium: isPremiumCustomer(info), isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  setCustomerInfo: (info: CustomerInfo) => {
    set({ customerInfo: info, isPremium: isPremiumCustomer(info) });
  },

  setPremium: (isPremium: boolean) => {
    set({ isPremium });
  },
}));
