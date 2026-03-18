import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

// One unique color per effort level (0 = none → 4 = painful)
const EFFORT_COLORS = [
  '#5B8A60',  // 0 — None       (sage green)
  '#8AAF6C',  // 1 — Very mild  (yellow-green)
  '#B8935A',  // 2 — Moderate   (amber)
  '#C4603A',  // 3 — Considerable (orange-red)
  '#9E3028',  // 4 — Painful    (deep brick)
];

interface Props {
  value: number | null;
  onChange: (val: number) => void;
}

export default function EffortSelector({ value, onChange }: Props) {
  const { t } = useI18n();
  const EFFORT_LABELS = [t('none'), t('veryMild'), t('moderate'), t('considerable'), t('painful')];
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{t('effortDiscomfort')}</Text>
        {value === null && <Text style={styles.requiredDot}>*</Text>}
      </View>
      <View style={styles.dotsRow}>
        {EFFORT_LABELS.map((label, index) => (
          <DotButton
            key={index}
            index={index}
            isSelected={value === index}
            isActive={value !== null && index <= value}
            ownColor={EFFORT_COLORS[index]}
            onPress={() => onChange(index)}
          />
        ))}
      </View>
      <View style={styles.labelRow}>
        <Text style={[styles.edgeLabel, { color: EFFORT_COLORS[0] }]}>{t('none')}</Text>
        <Text style={[styles.activeLabel, { color: value !== null ? EFFORT_COLORS[value] : Colors.textTertiary }]}>
          {value !== null ? EFFORT_LABELS[value] : '—'}
        </Text>
        <Text style={[styles.edgeLabel, { color: EFFORT_COLORS[4] }]}>{t('painful')}</Text>
      </View>
    </View>
  );
}

function DotButton({
  index,
  isSelected,
  isActive,
  ownColor,
  onPress,
}: {
  index: number;
  isSelected: boolean;
  isActive: boolean;
  ownColor: string;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(1.35, { damping: 10 }, () => {
      scale.value = withSpring(1, { damping: 12 });
    });
    onPress();
  };

  const size = isSelected ? 28 : isActive ? 22 : 18;
  const bgColor = isActive ? ownColor : ownColor + '28';  // full color if active, tinted if not
  const borderColor = isSelected ? ownColor : 'transparent';

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.7} style={styles.dotWrapper}>
      <Animated.View
        style={[
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: bgColor,
            borderWidth: isSelected ? 2.5 : 0,
            borderColor,
          },
          animStyle,
        ]}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  requiredDot: {
    fontSize: 22,
    color: Colors.textTertiary,
    marginLeft: 4,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
    marginBottom: 0,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  dotWrapper: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  edgeLabel: {
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.2,
    opacity: 0.6,
  },
  activeLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
});
