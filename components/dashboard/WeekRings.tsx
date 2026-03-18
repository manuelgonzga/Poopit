import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { format, startOfWeek, addDays } from 'date-fns';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';

function DayRing({ date }: { date: Date }) {
  const getLogsForDate = useLogsStore((s) => s.getLogsForDate);
  const dateStr = format(date, 'yyyy-MM-dd');
  const logs = getLogsForDate(dateStr);
  const isToday = dateStr === format(new Date(), 'yyyy-MM-dd');
  const hasLogs = logs.length > 0;

  const size = isToday ? 32 : 24;
  const arcStroke = isToday ? 2 : 1.5;
  const dotStroke = isToday ? 1 : 0.8;
  const radius = size / 2 - arcStroke / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDash = hasLogs ? circumference : 0;

  const dotCount = 24;
  const dotInterval = circumference / dotCount;

  const arcColor = Colors.primary;

  return (
    <View style={styles.dayWrapper}>
      <View style={{ position: 'relative', width: size, height: size }}>
        {/* Dotted track */}
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={Colors.borderDot}
            strokeWidth={dotStroke}
            fill="none"
            strokeDasharray={`0.01 ${dotInterval - 0.01}`}
            strokeLinecap="round"
            rotation={-90}
            origin={`${size / 2}, ${size / 2}`}
          />
          {/* Progress arc */}
          {hasLogs && (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={arcColor}
              strokeWidth={arcStroke}
              fill="none"
              strokeDasharray={`${strokeDash} ${circumference}`}
              strokeLinecap="round"
              rotation={-90}
              origin={`${size / 2}, ${size / 2}`}
            />
          )}
        </Svg>
        {/* Inner content */}
        <View style={[styles.dayInner, { width: size, height: size }]}>
          {hasLogs ? (
            <Text style={[styles.dayCount, { color: Colors.primary }]}>{logs.length}</Text>
          ) : (
            <Text style={styles.dayEmpty}>·</Text>
          )}
        </View>
      </View>
      <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>
        {format(date, 'EEE').slice(0, 2).toUpperCase()}
      </Text>
      {isToday && <View style={styles.todayDot} />}
    </View>
  );
}

export default function WeekRings() {
  const monday = startOfWeek(new Date(), { weekStartsOn: 1 });
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  return (
    <View style={styles.container}>
      {days.map((day, i) => (
        <DayRing key={i} date={day} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: 4,
  },
  dayWrapper: {
    alignItems: 'center',
    gap: 2,
  },
  dayInner: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCount: {
    fontSize: 8,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  dayEmpty: {
    fontSize: 9,
    color: Colors.borderDot,
    lineHeight: 12,
  },
  dayLabel: {
    fontSize: 7,
    color: Colors.textTertiary,
    fontWeight: '400',
    letterSpacing: 0.5,
  },
  dayLabelToday: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  todayDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: Colors.primary,
  },
});
