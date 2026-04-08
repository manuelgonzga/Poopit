import React, { useEffect } from 'react';
import { View, StyleSheet } from 'react-native';
import RevenueCatUI, { PAYWALL_RESULT } from 'react-native-purchases-ui';
import { router } from 'expo-router';
import { usePurchasesStore } from '@/store/purchasesStore';
import { Colors } from '@/constants/colors';
import { ENTITLEMENT_ID } from '@/utils/purchases';
import { signal } from '@/utils/telemetry';

export default function PaywallScreen() {
  const refresh = usePurchasesStore((s) => s.refresh);

  useEffect(() => { signal('Paywall.Shown'); }, []);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  };

  const handleDismiss = () => {
    signal('Paywall.Dismissed');
    goBack();
  };

  const handlePurchaseCompleted = async () => {
    signal('Paywall.Converted', { trigger: 'purchase' });
    await refresh();
    goBack();
  };

  const handleRestoreCompleted = async () => {
    signal('Paywall.Converted', { trigger: 'restore' });
    await refresh();
    goBack();
  };

  return (
    <View style={styles.root}>
      <RevenueCatUI.Paywall
        
        onDismiss={handleDismiss}
        onPurchaseCompleted={handlePurchaseCompleted}
        onRestoreCompleted={handleRestoreCompleted}
        onPurchaseError={(e) => { console.warn('Purchase error', e); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
});
