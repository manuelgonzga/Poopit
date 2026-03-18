import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

interface Props {
  selected: string[];
  onToggle: (id: string) => void;
}

function TagChip({
  tag,
  isSelected,
  onPress,
}: {
  tag: { id: string; label: string; emoji: string };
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
        <Text style={styles.chipEmoji}>{tag.emoji}</Text>
        <Text style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}>
          {tag.label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function QuickTags({ selected, onToggle }: Props) {
  const { t } = useI18n();
  const TAGS = [
    { id: 'dairy', label: t('dairy'), emoji: '🥛' },
    { id: 'gluten', label: t('gluten'), emoji: '🌾' },
    { id: 'fiber', label: t('highFiber'), emoji: '🥦' },
    { id: 'spicy', label: t('spicy'), emoji: '🌶️' },
    { id: 'caffeine', label: t('caffeine'), emoji: '☕' },
    { id: 'low-water', label: t('lowWater'), emoji: '💧' },
  ];
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.sectionTitle}>{t('sinceLastVisit')}</Text>
        <Text style={styles.sectionHint}>{t('whatHaveYouHad')}</Text>
      </View>
      <View style={styles.tagsRow}>
        {TAGS.map((tag) => (
          <TagChip
            key={tag.id}
            tag={tag}
            isSelected={selected.includes(tag.id)}
            onPress={() => onToggle(tag.id)}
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
  tagsRow: {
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
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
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
