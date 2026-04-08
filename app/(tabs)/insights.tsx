import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Pressable,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Activity, Award, Lightbulb, X } from 'lucide-react-native';
import Svg, { Path, Defs, ClipPath, Rect, Circle } from 'react-native-svg';
import { useLogsStore } from '@/store/logsStore';
import { usePurchasesStore } from '@/store/purchasesStore';
import { router } from 'expo-router';
import { BRISTOL_SCALE } from '@/constants/bristol';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';

const COLOR_META: Record<string, { color: string }> = {
  'brown': { color: '#C4785A' },
  'dark-brown': { color: '#7A4E35' },
  'light-brown': { color: '#D4A07A' },
  'yellow': { color: '#D4B85A' },
  'green': { color: '#7A9E7E' },
  'red': { color: '#C45A5A' },
  'black': { color: '#3A3A3A' },
  'white': { color: '#B0A898' },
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
  const effortAvg = recent.reduce((s, l) => s + (EFFORT_SCORES[l.effort] ?? 5), 0) / recent.length;
  const colorAvg = recent.reduce((s, l) => s + (COLOR_SCORES[l.color] ?? 5), 0) / recent.length;

  const days = 30;
  const perDay = recent.length / days;
  let regularityScore: number;
  if (perDay >= 1 && perDay <= 1.5) regularityScore = 10;
  else if (perDay >= 0.7 && perDay < 1) regularityScore = 8;
  else if (perDay > 1.5 && perDay <= 2) regularityScore = 8;
  else if (perDay >= 0.4 && perDay < 0.7) regularityScore = 6;
  else if (perDay > 2 && perDay <= 2.5) regularityScore = 6;
  else if (perDay >= 0.2 && perDay < 0.4) regularityScore = 4;
  else if (perDay > 2.5 && perDay <= 3) regularityScore = 4;
  else regularityScore = 2;

  const raw = 0.40 * bristolAvg + 0.25 * effortAvg + 0.20 * colorAvg + 0.15 * regularityScore;
  return Math.round(Math.min(10, Math.max(1, raw)) * 10) / 10;
}

interface WellnessScores { water: number; fiber: number; movement: number; irritants: number; rest: number }

function computeWellness(logs: ReturnType<typeof useLogsStore.getState>['logs']): WellnessScores | null {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = logs.filter((l) => l.timestamp >= cutoff);
  if (recent.length < 5) return null;
  const n = recent.length;
  const bristolHard = recent.filter((l) => l.bristolType <= 2).length / n;
  const colorYellow = recent.filter((l) => l.color === 'yellow').length / n;
  const effortHigh = recent.filter((l) => l.effort >= 3).length / n;
  const freqPerDay = n / 30;
  const smallQty = recent.filter((l) => l.quantity === 'small').length / n;
  const tagPct = (tag: string) => recent.filter((l) => l.tags?.includes(tag)).length / n;
  const symPct = (sym: string) => recent.filter((l) => l.symptoms?.includes(sym)).length / n;
  const lowWaterPct = tagPct('low-water');
  const fiberTagPct = tagPct('fiber');
  const spicyPct = tagPct('spicy');
  const caffeinePct = tagPct('caffeine');
  const dairyPct = tagPct('dairy');
  const glutenPct = tagPct('gluten');
  const bloatingPct = symPct('bloating');
  const gasPct = symPct('gas');
  const crampsPct = symPct('cramps');
  const urgencyPct = symPct('urgency');
  const nauseaPct = symPct('nausea');
  const incompletePct = symPct('incomplete');

  const cap = (v: number, max: number) => Math.min(1, v / max);
  const low = (v: number, threshold: number) => Math.min(1, Math.max(0, threshold - v) / threshold);

  const water =
    cap(lowWaterPct, 0.30) * 0.25 +
    cap(bristolHard, 0.50) * 0.30 +
    cap(colorYellow, 0.35) * 0.20 +
    cap(effortHigh, 0.40) * 0.15 +
    low(freqPerDay, 0.60) * 0.10;

  const fiber =
    cap(bristolHard, 0.50) * 0.30 +
    cap(smallQty, 0.50) * 0.20 +
    low(freqPerDay, 0.70) * 0.20 +
    low(fiberTagPct, 0.15) * 0.15 +
    cap(incompletePct, 0.30) * 0.15;

  const movement =
    cap(effortHigh, 0.50) * 0.30 +
    low(freqPerDay, 0.60) * 0.25 +
    cap(bristolHard, 0.50) * 0.20 +
    cap(bloatingPct, 0.35) * 0.15 +
    cap(incompletePct, 0.30) * 0.10;

  const irritants =
    cap(spicyPct * (crampsPct + urgencyPct), 0.05) * 0.25 +
    cap(caffeinePct * urgencyPct, 0.04) * 0.25 +
    cap(dairyPct * (bloatingPct + gasPct), 0.06) * 0.20 +
    cap(glutenPct * (bloatingPct + gasPct), 0.06) * 0.15 +
    cap(bloatingPct + gasPct + crampsPct, 0.50) * 0.15;

  const rest =
    cap(urgencyPct, 0.35) * 0.25 +
    cap(crampsPct, 0.35) * 0.25 +
    cap(nauseaPct, 0.25) * 0.20 +
    cap(gasPct, 0.40) * 0.15 +
    cap(urgencyPct + crampsPct + nauseaPct, 0.50) * 0.15;

  return {
    water: Math.min(1, water),
    fiber: Math.min(1, fiber),
    movement: Math.min(1, movement),
    irritants: Math.min(1, irritants),
    rest: Math.min(1, rest),
  };
}

interface Tip { title: string; body: string; badge?: { label: string; color: string } }

export default function InsightsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const { logs } = useLogsStore();
  const isPremium = usePurchasesStore((s) => s.isPremium);
  const [activeTip, setActiveTip] = useState<Tip | null>(null);
  const [tab, setTab] = useState<'stats' | 'wellness'>('stats');

  const EFFORT_LABELS = [t('none'), t('veryMild'), t('moderate'), t('considerable'), t('painful')];

  const bristolDist = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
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
      { labelKey: 'morning', label: t('morning'), range: '6–12', count: 0, color: '#D4A07A' },
      { labelKey: 'afternoon', label: t('afternoon'), range: '12–18', count: 0, color: '#C4785A' },
      { labelKey: 'evening', label: t('evening'), range: '18–24', count: 0, color: '#7A4E35' },
      { labelKey: 'night', label: t('night'), range: '0–6', count: 0, color: '#3A2A20' },
    ];
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    logs.filter((l) => l.timestamp >= cutoff).forEach((l) => {
      const h = new Date(l.timestamp).getHours();
      if (h >= 6 && h < 12) slots[0].count++;
      else if (h >= 12 && h < 18) slots[1].count++;
      else if (h >= 18) slots[2].count++;
      else slots[3].count++;
    });
    const total = slots.reduce((a, b) => a + b.count, 0);
    return slots.map((s) => ({ ...s, pct: total > 0 ? Math.round((s.count / total) * 100) : 0 }));
  }, [logs, t]);

  const stats = useMemo(() => {
    const cutoff30 = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentLogs = logs.filter((l) => l.timestamp >= cutoff30);
    const totalAll = recentLogs.length;
    const firstLog = logs.length > 0 ? Math.min(...logs.map((l) => l.timestamp)) : Date.now();
    const daysSinceFirst = Math.max(1, Math.round((Date.now() - firstLog) / (24 * 60 * 60 * 1000)));
    const observedDays = Math.min(30, daysSinceFirst);
    const avgPerDay = totalAll > 0 ? (recentLogs.length / observedDays).toFixed(1) : '–';
    const dominantType = bristolDist.reduce((a, b) => (b.count > a.count ? b : a), bristolDist[0]);
    const gutScore = computeGutScore(logs);
    return { avgPerDay, dominantType, totalAll, gutScore };
  }, [logs, bristolDist]);

  const wellness = useMemo(() => computeWellness(logs), [logs]);

  const dominantColor = colorDist[0];
  const dominantEffort = effortDist.reduce((a, b) => (b.count > a.count ? b : a), effortDist[0]);
  const peakTime = timeOfDay.reduce((a, b) => (b.count > a.count ? b : a), timeOfDay[0]);
  const hasDominant = stats.dominantType?.count > 0;

  const openBristolTip = () => {
    setActiveTip({ title: t(`bt${stats.dominantType.type}title` as any), body: t(`bt${stats.dominantType.type}body` as any), badge: { label: t('mostFrequent', stats.dominantType.type, stats.dominantType.pct), color: stats.dominantType.color } });
  };
  const openColorTip = () => {
    if (!dominantColor) return;
    const cKey = dominantColor.key.replace('-', '');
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

        {/* Segmented control */}
        <Animated.View entering={FadeInDown.delay(60).duration(400)} style={styles.segControl}>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'stats' && styles.segBtnActive]}
            onPress={() => setTab('stats')} activeOpacity={0.8}>
            <Text style={[styles.segBtnText, tab === 'stats' && styles.segBtnTextActive]}>{t('statsTab')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segBtn, tab === 'wellness' && styles.segBtnActive]}
            onPress={() => setTab('wellness')} activeOpacity={0.8}>
            <Text style={[styles.segBtnText, tab === 'wellness' && styles.segBtnTextActive]}>{t('wellnessTab')}</Text>
          </TouchableOpacity>
        </Animated.View>

        {tab === 'stats' && <>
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
        </>}

        {tab === 'wellness' && (
          <Animated.View entering={FadeInDown.delay(80).duration(400)} style={{ gap: 12, paddingHorizontal: 20 }}>
            {wellness === null ? (
              <View style={styles.wellnessEmpty}>
                <Text style={styles.wellnessEmptyTitle}>{t('wellnessNoData')}</Text>
                <Text style={styles.wellnessEmptySub}>{t('wellnessNoDataSub')}</Text>
              </View>
            ) : (<>
              <WellnessCard
                title={t('waterTitle')} subtitle={t('waterSub')} score={wellness.water} borderColor='#3D6B42'                  backgroundImage='https://images.unsplash.com/photo-1505118380757-91f5f5632de0?q=80&w=400'                message={wellness.water < 0.20 ? t('waterMsg0') : wellness.water < 0.40 ? t('waterMsg1') : wellness.water < 0.60 ? t('waterMsg2') : wellness.water < 0.80 ? t('waterMsg3') : t('waterMsg4')}
                onBulb={() => setActiveTip({ title: t('waterTitle'), body: wellness.water < 0.20 ? t('waterTip0') : wellness.water < 0.40 ? t('waterTip1') : wellness.water < 0.60 ? t('waterTip2') : wellness.water < 0.80 ? t('waterTip3') : t('waterTip4') })}
                customIndicator={<WaterGlasses score={wellness.water} />}
              />
              <WellnessCard
                title={t('fiberTitle')} subtitle={t('fiberSub')} score={wellness.fiber} borderColor='#9A6E28'                  backgroundImage='https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=400'                message={wellness.fiber < 0.20 ? t('fiberMsg0') : wellness.fiber < 0.40 ? t('fiberMsg1') : wellness.fiber < 0.60 ? t('fiberMsg2') : wellness.fiber < 0.80 ? t('fiberMsg3') : t('fiberMsg4')}
                onBulb={() => setActiveTip({ title: t('fiberTitle'), body: wellness.fiber < 0.20 ? t('fiberTip0') : wellness.fiber < 0.40 ? t('fiberTip1') : wellness.fiber < 0.60 ? t('fiberTip2') : wellness.fiber < 0.80 ? t('fiberTip3') : t('fiberTip4') })}
                customIndicator={<FiberGrains score={wellness.fiber} />}
                requiresPremium isPremium={isPremium}
              />
              <WellnessCard
                title={t('movementTitle')} subtitle={t('movementSub')} score={wellness.movement} borderColor='#C4785A'                  backgroundImage='https://images.unsplash.com/photo-1538805060514-97d9cc17730c?q=80&w=400'                message={wellness.movement < 0.20 ? t('movementMsg0') : wellness.movement < 0.40 ? t('movementMsg1') : wellness.movement < 0.60 ? t('movementMsg2') : wellness.movement < 0.80 ? t('movementMsg3') : t('movementMsg4')}
                onBulb={() => setActiveTip({ title: t('movementTitle'), body: wellness.movement < 0.20 ? t('movementTip0') : wellness.movement < 0.40 ? t('movementTip1') : wellness.movement < 0.60 ? t('movementTip2') : wellness.movement < 0.80 ? t('movementTip3') : t('movementTip4') })}
                customIndicator={<MovementShoes score={wellness.movement} />}
                requiresPremium isPremium={isPremium}
              />
              <WellnessCard
                title={t('irritantsTitle')} subtitle={t('irritantsSub')} score={wellness.irritants} borderColor='#7D3028'                  backgroundImage='https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=400'                message={wellness.irritants < 0.20 ? t('irritantsMsg0') : wellness.irritants < 0.40 ? t('irritantsMsg1') : wellness.irritants < 0.60 ? t('irritantsMsg2') : wellness.irritants < 0.80 ? t('irritantsMsg3') : t('irritantsMsg4')}
                onBulb={() => setActiveTip({ title: t('irritantsTitle'), body: wellness.irritants < 0.20 ? t('irritantsTip0') : wellness.irritants < 0.40 ? t('irritantsTip1') : wellness.irritants < 0.60 ? t('irritantsTip2') : wellness.irritants < 0.80 ? t('irritantsTip3') : t('irritantsTip4') })}
                customIndicator={<IrritantClouds score={wellness.irritants} />}
                requiresPremium isPremium={isPremium}
              />
              <WellnessCard
                title={t('restTitle')} subtitle={t('restSub')} score={wellness.rest} borderColor='#5C3A28'                  backgroundImage='https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?q=80&w=400'                message={wellness.rest < 0.20 ? t('restMsg0') : wellness.rest < 0.40 ? t('restMsg1') : wellness.rest < 0.60 ? t('restMsg2') : wellness.rest < 0.80 ? t('restMsg3') : t('restMsg4')}
                onBulb={() => setActiveTip({ title: t('restTitle'), body: wellness.rest < 0.20 ? t('restTip0') : wellness.rest < 0.40 ? t('restTip1') : wellness.rest < 0.60 ? t('restTip2') : wellness.rest < 0.80 ? t('restTip3') : t('restTip4') })}
                customIndicator={<RestMoons score={wellness.rest} />}
                requiresPremium isPremium={isPremium}
              />
            </>)}
          </Animated.View>
        )}

      </ScrollView>

      {/* Shared tip modal */}
      <Modal visible={!!activeTip} transparent animationType="fade" onRequestClose={() => setActiveTip(null)}>
        <Pressable style={styles.backdrop} onPress={() => setActiveTip(null)}>
          <Pressable style={styles.sheet} onPress={() => { }}>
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
    : score >= 8 ? '#5B8A60'
      : score >= 6 ? '#B8935A'
        : '#C4603A';
  const label = score === null ? '–'
    : score >= 8.5 ? t('excellent')
      : score >= 7 ? t('good')
        : score >= 5 ? t('fair')
          : t('needsWork');

  if (score === null) {
    return (
      <View style={[styles.scoreCard, styles.scoreCardLocked]}>
        <Text style={styles.scoreLockText}>{t('gutScore')}</Text>
        <Text style={styles.scoreLockSub}>{t('gutScoreNeeds')}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.scoreCard, { borderColor: color }]}>
      <Text style={[styles.scoreValue, { color }]}>{score.toFixed(1)}</Text>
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

const BAR_SEGMENTS = 24;
const BAR_START = { r: 91, g: 138, b: 96 }; // #5B8A60 green
const BAR_MID = { r: 184, g: 147, b: 90 }; // #B8935A amber
const BAR_END = { r: 196, g: 96, b: 58 }; // #C4603A red

function lerpChannel(a: number, b: number, t: number) { return Math.round(a + (b - a) * t); }
function barColor(i: number): string {
  const t = i / (BAR_SEGMENTS - 1);
  const from = t < 0.5 ? BAR_START : BAR_MID;
  const to = t < 0.5 ? BAR_MID : BAR_END;
  const lt = t < 0.5 ? t * 2 : (t - 0.5) * 2;
  const r = lerpChannel(from.r, to.r, lt);
  const g = lerpChannel(from.g, to.g, lt);
  const b = lerpChannel(from.b, to.b, lt);
  return `rgb(${r},${g},${b})`;
}

// Cloud: 3 elliptical arcs — same x-width, taller ry for height
// Left/right rx=4 ry=7, center rx=6 ry=10
// Base y=16, center peak y=6, side peaks y=9
const CLOUD_PATH =
  "M 2 16 Q 0 16, 0 14 " +
  "A 4 7 0 0 1 8 14 " +
  "A 6 10 0 0 1 20 14 " +
  "A 4 7 0 0 1 28 14 " +
  "Q 28 16, 26 16 Z";

function IrritantCloud({ fillPct, idx }: { fillPct: number; idx: number }) {
  const clamped = Math.max(0, Math.min(1, fillPct));
  const clipId = `cloud-${idx}`;
  const fillH = clamped * 10;  // center peak y=4 (14-10), base y=14
  const yFill = 14 - fillH;
  return (
    <Svg width={30} height={20} viewBox="0 0 28 18">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={CLOUD_PATH} />
        </ClipPath>
      </Defs>
      {clamped > 0 && (
        <Rect x="0" y={yFill} width="28" height={fillH + 2}
          fill="#A89ABE" opacity={0.6} clipPath={`url(#${clipId})`} />
      )}
      <Path d={CLOUD_PATH} stroke={Colors.textTertiary} strokeWidth={1.2} fill="none"
        strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

function IrritantClouds({ score }: { score: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 8 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <IrritantCloud key={i} idx={i} fillPct={Math.max(0, Math.min(1, (1 - score) * 5 - i))} />
      ))}
    </View>
  );
}

// Crescent ☽: tips at left (x=2), outer arc bulges right to x=14, inner concave at x=6
// Outer: C(14,1)(14,23) — inner: C(5,23)(6,18)/(6,6)(5,1)
const MOON_PATH =
  "M 2 1 C 17 1, 17 23, 2 23 C 5 23, 6 18, 6 12 C 6 6, 5 1, 2 1 Z";

function RestMoon({ fillPct, idx }: { fillPct: number; idx: number }) {
  const clamped = Math.max(0, Math.min(1, fillPct));
  const clipId = `moon-${idx}`;
  const fillH = clamped * 22;  // tips y=1..23
  const yFill = 23 - fillH;
  return (
    <Svg width={20} height={26} viewBox="0 0 18 24">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={MOON_PATH} />
        </ClipPath>
      </Defs>
      {clamped > 0 && (
        <Rect x="0" y={yFill} width="18" height={fillH + 1}
          fill="#D4B85A" opacity={0.65} clipPath={`url(#${clipId})`} />
      )}
      <Path d={MOON_PATH} stroke={Colors.textTertiary} strokeWidth={1.2} fill="none"
        strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

function RestMoons({ score }: { score: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 8 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <RestMoon key={i} idx={i} fillPct={Math.max(0, Math.min(1, (1 - score) * 5 - i))} />
      ))}
    </View>
  );
}

function WaterGlass({ fillPct }: { fillPct: number }) {
  const clamped = Math.max(0, Math.min(1, fillPct));
  // Glass: top y=4 (x=3..17), bottom y=26 (x=5..15). Height=22px
  const yWater = 26 - clamped * 22;
  const leftX = (3 + (yWater - 4) / 11).toFixed(2);
  const rightX = (17 - (yWater - 4) / 11).toFixed(2);
  const fillColor = '#3D6B42';
  return (
    <Svg width={24} height={30} viewBox="0 0 20 28">
      {clamped > 0 && (
        <Path
          d={`M ${leftX} ${yWater} L ${rightX} ${yWater} L 15 26 L 5 26 Z`}
          fill={fillColor} opacity={0.45}
        />
      )}
      <Path d="M 3 4 L 17 4 L 15 26 L 5 26 Z"
        stroke={Colors.textTertiary} strokeWidth={1.3} fill="none" strokeLinejoin="round" />
    </Svg>
  );
}

// Right footprint (sole view): big toe top-left, heel at bottom
// Body: ball–arch–heel; toes: 4 separate circles above body
const FOOT_BODY =
  "M 3 10 C 5 14, 6 19, 5 24 Q 7 27, 10 27 " +
  "Q 13 27, 14 24 Q 15 20, 15 16 Q 15 12, 13 10 " +
  "Q 10 8, 7 8 Q 4 8, 3 10 Z";

function MovementShoe({ fillPct, idx }: { fillPct: number; idx: number }) {
  const clamped = Math.max(0, Math.min(1, fillPct));
  const clipId = `foot-${idx}`;
  const fillH = clamped * 24;
  const yFill = 27 - fillH;
  return (
    <Svg width={20} height={30} viewBox="0 0 17 28">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={FOOT_BODY} />
          <Circle cx="5" cy="5" r="2" />
          <Circle cx="8" cy="4" r="1.6" />
          <Circle cx="11" cy="4.5" r="1.4" />
          <Circle cx="13" cy="6" r="1.2" />
        </ClipPath>
      </Defs>
      {clamped > 0 && (
        <Rect x="0" y={yFill} width="17" height={fillH + 1}
          fill="#C4785A" opacity={0.5} clipPath={`url(#${clipId})`} />
      )}
      {/* Foot body */}
      <Path d={FOOT_BODY} stroke={Colors.textTertiary} strokeWidth={1.2} fill="none" strokeLinejoin="round" />
      {/* Arch hint (medial side) */}
      <Path d="M 4.5 15 Q 6 17, 6.5 20" stroke={Colors.textTertiary} strokeWidth={0.8} strokeOpacity={0.3} fill="none" strokeLinecap="round" />
      {/* Toes */}
      <Circle cx="5" cy="5" r="2" stroke={Colors.textTertiary} strokeWidth={1.1} fill="none" />
      <Circle cx="8" cy="4" r="1.6" stroke={Colors.textTertiary} strokeWidth={1.1} fill="none" />
      <Circle cx="11" cy="4.5" r="1.4" stroke={Colors.textTertiary} strokeWidth={1} fill="none" />
      <Circle cx="13" cy="6" r="1.2" stroke={Colors.textTertiary} strokeWidth={1} fill="none" />
    </Svg>
  );
}

function MovementShoes({ score }: { score: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 8 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <MovementShoe key={i} idx={i} fillPct={Math.max(0, Math.min(1, (1 - score) * 5 - i))} />
      ))}
    </View>
  );
}

const GRAIN_PATH = "M 10 2 C 14 2, 17 6, 17 12 C 17 18, 14 24, 10 26 C 6 24, 3 18, 3 12 C 3 6, 6 2, 10 2 Z";

function FiberGrain({ fillPct, idx }: { fillPct: number; idx: number }) {
  const clamped = Math.max(0, Math.min(1, fillPct));
  const fillH = clamped * 24;
  const yFill = 26 - fillH;
  const clipId = `grain-${idx}`;
  return (
    <Svg width={24} height={30} viewBox="0 0 20 28">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={GRAIN_PATH} />
        </ClipPath>
      </Defs>
      {clamped > 0 && (
        <Rect x="0" y={yFill} width="20" height={fillH + 2}
          fill="#9A6E28" opacity={0.5} clipPath={`url(#${clipId})`} />
      )}
      <Path d={GRAIN_PATH} stroke={Colors.textTertiary} strokeWidth={1.3} fill="none" />
      <Path d="M 10 4 C 9 10, 9 18, 10 24"
        stroke={Colors.textTertiary} strokeWidth={1.1} strokeOpacity={0.5}
        fill="none" strokeLinecap="round" />
    </Svg>
  );
}

function FiberGrains({ score }: { score: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 8 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <FiberGrain key={i} idx={i} fillPct={Math.max(0, Math.min(1, (1 - score) * 5 - i))} />
      ))}
    </View>
  );
}

function WaterGlasses({ score }: { score: number }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6, paddingHorizontal: 8 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <WaterGlass key={i} fillPct={Math.max(0, Math.min(1, (1 - score) * 5 - i))} />
      ))}
    </View>
  );
}

function WellnessCard({ icon, title, subtitle, score, message, onBulb, borderColor, customIndicator, requiresPremium, isPremium, backgroundImage }: {
  icon?: React.ReactNode;
  title: string; subtitle: string; score: number; message: string; onBulb: () => void; borderColor: string;
  customIndicator?: React.ReactNode;
  requiresPremium?: boolean;
  isPremium?: boolean;
  backgroundImage?: string;
}) {
  const { t } = useI18n();
  const accentColor = score < 0.30 ? '#5B8A60' : score < 0.65 ? '#B8935A' : '#C4603A';
  const indicatorPct = score * 92 + 4;
  const isLocked = requiresPremium && !isPremium;

  return (
    <View style={[styles.wellnessCard, { borderColor: isLocked ? Colors.border : borderColor }]}>
      {backgroundImage && (
        <Image 
          source={{ uri: backgroundImage }} 
          style={[StyleSheet.absoluteFill, { borderRadius: 16, opacity: 0.15 }]} 
          resizeMode="cover" 
        />
      )}
      <View style={styles.wellnessTitleRow}>
        <View style={styles.wellnessTitleLeft}>
          {icon && (
            <View style={[styles.wellnessIconWrap, { borderColor: borderColor + '50', backgroundColor: borderColor + '18' }]}>
              {icon}
            </View>
          )}
          <View>
            <Text style={[styles.wellnessTitle, { color: isLocked ? Colors.textSecondary : Colors.textPrimary }]}>{title}</Text>
            <Text style={styles.wellnessSub}>{subtitle}</Text>
          </View>
        </View>
        {!isLocked && (
          <TouchableOpacity style={styles.bulbBtn} onPress={onBulb} hitSlop={8} activeOpacity={0.7}>
            <Lightbulb size={14} color={Colors.caution} strokeWidth={1.8} />
          </TouchableOpacity>
        )}
      </View>
      {isLocked ? (
        <TouchableOpacity 
          style={{ 
            marginTop: 12, 
            paddingVertical: 14, 
            paddingHorizontal: 16, 
            backgroundColor: '#C49A2E0A', 
            borderRadius: 12, 
            alignItems: 'center', 
            justifyContent: 'center', 
            flexDirection: 'row', 
            gap: 8, 
            borderColor: '#C49A2E40', 
            borderWidth: 1 
          }}
          onPress={() => router.push('/paywall')} 
          activeOpacity={0.7}
        >
          <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 32, height: 32 }} />
          <Text style={{ fontSize: 14, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.1 }}>
            {t('premiumInsight')}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={{ marginTop: 4, gap: 10 }}>
          <Text style={[styles.wellnessMsg, { color: accentColor }]}>{message}</Text>
          {customIndicator ?? (
            <View style={styles.wellnessBarWrap}>
              <View style={styles.wellnessBar}>
                {Array.from({ length: BAR_SEGMENTS }).map((_, i) => (
                  <View key={i} style={[styles.wellnessBarSeg, { backgroundColor: barColor(i) }]} />
                ))}
              </View>
              <View style={[styles.wellnessIndicator, { left: `${indicatorPct}%` as any, borderColor: accentColor }]} />
            </View>
          )}
        </View>
      )}
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: 'transparent' },
  header: { paddingHorizontal: 24, paddingTop: 16, paddingBottom: 20 },
  screenTitle: { fontSize: 28, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.8 },
  screenSubtitle: { fontSize: 13, color: Colors.textTertiary, marginTop: 2, fontWeight: '400' },

  pillsRow: { flexDirection: 'row', gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  pill: { flex: 1, backgroundColor: Colors.surfaceElevated, borderRadius: 16, padding: 12, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: Colors.primary },
  pillValue: { fontSize: 20, fontWeight: '700', letterSpacing: -1, color: Colors.primary },
  pillLabel: { fontSize: 9, color: Colors.textTertiary, fontWeight: '400', textAlign: 'center', letterSpacing: 0.2 },

  scoreCard: { flex: 1.3, backgroundColor: Colors.surfaceElevated, borderRadius: 16, paddingVertical: 12, paddingHorizontal: 10, alignItems: 'center', borderWidth: 1, gap: 1 },
  scoreCardLocked: { borderColor: Colors.border, opacity: 0.6, justifyContent: 'center', gap: 3 },
  scoreLockText: { fontSize: 10, fontWeight: '600', color: Colors.textTertiary, textAlign: 'center', letterSpacing: 0.1 },
  scoreLockSub: { fontSize: 9, color: Colors.textTertiary, textAlign: 'center', lineHeight: 13 },
  scoreValue: { fontSize: 26, fontWeight: '700', letterSpacing: -1, lineHeight: 30 },
  scoreDenominator: { fontSize: 10, color: Colors.textTertiary, fontWeight: '400', marginTop: -2 },
  scoreLabel: { fontSize: 10, fontWeight: '600', letterSpacing: 0.1, marginTop: 2 },
  scoreCaption: { fontSize: 9, color: Colors.textTertiary, fontWeight: '400', letterSpacing: 0.2 },

  card: { marginHorizontal: 20, borderRadius: 20, backgroundColor: Colors.surfaceElevated, padding: 20, marginBottom: 14, borderWidth: 1, borderColor: Colors.primary },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 2 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.2 },
  cardSubtitle: { fontSize: 11, color: Colors.textTertiary, letterSpacing: 0.1, marginTop: 1, fontWeight: '400', marginBottom: 2 },

bulbBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.caution + '25', borderWidth: 1, borderColor: Colors.caution + '50', alignItems: 'center', justifyContent: 'center' },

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

  segControl: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 16, backgroundColor: Colors.surfaceElevated, borderRadius: 14, padding: 3, borderWidth: 1, borderColor: Colors.border },
  segBtn: { flex: 1, paddingVertical: 9, alignItems: 'center', borderRadius: 11 },
  segBtnActive: { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  segBtnText: { fontSize: 13, fontWeight: '600', color: Colors.textTertiary, letterSpacing: -0.1 },
  segBtnTextActive: { color: Colors.primary },

  wellnessEmpty: { marginTop: 40, alignItems: 'center', gap: 8 },
  wellnessEmptyTitle: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary },
  wellnessEmptySub: { fontSize: 13, color: Colors.textTertiary, textAlign: 'center', lineHeight: 19 },

  wellnessCard: { backgroundColor: Colors.surfaceElevated, borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, minHeight: 148 },
  wellnessTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wellnessTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  wellnessIconWrap: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
    wellnessTitle: { fontSize: 15, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.2 },
    wellnessSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2, fontWeight: '500' },
    wellnessMsg: { fontSize: 13, fontWeight: '600', lineHeight: 18, color: Colors.textPrimary },
  wellnessBarWrap: { position: 'relative', paddingVertical: 6 },
  wellnessBar: { flexDirection: 'row', height: 7, borderRadius: 4, overflow: 'hidden' },
  wellnessBarSeg: { flex: 1 },
  wellnessIndicator: { position: 'absolute', top: 1, width: 18, height: 18, borderRadius: 9, backgroundColor: Colors.background, borderWidth: 2.5, marginLeft: -9 },
});
