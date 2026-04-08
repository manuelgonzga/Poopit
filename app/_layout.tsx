import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Purchases from 'react-native-purchases';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TelemetryDeckProvider } from '@typedigital/telemetrydeck-react';
import { TelemetryDeckReactSDK } from '@/utils/telemetry';
import { useLogsStore } from '@/store/logsStore';
import { useLanguageStore } from '@/store/languageStore';
import { useNotificationStore } from '@/store/notificationStore';
import { usePurchasesStore } from '@/store/purchasesStore';
import { usePipStore } from '@/store/pipStore';
import { configureRevenueCat } from '@/utils/purchases';
import { setupNotificationChannel } from '@/utils/notifications';
import { useRhythmNotification } from '@/hooks/useRhythmNotification';
import { Colors } from '@/constants/colors';
import { initAds } from '@/utils/adManager';
import { initTelemetryDeck, signal } from '@/utils/telemetry';
import Onboarding from '@/components/Onboarding';

export default function RootLayout() {
  const loadLogs = useLogsStore((s) => s.loadLogs);
  const loadLanguage = useLanguageStore((s) => s.loadLanguage);
  const loadNotifPrefs = useNotificationStore((s) => s.load);
  const { refresh: refreshPurchases, setCustomerInfo } = usePurchasesStore();
  const { load: loadPipStore, startIntro } = usePipStore();

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [telemetryDeck, setTelemetryDeck] = useState<TelemetryDeckReactSDK | null>(null);
  const [tdReady, setTdReady] = useState(false);

  useRhythmNotification();

  useEffect(() => {
    loadLogs();
    loadLanguage();
    loadNotifPrefs();
    loadPipStore();
    setupNotificationChannel();
    initAds();

    // Initialize RevenueCat and fetch initial customer info
    configureRevenueCat();
    refreshPurchases();

    // Initialize TelemetryDeck and check onboarding in parallel
    // TelemetryDeck y onboarding en paralelo — TD nunca bloquea el inicio
    AsyncStorage.getItem('hasSeenOnboarding').then((onboardingVal) => {
      if (!onboardingVal) setShowOnboarding(true);
      setIsReady(true);
    });

    initTelemetryDeck()
      .then((td) => {
        setTelemetryDeck(td);
        setTdReady(true);
      })
      .catch(() => setTdReady(true)); // fallo silencioso, la app sigue funcionando

    // Keep premium state in sync whenever the app gets customer info updates
    const listener = (info: any) => setCustomerInfo(info);
    Purchases.addCustomerInfoUpdateListener(listener);

    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, []);

  // Signals diferidos: esperan a que TD esté listo
  useEffect(() => {
    if (!tdReady) return;
    if (showOnboarding) signal('Onboarding.Started');
    else signal('App.Launched');
  }, [tdReady]);

  const handleOnboardingDone = async () => {
    await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    setShowOnboarding(false);
    signal('Onboarding.Completed');
    await startIntro();
  };

  if (!isReady) return null;

  return (
    <TelemetryDeckProvider telemetryDeck={telemetryDeck!}>
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Colors.background }}>
      <StatusBar style="dark" backgroundColor={Colors.background} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: 'slide_from_bottom',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="log"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="paywall"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
            headerShown: false,
          }}
        />
      </Stack>
      <Onboarding visible={showOnboarding} onDone={handleOnboardingDone} />
    </GestureHandlerRootView>
    </TelemetryDeckProvider>
  );
}
