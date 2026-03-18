import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { getDaysInMonth, getDate, format } from 'date-fns';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { TranslationKeys } from '@/constants/i18n';

const DIAL_SIZE = 290;
const CENTER = DIAL_SIZE / 2;
const RING_RADIUS = 120;

interface Prediction {
  label: string;
  sublabel: string;
  avgHours: number;
  predictedDay: number | null;
}

type TFunc = (key: TranslationKeys, ...args: any[]) => string;

function computePrediction(logs: ReturnType<typeof useLogsStore.getState>['logs'], t: TFunc): Prediction | null {
  if (logs.length < 2) return null;

  const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);

  const intervals: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const diff = sorted[i].timestamp - sorted[i - 1].timestamp;
    // Only count gaps under 4 days (ignore long breaks)
    if (diff > 0 && diff < 4 * 24 * 60 * 60 * 1000) {
      intervals.push(diff);
    }
  }
  if (intervals.length === 0) return null;

  const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length;
  const lastLog = sorted[sorted.length - 1];
  const nextExpected = lastLog.timestamp + avgInterval;
  const timeUntilNext = nextExpected - Date.now();
  const avgHours = Math.round((avgInterval / (1000 * 60 * 60)) * 10) / 10;

  const nextDate = new Date(Math.max(nextExpected, Date.now()));
  const predictedDay = getDate(nextDate);

  let label: string;
  let sublabel: string;

  if (timeUntilNext < -60 * 60 * 1000) {
    label = t('soon');
    sublabel = t('youMayBeDue');
  } else if (timeUntilNext < 0) {
    label = t('now');
    sublabel = t('basedOnYourRhythm');
  } else if (timeUntilNext < 60 * 60 * 1000) {
    label = `${Math.round(timeUntilNext / 60000)}m`;
    sublabel = t('expectedVerySoon');
  } else if (timeUntilNext < 24 * 60 * 60 * 1000) {
    label = `~${Math.round(timeUntilNext / (60 * 60 * 1000))}h`;
    sublabel = t('expectedToday');
  } else {
    const days = Math.floor(timeUntilNext / (24 * 60 * 60 * 1000));
    const hrs = Math.round((timeUntilNext % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
    label = days === 1 ? `~${hrs}h` : `~${days}d`;
    sublabel = days === 1 ? t('expectedTomorrow') : t('inAboutDays', days);
  }

  return { label, sublabel, avgHours, predictedDay };
}

export default function CycleDial() {
  const { t } = useI18n();
  const getLogsForDate = useLogsStore((s) => s.getLogsForDate);
  const allLogs = useLogsStore((s) => s.logs);

  const today = new Date();
  const todayDay = getDate(today);
  const daysInMonth = getDaysInMonth(today);
  const monthPrefix = format(today, 'yyyy-MM');

  const todayLogs = getLogsForDate(format(today, 'yyyy-MM-dd'));
  const hasToday = todayLogs.length > 0;
  const todayNodeColor = Colors.primary;

  const prediction = computePrediction(allLogs, t);

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1;
    const dateStr = `${monthPrefix}-${String(day).padStart(2, '0')}`;
    const logs = getLogsForDate(dateStr);
    return {
      day,
      isToday: day === todayDay,
      isPast: day < todayDay,
      hasLogs: logs.length > 0,
    };
  });

  return (
    <View style={styles.container}>
      <View style={styles.dialWrapper}>
        <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
          {/* Thin guide ring */}
          <Circle
            cx={CENTER} cy={CENTER} r={RING_RADIUS}
            stroke={Colors.border} strokeWidth={0.5} fill="none"
          />

          {/* Day nodes */}
          {days.map(({ day, isToday, isPast, hasLogs }) => {
            const angle = (2 * Math.PI * (day - 1) / daysInMonth) - Math.PI / 2;
            const x = CENTER + RING_RADIUS * Math.cos(angle);
            const y = CENTER + RING_RADIUS * Math.sin(angle);
            const isPredicted = prediction?.predictedDay === day && !isToday;

            if (isToday) {
              return (
                <React.Fragment key={day}>
                  <Circle cx={x} cy={y} r={13} fill={todayNodeColor + '1A'} />
                  <Circle cx={x} cy={y} r={8}  fill={todayNodeColor + '30'} />
                  <Circle cx={x} cy={y} r={6}  fill={todayNodeColor} />
                </React.Fragment>
              );
            }

            return (
              <React.Fragment key={day}>
                {/* Subtle predicted-day ring */}
                {isPredicted && (
                  <Circle
                    cx={x} cy={y} r={7.5}
                    stroke={Colors.borderDot} strokeWidth={1}
                    fill="none" strokeDasharray="2 2"
                  />
                )}
                {hasLogs
                  ? <Circle cx={x} cy={y} r={4.5} fill={Colors.primary} opacity={0.85} />
                  : isPast
                  ? <Circle cx={x} cy={y} r={3}   fill={Colors.borderDot} opacity={0.7} />
                  : <Circle cx={x} cy={y} r={isPredicted ? 3 : 2} fill={Colors.textTertiary} opacity={isPredicted ? 0.35 : 0.18} />
                }
              </React.Fragment>
            );
          })}
        </Svg>

        {/* Center content */}
        <View style={styles.center} pointerEvents="none">
          <Text style={styles.topLabel}>{t('nextVisit')}</Text>

          {prediction ? (
            <>
              <Text style={styles.bigTime}>{prediction.label}</Text>
              <View style={styles.divider} />
              <Text style={styles.subLabel}>{prediction.sublabel}</Text>
              <Text style={styles.avgLabel}>{t('avgEveryHours', prediction.avgHours)}</Text>
            </>
          ) : (
            <>
              <Text style={styles.emptyDash}>—</Text>
              <View style={styles.divider} />
              <Text style={styles.emptyHint}>{t('logMoreForPredictions')}</Text>
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center' },
  dialWrapper: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    width: (RING_RADIUS - 18) * 2,
  },
  topLabel: {
    fontSize: 9,
    fontWeight: '500',
    color: Colors.textTertiary,
    letterSpacing: 3,
    textTransform: 'uppercase',
  },
  bigTime: {
    fontSize: 54,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -3,
    lineHeight: 60,
    marginTop: 4,
    textAlign: 'center',
  },
  divider: {
    width: 20,
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  subLabel: {
    fontSize: 11,
    color: Colors.textSecondary,
    letterSpacing: 0.2,
    textAlign: 'center',
    fontWeight: '400',
  },
  avgLabel: {
    fontSize: 10,
    color: Colors.textTertiary,
    marginTop: 3,
    letterSpacing: 0.1,
  },
  emptyDash: {
    fontSize: 54,
    fontWeight: '300',
    color: Colors.textTertiary,
    lineHeight: 60,
    marginTop: 4,
  },
  emptyHint: {
    fontSize: 11,
    color: Colors.textTertiary,
    textAlign: 'center',
    lineHeight: 17,
    fontWeight: '400',
  },
});
