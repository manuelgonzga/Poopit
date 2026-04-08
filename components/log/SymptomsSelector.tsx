import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import Svg, { Path, Line, Circle } from 'react-native-svg';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

// Rounded belly shape with outward pressure arrows
function IconBloating({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Body/belly outline with bulge */}
      <Path d="M 6 2 L 6 5.5 C 5.5 7.5, 4 9.5, 4.5 11.5 C 5 13, 6.5 14, 8 14 C 9.5 14, 11 13, 11.5 11.5 C 12 9.5, 10.5 7.5, 10 5.5 L 10 2 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      {/* Left pressure arrow */}
      <Path d="M 4 8.5 L 2 8.5 M 2.5 7.5 L 1.5 8.5 L 2.5 9.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Right pressure arrow */}
      <Path d="M 12 8.5 L 14 8.5 M 13.5 7.5 L 14.5 8.5 L 13.5 9.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Shoulder line */}
      <Line x1="6" y1="2" x2="10" y2="2" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

// Bubbles rising — carbonation/gas
function IconGas({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Large bubble bottom-left */}
      <Circle cx="5.5" cy="12" r="2.2" stroke={color} strokeWidth={1.4} fill="none" />
      {/* Medium bubble middle-right */}
      <Circle cx="11" cy="8" r="1.6" stroke={color} strokeWidth={1.3} fill="none" />
      {/* Small bubble top-left */}
      <Circle cx="6" cy="4.5" r="1.1" stroke={color} strokeWidth={1.2} fill="none" />
      {/* Tiny bubble top-right */}
      <Circle cx="12" cy="3" r="0.7" stroke={color} strokeWidth={1.1} fill="none" />
    </Svg>
  );
}

// Bold filled lightning bolt
function IconCramps({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Lightning bolt outline - angular and sharp */}
      <Path d="M 11 1.5 L 6 8 L 9.5 8 L 5 14.5 L 14 7 L 10.5 7 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      {/* Second smaller bolt for emphasis */}
      <Path d="M 4 5 L 2 8.5 L 3.5 8.5 L 2 12"
        stroke={color} strokeWidth={1.1} fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={0.6} />
    </Svg>
  );
}

// Simple face with droopy eyes and wavy nauseous mouth
function IconNausea({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Face circle */}
      <Circle cx="8" cy="8" r="6" stroke={color} strokeWidth={1.4} fill="none" />
      {/* Left droopy eye */}
      <Path d="M 5.5 6.5 C 6 5.8, 7 5.8, 7.5 6.5"
        stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      {/* Right droopy eye */}
      <Path d="M 8.5 6.5 C 9 5.8, 10 5.8, 10.5 6.5"
        stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" />
      {/* Wavy nauseous mouth */}
      <Path d="M 5.5 10 C 6 9, 7 10.5, 8 9.5 C 9 8.5, 10 10, 10.5 9"
        stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

// Alarm clock with bell bumps and pointing hands
function IconUrgency({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Clock face */}
      <Circle cx="8" cy="9" r="5.5" stroke={color} strokeWidth={1.4} fill="none" />
      {/* Hour hand pointing up-right (urgency) */}
      <Line x1="8" y1="9" x2="8" y2="5" stroke={color} strokeWidth={1.5} strokeLinecap="round" />
      {/* Minute hand pointing right */}
      <Line x1="8" y1="9" x2="11.5" y2="9" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
      {/* Center dot */}
      <Circle cx="8" cy="9" r="0.8" fill={color} />
      {/* Left alarm bell leg */}
      <Path d="M 4.5 5 L 3 3.5"
        stroke={color} strokeWidth={1.3} strokeLinecap="round" />
      {/* Right alarm bell leg */}
      <Path d="M 11.5 5 L 13 3.5"
        stroke={color} strokeWidth={1.3} strokeLinecap="round" />
    </Svg>
  );
}

// Pac-man open mouth — clearly partial/incomplete
function IconIncomplete({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Arc with mouth gap (open right ~40°) */}
      <Path d="M 13 5.5 A 6 6 0 1 0 13 10.5"
        stroke={color} strokeWidth={1.5} fill="none" strokeLinecap="round" />
      {/* Upper jaw line */}
      <Line x1="8" y1="8" x2="13" y2="5.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      {/* Lower jaw line */}
      <Line x1="8" y1="8" x2="13" y2="10.5" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      {/* Eye dot */}
      <Circle cx="8" cy="5" r="0.9" fill={color} />
    </Svg>
  );
}

const SYMPTOM_ICONS: Record<string, (color: string) => React.ReactNode> = {
  bloating:   (c) => <IconBloating color={c} />,
  gas:        (c) => <IconGas color={c} />,
  cramps:     (c) => <IconCramps color={c} />,
  nausea:     (c) => <IconNausea color={c} />,
  urgency:    (c) => <IconUrgency color={c} />,
  incomplete: (c) => <IconIncomplete color={c} />,
};

interface Props {
  selected: string[];
  onToggle: (id: string) => void;
}

function SymptomChip({
  symptom,
  isSelected,
  onPress,
}: {
  symptom: { id: string; label: string };
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSpring(0.9, { damping: 12 }, () => {
      scale.value = withSpring(1, { damping: 10 });
    });
    onPress();
  };

  const iconColor = isSelected ? '#FFFFFF' : Colors.textSecondary;

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[styles.chip, isSelected && styles.chipSelected]}
      >
        {SYMPTOM_ICONS[symptom.id]?.(iconColor)}
        <Text style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}>
          {symptom.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function SymptomsSelector({ selected, onToggle }: Props) {
  const { t } = useI18n();
  const SYMPTOMS = [
    { id: 'bloating',   label: t('bloating') },
    { id: 'gas',        label: t('gas') },
    { id: 'cramps',     label: t('cramps') },
    { id: 'nausea',     label: t('nausea') },
    { id: 'urgency',    label: t('urgency') },
    { id: 'incomplete', label: t('incomplete') },
  ];
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>{t('symptoms')}</Text>
        <Text style={styles.sectionHint}>{t('howDidYouFeel')}</Text>
      </View>
      <View style={styles.chipsRow}>
        {SYMPTOMS.map((symptom) => (
          <SymptomChip
            key={symptom.id}
            symptom={symptom}
            isSelected={selected.includes(symptom.id)}
            onPress={() => onToggle(symptom.id)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 24 },
  header:    { marginBottom: 14 },
  sectionTitle: {
    fontSize: 15, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.2,
  },
  sectionHint: {
    fontSize: 12, color: Colors.textTertiary, marginTop: 2, fontWeight: '400',
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 50,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  chipSelected: {
    backgroundColor: Colors.warning + 'CC',
    borderColor: Colors.warning,
  },
  chipLabel: {
    fontSize: 12, fontWeight: '500', color: Colors.textSecondary, letterSpacing: 0.1,
  },
  chipLabelSelected: { color: '#FFFFFF', fontWeight: '600' },
});
