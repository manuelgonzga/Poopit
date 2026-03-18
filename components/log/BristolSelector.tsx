import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
} from 'react-native-reanimated';
import Svg, { Circle, Rect, Line, Ellipse, Path } from 'react-native-svg';
import { BristolType } from '@/types';
import { BRISTOL_SCALE } from '@/constants/bristol';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

// ── Geometric SVG icons for each Bristol type ──────────────────────────────
function BristolIcon({ type, color }: { type: BristolType; color: string }) {
  const c = color;
  switch (type) {
    case 1:
      // 4 separate hard circles
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Circle cx="10" cy="10" r="5" fill={c} opacity={0.9} />
          <Circle cx="26" cy="10" r="5" fill={c} opacity={0.9} />
          <Circle cx="10" cy="26" r="5" fill={c} opacity={0.7} />
          <Circle cx="26" cy="26" r="5" fill={c} opacity={0.7} />
        </Svg>
      );
    case 2:
      // Lumpy sausage (bumpy rounded rect)
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Rect x="4" y="13" width="28" height="10" rx="5" fill={c} opacity={0.9} />
          <Circle cx="10" cy="13" r="3.5" fill={c} opacity={0.75} />
          <Circle cx="18" cy="12" r="3.5" fill={c} opacity={0.75} />
          <Circle cx="26" cy="13" r="3.5" fill={c} opacity={0.75} />
        </Svg>
      );
    case 3:
      // Sausage with cracks (diagonal lines)
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Rect x="4" y="13" width="28" height="10" rx="5" fill={c} opacity={0.9} />
          <Line x1="13" y1="13" x2="11" y2="23" stroke={Colors.background} strokeWidth="1.5" strokeLinecap="round" />
          <Line x1="20" y1="13" x2="18" y2="23" stroke={Colors.background} strokeWidth="1.5" strokeLinecap="round" />
          <Line x1="27" y1="13" x2="25" y2="23" stroke={Colors.background} strokeWidth="1.5" strokeLinecap="round" />
        </Svg>
      );
    case 4:
      // Smooth sausage — ideal (clean capsule)
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Rect x="4" y="13" width="28" height="10" rx="5" fill={c} opacity={0.95} />
          <Ellipse cx="18" cy="14.5" rx="10" ry="1.5" fill={Colors.background} opacity={0.25} />
        </Svg>
      );
    case 5:
      // Soft blobs
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Ellipse cx="10" cy="20" rx="7" ry="5" fill={c} opacity={0.85} />
          <Ellipse cx="22" cy="18" rx="8" ry="6" fill={c} opacity={0.75} />
          <Ellipse cx="30" cy="21" rx="5" ry="4" fill={c} opacity={0.65} />
        </Svg>
      );
    case 6:
      // Fluffy scattered pieces
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Path d="M6 22 Q10 14 14 20 Q18 26 22 18 Q26 10 30 18" stroke={c} strokeWidth="3" fill="none" strokeLinecap="round" opacity={0.9} />
          <Circle cx="6" cy="22" r="3" fill={c} opacity={0.7} />
          <Circle cx="30" cy="18" r="3" fill={c} opacity={0.7} />
        </Svg>
      );
    case 7:
      // Liquid — wavy lines
      return (
        <Svg width={36} height={36} viewBox="0 0 36 36">
          <Path d="M4 15 Q10 11 16 15 Q22 19 28 15 Q31 13 33 15" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" opacity={0.5} />
          <Path d="M4 21 Q10 17 16 21 Q22 25 28 21 Q31 19 33 21" stroke={c} strokeWidth="2.5" fill="none" strokeLinecap="round" opacity={0.75} />
          <Path d="M4 27 Q10 23 16 27 Q22 31 28 27 Q31 25 33 27" stroke={c} strokeWidth="2" fill="none" strokeLinecap="round" opacity={0.5} />
        </Svg>
      );
    default:
      return null;
  }
}

interface Props {
  selected: BristolType | null;
  onSelect: (type: BristolType) => void;
}

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

function BristolCard({
  entry,
  isSelected,
  onPress,
  t,
}: {
  entry: (typeof BRISTOL_SCALE)[0];
  isSelected: boolean;
  onPress: () => void;
  t: (key: any, ...args: any[]) => string;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = () => {
    scale.value = withSpring(0.92, { damping: 15, stiffness: 400 }, () => {
      scale.value = withSpring(1, { damping: 15, stiffness: 300 });
    });
    onPress();
  };

  const healthColor = Colors.bristolHealth[entry.type];
  const cardBg = isSelected ? healthColor : Colors.surface;
  const iconColor = isSelected ? Colors.surfaceElevated : healthColor;
  const textColor = isSelected ? Colors.surfaceElevated : Colors.textPrimary;
  const subColor = isSelected ? 'rgba(255,255,255,0.75)' : Colors.textSecondary;

  return (
    <AnimatedTouchable
      onPress={handlePress}
      activeOpacity={0.9}
      style={[styles.card, { backgroundColor: cardBg }, isSelected && styles.cardSelected, animatedStyle]}
    >
      <BristolIcon type={entry.type} color={iconColor} />
      <Text style={[styles.cardLabel, { color: textColor }]}>{t('type')} {entry.type}</Text>
      <Text style={[styles.cardDesc, { color: subColor }]}>{t(`b${entry.type}desc` as any)}</Text>
    </AnimatedTouchable>
  );
}

export default function BristolSelector({ selected, onSelect }: Props) {
  const { t } = useI18n();
  return (
    <View>
      <View style={styles.titleRow}>
        <Text style={styles.sectionTitle}>{t('consistency')}</Text>
        {selected === null && <Text style={styles.requiredDot}>*</Text>}
      </View>
      <Text style={styles.sectionSubtitle}>{t('bristolScale')}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
      >
        {BRISTOL_SCALE.map((entry) => (
          <BristolCard
            key={entry.type}
            entry={entry}
            isSelected={selected === entry.type}
            onPress={() => onSelect(entry.type)}
            t={t}
          />
        ))}
      </ScrollView>
      {selected && (
        <Text style={styles.hint}>
          {BRISTOL_SCALE.find((e) => e.type === selected)?.hint}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 2,
  },
  requiredDot: {
    fontSize: 22,
    color: Colors.textTertiary,
    marginLeft: 4,
    lineHeight: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
    marginBottom: 0,
    paddingHorizontal: 0,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: Colors.textTertiary,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 14,
    paddingHorizontal: 24,
  },
  scrollContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  card: {
    width: 88,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: Colors.borderLight,
  },
  cardSelected: {
    borderColor: 'transparent',
    shadowColor: Colors.shadowStrong,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
  cardLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  cardDesc: {
    fontSize: 10,
    fontWeight: '400',
  },
  hint: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    marginTop: 10,
    paddingHorizontal: 24,
    letterSpacing: 0.1,
  },
});
