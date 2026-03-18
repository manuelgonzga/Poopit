import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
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
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import RecentTimeline from '@/components/dashboard/RecentTimeline';

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function CalendarScreen() {
  const insets = useSafeAreaInsets();
  const { t, formatDate } = useI18n();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date>(new Date());
  const getLogsForDate = useLogsStore((s) => s.getLogsForDate);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: calStart, end: calEnd });

  const selectedLogs = getLogsForDate(format(selectedDay, 'yyyy-MM-dd'));

  const dayLabels = React.useMemo(() => {
    // calStart is always a Monday since weekStartsOn: 1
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
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 8,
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
