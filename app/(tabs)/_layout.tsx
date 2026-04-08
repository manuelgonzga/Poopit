import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Modal, Pressable } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, CalendarDays, BarChart2, Sparkles, Settings } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Haptics from 'expo-haptics';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import Onboarding from '@/components/Onboarding';
import { usePipStore } from '@/store/pipStore';



// Import screens directly so PagerView can render them
import AiScreen from './ai';
import InsightsScreen from './insights';
import DashboardScreen from './index';
import CalendarScreen from './calendar';
import SettingsScreen from './settings';

const GUT_PATH = "M 195 -20 C 450 70, 450 170, 195 250 C -60 330, -60 430, 195 510 C 450 590, 450 690, 195 770 C -60 850, -60 950, 195 1030";
function GutBackground() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%" viewBox="0 0 390 900" preserveAspectRatio="xMidYMid slice">
        <Path d={GUT_PATH} stroke="#D81B60" strokeWidth={58} strokeLinecap="round" fill="none" opacity={0.12} />
        <Path d={GUT_PATH} stroke="#F48FB1" strokeWidth={34} strokeLinecap="round" fill="none" opacity={0.15} />
      </Svg>
    </View>
  );
}

const INITIAL_PAGE = 2; // Today

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem('onboarding_done').then((val) => {
      if (!val) setShowOnboarding(true);
    });
  }, []);

  const handleOnboardingDone = useCallback(async () => {
    await AsyncStorage.setItem('onboarding_done', '1');
    setShowOnboarding(false);
  }, []);

  const TABS = [
    { name: 'ai', label: t('tabAI'), Icon: Sparkles },
    { name: 'insights', label: t('tabAnalysis'), Icon: BarChart2 },
    { name: 'index', label: t('tabToday'), Icon: LayoutDashboard },
    { name: 'calendar', label: t('tabHistory'), Icon: CalendarDays },
    { name: 'settings', label: t('tabSettings'), Icon: Settings },
  ];
  const introStatus = usePipStore((s) => s.introStatus);
  const introStep = usePipStore((s) => s.introStep);
  const finishIntro = usePipStore((s) => s.finishIntro);
  const [showPipModal, setShowPipModal] = useState(false);

  const router = useRouter();
  const pagerRef = useRef<PagerView>(null);
  const [activePage, setActivePage] = useState(INITIAL_PAGE);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    (async () => {
      try {
        const NavigationBar = await import('expo-navigation-bar');
        await NavigationBar.setVisibilityAsync('hidden');
        await NavigationBar.setBehaviorAsync('overlay-swipe');
      } catch { }
    })();
  }, []);

  const goToPage = useCallback((index: number) => {
    pagerRef.current?.setPage(index);
    setActivePage(index);
  }, []);


  const androidExtraPadding = Platform.OS === 'android' ? 18 : 0;
  const tabBarHeight = 56 + insets.bottom + androidExtraPadding;

  return (
    <View style={styles.root}>
      <GutBackground />
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={INITIAL_PAGE}
        onPageSelected={(e) => setActivePage(e.nativeEvent.position)}
        overdrag={false}
      >
        <View key="ai" style={styles.page}><AiScreen isFocused={activePage === 0} /></View>
        <View key="insights" style={styles.page}><InsightsScreen /></View>
        <View key="index" style={styles.page}><DashboardScreen /></View>
        <View key="calendar" style={styles.page}><CalendarScreen /></View>
        <View key="settings" style={styles.page}><SettingsScreen /></View>
      </PagerView>

      <View style={[styles.tabBar, { height: tabBarHeight, paddingBottom: Math.max(androidExtraPadding, insets.bottom - 10) }]}>
        {TABS.map((tab, i) => {
          const active = activePage === i;
          return (
            <TouchableOpacity
              key={tab.name}
              style={[styles.tabItem, i === 2 && styles.tabItemCenter]}
              onPress={() => {
                if (i === 2) {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  if (introStatus === 'pending') {
                    if (introStep >= 5) {
                      finishIntro();
                      router.push('/log');
                    } else {
                      goToPage(2);
                      setShowPipModal(true);
                    }
                    return;
                  }
                  router.push('/log');
                  return;
                }
                goToPage(i);
              }}
              activeOpacity={0.7}
            >
              {i === 2 ? (
                <View style={styles.centerBtnWrapper}>
                  <View style={StyleSheet.absoluteFill}>
                    <Svg width="82" height="46" viewBox="0 0 82 46">
                      <Path
                        d="M 26 1 L 56 1 Q 81 1 78 17 L 73 33 Q 71 44 55 44 L 27 44 Q 11 44 9 33 L 4 17 Q 1 1 26 1 Z"
                        fill={active ? '#D96A96' : '#EF8AB5'}
                      />
                    </Svg>
                  </View>
                  <Svg width="36" height="36" viewBox="0 0 26 26">
                    <Path d="M13 8 L13 18 M3 13 L23 13" stroke="rgba(255,255,255,0.35)" strokeWidth={5.5} strokeLinecap="round" fill="none" />
                    <Path d="M13 8 L13 18 M3 13 L23 13" stroke="white" strokeWidth={3} strokeLinecap="round" fill="none" />
                  </Svg>
                </View>
              ) : (
                <tab.Icon size={22} color={active ? Colors.primary : Colors.textTertiary} strokeWidth={active ? 2 : 1.6} />
              )}
              <Text style={[styles.tabLabel, { color: active ? Colors.primary : Colors.textTertiary }]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <Onboarding visible={showOnboarding} onDone={handleOnboardingDone} />

      <Modal visible={showPipModal} transparent animationType="fade" onRequestClose={() => setShowPipModal(false)}>
        <Pressable style={pipStyles.backdrop} onPress={() => setShowPipModal(false)}>
          <Pressable style={pipStyles.sheet} onPress={() => {}}>
            <Text style={pipStyles.title}>Pip tiene algo que contarte</Text>
            <Text style={pipStyles.body}>
              Creo que Pip (el gato) tiene algo que decirte antes de tu primer log... ¡pulsa en él para descubrirlo!
            </Text>
            <TouchableOpacity
              style={pipStyles.btn}
              onPress={() => { setShowPipModal(false); goToPage(2); }}
              activeOpacity={0.8}
            >
              <Text style={pipStyles.btnText}>Ir a ver a Pip</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  pager: {
    flex: 1,
  },
  page: {
    flex: 1,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceElevated,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 4,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
    paddingBottom: 6,
    gap: 3,
  },
  tabItemCenter: {},
  centerBtnWrapper: {
    width: 82,
    height: 46,
    marginTop: -20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: Colors.accentMuted,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '400',
    color: Colors.textTertiary,
    letterSpacing: 0.1,
  },
});

const pipStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  sheet: {
    backgroundColor: Colors.background,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    gap: 12,
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 21,
  },
  btn: {
    marginTop: 8,
    backgroundColor: 'transparent',
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
  },
});
