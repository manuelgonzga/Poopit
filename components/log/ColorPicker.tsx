import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { StoolColor } from '@/types';
import { COLOR_OPTIONS } from '@/constants/bristol';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { TranslationKeys } from '@/constants/i18n';

const COLOR_KEY_MAP: Record<string, TranslationKeys> = {
  'brown': 'brown', 'dark-brown': 'darkBrown', 'light-brown': 'lightBrown',
  'yellow': 'yellow', 'green': 'green', 'red': 'red', 'black': 'black', 'white': 'white',
};

interface Props {
  selected: StoolColor | null;
  onSelect: (color: StoolColor) => void;
}

function ColorSwatch({
  option,
  isSelected,
  onPress,
  label,
}: {
  option: (typeof COLOR_OPTIONS)[0];
  isSelected: boolean;
  onPress: () => void;
  label: string;
}) {
  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const handlePress = () => {
    scale.value = withSpring(0.85, { damping: 12 }, () => {
      scale.value = withSpring(1, { damping: 12 });
    });
    onPress();
  };

  return (
    <Animated.View style={[styles.swatchWrapper, animStyle]}>
      <TouchableOpacity onPress={handlePress} activeOpacity={0.85} style={styles.touchArea}>
        <View
          style={[
            styles.swatch,
            { backgroundColor: option.hex },
            isSelected && styles.swatchSelected,
          ]}
        />
        <Text style={[styles.swatchLabel, isSelected && styles.swatchLabelSelected]}>
          {label}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function ColorPicker({ selected, onSelect }: Props) {
  const { t } = useI18n();
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{t('color')}</Text>
        {selected === null && <Text style={styles.requiredDot}>*</Text>}
      </View>
      <View style={styles.row}>
        {COLOR_OPTIONS.map((opt) => (
          <ColorSwatch
            key={opt.value}
            option={opt}
            isSelected={selected === opt.value}
            onPress={() => onSelect(opt.value)}
            label={t(COLOR_KEY_MAP[opt.value] ?? (opt.value as TranslationKeys))}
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  swatchWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  touchArea: {
    alignItems: 'center',
    gap: 5,
  },
  swatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2.5,
    borderColor: 'transparent',
  },
  swatchSelected: {
    borderColor: Colors.textPrimary,
    shadowColor: Colors.shadowStrong,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 4,
  },
  swatchLabel: {
    fontSize: 9,
    color: Colors.textTertiary,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
  swatchLabelSelected: {
    color: Colors.textPrimary,
    fontWeight: '600',
  },
});
