import Purchases, { LOG_LEVEL, CustomerInfo } from 'react-native-purchases';
import { Platform } from 'react-native';

// RevenueCat public API keys — safe to include in client apps.
// Use the iOS key for iOS and the Android key for Android.
// Both point to the same RC project.
const API_KEYS = {
  ios: 'test_YXfilZHMgCTIiFTPudgecPyHIGO',
  android: 'test_YXfilZHMgCTIiFTPudgecPyHIGO',
};

export const ENTITLEMENT_ID = 'Poopit Premium';

export function configureRevenueCat() {
  if (__DEV__) {
    Purchases.setLogLevel(LOG_LEVEL.DEBUG);
  }

  const apiKey = Platform.OS === 'ios' ? API_KEYS.ios : API_KEYS.android;
  Purchases.configure({ apiKey });
}

export function isPremiumCustomer(info: CustomerInfo): boolean {
  return info.entitlements.active[ENTITLEMENT_ID] !== undefined;
}

export async function getCustomerInfo(): Promise<CustomerInfo> {
  return Purchases.getCustomerInfo();
}

export async function restorePurchases(): Promise<CustomerInfo> {
  return Purchases.restorePurchases();
}
