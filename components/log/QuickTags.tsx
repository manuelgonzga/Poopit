import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import Svg, { Path, Line, Ellipse, Circle } from 'react-native-svg';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

// Milk bottle with visible milk level inside
function IconDairy({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Bottle body */}
      <Path d="M 5 6 L 5 13.5 Q 5 14.5 6 14.5 L 10 14.5 Q 11 14.5 11 13.5 L 11 6 L 9.5 4 L 9.5 2 L 6.5 2 L 6.5 4 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      {/* Milk level line */}
      <Path d="M 5.5 10 C 6.5 9.2, 7.5 10.3, 8 9.8 C 8.5 9.3, 9.5 10.2, 10.5 9.8"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Shoulder line where neck meets body */}
      <Line x1="5" y1="6" x2="11" y2="6" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
    </Svg>
  );
}

// Wheat stalk with three pairs of grains
function IconGluten({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Main stalk */}
      <Line x1="8" y1="15" x2="8" y2="1" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
      {/* Top grain */}
      <Ellipse cx="8" cy="2.5" rx="1.5" ry="2" stroke={color} strokeWidth={1.2} fill="none" />
      {/* Middle left grain */}
      <Path d="M 8 7 C 6.5 6.5, 5 5.5, 5.5 4.5 C 6 3.8, 7.5 4.5, 8 6"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Middle right grain */}
      <Path d="M 8 7 C 9.5 6.5, 11 5.5, 10.5 4.5 C 10 3.8, 8.5 4.5, 8 6"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Lower left grain */}
      <Path d="M 8 11 C 6.5 10.5, 5 9, 5.5 8 C 6 7.3, 7.5 8, 8 9.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Lower right grain */}
      <Path d="M 8 11 C 9.5 10.5, 11 9, 10.5 8 C 10 7.3, 8.5 8, 8 9.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

// Leaf with main vein and secondary veins
function IconFiber({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Leaf outline */}
      <Path d="M 8 15 C 4 14.5, 2 10.5, 3 6.5 C 4 3, 7.5 1, 13 1.5 C 12 6, 10.5 11, 8 15 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      {/* Main vein */}
      <Path d="M 8 15 L 11 3" stroke={color} strokeWidth={1.2} strokeLinecap="round" />
      {/* Secondary veins */}
      <Line x1="9.5" y1="11" x2="5.5" y2="10" stroke={color} strokeWidth={1} strokeLinecap="round" />
      <Line x1="10" y1="8" x2="6" y2="6.5" stroke={color} strokeWidth={1} strokeLinecap="round" />
      <Line x1="10.5" y1="5.5" x2="8" y2="4" stroke={color} strokeWidth={1} strokeLinecap="round" />
    </Svg>
  );
}

// Thermometer with high mercury — universal "hot" symbol
function IconSpicy({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Tube left side */}
      <Path d="M 7 9.5 L 7 4 Q 7 2, 8 2 Q 9 2, 9 4 L 9 9.5"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {/* Bulb */}
      <Circle cx="8" cy="12" r="2.8" stroke={color} strokeWidth={1.4} fill="none" />
      {/* Mercury line inside tube (high — almost full) */}
      <Line x1="8" y1="9.5" x2="8" y2="4.5" stroke={color} strokeWidth={2} strokeLinecap="round" />
      {/* Tick marks */}
      <Line x1="9" y1="5.5" x2="10.5" y2="5.5" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
      <Line x1="9" y1="7.5" x2="11" y2="7.5" stroke={color} strokeWidth={1.1} strokeLinecap="round" />
    </Svg>
  );
}

// Coffee cup with saucer and two steam swirls
function IconCaffeine({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Cup body */}
      <Path d="M 3 7 L 13 7 L 12 13 L 4 13 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      {/* Handle */}
      <Path d="M 13 8.5 C 15 8.5, 15 11.5, 13 11.5"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      {/* Saucer */}
      <Path d="M 2 13.5 Q 8 15.5 14 13.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Steam swirl left */}
      <Path d="M 6 6 C 5.5 5, 6.5 4, 6 3 C 5.5 2, 6.5 1, 6.5 0.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      {/* Steam swirl right */}
      <Path d="M 10 6 C 9.5 5, 10.5 4, 10 3 C 9.5 2, 10.5 1, 10.5 0.5"
        stroke={color} strokeWidth={1.2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

// Water drop with downward arrow (low level)
function IconWater({ color }: { color: string }) {
  return (
    <Svg width={15} height={15} viewBox="0 0 16 16">
      {/* Drop outline */}
      <Path d="M 8 1.5 C 8 1.5, 13.5 8.5, 13.5 10.5 C 13.5 13, 11 15, 8 15 C 5 15, 2.5 13, 2.5 10.5 C 2.5 8.5, 8 1.5, 8 1.5 Z"
        stroke={color} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
      {/* Low level indicator - downward arrow */}
      <Line x1="8" y1="7" x2="8" y2="11.5" stroke={color} strokeWidth={1.3} strokeLinecap="round" />
      <Path d="M 6 10 L 8 11.5 L 10 10"
        stroke={color} strokeWidth={1.3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const TAG_ICONS: Record<string, (color: string) => React.ReactNode> = {
  dairy:       (c) => <IconDairy color={c} />,
  gluten:      (c) => <IconGluten color={c} />,
  fiber:       (c) => <IconFiber color={c} />,
  spicy:       (c) => <IconSpicy color={c} />,
  caffeine:    (c) => <IconCaffeine color={c} />,
  'low-water': (c) => <IconWater color={c} />,
};

interface Props {
  selected: string[];
  onToggle: (id: string) => void;
}

function TagChip({
  tag,
  isSelected,
  onPress,
}: {
  tag: { id: string; label: string };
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
        {TAG_ICONS[tag.id]?.(iconColor)}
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
    { id: 'dairy',     label: t('dairy') },
    { id: 'gluten',    label: t('gluten') },
    { id: 'fiber',     label: t('highFiber') },
    { id: 'spicy',     label: t('spicy') },
    { id: 'caffeine',  label: t('caffeine') },
    { id: 'low-water', label: t('lowWater') },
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
  container: { paddingHorizontal: 24 },
  header:    { marginBottom: 14 },
  sectionTitle: {
    fontSize: 15, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.2,
  },
  sectionHint: {
    fontSize: 12, color: Colors.textTertiary, marginTop: 2, fontWeight: '400',
  },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: 13, paddingVertical: 8, borderRadius: 50,
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface,
  },
  chipSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  chipLabel: {
    fontSize: 12, fontWeight: '500', color: Colors.textSecondary, letterSpacing: 0.1,
  },
  chipLabelSelected: { color: '#FFFFFF', fontWeight: '600' },
});
