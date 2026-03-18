import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import PagerView from 'react-native-pager-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LayoutDashboard, CalendarDays, BarChart2, Sparkles, Settings } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

// Import screens directly so PagerView can render them
import AiScreen from './ai';
import InsightsScreen from './insights';
import DashboardScreen from './index';
import CalendarScreen from './calendar';
import SettingsScreen from './settings';

const INITIAL_PAGE = 2; // Today

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  const TABS = [
    { name: 'ai',       label: t('tabAI'),       Icon: Sparkles },
    { name: 'insights', label: t('tabAnalysis'),  Icon: BarChart2 },
    { name: 'index',    label: t('tabToday'),     Icon: LayoutDashboard },
    { name: 'calendar', label: t('tabHistory'),   Icon: CalendarDays },
    { name: 'settings', label: t('tabSettings'),  Icon: Settings },
  ];
  const pagerRef = useRef<PagerView>(null);
  const [activePage, setActivePage] = useState(INITIAL_PAGE);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    (async () => {
      try {
        const NavigationBar = await import('expo-navigation-bar');
        await NavigationBar.setVisibilityAsync('hidden');
        await NavigationBar.setBehaviorAsync('overlay-swipe');
      } catch {}
    })();
  }, []);

  const goToPage = useCallback((index: number) => {
    pagerRef.current?.setPage(index);
    setActivePage(index);
  }, []);

  const tabBarHeight = 56 + insets.bottom;

  return (
    <View style={styles.root}>
      <PagerView
        ref={pagerRef}
        style={styles.pager}
        initialPage={INITIAL_PAGE}
        onPageSelected={(e) => setActivePage(e.nativeEvent.position)}
        overdrag={false}
      >
        <View key="ai"       style={styles.page}><AiScreen isFocused={activePage === 0} /></View>
        <View key="insights" style={styles.page}><InsightsScreen /></View>
        <View key="index"    style={styles.page}><DashboardScreen /></View>
        <View key="calendar" style={styles.page}><CalendarScreen /></View>
        <View key="settings" style={styles.page}><SettingsScreen /></View>
      </PagerView>

      <View style={[styles.tabBar, { height: tabBarHeight, paddingBottom: Math.max(0, insets.bottom - 10) }]}>
        {TABS.map((tab, i) => {
          const active = activePage === i;
          return (
            <TouchableOpacity
              key={tab.name}
              style={styles.tabItem}
              onPress={() => goToPage(i)}
              activeOpacity={0.7}
            >
              <tab.Icon
                size={22}
                color={active ? Colors.primary : Colors.textTertiary}
                strokeWidth={active ? 2 : 1.6}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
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
    paddingTop: 8,
    gap: 3,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '400',
    color: Colors.textTertiary,
    letterSpacing: 0.1,
  },
  tabLabelActive: {
    color: Colors.primary,
    fontWeight: '600',
  },
});
