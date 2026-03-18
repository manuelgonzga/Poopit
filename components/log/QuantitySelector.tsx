import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StoolQuantity } from '@/types';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

interface Props {
  selected: StoolQuantity | null;
  onSelect: (q: StoolQuantity) => void;
}

export default function QuantitySelector({ selected, onSelect }: Props) {
  const { t } = useI18n();
  const OPTIONS: { value: StoolQuantity; label: string; bars: number }[] = [
    { value: 'small',  label: t('quantitySmall'), bars: 1 },
    { value: 'medium', label: t('quantityNormal'), bars: 2 },
    { value: 'large',  label: t('quantityLarge'), bars: 3 },
  ];
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{t('amount')}</Text>
        {selected === null && <Text style={styles.requiredDot}>*</Text>}
      </View>
      <View style={styles.segmented}>
        {OPTIONS.map((opt, i) => {
          const isSelected = selected === opt.value;
          const isFirst = i === 0;
          const isLast = i === OPTIONS.length - 1;
          return (
            <TouchableOpacity
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              activeOpacity={0.75}
              style={[
                styles.segment,
                isSelected && styles.segmentSelected,
                isFirst && styles.segmentFirst,
                isLast && styles.segmentLast,
                !isLast && styles.segmentBorderRight,
              ]}
            >
              {/* Bar indicator */}
              <View style={styles.bars}>
                {Array.from({ length: opt.bars }).map((_, j) => (
                  <View
                    key={j}
                    style={[
                      styles.bar,
                      { height: 4 + j * 3 },
                      isSelected ? styles.barSelected : styles.barInactive,
                    ]}
                  />
                ))}
              </View>
              <Text style={[styles.segmentLabel, isSelected && styles.segmentLabelSelected]}>
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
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
  segmented: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    backgroundColor: Colors.surface,
  },
  segment: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: 'transparent',
  },
  segmentSelected: {
    backgroundColor: Colors.primary,
  },
  segmentFirst: {
    borderTopLeftRadius: 13,
    borderBottomLeftRadius: 13,
  },
  segmentLast: {
    borderTopRightRadius: 13,
    borderBottomRightRadius: 13,
  },
  segmentBorderRight: {
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 14,
  },
  bar: {
    width: 5,
    borderRadius: 2,
  },
  barSelected: {
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  barInactive: {
    backgroundColor: Colors.borderDot,
  },
  segmentLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  segmentLabelSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
