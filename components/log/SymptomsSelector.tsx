import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

interface Props {
  selected: string[];
  onToggle: (id: string) => void;
}

function SymptomChip({
  symptom,
  isSelected,
  onPress,
}: {
  symptom: { id: string; label: string; emoji: string };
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

  return (
    <Animated.View style={animStyle}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={0.8}
        style={[styles.chip, isSelected && styles.chipSelected]}
      >
        <Text style={styles.chipEmoji}>{symptom.emoji}</Text>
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
    { id: 'bloating', label: t('bloating'), emoji: '🫧' },
    { id: 'gas', label: t('gas'), emoji: '💨' },
    { id: 'cramps', label: t('cramps'), emoji: '⚡' },
    { id: 'nausea', label: t('nausea'), emoji: '🤢' },
    { id: 'urgency', label: t('urgency'), emoji: '🚨' },
    { id: 'incomplete', label: t('incomplete'), emoji: '↩️' },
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
  container: {
    paddingHorizontal: 24,
  },
  header: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  sectionHint: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
    fontWeight: '400',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipSelected: {
    backgroundColor: Colors.warning + 'CC',
    borderColor: Colors.warning,
  },
  chipEmoji: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  chipLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
