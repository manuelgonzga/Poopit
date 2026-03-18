import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { format } from 'date-fns';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import WeekRings from '@/components/dashboard/WeekRings';
import CycleDial from '@/components/dashboard/CycleDial';
import RecentTimeline from '@/components/dashboard/RecentTimeline';

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { getTodayLogs, loadLogs } = useLogsStore();
  const { t, formatDate } = useI18n();
  const [refreshing, setRefreshing] = useState(false);
  const [infoVisible, setInfoVisible] = useState(false);

  const todayLogs = getTodayLogs();

  const fabScale = useSharedValue(1);
  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const handleLog = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    fabScale.value = withSpring(0.88, { damping: 10 }, () => {
      fabScale.value = withSpring(1, { damping: 12 });
    });
    router.push('/log');
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadLogs();
    setRefreshing(false);
  }, []);

  const dateStr = formatDate(new Date(), 'EEEE, d MMM');

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />
        }
        contentContainerStyle={styles.scroll}
      >
        {/* ── Header ─────────────────────────────── */}
        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <TouchableOpacity onPress={() => setInfoVisible(true)} hitSlop={12}>
            <Text style={styles.infoBtn}>?</Text>
          </TouchableOpacity>
        </Animated.View>

        {/* ── Cycle Dial ─────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(80).duration(600)} style={styles.dialSection}>
          <CycleDial />
        </Animated.View>

        {/* ── CTA Button ─────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(160).duration(500)} style={styles.ctaRow}>
          <Animated.View style={fabStyle}>
            <TouchableOpacity
              onPress={handleLog}
              style={styles.ctaButton}
              activeOpacity={0.88}
            >
              <Text style={styles.ctaText}>{t('logToday')}</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        {/* ── This Week ──────────────────────────── */}
        <Animated.View entering={FadeInDown.delay(240).duration(500)} style={styles.weekSection}>
          <Text style={styles.sectionTitle}>{t('thisWeek')}</Text>
          <WeekRings />
        </Animated.View>

        {/* ── Today's Entries ────────────────────── */}
        <Animated.View entering={FadeInDown.delay(320).duration(500)} style={styles.timelineSection}>
          <Text style={[styles.sectionTitle, { paddingHorizontal: 24 }]}>{t('today')}</Text>
          <RecentTimeline logs={todayLogs} />
        </Animated.View>
      </ScrollView>

      {/* ── Ring Info Modal ─────────────────────── */}
      <RingInfoModal visible={infoVisible} onClose={() => setInfoVisible(false)} t={t} />
    </View>
  );
}

// ── Mini ring SVG for visual examples ──────────────────────────────────────────
function MiniRing({ filled, dashed, label }: { filled?: boolean; dashed?: boolean; label: string }) {
  const size = 36;
  return (
    <View style={styles.exampleItem}>
      <Svg width={size} height={size}>
        {filled ? (
          // Today: glow + filled dot
          <>
            <Circle cx={size/2} cy={size/2} r={13} fill={Colors.primary + '1A'} />
            <Circle cx={size/2} cy={size/2} r={8}  fill={Colors.primary + '30'} />
            <Circle cx={size/2} cy={size/2} r={6}  fill={Colors.primary} />
          </>
        ) : dashed ? (
          // Predicted: dashed ring around dot + faint dot
          <>
            <Circle cx={size/2} cy={size/2} r={8}
              stroke={Colors.borderDot} strokeWidth={1} fill="none" strokeDasharray="2 2" />
            <Circle cx={size/2} cy={size/2} r={3} fill={Colors.textTertiary} opacity={0.35} />
          </>
        ) : (
          // Past day without log: faint dot
          <Circle cx={size/2} cy={size/2} r={3} fill={Colors.borderDot} opacity={0.7} />
        )}
      </Svg>
      <Text style={styles.exampleLabel}>{label}</Text>
    </View>
  );
}

function RingInfoModal({ visible, onClose, t }: { visible: boolean; onClose: () => void; t: (key: any) => string }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          {/* Handle */}
          <View style={styles.handle} />

          <Text style={styles.modalTitle}>{t('howRingWorks')}</Text>
          <Text style={styles.modalBody}>
            {t('ringDesc1')}
          </Text>

          {/* Visual legend */}
          <View style={styles.examplesRow}>
            <MiniRing filled label={t('ringLegendToday')} />
            <MiniRing label={t('ringLegendPast')} />
            <MiniRing dashed label={t('ringLegendPredicted')} />
          </View>

          {/* Rules */}
          <View style={styles.rulesList}>
            <RuleRow icon={<DotIcon filled />}
              text={t('ringDesc2')} />
            <RuleRow icon={<DotIcon />}
              text={t('ringDesc3')} />
            <RuleRow icon={<DotIcon dashed />}
              text={t('ringDesc4')} />
            <RuleRow icon={<DotIcon filled />}
              text={t('ringDesc5')} />
          </View>

          {/* Center info */}
          <View style={styles.centerInfo}>
            <Text style={styles.centerInfoTitle}>{t('ringCenter')}</Text>
            <Text style={styles.centerInfoBody}>
              {t('ringCenterDesc')}
            </Text>
          </View>

          <TouchableOpacity style={styles.closeBtn} onPress={onClose} activeOpacity={0.8}>
            <Text style={styles.closeBtnText}>{t('gotIt')}</Text>
          </TouchableOpacity>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function RuleRow({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <View style={styles.ruleRow}>
      <View style={styles.ruleIconWrap}>{icon}</View>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

function DotIcon({ filled, dashed }: { filled?: boolean; dashed?: boolean }) {
  const s = 18;
  const cx = s / 2;
  return (
    <Svg width={s} height={s}>
      {filled ? (
        <>
          <Circle cx={cx} cy={cx} r={7} fill={Colors.primary + '30'} />
          <Circle cx={cx} cy={cx} r={4} fill={Colors.primary} />
        </>
      ) : dashed ? (
        <>
          <Circle cx={cx} cy={cx} r={7} stroke={Colors.borderDot} strokeWidth={1}
            fill="none" strokeDasharray="2 2" />
          <Circle cx={cx} cy={cx} r={2.5} fill={Colors.textTertiary} opacity={0.4} />
        </>
      ) : (
        <Circle cx={cx} cy={cx} r={3} fill={Colors.borderDot} opacity={0.7} />
      )}
    </Svg>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingBottom: 40,
  },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingTop: 12,
    paddingBottom: 0,
  },
  infoBtn: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textTertiary,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    textAlign: 'center',
    lineHeight: 21,
    overflow: 'hidden',
  },
  dateText: {
    fontSize: 13,
    color: Colors.primary,
    fontWeight: '400',
    letterSpacing: 0.1,
  },

  // Dial
  dialSection: {
    alignItems: 'center',
    marginTop: 4,
  },

  // CTA
  ctaRow: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 32,
  },
  ctaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 50,
  },
  ctaText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
    letterSpacing: -0.1,
  },

  // Week
  weekSection: {
    marginHorizontal: 20,
    borderRadius: 14,
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 5,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },

  // Timeline
  timelineSection: {
    gap: 16,
    paddingBottom: 20,
  },

  // Modal
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingBottom: 36,
    paddingTop: 12,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.4,
    marginBottom: 8,
  },
  modalBody: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: 20,
  },

  // Examples row
  examplesRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 16,
    paddingVertical: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  exampleItem: {
    alignItems: 'center',
    gap: 6,
  },
  exampleLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: '400',
  },

  // Rules
  rulesList: {
    gap: 10,
    marginBottom: 20,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  ruleIconWrap: {
    width: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  ruleText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },

  // Center info box
  centerInfo: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 14,
    padding: 14,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  centerInfoTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
    letterSpacing: 0.1,
  },
  centerInfoBody: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },

  // Close button
  closeBtn: {
    backgroundColor: 'transparent',
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 14,
    alignItems: 'center',
  },
  closeBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
    letterSpacing: -0.1,
  },
});
