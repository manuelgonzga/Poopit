import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Activity, Award, Lightbulb, X } from 'lucide-react-native';
import { format, subDays } from 'date-fns';
import { useLogsStore } from '@/store/logsStore';
import { BRISTOL_SCALE } from '@/constants/bristol';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

const COLOR_META: Record<string, { color: string }> = {
  'brown':       { color: '#C4785A' },
  'dark-brown':  { color: '#7A4E35' },
  'light-brown': { color: '#D4A07A' },
  'yellow':      { color: '#D4B85A' },
  'green':       { color: '#7A9E7E' },
  'red':         { color: '#C45A5A' },
  'black':       { color: '#3A3A3A' },
  'white':       { color: '#B0A898' },
};

const EFFORT_COLORS = ['#5B8A60', '#8AAF6C', '#B8935A', '#C4603A', '#9E3028'];

const BRISTOL_SCORES: Record<number, number> = { 1: 2.5, 2: 5.5, 3: 8.5, 4: 10, 5: 8, 6: 5, 7: 2 };
const COLOR_SCORES: Record<string, number> = {
  'brown': 10, 'dark-brown': 10, 'light-brown': 10,
  'green': 6, 'yellow': 5, 'red': 2, 'black': 1, 'white': 1,
};
const EFFORT_SCORES = [10, 8, 5, 3, 1];

function computeGutScore(logs: ReturnType<typeof useLogsStore.getState>['logs']): number | null {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = logs.filter((l) => l.timestamp >= cutoff);
  if (recent.length < 3) return null;

  const bristolAvg = recent.reduce((s, l) => s + (BRISTOL_SCORES[l.bristolType] ?? 5), 0) / recent.length;
  const effortAvg  = recent.reduce((s, l) => s + (EFFORT_SCORES[l.effort]       ?? 5), 0) / recent.length;
  const colorAvg   = recent.reduce((s, l) => s + (COLOR_SCORES[l.color]         ?? 5), 0) / recent.length;

  const days = 30;
  const perDay = recent.length / days;
  let regularityScore: number;
  if      (perDay >= 1   && perDay <= 1.5) regularityScore = 10;
  else if (perDay >= 0.7 && perDay < 1)    regularityScore = 8;
  else if (perDay > 1.5  && perDay <= 2)   regularityScore = 8;
  else if (perDay >= 0.4 && perDay < 0.7)  regularityScore = 6;
  else if (perDay > 2    && perDay <= 2.5) regularityScore = 6;
  else if (perDay >= 0.2 && perDay < 0.4)  regularityScore = 4;
  else if (perDay > 2.5  && perDay <= 3)   regularityScore = 4;
  else regularityScore = 2;

  const raw = 0.40 * bristolAvg + 0.25 * effortAvg + 0.20 * colorAvg + 0.15 * regularityScore;
  return Math.round(Math.min(10, Math.max(1, raw)) * 10) / 10;
}

interface Tip { title: string; body: string; badge?: { label: string; color: string } }

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { logs, getLogsForDate } = useLogsStore();
  const [activeTip, setActiveTip] = useState<Tip | null>(null);

  const EFFORT_LABELS = [t('none'), t('veryMild'), t('moderate'), t('considerable'), t('painful')];

  const bristolDist = useMemo(() => {
    const counts: Record<number, number> = { 1:0, 2:0, 3:0, 4:0, 5:0, 6:0, 7:0 };
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    logs.filter((l) => l.timestamp >= cutoff).forEach((l) => counts[l.bristolType]++);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return BRISTOL_SCALE.map((b) => ({
      type: b.type, label: t(`b${b.type}desc` as any),
      count: counts[b.type],
      pct: total > 0 ? Math.round((counts[b.type] / total) * 100) : 0,
      color: Colors.bristolHealth[b.type],
    }));
  }, [logs, t]);

  const colorDist = useMemo(() => {
    const counts: Record<string, number> = {};
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = logs.filter((l) => l.timestamp >= cutoff);
    recent.forEach((l) => { counts[l.color] = (counts[l.color] ?? 0) + 1; });
    const total = recent.length;
    const all = Object.entries(COLOR_META).map(([key, meta]) => ({
      key, ...meta, label: t(key.replace(/-([a-z])/g, (g) => g[1].toUpperCase()) as any),
      count: counts[key] ?? 0,
      pct: total > 0 ? Math.round(((counts[key] ?? 0) / total) * 100) : 0,
    }));
    return total > 0 ? all.filter((c) => c.count > 0).sort((a, b) => b.count - a.count) : all;
  }, [logs, t]);

  const effortDist = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    logs.filter((l) => l.timestamp >= cutoff).forEach((l) => counts[l.effort]++);
    const total = counts.reduce((a, b) => a + b, 0);
    return counts.map((count, i) => ({
      level: i, label: EFFORT_LABELS[i], color: EFFORT_COLORS[i],
      count, pct: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
  }, [logs, t]);

  const timeOfDay = useMemo(() => {
    const slots = [
      { labelKey: 'morning', label: t('morning'),   range: '6–12',  count: 0, color: '#D4A07A' },
      { labelKey: 'afternoon', label: t('afternoon'), range: '12–18', count: 0, color: '#C4785A' },
      { labelKey: 'evening', label: t('evening'),   range: '18–24', count: 0, color: '#7A4E35' },
      { labelKey: 'night', label: t('night'),     range: '0–6',   count: 0, color: '#3A2A20' },
    ];
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    logs.filter((l) => l.timestamp >= cutoff).forEach((l) => {
      const h = new Date(l.timestamp).getHours();
      if      (h >= 6  && h < 12) slots[0].count++;
      else if (h >= 12 && h < 18) slots[1].count++;
      else if (h >= 18)            slots[2].count++;
      else                         slots[3].count++;
    });
    const total = slots.reduce((a, b) => a + b.count, 0);
    return slots.map((s) => ({ ...s, pct: total > 0 ? Math.round((s.count / total) * 100) : 0 }));
  }, [logs, t]);

  const stats = useMemo(() => {
    const cutoff   = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekLogs = logs.filter((l) => l.timestamp >= cutoff);
    const totalAll = logs.length;
    const avgPerDay = totalAll > 0 ? (weekLogs.length / 7).toFixed(1) : '–';
    const dominantType = bristolDist.reduce((a, b) => (b.count > a.count ? b : a), bristolDist[0]);
    const gutScore = computeGutScore(logs);
    return { avgPerDay, dominantType, totalAll, gutScore };
  }, [logs, bristolDist]);

  const dominantColor = colorDist[0];
  const dominantEffort = effortDist.reduce((a, b) => (b.count > a.count ? b : a), effortDist[0]);
  const peakTime = timeOfDay.reduce((a, b) => (b.count > a.count ? b : a), timeOfDay[0]);
  const hasDominant = stats.dominantType?.count > 0;

  const openBristolTip = () => {
    setActiveTip({ title: t(`bt${stats.dominantType.type}title` as any), body: t(`bt${stats.dominantType.type}body` as any), badge: { label: t('mostFrequent', stats.dominantType.type, stats.dominantType.pct), color: stats.dominantType.color } });
  };
  const openColorTip = () => {
    if (!dominantColor) return;
    const cKey = dominantColor.key.replace('-','');
    setActiveTip({ title: t(`ct_${cKey}_title` as any) || t('stoolColour'), body: t(`ct_${cKey}_body` as any) || '', badge: { label: t('mostCommon', dominantColor.label, dominantColor.pct), color: dominantColor.color } });
  };
  const openEffortTip = () => {
    setActiveTip({ title: t(`et${dominantEffort.level}title` as any), body: t(`et${dominantEffort.level}body` as any), badge: { label: t('mostCommon', dominantEffort.label, dominantEffort.pct), color: dominantEffort.color } });
  };
  const openTimeTip = () => {
    setActiveTip({ title: t(`tt_${peakTime.labelKey}_title` as any), body: t(`tt_${peakTime.labelKey}_body` as any), badge: { label: t('peakTimeLabel', peakTime.label, peakTime.range, peakTime.pct), color: Colors.primary } });
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

        <Animated.View entering={FadeIn.duration(400)} style={styles.header}>
          <Text style={styles.screenTitle}>{t('analysisTitle')}</Text>
          <Text style={styles.screenSubtitle}>{t('last30Days')}</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(80).duration(400)} style={styles.pillsRow}>
          <StatPill icon={<Activity size={14} color={Colors.primary} strokeWidth={1.8} />} label={t('avgPerDay')} value={String(stats.avgPerDay)} />
          <ScoreCard score={stats.gutScore} t={t} />
          <StatPill icon={<Award size={14} color={Colors.primary} strokeWidth={1.8} />} label={t('totalLogs')} value={String(stats.totalAll)} />
        </Animated.View>

        {/* Bristol */}
        <Animated.View entering={FadeInDown.delay(120).duration(400)} style={styles.card}>
          <CardHeader title={t('bristolDist')} subtitle={t('stoolConsistency')}
            onBulb={hasDominant ? openBristolTip : undefined} />
          <View style={[styles.distList, { marginTop: 14 }]}>
            {bristolDist.map((b) => (
              <DistRow key={b.type} dotColor={b.color} label={`T${b.type}`} desc={b.label} pct={b.pct} barColor={b.color} />
            ))}
          </View>
        </Animated.View>

        {/* Colour */}
        <Animated.View entering={FadeInDown.delay(160).duration(400)} style={styles.card}>
          <CardHeader title={t('stoolColour')} subtitle={t('colourBreakdown')} onBulb={dominantColor?.count > 0 ? openColorTip : undefined} />
          <View style={[styles.distList, { marginTop: 14 }]}>
            {colorDist.map((c) => (
              <DistRow key={c.key} dotColor={c.color} label="" desc={c.label} pct={c.pct} barColor={c.color} />
            ))}
          </View>
        </Animated.View>

        {/* Effort */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.card}>
          <CardHeader title={t('effortLevel')} subtitle={t('straining')}
            onBulb={effortDist.some((e) => e.count > 0) ? openEffortTip : undefined} />
          <View style={[styles.distList, { marginTop: 14 }]}>
            {effortDist.map((e) => (
              <DistRow key={e.level} dotColor={e.color} label="" desc={e.label} pct={e.pct} barColor={e.color} />
            ))}
          </View>
        </Animated.View>

        {/* Time of day */}
        <Animated.View entering={FadeInDown.delay(240).duration(400)} style={styles.card}>
          <CardHeader title={t('timeOfDay')} subtitle={t('whenYouUsuallyGo')} onBulb={timeOfDay.some((slot) => slot.count > 0) ? openTimeTip : undefined} />
            <View style={styles.timeGrid}>
              {timeOfDay.map((t) => (
                <View key={t.label} style={styles.timeItem}>
                  <View style={styles.timePctBar}>
                    <View style={[styles.timePctFill, { height: Math.max(3, (t.pct / 100) * 52), backgroundColor: t.color, opacity: t.count > 0 ? 0.85 : 0.2 }]} />
                  </View>
                  <Text style={styles.timeLabel}>{t.label}</Text>
                  <Text style={styles.timePct}>{t.pct > 0 ? `${t.pct}%` : '–'}</Text>
                  <Text style={styles.timeRange}>{t.range}</Text>
                </View>
              ))}
            </View>
          </Animated.View>

      </ScrollView>

      {/* Shared tip modal */}
      <Modal visible={!!activeTip} transparent animationType="fade" onRequestClose={() => setActiveTip(null)}>
        <Pressable style={styles.backdrop} onPress={() => setActiveTip(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <View style={styles.modalHeader}>
              <View style={styles.bulbLarge}>
                <Lightbulb size={20} color={Colors.caution} strokeWidth={1.8} />
              </View>
              <TouchableOpacity onPress={() => setActiveTip(null)} hitSlop={10}>
                <X size={18} color={Colors.textTertiary} strokeWidth={1.8} />
              </TouchableOpacity>
            </View>
            {activeTip?.badge && (
              <View style={[styles.typeBadge, { borderColor: activeTip.badge.color + '50' }]}>
                <View style={[styles.typeDot, { backgroundColor: activeTip.badge.color }]} />
                <Text style={[styles.typeBadgeText, { color: activeTip.badge.color }]}>{activeTip.badge.label}</Text>
              </View>
            )}
            <Text style={styles.modalTitle}>{activeTip?.title}</Text>
            <Text style={styles.modalBody}>{activeTip?.body}</Text>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setActiveTip(null)} activeOpacity={0.8}>
              <Text style={styles.closeBtnText}>{t('gotIt')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

// ── Sub-components ─────────────────────────────────────────────────────────────
function CardHeader({ title, subtitle, onBulb }: { title: string; subtitle: string; onBulb?: () => void }) {
  return (
    <View style={styles.cardHeader}>
      <View>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
      </View>
      {onBulb && (
        <TouchableOpacity style={styles.bulbBtn} onPress={onBulb} hitSlop={8} activeOpacity={0.7}>
          <Lightbulb size={14} color={Colors.caution} strokeWidth={1.8} />
        </TouchableOpacity>
      )}
    </View>
  );
}

function DistRow({ dotColor, label, desc, pct, barColor }: { dotColor: string; label: string; desc: string; pct: number; barColor: string }) {
  return (
    <View style={styles.distRow}>
      <View style={styles.distLabelGroup}>
        <View style={[styles.distDot, { backgroundColor: dotColor }]} />
        {label ? <Text style={styles.distLabel}>{label}</Text> : null}
        <Text style={styles.distDesc}>{desc}</Text>
      </View>
      <View style={styles.distBarTrack}>
        <View style={[styles.distBarFill, { width: `${pct}%`, backgroundColor: barColor, opacity: pct > 0 ? 0.8 : 0 }]} />
      </View>
      <Text style={styles.distPct}>{pct > 0 ? `${pct}%` : '–'}</Text>
    </View>
  );
}

function ScoreCard({ score, t }: { score: number | null; t: (key: any) => string }) {
  const color = score === null ? Colors.textTertiary
    : score >= 8   ? '#5B8A60'
    : score >= 6   ? '#B8935A'
    : '#C4603A';
  const label = score === null ? '–'
    : score >= 8.5 ? t('excellent')
    : score >= 7   ? t('good')
    : score >= 5   ? t('fair')
    : t('needsWork');
  return (
    <View style={[styles.scoreCard, { borderColor: score !== null ? color : Colors.primary }]}>
      <Text style={[styles.scoreValue, { color }]}>{score !== null ? score.toFixed(1) : '–'}</Text>
      <Text style={styles.scoreDenominator}>/10</Text>
      <Text style={[styles.scoreLabel, { color }]}>{label}</Text>
      <Text style={styles.scoreCaption}>{t('gutScore')}</Text>
    </View>
  );
}

function StatPill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={styles.pill}>
      {icon}
      <Text style={styles.pillValue}>{value}</Text>
      <Text style={styles.pillLabel}>{label}</Text>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20 },
  screenTitle: { fontSize: 28, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.8 },
  screenSubtitle: { fontSize: 13, color: Colors.textTertiary, marginTop: 2, fontWeight: '400' },

  pillsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  pill: { flex: 1, backgroundColor: Colors.surfaceElevated, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: Colors.primary },
  pillValue: { fontSize: 20, fontWeight: '700', letterSpacing: -1, color: Colors.primary },
  pillLabel: { fontSize: 9, color: Colors.textTertiary, fontWeight: '400', textAlign: 'center', letterSpacing: 0.2 },

  scoreCard: { flex: 1.3, backgroundColor: Colors.surfaceElevated, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', borderWidth: 1, gap: 1 },
  scoreValue: { fontSize: 26, fontWeight: '700', letterSpacing: -1, lineHeight: 30 },
  scoreDenominator: { fontSize: 10, color: Colors.textTertiary, fontWeight: '400', marginTop: -2 },
  scoreLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 0.1, marginTop: 2 },
  scoreCaption: { fontSize: 9, color: Colors.textTertiary, fontWeight: '400', letterSpacing: 0.2 },

  card: { marginHorizontal: 20, borderRadius: 20, backgroundColor: Colors.surfaceElevated, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: Colors.primary },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.2 },
  cardSubtitle: { fontSize: 11, color: Colors.textTertiary, letterSpacing: 0.1, marginTop: 1, fontWeight: '400', marginBottom: 2 },

  bulbBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: Colors.caution + '15', borderWidth: 1, borderColor: Colors.caution + '30', alignItems: 'center', justifyContent: 'center' },

  distList: { gap: 9 },
  distRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  distLabelGroup: { flexDirection: 'row', alignItems: 'center', gap: 5, width: 100 },
  distDot: { width: 7, height: 7, borderRadius: 3.5, flexShrink: 0 },
  distLabel: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary, width: 18 },
  distDesc: { fontSize: 11, color: Colors.textTertiary, flexShrink: 1 },
  distBarTrack: { flex: 1, height: 5, backgroundColor: Colors.borderLight, borderRadius: 3, overflow: 'hidden' },
  distBarFill: { height: 5, borderRadius: 3 },
  distPct: { fontSize: 11, color: Colors.textTertiary, width: 32, textAlign: 'right', fontVariant: ['tabular-nums'] },

  timeGrid: { flexDirection: 'row', marginTop: 14, gap: 8 },
  timeItem: { flex: 1, alignItems: 'center', gap: 4 },
  timePctBar: { width: '100%', height: 52, backgroundColor: Colors.borderLight, borderRadius: 8, overflow: 'hidden', justifyContent: 'flex-end' },
  timePctFill: { width: '100%', borderRadius: 8 },
  timeLabel: { fontSize: 10, fontWeight: '500', color: Colors.textSecondary, textAlign: 'center' },
  timePct: { fontSize: 12, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3 },
  timeRange: { fontSize: 9, color: Colors.textTertiary },

  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  bulbLarge: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.caution + '15', borderWidth: 1, borderColor: Colors.caution + '30', alignItems: 'center', justifyContent: 'center' },
  typeBadge: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, backgroundColor: Colors.surface, marginBottom: 14 },
  typeDot: { width: 8, height: 8, borderRadius: 4 },
  typeBadgeText: { fontSize: 12, fontWeight: '600', letterSpacing: 0.1 },
  modalTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: 10 },
  modalBody: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, marginBottom: 28 },
  closeBtn: { backgroundColor: 'transparent', borderRadius: 50, borderWidth: 1.5, borderColor: Colors.primary, paddingVertical: 14, alignItems: 'center' },
  closeBtnText: { fontSize: 15, fontWeight: '600', color: Colors.primary, letterSpacing: -0.1 },
});
