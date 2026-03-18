import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Pressable } from 'react-native';
import { format } from 'date-fns';
import Svg, { Circle } from 'react-native-svg';
import { Trash2 } from 'lucide-react-native';
import { LogEntry } from '@/types';
import { BRISTOL_SCALE, COLOR_OPTIONS } from '@/constants/bristol';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { TranslationKeys } from '@/constants/i18n';

const COLOR_KEY_MAP: Record<string, TranslationKeys> = {
  'brown': 'brown', 'dark-brown': 'darkBrown', 'light-brown': 'lightBrown',
  'yellow': 'yellow', 'green': 'green', 'red': 'red', 'black': 'black',
};
const TAG_KEY_MAP: Record<string, TranslationKeys> = {
  dairy: 'dairy', gluten: 'gluten', fiber: 'highFiber',
  spicy: 'spicy', caffeine: 'caffeine', 'low-water': 'lowWater',
};
const SYMPTOM_KEY_MAP: Record<string, TranslationKeys> = {
  bloating: 'bloating', gas: 'gas', cramps: 'cramps',
  nausea: 'nausea', urgency: 'urgency', incomplete: 'incomplete',
};

interface Props {
  logs: LogEntry[];
}

function TimelineEntry({ log, isLast, onDelete }: { log: LogEntry; isLast: boolean; onDelete: () => void }) {
  const { t, formatDate } = useI18n();
  const bristolEntry = BRISTOL_SCALE.find((b) => b.type === log.bristolType);
  const colorOption = COLOR_OPTIONS.find((c) => c.value === log.color);
  const healthColor = Colors.bristolHealth[log.bristolType];

  const time = formatDate(new Date(log.timestamp), 'HH:mm');
  const quantityLabel =
    log.quantity === 'small' ? t('quantitySmall') : log.quantity === 'medium' ? t('quantityNormal') : t('quantityLarge');
  const colorLabel = colorOption ? t(COLOR_KEY_MAP[colorOption.value] ?? (colorOption.value as TranslationKeys)) : '';

  return (
    <TouchableOpacity
      style={styles.entry}
      onLongPress={onDelete}
      delayLongPress={400}
      activeOpacity={1}
    >
      {/* Timeline line + dot */}
      <View style={styles.timelineColumn}>
        <View style={[styles.dot, { backgroundColor: healthColor }]}>
          <View style={styles.dotInner} />
        </View>
        {!isLast && <View style={styles.line} />}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <View style={styles.row}>
          <Text style={styles.time}>{time}</Text>
          <View style={[styles.typeBadge, { backgroundColor: healthColor + '18' }]}>
            <Text style={[styles.typeBadgeText, { color: healthColor }]}>
              {t('type')} {log.bristolType} · {t(`b${log.bristolType}desc` as any)}
            </Text>
          </View>
          <TouchableOpacity onPress={onDelete} hitSlop={8} style={styles.deleteBtn}>
            <Trash2 size={13} color={Colors.textTertiary} strokeWidth={1.6} />
          </TouchableOpacity>
        </View>
        <View style={styles.detailsRow}>
          <View style={styles.detail}>
            <Svg width={10} height={10}>
              <Circle cx={5} cy={5} r={5} fill={colorOption?.hex ?? '#999'} />
            </Svg>
            <Text style={styles.detailText}>{colorLabel}</Text>
          </View>
          <Text style={styles.detailDivider}>·</Text>
          <Text style={styles.detailText}>{quantityLabel}</Text>
          {log.effort > 0 && (
            <>
              <Text style={styles.detailDivider}>·</Text>
              <Text style={[styles.detailText, log.effort >= 3 && { color: Colors.warning }]}>
                {t('effort')} {log.effort}/4
              </Text>
            </>
          )}
        </View>
        {((log.tags && log.tags.length > 0) || (log.symptoms && log.symptoms.length > 0)) && (
          <View style={styles.chipsRow}>
            {(log.tags ?? []).map((tag) => (
              <View key={tag} style={styles.tagChip}>
                <Text style={styles.tagChipText}>{TAG_KEY_MAP[tag] ? t(TAG_KEY_MAP[tag]) : tag}</Text>
              </View>
            ))}
            {(log.symptoms ?? []).map((sym) => (
              <View key={sym} style={styles.symptomChip}>
                <Text style={styles.symptomText}>{SYMPTOM_KEY_MAP[sym] ? t(SYMPTOM_KEY_MAP[sym]) : sym}</Text>
              </View>
            ))}
          </View>
        )}
        {log.notes && (
          <Text style={styles.notes} numberOfLines={2}>
            {log.notes}
          </Text>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function RecentTimeline({ logs }: Props) {
  const { t } = useI18n();
  const deleteLog = useLogsStore((s) => s.deleteLog);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (pendingId) await deleteLog(pendingId);
    setPendingId(null);
  };

  if (logs.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>{t('noEntriesYet')}</Text>
        <Text style={styles.emptySubtext}>{t('noEntriesSub')}</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        {logs.map((log, i) => (
          <TimelineEntry
            key={log.id}
            log={log}
            isLast={i === logs.length - 1}
            onDelete={() => setPendingId(log.id)}
          />
        ))}
      </View>

      <Modal visible={!!pendingId} transparent animationType="fade" onRequestClose={() => setPendingId(null)}>
        <Pressable style={styles.backdrop} onPress={() => setPendingId(null)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <View style={styles.handle} />
            <Text style={styles.confirmTitle}>{t('deleteEntry')}</Text>
            <Text style={styles.confirmBody}>{t('deleteEntryBody')}</Text>
            <TouchableOpacity style={styles.deleteConfirmBtn} onPress={handleConfirmDelete} activeOpacity={0.8}>
              <Trash2 size={15} color="#C4603A" strokeWidth={1.8} />
              <Text style={styles.deleteConfirmText}>{t('delete')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setPendingId(null)} activeOpacity={0.8}>
              <Text style={styles.cancelText}>{t('cancel')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 24,
  },
  entry: {
    flexDirection: 'row',
    gap: 12,
    minHeight: 60,
  },
  timelineColumn: {
    alignItems: 'center',
    width: 16,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  dotInner: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.surfaceElevated,
    opacity: 0.8,
  },
  line: {
    flex: 1,
    width: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 4,
  },
  content: {
    flex: 1,
    paddingBottom: 20,
    gap: 5,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  time: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 20,
    flex: 1,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  deleteBtn: {
    padding: 4,
  },
  detailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    fontSize: 12,
    color: Colors.textTertiary,
    letterSpacing: 0.1,
  },
  detailDivider: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  tagChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
    backgroundColor: Colors.primary + '12',
    borderWidth: 1,
    borderColor: Colors.primary + '35',
  },
  tagChipText: {
    fontSize: 10,
    color: Colors.textSecondary,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  symptomChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 20,
    backgroundColor: Colors.warning + '15',
    borderWidth: 1,
    borderColor: Colors.warning + '40',
  },
  symptomText: {
    fontSize: 10,
    color: Colors.warning,
    fontWeight: '500',
    letterSpacing: 0.1,
  },
  notes: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontStyle: 'italic',
    lineHeight: 17,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 6,
  },
  emptyText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textSecondary,
  },
  emptySubtext: {
    fontSize: 13,
    color: Colors.textTertiary,
    textAlign: 'center',
  },

  // Delete confirmation modal
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 36, paddingTop: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 20 },
  confirmTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: 8 },
  confirmBody: { fontSize: 14, color: Colors.textSecondary, lineHeight: 20, marginBottom: 24 },
  deleteConfirmBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 50, borderWidth: 1.5, borderColor: '#C4603A', paddingVertical: 14, marginBottom: 10 },
  deleteConfirmText: { fontSize: 15, fontWeight: '600', color: '#C4603A', letterSpacing: -0.1 },
  cancelBtn: { borderRadius: 50, borderWidth: 1.5, borderColor: Colors.border, paddingVertical: 14, alignItems: 'center' },
  cancelText: { fontSize: 15, fontWeight: '600', color: Colors.textSecondary, letterSpacing: -0.1 },
});
