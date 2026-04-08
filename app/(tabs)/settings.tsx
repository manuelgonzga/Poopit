import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  Share,
  Linking,
  Platform,
  Image,
  DevSettings,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import {
  Trash2,
  Shield,
  BookOpen,
  ChevronRight,
  X,
  FileText,
  Share2,
} from 'lucide-react-native';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { router } from 'expo-router';
import RevenueCatUI from 'react-native-purchases-ui';
import { useLogsStore } from '@/store/logsStore';
import { usePurchasesStore } from '@/store/purchasesStore';
import { restorePurchases } from '@/utils/purchases';
import { Colors } from '@/constants/colors';
import { BRISTOL_SCALE, BristolTier } from '@/constants/bristol';
import { useLanguageStore, LANGUAGE_META, Language } from '@/store/languageStore';
import { useNotificationStore } from '@/store/notificationStore';
import { requestNotificationPermission, cancelRhythmNotification } from '@/utils/notifications';
import { useI18n } from '@/hooks/useI18n';
import { TranslationKeys } from '@/constants/i18n';
import { Globe, FlaskConical, Mail, Star, LayoutGrid, Bell, Settings2, PlayCircle, RefreshCw } from 'lucide-react-native';
import Constants from 'expo-constants';
import Onboarding from '@/components/Onboarding';
import { usePipStore } from '@/store/pipStore';

const IS_EXPO_GO = Constants.appOwnership === 'expo';

const TIER_COLORS: Record<BristolTier, string> = {
  gold: '#A0724E',
  acceptable: '#C49A2E',
  problematic: '#C4401E',
  worst: '#8C1A14',
};

const COLOR_META: Record<string, { label: string; color: string }> = {
  'brown': { label: 'Brown', color: '#C4785A' },
  'dark-brown': { label: 'Dark brown', color: '#7A4E35' },
  'light-brown': { label: 'Light brown', color: '#D4A07A' },
  'yellow': { label: 'Yellow', color: '#D4B85A' },
  'green': { label: 'Green', color: '#7A9E7E' },
  'red': { label: 'Red', color: '#C45A5A' },
  'black': { label: 'Black', color: '#3A3A3A' },
};

const BRISTOL_SCORES: Record<number, number> = { 1: 2.5, 2: 5.5, 3: 8.5, 4: 10, 5: 8, 6: 5, 7: 2 };
const COLOR_SCORES: Record<string, number> = {
  'brown': 10, 'dark-brown': 10, 'light-brown': 10, 'green': 6, 'yellow': 5, 'red': 2, 'black': 1,
};
const EFFORT_SCORES = [10, 8, 5, 3, 1];
const EFFORT_LABELS = ['None', 'Very mild', 'Moderate', 'Considerable', 'Painful'];
const EFFORT_COLORS = ['#5B8A60', '#8AAF6C', '#B8935A', '#C4603A', '#9E3028'];

const TAG_MAP: Record<string, TranslationKeys> = {
  dairy: 'dairy', gluten: 'gluten', fiber: 'highFiber',
  spicy: 'spicy', caffeine: 'caffeine', 'low-water': 'lowWater',
};
const SYM_MAP: Record<string, TranslationKeys> = {
  bloating: 'bloating', gas: 'gas', cramps: 'cramps',
  nausea: 'nausea', urgency: 'urgency', incomplete: 'incomplete',
};

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { logs, clearAllLogs } = useLogsStore();
  const startIntro = usePipStore((s) => s.startIntro);
  const [showBristol, setShowBristol] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showLanguage, setShowLanguage] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [expandedType, setExpandedType] = useState<number | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [showMoreApps, setShowMoreApps] = useState(false);
  const [versionClickCount, setVersionClickCount] = useState(0);
  const { t, formatDate } = useI18n();
  const language = useLanguageStore((s) => s.language);
  const notifEnabled = useNotificationStore((s) => s.enabled);
  const setNotifEnabled = useNotificationStore((s) => s.setEnabled);
  const isPremium = usePurchasesStore((s) => s.isPremium);
  const setPremium = usePurchasesStore((s) => s.setPremium);
  const refreshPurchases = usePurchasesStore((s) => s.refresh);

  const handleOpenPaywall = () => router.push('/paywall');

  const handleCustomerCenter = async () => {
    try {
      const url = Platform.OS === 'ios'
        ? 'https://apps.apple.com/account/subscriptions'
        : 'https://play.google.com/store/account/subscriptions';
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert('Error', 'Unable to open subscription management.');
      }
    } catch (e) {
      console.warn('Customer center error', e);
    }
  };

  const handleRestorePurchases = async () => {
    try {
      await restorePurchases();
      await refreshPurchases();
    } catch {
      Alert.alert('', 'No purchases found to restore.');
    }
  };

  const handleNotifToggle = async (value: boolean) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert('', t('notifPermDenied'));
        return;
      }
    } else {
      await cancelRhythmNotification();
    }
    await setNotifEnabled(value);
  };
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  // ── Report data ────────────────────────────────────────────────────────────
  const report = useMemo(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = logs.filter((l) => l.timestamp >= cutoff);
    const total = recent.length;
    if (total === 0) return null;

    const dateFrom = formatDate(subDays(new Date(), 29), 'MMM d');
    const dateTo = formatDate(new Date(), 'MMM d, yyyy');

    // Active days
    const uniqueDays = new Set(recent.map((l) => format(new Date(l.timestamp), 'yyyy-MM-dd')));
    const activeDays = uniqueDays.size;
    const avgPerDay = (total / 30).toFixed(1);

    // Best streak
    const allDays = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() });
    let streak = 0, best = 0, cur = 0;
    for (const d of allDays) {
      if (uniqueDays.has(format(d, 'yyyy-MM-dd'))) { cur++; best = Math.max(best, cur); }
      else cur = 0;
    }
    streak = best;

    // Bristol
    const bristolCounts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
    recent.forEach((l) => bristolCounts[l.bristolType]++);
    const bristolDist = BRISTOL_SCALE.map((b) => ({
      ...b, count: bristolCounts[b.type],
      pct: Math.round((bristolCounts[b.type] / total) * 100),
      color: Colors.bristolHealth[b.type],
    })).filter((b) => b.count > 0).sort((a, b) => b.count - a.count);
    const dominantBristol = bristolDist[0];
    const idealPct = Math.round(((bristolCounts[3] + bristolCounts[4]) / total) * 100);

    // Color
    const COLOR_MAP: Record<string, TranslationKeys> = {
      'brown': 'brown', 'dark-brown': 'darkBrown', 'light-brown': 'lightBrown',
      'yellow': 'yellow', 'green': 'green', 'red': 'red', 'black': 'black',
    };
    const colorCounts: Record<string, number> = {};
    recent.forEach((l) => { colorCounts[l.color] = (colorCounts[l.color] ?? 0) + 1; });
    const colorDist = Object.entries(COLOR_META)
      .map(([key, meta]) => ({ key, ...meta, label: t(COLOR_MAP[key]), count: colorCounts[key] ?? 0, pct: Math.round(((colorCounts[key] ?? 0) / total) * 100) }))
      .filter((c) => c.count > 0).sort((a, b) => b.count - a.count);

    // Effort
    const effortCounts = [0, 0, 0, 0, 0];
    recent.forEach((l) => effortCounts[l.effort]++);
    const effortDist = effortCounts.map((count, i) => {
      const eKeys: TranslationKeys[] = ['none', 'veryMild', 'moderate', 'considerable', 'painful'];
      return {
        level: i, label: t(eKeys[i]), color: EFFORT_COLORS[i],
        count, pct: Math.round((count / total) * 100),
      };
    }).filter((e) => e.count > 0).sort((a, b) => b.count - a.count);
    const avgEffort = (recent.reduce((s, l) => s + l.effort, 0) / total).toFixed(1);

    // Time of day
    const timeSlots = [
      { label: t('morning'), range: '6–12h', count: 0, color: '#D4A07A' },
      { label: t('afternoon'), range: '12–18h', count: 0, color: '#C4785A' },
      { label: t('evening'), range: '18–24h', count: 0, color: '#7A4E35' },
      { label: t('night'), range: '0–6h', count: 0, color: '#3A2A20' },
    ];
    recent.forEach((l) => {
      const h = new Date(l.timestamp).getHours();
      if (h >= 6 && h < 12) timeSlots[0].count++;
      else if (h >= 12 && h < 18) timeSlots[1].count++;
      else if (h >= 18) timeSlots[2].count++;
      else timeSlots[3].count++;
    });
    const timeDist = timeSlots.map((s) => ({ ...s, pct: Math.round((s.count / total) * 100) }))
      .filter((s) => s.count > 0).sort((a, b) => b.count - a.count);

    // Tags (causes)
    const tagCounts: Record<string, number> = {};
    recent.forEach((l) => (l.tags ?? []).forEach((t) => { tagCounts[t] = (tagCounts[t] ?? 0) + 1; }));
    const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([tag, count]) => ({ tag, count, pct: Math.round((count / total) * 100) }));

    // Symptoms
    const symptomCounts: Record<string, number> = {};
    recent.forEach((l) => (l.symptoms ?? []).forEach((s) => { symptomCounts[s] = (symptomCounts[s] ?? 0) + 1; }));
    const topSymptoms = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([symptom, count]) => ({ symptom, count, pct: Math.round((count / total) * 100) }));

    // Notes count
    const logsWithNotes = recent.filter((l) => l.notes && l.notes.trim().length > 0).length;

    // Gut score
    const bristolAvg = recent.reduce((s, l) => s + (BRISTOL_SCORES[l.bristolType] ?? 5), 0) / total;
    const effortAvg2 = recent.reduce((s, l) => s + (EFFORT_SCORES[l.effort] ?? 5), 0) / total;
    const colorAvg = recent.reduce((s, l) => s + (COLOR_SCORES[l.color] ?? 5), 0) / total;
    const perDay2 = total / 30;
    let regScore: number;
    if (perDay2 >= 1 && perDay2 <= 1.5) regScore = 10;
    else if (perDay2 >= 0.7 && perDay2 < 1) regScore = 8;
    else if (perDay2 > 1.5 && perDay2 <= 2) regScore = 8;
    else if (perDay2 >= 0.4 && perDay2 < 0.7) regScore = 6;
    else if (perDay2 > 2 && perDay2 <= 2.5) regScore = 6;
    else if (perDay2 >= 0.2 && perDay2 < 0.4) regScore = 4;
    else if (perDay2 > 2.5 && perDay2 <= 3) regScore = 4;
    else regScore = 2;
    const gutScore = Math.round(Math.min(10, Math.max(1, 0.40 * bristolAvg + 0.25 * effortAvg2 + 0.20 * colorAvg + 0.15 * regScore)) * 10) / 10;
    const gutLabel = gutScore >= 8.5 ? t('excellent') : gutScore >= 7 ? t('good') : gutScore >= 5 ? t('fair') : t('needsWork');
    const gutColor = gutScore >= 8 ? '#5B8A60' : gutScore >= 6 ? '#B8935A' : '#C4603A';

    return { dateFrom, dateTo, total, activeDays, avgPerDay, streak, idealPct, bristolDist, dominantBristol, colorDist, effortDist, avgEffort, timeDist, gutScore, gutLabel, gutColor, topTags, topSymptoms, logsWithNotes };
  }, [logs]);

  const handleShare = () => {
    if (!report) return;

    const text = [
      t('reportHeader'),
      t('reportPeriod', report.dateFrom, report.dateTo),
      ``,
      t('reportSummaryHeader'),
      t('reportGutScore', report.gutScore.toFixed(1), report.gutLabel),
      t('reportTotalLogs', report.total),
      t('reportActiveDays', report.activeDays),
      t('reportAvgDay', report.avgPerDay),
      t('reportBestStreak', report.streak),
      t('reportIdealTypes', report.idealPct),
      ``,
      t('reportBristolHeader'),
      report.bristolDist.map((b) => `  ${t('type')} ${b.type} (${t(`b${b.type}desc` as any)}): ${b.pct}% (${b.count} ${t(b.count === 1 ? 'entry' : 'entries')})`).join('\n'),
      ``,
      t('reportColourHeader'),
      report.colorDist.map((c) => `  ${c.label}: ${c.pct}% (${c.count} ${t(c.count === 1 ? 'entry' : 'entries')})`).join('\n'),
      ``,
      t('reportEffortHeader'),
      t('reportAvgEffort', report.avgEffort),
      report.effortDist.map((e) => `  ${e.label}: ${e.pct}% (${e.count} ${t(e.count === 1 ? 'entry' : 'entries')})`).join('\n'),
      ``,
      t('reportTimeHeader'),
      report.timeDist.map((time) => `  ${time.label} (${time.range}): ${time.pct}%`).join('\n'),
      ...(report.topTags.length > 0 ? [
        ``,
        t('reportTriggersHeader'),
        report.topTags.map((t_) => `  ${t(TAG_MAP[t_.tag] ?? t_.tag as any)}: ${t_.count}x (${t_.pct}%)`).join('\n'),
      ] : []),
      ...(report.topSymptoms.length > 0 ? [
        ``,
        t('reportSymptomsHeader'),
        report.topSymptoms.map((s) => `  ${t(SYM_MAP[s.symptom] ?? s.symptom as any)}: ${s.pct}%`).join('\n'),
      ] : []),
      ...(report.logsWithNotes > 0 ? [``, t('reportNotesCount', report.logsWithNotes, report.total)] : []),
      ``,
      t('reportFooter'),
    ].join('\n');

    Share.share({ message: text, title: t('reportShareTitle') });
  };

  const addLog = useLogsStore((s) => s.addLog);

  const handleSeedData = async () => {
    const bristols: number[] = [3, 4, 4, 3, 4, 5, 4, 3, 4, 4, 2, 4, 4, 3, 4, 4, 5, 4, 3, 4, 6, 4, 4, 3, 4];
    const colors = ['brown', 'brown', 'dark-brown', 'brown', 'light-brown', 'brown', 'brown', 'dark-brown', 'brown', 'brown', 'yellow', 'brown', 'dark-brown', 'brown', 'brown', 'brown', 'light-brown', 'brown', 'dark-brown', 'brown', 'brown', 'brown', 'green', 'brown', 'dark-brown'];
    const efforts = [0, 1, 0, 0, 1, 2, 0, 1, 0, 0, 2, 1, 0, 0, 1, 0, 1, 0, 2, 0, 3, 1, 0, 0, 1];
    const qtys = ['medium', 'medium', 'medium', 'small', 'medium', 'medium', 'large', 'medium', 'medium', 'small', 'medium', 'medium', 'medium', 'large', 'medium', 'medium', 'small', 'medium', 'medium', 'medium', 'small', 'medium', 'medium', 'large', 'medium'] as const;
    const tags = [['caffeine'], ['dairy'], [], ['spicy'], ['high-fiber'], [], [], ['caffeine'], [], [], ['gluten'], ['dairy'], [], [], [], ['caffeine'], [], [], ['spicy'], [], [], [], [], ['high-fiber'], []];
    const symptoms = [[], [], ['bloating'], [], [], [], [], ['gas'], [], [], [], [], ['cramps'], [], [], [], [], [], [], [], [], [], [], [], []];
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;
    for (let i = 0; i < bristols.length; i++) {
      const daysAgo = Math.floor((bristols.length - i) * 1.1);
      const hour = [7, 8, 8, 9, 7, 8, 14, 8, 7, 9, 8, 7, 8, 8, 7, 9, 8, 7, 15, 8, 7, 8, 9, 7, 8][i];
      const ts = now - daysAgo * day + hour * 3600 * 1000;
      await addLog({
        bristolType: bristols[i] as any,
        color: colors[i] as any,
        quantity: qtys[i],
        effort: efforts[i],
        tags: tags[i].length ? tags[i] : undefined,
        symptoms: symptoms[i].length ? symptoms[i] : undefined,
      }, ts);
    }
    Alert.alert('Done', '25 test entries added across the last 30 days.');
  };

  const handleClearData = () => {
    Alert.alert(
      t('clearDataConfirmTitle'),
      t('clearDataConfirmBody', logs.length),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('deleteAll'), style: 'destructive', onPress: clearAllLogs },
      ]
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <Text style={styles.screenTitle}>{t('settingsTitle')}</Text>
        </Animated.View>

        {/* ── Premium ── */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)}>
          <Text style={styles.groupLabel}>{t('premiumSection')}</Text>
          {isPremium ? (
            <View style={styles.group}>
              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: '#A0724E18' }]}>
                    <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 30, height: 30 }} />
                  </View>
                  <View>
                    <Text style={styles.rowTitle}>{t('premiumActive')}</Text>
                    <Text style={styles.rowSub}>{t('premiumActiveSub')}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.separator} />
              <TouchableOpacity style={styles.row} onPress={handleCustomerCenter} activeOpacity={0.7}>
                <View style={styles.rowLeft}>
                  <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                    <Settings2 size={16} color={Colors.primary} strokeWidth={1.8} />
                  </View>
                  <View>
                    <Text style={styles.rowTitle}>{t('premiumManage')}</Text>
                    <Text style={styles.rowSub}>{t('premiumManageSub')}</Text>
                  </View>
                </View>
                <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <TouchableOpacity
                style={[
                  styles.group, 
                  { 
                    borderColor: '#9A761F', 
                    borderWidth: 2.5, 
                    padding: 20, 
                    marginBottom: 16, 
                    backgroundColor: '#FAFAF9', 
                    overflow: 'hidden',
                    shadowColor: '#9A761F',
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.25,
                    shadowRadius: 10,
                    elevation: 5
                  }
                ]}
                onPress={handleOpenPaywall}
                activeOpacity={0.8}
              >
                <Image 
                  source={{ uri: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=1080&auto=format&fit=crop' }} 
                  style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.3 }}
                  resizeMode="cover"
                />

                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
                  <View style={{ marginRight: 16, alignItems: 'center', justifyContent: 'center' }}>
                    <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 54, height: 54 }} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 18, fontWeight: '900', color: '#000000', letterSpacing: 0.1, marginBottom: 3 }}>
                      {t('premiumUpgrade') || 'PoopIt Premium'}
                    </Text>
                    <Text style={{ fontSize: 13, color: '#1A1A1A', fontWeight: '600' }}>
                      {t('premiumUpgradeSub') || 'Unlock advanced insights and charts'}
                    </Text>
                  </View>
                </View>

                <View style={{
                  backgroundColor: 'transparent',
                  borderWidth: 2,
                  borderColor: '#9A761F',
                  borderRadius: 14,
                  paddingVertical: 12,
                  alignItems: 'center',
                  flexDirection: 'row',
                  justifyContent: 'center',
                }}>
                  <Text style={{ color: '#9A761F', fontSize: 15, fontWeight: '800', marginRight: 6, letterSpacing: 0.2 }}>
                    {t('premiumUpgrade') || 'Get Premium'}
                  </Text>
                  <ChevronRight size={18} color="#9A761F" strokeWidth={3} style={{ marginTop: 1 }} />
                </View>
              </TouchableOpacity>

              <View style={[styles.group, { marginTop: 0 }]}>
                    <TouchableOpacity style={styles.row} onPress={handleRestorePurchases} activeOpacity={0.7}>
                      <View style={styles.rowLeft}>
                        <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                          <Settings2 size={16} color={Colors.primary} strokeWidth={1.8} />
                        </View>
                        <View>
                          <Text style={styles.rowTitle}>{t('premiumRestore')}</Text>
                        </View>
                      </View>
                      <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
                    </TouchableOpacity>
                  </View>
                </>
              )}
            </Animated.View>
        {/* ── Data ── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)}>
          <Text style={styles.groupLabel}>{t('dataSection')}</Text>
          <View style={styles.group}>
            <TouchableOpacity style={styles.row} onPress={() => setShowReport(true)} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <FileText size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('monthlyReport')}</Text>
                  <Text style={styles.rowSub}>{t('monthlyReportSub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>

            {IS_EXPO_GO && (
              <>
                <View style={styles.separator} />
                <TouchableOpacity style={styles.row} onPress={handleSeedData} activeOpacity={0.7}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: '#5B8A6018' }]}>
                      <FlaskConical size={16} color="#5B8A60" strokeWidth={1.8} />
                    </View>
                    <View>
                      <Text style={[styles.rowTitle, { color: '#5B8A60' }]}>Generate test data</Text>
                      <Text style={styles.rowSub}>Add 25 sample entries (Expo Go only)</Text>
                    </View>
                  </View>
                </TouchableOpacity>
                <View style={styles.separator} />
                <TouchableOpacity style={styles.row} onPress={() => setPremium(!isPremium)} activeOpacity={0.7}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: '#9A761F18' }]}>
                      <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 30, height: 30 }} />
                    </View>
                    <View>
                      <Text style={[styles.rowTitle, { color: '#9A761F' }]}>Dev: Toggle Premium</Text>
                      <Text style={styles.rowSub}>Turn premium {isPremium ? 'OFF' : 'ON'} (Expo Go only)</Text>
                    </View>
                  </View>
                </TouchableOpacity>
              </>
            )}

            <View style={styles.separator} />

            <TouchableOpacity style={styles.row} onPress={handleClearData} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.warning + '18' }]}>
                  <Trash2 size={16} color={Colors.warning} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={[styles.rowTitle, { color: Colors.warning }]}>{t('clearAllData')}</Text>
                  <Text style={styles.rowSub}>{t('clearAllDataSub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* ── Reference ── */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)}>
          <Text style={styles.groupLabel}>{t('referenceSection')}</Text>
          <View style={styles.group}>
            <TouchableOpacity style={styles.row} onPress={() => setShowBristol(true)} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.caution + '18' }]}>
                  <BookOpen size={16} color={Colors.caution} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('bristolGuide')}</Text>
                  <Text style={styles.rowSub}>{t('bristolGuideSub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* ── Reminders ── */}
        <Animated.View entering={FadeInDown.delay(170).duration(400)}>
          <Text style={styles.groupLabel}>{t('notifSection')}</Text>
          <View style={styles.group}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <Bell size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowTitle}>{t('notifReminder')}</Text>
                  <Text style={styles.rowSub}>{t('notifReminderSub')}</Text>
                </View>
              </View>
              <Switch
                value={notifEnabled}
                onValueChange={handleNotifToggle}
                trackColor={{ false: Colors.border, true: Colors.primary + '60' }}
                thumbColor={notifEnabled ? Colors.primary : Colors.textTertiary}
              />
            </View>
          </View>
        </Animated.View>

        {/* ── About ── */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <Text style={styles.groupLabel}>{t('aboutSection')}</Text>
<View style={styles.group}>
<TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => setShowLanguage(true)} activeOpacity={0.7}>
<View style={styles.rowLeft}>
<View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
<Globe size={16} color={Colors.primary} strokeWidth={1.8} />
</View>
<View>
<Text style={styles.rowTitle}>{t('language')}</Text>
<Text style={styles.rowSub}>{LANGUAGE_META[language].native}</Text>
</View>
</View>
<ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
</TouchableOpacity>
<View style={styles.separator} />
<TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => setShowPrivacy(true)} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <Shield size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('privacyPolicy')}</Text>
                  <Text style={styles.rowSub}>{t('privacyStoredLocally')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => {
              const url = 'market://details?id=com.popit.app';
              const fallback = 'https://play.google.com/store/apps/details?id=com.popit.app';
              Linking.openURL(url).catch(() => Linking.openURL(fallback));
            }} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <Star size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('rateFeedback')}</Text>
                  <Text style={styles.rowSub}>{t('rateFeedbackSub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => Linking.openURL('mailto:contactomglezg@gmail.com')} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <Mail size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('contact')}</Text>
                  <Text style={styles.rowSub}>contactomglezg@gmail.com</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => setShowOnboarding(true)} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <PlayCircle size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('replayTutorial')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => setShowMoreApps(true)} activeOpacity={0.7}>
              <View style={styles.rowLeft}>
                <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                  <LayoutGrid size={16} color={Colors.primary} strokeWidth={1.8} />
                </View>
                <View>
                  <Text style={styles.rowTitle}>{t('moreApps')}</Text>
                  <Text style={styles.rowSub}>{t('moreAppsSub')}</Text>
                </View>
              </View>
              <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
            </TouchableOpacity>
            <View style={styles.separator} />
            <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} activeOpacity={1} onPress={() => {
              const nextCount = versionClickCount + 1;
              setVersionClickCount(nextCount);
              if (nextCount === 8) {
                setVersionClickCount(0);
                handleSeedData();
              }
            }}>
              <Text style={styles.rowTitle}>{t('version')}</Text>
              <Text style={styles.rowSub}>2.0.0</Text>
            </TouchableOpacity>

            {__DEV__ && (
              <>
                <View style={styles.separator} />
                <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={() => {
                  try {
                    DevSettings.reload();
                  } catch (e) {
                    console.log('Reload not supported in this run mode');
                  }
                }} activeOpacity={0.7}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: '#DC2626' + '18' }]}>
                      <RefreshCw size={16} color={'#DC2626'} strokeWidth={1.8} />
                    </View>
                    <View>
                      <Text style={styles.rowTitle}>Dev: App Reload</Text>
                      <Text style={styles.rowSub}>Forces a bundle reload</Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
                </TouchableOpacity>
                <View style={styles.separator} />
                <TouchableOpacity style={[styles.row, { justifyContent: 'space-between' }]} onPress={async () => {
                  await startIntro();
                  Alert.alert('Pip intro reseteado', 'Ve al dashboard y pulsa en el gato.');
                }} activeOpacity={0.7}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
                      <PlayCircle size={16} color={Colors.primary} strokeWidth={1.8} />
                    </View>
                    <View>
                      <Text style={styles.rowTitle}>Dev: Simular usuario nuevo (Pip)</Text>
                      <Text style={styles.rowSub}>Reactiva la presentación del gato</Text>
                    </View>
                  </View>
                  <ChevronRight size={16} color={Colors.textTertiary} strokeWidth={1.8} />
                </TouchableOpacity>
              </>
            )}
          </View>
        </Animated.View>

        <Text style={styles.footer}>{t('footer')}</Text>
      </ScrollView>

      {/* ── Onboarding / Tutorial ── */}
      {showOnboarding && (
        <Onboarding visible={showOnboarding} onDone={() => setShowOnboarding(false)} />
      )}

      {/* ── More Apps Sheet ── */}
      <Modal visible={showMoreApps} transparent animationType="slide" onRequestClose={() => setShowMoreApps(false)}>
        <TouchableOpacity style={sheet.backdrop} activeOpacity={1} onPress={() => setShowMoreApps(false)} />
        <View style={[sheet.panel, { paddingBottom: insets.bottom + 12 }]}>
          <View style={sheet.handle} />
          <Text style={sheet.title}>{t('moreApps')}</Text>
          <Text style={sheet.sub}>{t('moreAppsSub')}</Text>
          <TouchableOpacity style={sheet.option} activeOpacity={0.7} onPress={() => { setShowMoreApps(false); Linking.openURL('https://manuelgonzga.github.io/'); }}>
            <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
              <LayoutGrid size={16} color={Colors.primary} strokeWidth={1.8} />
            </View>
            <Text style={sheet.optionText}>{t('moreAppsWebsite')}</Text>
          </TouchableOpacity>
          <View style={sheet.divider} />
          <TouchableOpacity style={sheet.option} activeOpacity={0.7} onPress={() => { setShowMoreApps(false); Linking.openURL('https://play.google.com/store/apps/developer?id=Gleria+Studio&hl=es_419'); }}>
            <View style={[styles.iconBox, { backgroundColor: Colors.primary + '18' }]}>
              <Star size={16} color={Colors.primary} strokeWidth={1.8} />
            </View>
            <Text style={sheet.optionText}>{t('moreAppsPlayStore')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={sheet.cancel} activeOpacity={0.7} onPress={() => setShowMoreApps(false)}>
            <Text style={sheet.cancelText}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* ── Monthly Report Modal ── */}
      <Modal visible={showReport} animationType="slide" onRequestClose={() => setShowReport(false)}>
        <View style={modal.root}>
          <View style={modal.header}>
            <View>
              <Text style={modal.title}>{t('reportTitle')}</Text>
              {report && <Text style={modal.subtitle}>{report.dateFrom} – {report.dateTo}</Text>}
            </View>
            <View style={rpt.headerBtns}>
              {report && (
                <TouchableOpacity onPress={handleShare} style={modal.closeBtn} hitSlop={10}>
                  <Share2 size={16} color={Colors.primary} strokeWidth={1.8} />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={() => setShowReport(false)} style={modal.closeBtn} hitSlop={10}>
                <X size={18} color={Colors.textSecondary} strokeWidth={1.8} />
              </TouchableOpacity>
            </View>
          </View>

          {!report ? (
            <View style={rpt.empty}>
              <Text style={rpt.emptyText}>{t('noDataYet')}</Text>
              <Text style={rpt.emptySubtext}>{t('noDataYetSub')}</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 48, gap: 14 }}>

              {/* Gut score hero */}
              <View style={[rpt.scoreCard, { borderColor: report.gutColor + '40' }]}>
                <View style={rpt.scoreLeft}>
                  <Text style={rpt.scoreCaption}>{t('gutScore')}</Text>
                  <Text style={[rpt.scoreValue, { color: report.gutColor }]}>{report.gutScore.toFixed(1)}<Text style={rpt.scoreDenom}> /10</Text></Text>
                  <Text style={[rpt.scoreLabel, { color: report.gutColor }]}>{report.gutLabel}</Text>
                </View>
                <View style={rpt.scoreDivider} />
                <View style={rpt.scoreRight}>
                  <StatItem label={t('statTotalLogs')} value={String(report.total)} />
                  <StatItem label={t('statActiveDays')} value={`${report.activeDays}/30`} />
                  <StatItem label={t('statAvgPerDay')} value={report.avgPerDay} />
                  <StatItem label={t('statBestStreak')} value={`${report.streak}d`} />
                </View>
              </View>

              {/* Consistency */}
              <View style={rpt.section}>
                <Text style={rpt.sectionTitle}>{t('bristolConsistency')}</Text>
                <Text style={rpt.sectionSub}>
                  {t('reportIdealTypes', report.idealPct)}
                </Text>
                <View style={rpt.barList}>
                  {report.bristolDist.map((b) => (
                    <View key={b.type} style={rpt.barRow}>
                      <View style={[rpt.typeDot, { backgroundColor: b.color }]}><Text style={rpt.typeDotText}>{b.type}</Text></View>
                      <Text style={rpt.barLabel}>{t(`b${b.type}desc` as any)}</Text>
                      <View style={rpt.barTrack}>
                        <View style={[rpt.barFill, { width: `${b.pct}%`, backgroundColor: b.color }]} />
                      </View>
                      <Text style={rpt.barPct}>{b.pct}%</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Colour */}
              {report.colorDist.length > 0 && (
                <View style={rpt.section}>
                  <Text style={rpt.sectionTitle}>{t('stoolColourSection')}</Text>
                  <Text style={rpt.sectionSub}>
                    {t('mostCommon', report.colorDist[0].label, report.colorDist[0].pct)}
                  </Text>
                  <View style={rpt.barList}>
                    {report.colorDist.map((c) => (
                      <View key={c.key} style={rpt.barRow}>
                        <View style={[rpt.colorDot, { backgroundColor: c.color }]} />
                        <Text style={rpt.barLabel}>{c.label}</Text>
                        <View style={rpt.barTrack}>
                          <View style={[rpt.barFill, { width: `${c.pct}%`, backgroundColor: c.color }]} />
                        </View>
                        <Text style={rpt.barPct}>{c.pct}%</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Effort */}
              <View style={rpt.section}>
                <Text style={rpt.sectionTitle}>{t('effortLevelSection')}</Text>
                <Text style={rpt.sectionSub}>{t('reportAvgEffort', report.avgEffort)}</Text>
                <View style={rpt.barList}>
                  {report.effortDist.map((e) => (
                    <View key={e.level} style={rpt.barRow}>
                      <View style={[rpt.colorDot, { backgroundColor: e.color }]} />
                      <Text style={rpt.barLabel}>{e.label}</Text>
                      <View style={rpt.barTrack}>
                        <View style={[rpt.barFill, { width: `${e.pct}%`, backgroundColor: e.color }]} />
                      </View>
                      <Text style={rpt.barPct}>{e.pct}%</Text>
                    </View>
                  ))}
                </View>
              </View>

              {/* Time of day */}
              {report.timeDist.length > 0 && (
                <View style={rpt.section}>
                  <Text style={rpt.sectionTitle}>{t('timeOfDaySection')}</Text>
                  <Text style={rpt.sectionSub}>
                    {t('peakTimeLabel', report.timeDist[0].label, report.timeDist[0].range, report.timeDist[0].pct)}
                  </Text>
                  <View style={rpt.timeGrid}>
                    {report.timeDist.map((t) => (
                      <View key={t.label} style={rpt.timeItem}>
                        <View style={rpt.timeBarWrap}>
                          <View style={[rpt.timeBarFill, { height: Math.max(4, (t.pct / 100) * 56), backgroundColor: t.color }]} />
                        </View>
                        <Text style={rpt.timeLabel}>{t.label}</Text>
                        <Text style={rpt.timePct}>{t.pct}%</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Dietary triggers */}
              {report.topTags.length > 0 && (
                <View style={rpt.section}>
                  <Text style={rpt.sectionTitle}>{t('dietaryTriggers')}</Text>
                  <Text style={rpt.sectionSub}>{t('dietaryTriggersSub')}</Text>
                  <View style={rpt.chipsWrap}>
                    {report.topTags.map((t) => (
                      <View key={t.tag} style={rpt.tagChip}>
                        <Text style={rpt.tagChipLabel}>{t.tag}</Text>
                        <Text style={rpt.tagChipCount}>{t.count}x</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Symptoms */}
              {report.topSymptoms.length > 0 && (
                <View style={rpt.section}>
                  <Text style={rpt.sectionTitle}>{t('symptomsReported')}</Text>
                  <Text style={rpt.sectionSub}>{t('symptomsReportedSub')}</Text>
                  <View style={rpt.chipsWrap}>
                    {report.topSymptoms.map((s) => (
                      <View key={s.symptom} style={rpt.symptomChip}>
                        <Text style={rpt.symptomChipLabel}>{s.symptom}</Text>
                        <Text style={rpt.symptomChipCount}>{s.pct}%</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}

              {/* Notes */}
              {report.logsWithNotes > 0 && (
                <View style={rpt.section}>
                  <Text style={rpt.sectionTitle}>{t('personalNotes')}</Text>
                  <Text style={rpt.sectionSub}>{t('reportNotesCount', report.logsWithNotes, report.total)}</Text>
                </View>
              )}

            </ScrollView>
          )}
        </View>
      </Modal>

      {/* ── Bristol Scale Modal ── */}
      <Modal visible={showBristol} animationType="slide" onRequestClose={() => { setShowBristol(false); setExpandedType(null); }}>
        <View style={modal.root}>
          <View style={modal.header}>
            <View>
              <Text style={modal.title}>{t('bristolScaleTitle')}</Text>
              <Text style={modal.subtitle}>{t('tapToExpand')}</Text>
            </View>
            <TouchableOpacity onPress={() => { setShowBristol(false); setExpandedType(null); }} style={modal.closeBtn} hitSlop={10}>
              <X size={18} color={Colors.textSecondary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 10 }}>
            {BRISTOL_SCALE.map((b) => {
              const color = Colors.bristolHealth[b.type];
              const tierColor = TIER_COLORS[b.tier];
              const isOpen = expandedType === b.type;
              return (
                <TouchableOpacity
                  key={b.type}
                  style={[modal.typeCard, { borderColor: isOpen ? color + '80' : color + '30' }]}
                  onPress={() => setExpandedType(isOpen ? null : b.type)}
                  activeOpacity={0.75}
                >
                  <View style={modal.cardRow}>
                    <View style={[modal.typeBadge, { backgroundColor: color }]}>
                      <Text style={modal.typeBadgeText}>{b.type}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={modal.typeRow}>
                        <Text style={modal.typeName}>{t(`b${b.type}desc` as any)}</Text>
                        <View style={[modal.tierPill, { backgroundColor: tierColor + '18', borderColor: tierColor + '40' }]}>
                          <Text style={[modal.tierText, { color: tierColor }]}>
                            {t(b.tier === 'worst' ? 'tierAlert' : `tier${b.tier.charAt(0).toUpperCase()}${b.tier.slice(1)}` as any)}
                          </Text>
                        </View>
                      </View>
                      <Text style={modal.typeHint}>{t(`bt${b.type}body` as any)}</Text>
                    </View>
                    <ChevronRight size={14} color={Colors.textTertiary} strokeWidth={1.8}
                      style={{ transform: [{ rotate: isOpen ? '90deg' : '0deg' }] }} />
                  </View>
                  {isOpen && (
                    <View style={modal.expandedContent}>
                      <View style={[modal.divider, { backgroundColor: color + '30' }]} />
                      <Text style={modal.expandedLabel}>{t('whatItLooksLike')}</Text>
                      <Text style={modal.expandedBody}>{t(`b${b.type}full` as any)}</Text>
                      <View style={[modal.adviceBox, { borderColor: tierColor + '40', backgroundColor: tierColor + '0C' }]}>
                        <Text style={[modal.expandedLabel, { color: tierColor }]}>{t('whatToDo')}</Text>
                        <Text style={modal.expandedBody}>{t(`b${b.type}advice` as any)}</Text>
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {/* ── Language Modal ── */}
      <Modal visible={showLanguage} animationType="slide" onRequestClose={() => setShowLanguage(false)}>
        <View style={modal.root}>
          <View style={modal.header}>
            <Text style={modal.title}>{t('selectLanguage')}</Text>
            <TouchableOpacity onPress={() => setShowLanguage(false)} style={modal.closeBtn} hitSlop={10}>
              <X size={18} color={Colors.textSecondary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }}>
            {(Object.keys(LANGUAGE_META) as Language[]).map((lang) => {
              const meta = LANGUAGE_META[lang];
              const isSelected = language === lang;
              return (
                <TouchableOpacity
                  key={lang}
                  style={[lng.row, isSelected && lng.rowSelected]}
                  onPress={() => { setLanguage(lang); setShowLanguage(false); }}
                  activeOpacity={0.7}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={[lng.native, isSelected && { color: Colors.primary }]}>{meta.native}</Text>
                    <Text style={lng.label}>{meta.label}</Text>
                  </View>
                  {isSelected && <View style={lng.dot} />}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>

      {/* ── Privacy Modal ── */}
      <Modal visible={showPrivacy} animationType="slide" onRequestClose={() => setShowPrivacy(false)}>
        <View style={modal.root}>
          <View style={modal.header}>
            <Text style={modal.title}>{t('privacyPolicy')}</Text>
            <TouchableOpacity onPress={() => setShowPrivacy(false)} style={modal.closeBtn} hitSlop={10}>
              <X size={18} color={Colors.textSecondary} strokeWidth={1.8} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
            <Text style={prv.lastUpdated}>Last updated: March 2026</Text>

            <Text style={prv.section}>1. Data Collection</Text>
            <Text style={prv.body}>
              PoopIt does not collect, transmit, or store any personal data on external servers. All health data you enter — including stool type, color, effort, symptoms, notes, and timestamps — is stored exclusively on your device using local storage.
            </Text>

            <Text style={prv.section}>2. Health Data</Text>
            <Text style={prv.body}>
              The information you log in PoopIt is sensitive health data. It never leaves your device. We have no access to it. If you uninstall the app, all data is permanently deleted.
            </Text>

            <Text style={prv.section}>3. AI Analysis</Text>
            <Text style={prv.body}>
              When you use the AI Insights feature, a statistical summary of your recent logs (percentages and patterns — never raw entries or notes) is sent to Google's Gemini API to generate your analysis. No personally identifiable information is included. Please refer to Google's privacy policy for how they handle API requests.
            </Text>

            <Text style={prv.section}>4. Advertising</Text>
            <Text style={prv.body}>
              PoopIt displays ads provided by Google AdMob. AdMob may collect device identifiers and usage data to serve relevant ads in accordance with Google's advertising policies. You can opt out of personalised ads in your device settings (Settings › Privacy › Advertising).
            </Text>

            <Text style={prv.section}>5. Third-Party Services</Text>
            <Text style={prv.body}>
              The app uses the following third-party services:{'\n'}
              • Google Gemini API — AI analysis{'\n'}
              • Google AdMob — advertising{'\n\n'}
              Each service operates under its own privacy policy.
            </Text>

            <Text style={prv.section}>6. Children's Privacy</Text>
            <Text style={prv.body}>
              PoopIt is not intended for use by children under 13. We do not knowingly collect data from children.
            </Text>

            <Text style={prv.section}>7. Changes to This Policy</Text>
            <Text style={prv.body}>
              We may update this privacy policy from time to time. Any changes will be reflected in the app with an updated date.
            </Text>

            <Text style={prv.section}>8. Contact</Text>
            <Text style={prv.body}>
              If you have any questions about this privacy policy, please contact us through the app store listing.
            </Text>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <View style={rpt.statItem}>
      <Text style={rpt.statValue}>{value}</Text>
      <Text style={rpt.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 8 },
  screenTitle: { fontSize: 28, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.8 },
  groupLabel: { fontSize: 11, fontWeight: '600', color: Colors.textTertiary, letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 24, marginTop: 24, marginBottom: 8 },
  group: { marginHorizontal: 20, borderRadius: 20, backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.primary, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 14 },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  iconBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { fontSize: 14, fontWeight: '500', color: Colors.textPrimary, letterSpacing: -0.1 },
  rowSub: { fontSize: 12, color: Colors.textTertiary, marginTop: 1, fontWeight: '400' },
  separator: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 62 },
  footer: { textAlign: 'center', fontSize: 11, color: Colors.textTertiary, marginTop: 32, lineHeight: 17, fontWeight: '400' },
});

const modal = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, paddingTop: 60 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: 24, paddingBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.6 },
  subtitle: { fontSize: 13, color: Colors.textTertiary, marginTop: 2 },
  closeBtn: { width: 54, height: 54, borderRadius: 16, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  typeCard: { backgroundColor: Colors.surfaceElevated, borderRadius: 16, padding: 14, borderWidth: 1 },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  typeBadge: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  typeBadgeText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  typeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 2 },
  typeName: { fontSize: 14, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.1 },
  typeHint: { fontSize: 12, color: Colors.textTertiary },
  tierPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 20, borderWidth: 1 },
  tierText: { fontSize: 10, fontWeight: '600', letterSpacing: 0.2 },
  expandedContent: { marginTop: 12, gap: 10 },
  divider: { height: 1, borderRadius: 1, marginBottom: 2 },
  expandedLabel: { fontSize: 10, fontWeight: '600', color: Colors.textTertiary, letterSpacing: 0.8, textTransform: 'uppercase', marginBottom: 4 },
  expandedBody: { fontSize: 13, color: Colors.textSecondary, lineHeight: 20 },
  adviceBox: { borderRadius: 12, padding: 12, borderWidth: 1 },
});

const rpt = StyleSheet.create({
  headerBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  emptyText: { fontSize: 17, fontWeight: '600', color: Colors.textSecondary },
  emptySubtext: { fontSize: 14, color: Colors.textTertiary },

  scoreCard: { flexDirection: 'row', backgroundColor: Colors.surfaceElevated, borderRadius: 20, borderWidth: 1, padding: 20, gap: 16 },
  scoreLeft: { alignItems: 'center', justifyContent: 'center', minWidth: 80 },
  scoreCaption: { fontSize: 10, color: Colors.textTertiary, fontWeight: '500', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 4 },
  scoreValue: { fontSize: 40, fontWeight: '800', letterSpacing: -2, lineHeight: 44 },
  scoreDenom: { fontSize: 16, fontWeight: '400', letterSpacing: 0 },
  scoreLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2, marginTop: 2 },
  scoreDivider: { width: 1, backgroundColor: Colors.borderLight, borderRadius: 1 },
  scoreRight: { flex: 1, justifyContent: 'space-between', gap: 8 },
  statItem: { gap: 1 },
  statValue: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.5 },
  statLabel: { fontSize: 10, color: Colors.textTertiary, fontWeight: '400', letterSpacing: 0.2 },

  section: { backgroundColor: Colors.surfaceElevated, borderRadius: 18, borderWidth: 1, borderColor: Colors.primary, padding: 16, gap: 12 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.2 },
  sectionSub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginTop: -6 },

  barList: { gap: 8 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  typeDot: { width: 22, height: 22, borderRadius: 6, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  typeDotText: { fontSize: 10, fontWeight: '700', color: '#fff' },
  colorDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  barLabel: { fontSize: 11, color: Colors.textSecondary, width: 80, flexShrink: 0 },
  barTrack: { flex: 1, height: 5, backgroundColor: Colors.borderLight, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: 5, borderRadius: 3, opacity: 0.85 },
  barPct: { fontSize: 11, color: Colors.textTertiary, width: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },

  timeGrid: { flexDirection: 'row', gap: 8 },
  timeItem: { flex: 1, alignItems: 'center', gap: 4 },
  timeBarWrap: { width: '100%', height: 56, backgroundColor: Colors.borderLight, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  timeBarFill: { width: '100%', borderRadius: 8, opacity: 0.85 },
  timeLabel: { fontSize: 9, fontWeight: '500', color: Colors.textSecondary, textAlign: 'center' },
  timePct: { fontSize: 11, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  tagChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20, backgroundColor: Colors.primary + '10', borderWidth: 1, borderColor: Colors.primary + '30' },
  tagChipLabel: { fontSize: 12, fontWeight: '500', color: Colors.textSecondary },
  tagChipCount: { fontSize: 11, fontWeight: '700', color: Colors.textTertiary },
  symptomChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20, backgroundColor: Colors.warning + '12', borderWidth: 1, borderColor: Colors.warning + '35' },
  symptomChipLabel: { fontSize: 12, fontWeight: '500', color: Colors.warning },
  symptomChipCount: { fontSize: 11, fontWeight: '700', color: Colors.warning + 'AA' },
});

const lng = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 16, marginBottom: 8, backgroundColor: Colors.surfaceElevated, borderWidth: 1, borderColor: Colors.border },
  rowSelected: { borderColor: Colors.primary },
  native: { fontSize: 16, fontWeight: '600', color: Colors.textPrimary },
  label: { fontSize: 13, color: Colors.textTertiary, marginTop: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
});

const prv = StyleSheet.create({
  lastUpdated: { fontSize: 12, color: Colors.textTertiary, marginBottom: 20 },
  section: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, marginTop: 20, marginBottom: 6 },
  body: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },
});

const sheet = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#00000055' },
  panel: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    paddingHorizontal: 20, paddingTop: 12,
    borderTopWidth: 1, borderColor: Colors.borderLight,
  },
  handle: {
    width: 36, height: 4, borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center', marginBottom: 16,
  },
  title: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: 2 },
  sub: { fontSize: 12, color: Colors.textTertiary, marginBottom: 16 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  optionText: { fontSize: 15, color: Colors.textPrimary, fontWeight: '500' },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  cancel: { marginTop: 8, paddingVertical: 14, alignItems: 'center' },
  cancelText: { fontSize: 15, color: Colors.textTertiary, fontWeight: '500' },
});
