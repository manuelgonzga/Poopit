import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Sparkles, X } from 'lucide-react-native';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { showRewardedAd } from '@/utils/rewardedAd';
import { useI18n } from '@/hooks/useI18n';
import { useLanguageStore, LANGUAGE_META } from '@/store/languageStore';

const GEMINI_KEY = process.env.EXPO_PUBLIC_GEMINI_KEY ?? '';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`;

const COLOR_META: Record<string, string> = {
  'brown': 'Brown', 'dark-brown': 'Dark brown', 'light-brown': 'Light brown',
  'yellow': 'Yellow', 'green': 'Green', 'red': 'Red', 'black': 'Black',
};
const EFFORT_LABELS = ['None', 'Very mild', 'Moderate', 'Considerable', 'Painful'];

function buildDataSummary(logs: ReturnType<typeof useLogsStore.getState>['logs']): string | null {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = logs.filter((l) => l.timestamp >= cutoff);
  if (recent.length < 3) return null;
  const total = recent.length;

  // Activity context — helps AI distinguish infrequent user vs inactive vs new user
  const allSorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);
  const firstEver = allSorted[0];
  const daysSinceInstall = firstEver
    ? Math.round((Date.now() - firstEver.timestamp) / (24 * 60 * 60 * 1000))
    : 0;
  const uniqueDays = new Set(recent.map((l) => {
    const d = new Date(l.timestamp);
    return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
  }));
  const activeDays = uniqueDays.size;
  const observationDays = Math.min(30, daysSinceInstall + 1);
  const isNewUser = daysSinceInstall < 14;

  const bc: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  recent.forEach((l) => bc[l.bristolType]++);
  const idealPct = Math.round(((bc[3] + bc[4]) / total) * 100);
  const domBristol = Number(Object.entries(bc).sort((a, b) => Number(b[1]) - Number(a[1]))[0][0]);
  const bristolDistStr = Object.entries(bc)
    .filter(([, c]) => c > 0)
    .map(([t, c]) => `Type ${t}: ${Math.round((c / total) * 100)}%`)
    .join(', ');

  const cc: Record<string, number> = {};
  recent.forEach((l) => { cc[l.color] = (cc[l.color] ?? 0) + 1; });
  const domColor = Object.entries(cc).sort((a, b) => b[1] - a[1])[0];

  const avgEffort = (recent.reduce((s, l) => s + l.effort, 0) / total).toFixed(1);
  const effortCounts = [0, 0, 0, 0, 0];
  recent.forEach((l) => effortCounts[l.effort]++);
  const domEffort = effortCounts.indexOf(Math.max(...effortCounts));

  const slots = { Morning: 0, Afternoon: 0, Evening: 0, Night: 0 };
  recent.forEach((l) => {
    const h = new Date(l.timestamp).getHours();
    if (h >= 6 && h < 12) slots.Morning++;
    else if (h >= 12 && h < 18) slots.Afternoon++;
    else if (h >= 18) slots.Evening++;
    else slots.Night++;
  });
  const peakTime = Object.entries(slots).sort((a, b) => b[1] - a[1])[0][0];

  const BS: Record<number, number> = { 1: 2.5, 2: 5.5, 3: 8.5, 4: 10, 5: 8, 6: 5, 7: 2 };
  const CS: Record<string, number> = { brown: 10, 'dark-brown': 10, 'light-brown': 10, green: 6, yellow: 5, red: 2, black: 1 };
  const ES = [10, 8, 5, 3, 1];
  const bAvg = recent.reduce((s, l) => s + (BS[l.bristolType] ?? 5), 0) / total;
  const eAvg = recent.reduce((s, l) => s + (ES[l.effort] ?? 5), 0) / total;
  const cAvg = recent.reduce((s, l) => s + (CS[l.color] ?? 5), 0) / total;
  const perDay = total / 30;
  const reg = perDay >= 1 && perDay <= 1.5 ? 10 : 8;
  const score = Math.round(Math.min(10, Math.max(1, 0.4 * bAvg + 0.25 * eAvg + 0.2 * cAvg + 0.15 * reg)) * 10) / 10;

  // Tags (dietary triggers)
  const tagCounts: Record<string, number> = {};
  recent.forEach((l) => (l.tags ?? []).forEach((t) => { tagCounts[t] = (tagCounts[t] ?? 0) + 1; }));
  const topTagsStr = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([t, c]) => `${t} (${Math.round((c / total) * 100)}%)`).join(', ');

  // Symptoms
  const symptomCounts: Record<string, number> = {};
  recent.forEach((l) => (l.symptoms ?? []).forEach((s) => { symptomCounts[s] = (symptomCounts[s] ?? 0) + 1; }));
  const topSymptomsStr = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([s, c]) => `${s} (${Math.round((c / total) * 100)}%)`).join(', ');

  // Notes (sample)
  const noteSamples = recent.filter((l) => l.notes && l.notes.trim().length > 0)
    .slice(0, 10).map((l) => `"${l.notes!.trim()}"`).join('; ');

  return [
    `Period: last 30 days`,
    `Bristol consistency: ${idealPct}% ideal (Type 3 or 4). Distribution: ${bristolDistStr}. Most frequent: Type ${domBristol}.`,
    `Colour: most common is ${domColor ? COLOR_META[domColor[0]] ?? domColor[0] : 'unknown'} (${domColor ? Math.round((domColor[1] / total) * 100) : 0}%).`,
    `Effort: average ${avgEffort}/4. Most common: ${EFFORT_LABELS[domEffort]}.`,
    `Peak time: ${peakTime}.`,
    `Gut score: ${score}/10.`,
    topTagsStr ? `Dietary triggers logged: ${topTagsStr}.` : '',
    topSymptomsStr ? `Symptoms reported: ${topSymptomsStr}.` : '',
    noteSamples ? `User notes samples: ${noteSamples}.` : '',
    `Activity context: ${activeDays} active days out of ${observationDays} days observed.${isNewUser ? ' The user is new (app installed less than 2 weeks ago), so data is limited — acknowledge this kindly.' : activeDays < observationDays * 0.3 ? ' Low active days suggest the user may have been inactive in the app rather than genuinely going infrequently — do not assume poor gut health solely from low frequency.' : ''}`,
  ].filter(Boolean).join('\n');
}

async function callGemini(systemPrompt: string, userMessage: string): Promise<string> {
  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userMessage}` }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 8192 },
    }),
  });
  if (!res.ok) {
    if (res.status === 429) throw new Error('Too many requests — please wait a moment and try again.');
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response from AI.';
}

type Message =
  | { type: 'ai-report'; text: string }
  | { type: 'user-question'; text: string }
  | { type: 'ai-answer'; text: string }
  | { type: 'loading' };

type AdPhase = 'gate' | 'unlocked';

export default function AIScreen(_props: { isFocused?: boolean }) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const scrollRef = useRef<ScrollView>(null);
  const totalLogs = useLogsStore((s) => s.logs.length);
  const canUnlock = totalLogs >= 3;

  const FOLLOW_UPS = [
    { id: 'improve', label: t('followUp1') },
    { id: 'foods',   label: t('followUp2') },
    { id: 'effort',  label: t('followUp3') },
    { id: 'colors',  label: t('followUp4') },
    { id: 'timing',  label: t('followUp5') },
    { id: 'risk',    label: t('followUp6') },
  ];
  const [adPhase, setAdPhase] = useState<AdPhase>('gate');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [error, setError] = useState('');
  const [noData, setNoData] = useState(false);
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set());


  const buildPrompt = useCallback(() => {
    const logs = useLogsStore.getState().logs;
    const summary = buildDataSummary(logs);
    const lang = useLanguageStore.getState().language;
    const langName = LANGUAGE_META[lang]?.native || 'English';
    return {
      hasData: summary !== null,
      systemPrompt: `You are a gut health advisor in the PoopIt app. Be warm, direct and concise. Plain text only — no markdown, no asterisks, no bullets. Max 3 short paragraphs. IMPORTANT: Always reply in ${langName} language.\n\nUser data:\n${summary ?? 'No data available.'}`,
    };
  }, []);

  const scrollDown = useCallback(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const resetToGate = useCallback(() => {
    setAdPhase('gate');
    setMessages([]);
    setAskedIds(new Set());
    setError('');
    setNoData(false);
  }, []);

  const runAnalysis = useCallback(async () => {
    const { hasData, systemPrompt } = buildPrompt();
    if (!hasData) { setNoData(true); return; }
    setNoData(false);
    setError('');
    setMessages([{ type: 'loading' }]);
    setIsAnalysing(true);
    try {
      const text = await callGemini(
        systemPrompt,
        'Analyse my gut health data from the last 30 days. Give me a personalised assessment focused on patterns and what they mean, not raw numbers.'
      );
      setMessages([{ type: 'ai-report', text }]);
    } catch (e: any) {
      setMessages([]);
      const msg: string = e?.message ?? '';
      setError(msg.includes('429') ? t('aiError429') : t('aiErrorGeneric'));
    }
    setIsAnalysing(false);
  }, [buildPrompt]);

  const handleFollowUp = useCallback(async (q: typeof FOLLOW_UPS[0]) => {
    if (followLoading || isAnalysing) return;
    const { systemPrompt } = buildPrompt();
    setAskedIds((prev) => new Set([...prev, q.id]));
    setFollowLoading(true);
    setMessages((prev) => [
      ...prev,
      { type: 'user-question', text: q.label },
      { type: 'loading' },
    ]);
    scrollDown();
    try {
      const text = await callGemini(
        systemPrompt + '\n\nIMPORTANT: No greeting. Answer directly and concisely.',
        q.label
      );
      setMessages((prev) => {
        const next = prev.filter((m) => m.type !== 'loading');
        return [...next, { type: 'ai-answer', text }];
      });
    } catch {
      setMessages((prev) => {
        const next = prev.filter((m) => m.type !== 'loading');
        return [...next, { type: 'ai-answer', text: t('aiErrorGeneric') }];
      });
    }
    setFollowLoading(false);
    scrollDown();
  }, [followLoading, isAnalysing, buildPrompt, scrollDown]);

  // Run analysis once ad finishes
  useEffect(() => {
    if (adPhase === 'unlocked') runAnalysis();
  }, [adPhase]);

  const hasReport = messages.some((m) => m.type === 'ai-report');
  const canAskFollowUp = hasReport && !followLoading && !isAnalysing;
  const remainingFollowUps = FOLLOW_UPS.filter((q) => !askedIds.has(q.id));

  // ── Ad gate ──────────────────────────────────────────────────────────────
  if (adPhase === 'gate') {
    return (
      <View style={[styles.root, styles.gateRoot, { paddingTop: insets.top }]}>
        <View style={styles.orb}>
          <Sparkles size={32} color={Colors.primary} strokeWidth={1.4} />
        </View>
        <Text style={styles.gateTitle}>{t('aiTitle')}</Text>
        <Text style={styles.gateSub}>{t('aiSub')}</Text>
        <TouchableOpacity
          style={[styles.watchBtn, !canUnlock && { opacity: 0.4 }]}
          onPress={async () => {
            if (!canUnlock) return;
            const rewarded = await showRewardedAd();
            if (rewarded) setAdPhase('unlocked');
          }}
          activeOpacity={canUnlock ? 0.8 : 1}
        >
          <Text style={styles.watchBtnText}>
            {canUnlock ? t('watchAd') : t('notEnoughDataSub')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Chat view ─────────────────────────────────────────────────────────────
  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.aiDot}>
          <Sparkles size={14} color={Colors.primary} strokeWidth={1.8} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.screenTitle}>{t('aiInsights')}</Text>
          <Text style={styles.screenSubtitle}>{t('poweredByGemini')}</Text>
        </View>
        <TouchableOpacity onPress={resetToGate} hitSlop={12} style={styles.closeBtn}>
          <X size={15} color={Colors.textTertiary} strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
      >
        {noData && (
          <View style={styles.emptyBlock}>
            <View style={styles.orb}>
              <Sparkles size={28} color={Colors.textTertiary} strokeWidth={1.4} />
            </View>
            <Text style={styles.emptyTitle}>{t('notEnoughData')}</Text>
            <Text style={styles.emptySubtitle}>{t('notEnoughDataSub')}</Text>
          </View>
        )}

        {error !== '' && !isAnalysing && (
          <View style={styles.errorRow}>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity onPress={runAnalysis} style={styles.retryBtn} activeOpacity={0.7}>
              <Text style={styles.retryText}>{t('tryAgain')}</Text>
            </TouchableOpacity>
          </View>
        )}

        {messages.map((msg, i) => {
          if (msg.type === 'loading') {
            return (
              <View key={i} style={styles.aiMsgWrap}>
                <View style={styles.aiMsgHeader}>
                  <View style={styles.aiAvatar}>
                    <Sparkles size={10} color={Colors.primary} strokeWidth={2} />
                  </View>
                  <Text style={styles.aiSender}>{t('aiInsights')}</Text>
                </View>
                <View style={styles.loadingBubble}>
                  <ActivityIndicator size="small" color={Colors.textTertiary} />
                </View>
              </View>
            );
          }
          if (msg.type === 'user-question') {
            return (
              <View key={i} style={styles.userBubbleWrap}>
                <View style={styles.userBubble}>
                  <Text style={styles.userBubbleText}>{msg.text}</Text>
                </View>
              </View>
            );
          }
          return (
            <View key={i} style={styles.aiMsgWrap}>
              <View style={styles.aiMsgHeader}>
                <View style={styles.aiAvatar}>
                  <Sparkles size={10} color={Colors.primary} strokeWidth={2} />
                </View>
                <Text style={styles.aiSender}>{t('aiInsights')}</Text>
                {msg.type === 'ai-report' && (
                  <Text style={styles.aiBubbleTag}>{t('aiReportTag')}</Text>
                )}
              </View>
              <View style={[styles.aiBubble, msg.type === 'ai-report' && styles.aiBubbleReport]}>
                <Text style={styles.aiBubbleText}>{msg.text}</Text>
              </View>
            </View>
          );
        })}

        {canAskFollowUp && remainingFollowUps.length > 0 && (
          <View style={styles.followSection}>
            <Text style={styles.followLabel}>{t('askFollowUp')}</Text>
            <View style={styles.followPills}>
              {remainingFollowUps.map((q) => (
                <TouchableOpacity
                  key={q.id}
                  style={styles.followPill}
                  onPress={() => handleFollowUp(q)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.followPillText}>{q.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}


const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },

  // Gate
  gateRoot: { alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 32 },
  gateTitle: { fontSize: 22, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.4 },
  gateSub: {
    fontSize: 14, color: Colors.textSecondary, textAlign: 'center', lineHeight: 21,
  },
  watchBtn: {
    marginTop: 8,
    alignSelf: 'stretch',
    backgroundColor: 'transparent',
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 15,
    alignItems: 'center',
  },
  watchBtnText: { fontSize: 15, fontWeight: '600', color: Colors.textPrimary, letterSpacing: -0.1 },

  // Chat header
  header: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
  },
  aiDot: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.primary,
  },
  screenTitle: { fontSize: 16, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3 },
  screenSubtitle: { fontSize: 11, color: Colors.textTertiary },
  closeBtn: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: Colors.surface,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: Colors.primary,
  },

  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 18, paddingBottom: 32 },

  // Empty
  emptyBlock: { alignItems: 'center', paddingTop: 60, gap: 14 },
  orb: {
    width: 68, height: 68, borderRadius: 34,
    backgroundColor: Colors.surface,
    borderWidth: 1, borderColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3 },
  emptySubtitle: {
    fontSize: 14, color: Colors.textSecondary, textAlign: 'center',
    lineHeight: 21, paddingHorizontal: 24,
  },

  // Error
  errorRow: {
    backgroundColor: Colors.warningLight + '40',
    borderRadius: 14, borderWidth: 1, borderColor: Colors.warning + '40',
    padding: 14, gap: 10, marginBottom: 12,
  },
  errorText: { fontSize: 13, color: Colors.warning, lineHeight: 19 },
  retryBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 20, borderWidth: 1, borderColor: Colors.primary + '50',
  },
  retryText: { fontSize: 13, fontWeight: '600', color: Colors.primary },

  // AI message
  aiMsgWrap: { marginBottom: 14, marginRight: 48 },
  aiMsgHeader: { flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 6 },
  aiAvatar: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.primary + '12',
    alignItems: 'center', justifyContent: 'center',
  },
  aiSender: { flex: 1, fontSize: 12, fontWeight: '600', color: Colors.primary },
  aiBubbleTag: {
    fontSize: 10, fontWeight: '500', color: Colors.textTertiary,
    backgroundColor: Colors.surface,
    borderRadius: 6, paddingHorizontal: 7, paddingVertical: 2,
    borderWidth: 1, borderColor: Colors.primary,
  },
  aiBubble: {
    marginLeft: 31,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 16, borderTopLeftRadius: 4,
    borderWidth: 1, borderColor: Colors.border,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  aiBubbleReport: { borderColor: Colors.border },
  loadingBubble: {
    marginLeft: 31, paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 16, borderWidth: 1, borderColor: Colors.border,
    alignSelf: 'flex-start',
  },
  aiBubbleText: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22 },

  // User bubble
  userBubbleWrap: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: 12, paddingLeft: 48 },
  userBubble: {
    backgroundColor: Colors.primary,
    borderRadius: 18, borderTopRightRadius: 4,
    paddingHorizontal: 14, paddingVertical: 10,
  },
  userBubbleText: { fontSize: 14, color: Colors.textInverse, lineHeight: 20 },

  // Follow-up pills
  followSection: { marginTop: 4, marginBottom: 8 },
  followLabel: {
    fontSize: 11, fontWeight: '600', color: Colors.textTertiary,
    letterSpacing: 0.4, textTransform: 'uppercase',
    marginBottom: 10, paddingLeft: 34,
  },
  followPills: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingLeft: 34 },
  followPill: {
    backgroundColor: Colors.surface,
    borderRadius: 20, borderWidth: 1, borderColor: Colors.primary,
    paddingHorizontal: 13, paddingVertical: 7,
  },
  followPillText: { fontSize: 12, fontWeight: '500', color: Colors.textSecondary },
});
