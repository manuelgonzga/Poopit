import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { Colors } from '@/constants/colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export function getHealthColor(score: number): string {
  if (score >= 80) return Colors.healthy;
  if (score >= 60) return Colors.healthyLight;
  if (score >= 40) return Colors.caution;
  return Colors.warning;
}

const SIZE = 200;
const ARC_STROKE = 10;          // thick progress arc
const DOT_STROKE = 2.5;         // dot diameter (dot track)
const RADIUS = SIZE / 2 - ARC_STROKE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ~50 circular dots evenly spaced — strokeDasharray trick with strokeLinecap="round"
const DOT_COUNT = 50;
const DOT_INTERVAL = CIRCUMFERENCE / DOT_COUNT;
const DOT_DASH = 0.01;          // near-zero creates perfect circles via round caps
const DOT_GAP = DOT_INTERVAL - DOT_DASH;

interface Props {
  score: number;
}

export default function HealthScoreRing({ score }: Props) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(score / 100, {
      duration: 1300,
      easing: Easing.out(Easing.cubic),
    });
  }, [score]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: CIRCUMFERENCE * (1 - progress.value),
  }));

  const arcColor = getHealthColor(score);

  const scoreLevel =
    score >= 80 ? 'Excelente' : score >= 60 ? 'Bien' : score >= 40 ? 'Regular' : 'Atención';

  return (
    <View style={styles.container}>
      <Svg width={SIZE} height={SIZE}>
        {/* ── Dotted track (thin, gray) ── */}
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={Colors.borderDot}
          strokeWidth={DOT_STROKE}
          fill="none"
          strokeDasharray={`${DOT_DASH} ${DOT_GAP}`}
          strokeLinecap="round"
          rotation={-90}
          origin={`${SIZE / 2}, ${SIZE / 2}`}
        />

        {/* ── Progress arc (thick, health color) ── */}
        <AnimatedCircle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          stroke={arcColor}
          strokeWidth={ARC_STROKE}
          fill="none"
          strokeDasharray={CIRCUMFERENCE}
          strokeLinecap="round"
          rotation={-90}
          origin={`${SIZE / 2}, ${SIZE / 2}`}
          animatedProps={animatedProps}
        />
      </Svg>

      {/* ── Center text ── */}
      <View style={styles.center}>
        <Text style={styles.scoreNumber}>{score}</Text>
        <Text style={styles.scoreMax}>/100</Text>
        <View style={[styles.levelBadge, { borderColor: arcColor + '40' }]}>
          <Text style={[styles.scoreLevel, { color: arcColor }]}>{scoreLevel}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    gap: 0,
  },
  scoreNumber: {
    fontSize: 42,
    fontWeight: '700',
    letterSpacing: -2,
    lineHeight: 46,
    color: Colors.textPrimary,
  },
  scoreMax: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: '400',
    letterSpacing: 0.3,
    marginTop: -2,
  },
  levelBadge: {
    marginTop: 7,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  scoreLevel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
});
