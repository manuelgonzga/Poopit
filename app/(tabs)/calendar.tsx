import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  isToday,
  addMonths,
  subMonths,
  addDays,
} from 'date-fns';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react-native';
import { router } from 'expo-router';
import { useLogsStore } from '@/store/logsStore';
import { useLanguageStore } from '@/store/languageStore';
import { usePurchasesStore } from '@/store/purchasesStore';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import RecentTimeline from '@/components/dashboard/RecentTimeline';
import { exportAsPdf, exportAsCsv } from '@/utils/exportReport';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { t, formatDate } = useI18n();
  const language = useLanguageStore((s) => s.language);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
  const [exporting, setExporting] = useState(false);
  const logs = useLogsStore((s) => s.logs);
  const getLogsForDate = useLogsStore((s) => s.getLogsForDate);
  const isPremium = usePurchasesStore((s) => s.isPremium);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const selectedLogs = getLogsForDate(format(selectedDay, 'yyyy-MM-dd'));

  const dayLabels = React.useMemo(() => {
    return Array.from({ length: 7 }).map((_, i) =>
      formatDate(addDays(calStart, i), 'EEEE').charAt(0).toUpperCase()
    );
  }, [calStart, formatDate]);


  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {/* ── Header ───────────────────── */}
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <Text style={styles.screenTitle}>{t('tabHistory')}</Text>
        </Animated.View>

        {/* ── Export buttons ────────────── */}
        <Animated.View entering={FadeInDown.delay(40).duration(400)} style={styles.exportRow}>
          <TouchableOpacity
            onPress={async () => {
              if (!isPremium) { router.push('/paywall'); return; }
              setExporting(true);
              try { await exportAsPdf(logs, language); }
              catch (e: any) { Alert.alert('Export error', String(e?.message ?? e)); }
              finally { setExporting(false); }
            }}
            style={[styles.exportCard, !isPremium && styles.exportCardLocked]}
            activeOpacity={0.7}
          >
            <View style={[styles.exportIconBox, !isPremium && styles.exportIconBoxLocked]}>
              {exporting
                ? <ActivityIndicator size={14} color={isPremium ? Colors.primary : Colors.textPrimary} />
                : isPremium
                  ? <Download size={14} color={Colors.primary} strokeWidth={2} />
                    : <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 36, height: 36 }} />
              }
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.exportCardTitle, !isPremium && styles.exportCardTitleLocked]}>PDF</Text>
              <Text style={[styles.exportCardSub, !isPremium && styles.exportCardSubLocked]}>{isPremium ? t('last30Days') : t('premiumInsight')}</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={async () => {
              if (!isPremium) { router.push('/paywall'); return; }
              setExporting(true);
              try { await exportAsCsv(logs, language); }
              catch (e: any) { Alert.alert('Export error', String(e?.message ?? e)); }
              finally { setExporting(false); }
            }}
            style={[styles.exportCard, !isPremium && styles.exportCardLocked]}
            activeOpacity={0.7}
          >
            <View style={[styles.exportIconBox, !isPremium && styles.exportIconBoxLocked]}>
              {exporting
                ? <ActivityIndicator size={14} color={isPremium ? Colors.primary : Colors.textPrimary} />
                : isPremium
                  ? <Download size={14} color={Colors.primary} strokeWidth={2} />
                  : <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 36, height: 36 }} />
              }
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.exportCardTitle, !isPremium && styles.exportCardTitleLocked]}>CSV</Text>
              <Text style={[styles.exportCardSub, !isPremium && styles.exportCardSubLocked]}>{isPremium ? t('last30Days') : t('premiumInsight')}</Text>
            </View>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Month navigation ─────────── */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)} style={styles.monthNav}>
          <TouchableOpacity
            onPress={() => setCurrentDate(subMonths(currentDate, 1))}
            style={styles.navBtn}
            hitSlop={12}
          >
            <ChevronLeft size={18} color={Colors.textSecondary} strokeWidth={1.8} />
          </TouchableOpacity>
          <Text style={styles.monthLabel}>
            {formatDate(currentDate, 'MMMM yyyy')}
          </Text>
          <TouchableOpacity
            onPress={() => setCurrentDate(addMonths(currentDate, 1))}
            style={styles.navBtn}
            hitSlop={12}
          >
            <ChevronRight size={18} color={Colors.textSecondary} strokeWidth={1.8} />
          </TouchableOpacity>
        </Animated.View>

        {/* ── Calendar ─────────────────── */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)} style={styles.calendarCard}>
          {/* Day labels */}
          <View style={styles.dayLabelsRow}>
            {dayLabels.map((d, i) => (
              <View key={i} style={styles.dayLabelCell}>
                <Text style={styles.dayLabelText}>{d}</Text>
              </View>
            ))}
          </View>

          {/* Grid */}
          <View style={styles.grid}>
            {days.map((day, i) => {
              const dateKey = format(day, 'yyyy-MM-dd');
              const logs = getLogsForDate(dateKey);
              const hasLogs = logs.length > 0;
              const isCurrentMonth = isSameMonth(day, currentDate);
              const isSelected = isSameDay(day, selectedDay);
              const isTodayDay = isToday(day);

              return (
                <TouchableOpacity
                  key={i}
                  onPress={() => setSelectedDay(day)}
                  style={styles.dayCellOuter}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.dayCircle,
                      isSelected && styles.dayCircleSelected,
                      isTodayDay && !isSelected && styles.dayCircleToday,
                      hasLogs && !isSelected && !isTodayDay && {
                        backgroundColor: Colors.primary + '1E',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayNumber,
                        !isCurrentMonth && styles.dayNumberFaded,
                        isSelected && styles.dayNumberSelected,
                        isTodayDay && !isSelected && styles.dayNumberToday,
                      ]}
                    >
                      {format(day, 'd')}
                    </Text>
                    {hasLogs && !isSelected && (
                      <View style={[styles.healthDot, { backgroundColor: Colors.primary }]} />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>

        {/* ── Selected Day Detail ──────── */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.detailSection}>
          <View style={styles.detailHeader}>
            <Text style={styles.detailDate}>
              {formatDate(selectedDay, 'EEEE, MMMM d')}
            </Text>
            {selectedLogs.length > 0 && (
              <View style={styles.countBadge}>
                <Text style={styles.countText}>
                  {selectedLogs.length} {selectedLogs.length === 1 ? t('entry') : t('entries')}
                </Text>
              </View>
            )}
          </View>
          <RecentTimeline logs={selectedLogs} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
  },
  exportRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 20,
    marginBottom: 8,
  },
  exportCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  exportIconBox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.primary + '18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportIconBoxLocked: {
    backgroundColor: 'transparent',
  },
  exportCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  exportCardTitleLocked: {
    color: Colors.textPrimary,
  },
  exportCardSub: {
    fontSize: 10,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  exportCardSubLocked: {
    color: '#D4B85A',
    fontWeight: '600',
  },
  exportCardLocked: {
    backgroundColor: '#C49A2E0A',
    borderColor: '#C49A2E40',
    borderWidth: 1,
    opacity: 1,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.8,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    marginBottom: 16,
    marginTop: 8,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  monthLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  calendarCard: {
    marginHorizontal: 20,
    borderRadius: 20,
    backgroundColor: Colors.surfaceElevated,
    padding: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  dayLabelsRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  dayLabelCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
  },
  dayLabelText: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.textTertiary,
    letterSpacing: 0.5,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellOuter: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  dayCircleSelected: {
    backgroundColor: Colors.primary,
  },
  dayCircleToday: {
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  dayNumber: {
    fontSize: 13,
    fontWeight: '400',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
  dayNumberFaded: {
    color: Colors.textTertiary,
    opacity: 0.35,
  },
  dayNumberSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  dayNumberToday: {
    color: Colors.primary,
    fontWeight: '600',
  },
  healthDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  detailSection: {
    gap: 14,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  detailDate: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  countBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  countText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
});
