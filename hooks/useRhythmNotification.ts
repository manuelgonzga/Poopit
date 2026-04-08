import { useEffect } from 'react';
import { useLogsStore } from '@/store/logsStore';
import { useNotificationStore } from '@/store/notificationStore';
import { scheduleRhythmNotification, cancelRhythmNotification } from '@/utils/notifications';
import { useI18n } from '@/hooks/useI18n';

/**
 * Watches logs + notification preference and keeps a single scheduled
 * reminder aligned with the predicted next visit time.
 * Mount once in the root layout.
 */
export function useRhythmNotification() {
  const logs = useLogsStore((s) => s.logs);
  const enabled = useNotificationStore((s) => s.enabled);
  const { t } = useI18n();

  useEffect(() => {
    if (!enabled || logs.length < 2) {
      cancelRhythmNotification();
      return;
    }

    const sorted = [...logs].sort((a, b) => a.timestamp - b.timestamp);

    const intervals: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const diff = sorted[i].timestamp - sorted[i - 1].timestamp;
      if (diff > 0 && diff < 4 * 24 * 60 * 60 * 1000) {
        intervals.push(diff);
      }
    }

    if (intervals.length === 0) {
      cancelRhythmNotification();
      return;
    }

    const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length;
    const lastLog = sorted[sorted.length - 1];
    const nextMs = lastLog.timestamp + avgInterval;

    scheduleRhythmNotification(nextMs, t('notifTitle'), t('notifBody'));
  }, [logs, enabled]);
}
