import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { format, subDays, eachDayOfInterval } from 'date-fns';
import { LogEntry } from '@/types';
import { t as translate, TranslationKeys } from '@/constants/i18n';
import { Language } from '@/store/languageStore';

const EFFORT_LABELS = ['None', 'Very mild', 'Moderate', 'Considerable', 'Painful'];
const EFFORT_LABELS_ES = ['Ninguno', 'Muy leve', 'Moderado', 'Considerable', 'Doloroso'];

const BRISTOL_SCORES: Record<number, number> = { 1: 2.5, 2: 5.5, 3: 8.5, 4: 10, 5: 8, 6: 5, 7: 2 };
const COLOR_SCORES: Record<string, number> = {
  'brown': 10, 'dark-brown': 10, 'light-brown': 10, 'green': 6, 'yellow': 5, 'red': 2, 'black': 1, 'white': 1,
};
const EFFORT_SCORES = [10, 8, 5, 3, 1];

const COLOR_HEX: Record<string, string> = {
  'brown': '#C4785A', 'dark-brown': '#7A4E35', 'light-brown': '#D4A07A',
  'yellow': '#D4B85A', 'green': '#7A9E7E', 'red': '#C45A5A', 'black': '#3A3A3A', 'white': '#E8E0D4',
};

const BRISTOL_COLOR: Record<number, string> = {
  1: '#9E3028', 2: '#C4401E', 3: '#5B8A60', 4: '#5B8A60', 5: '#B8935A', 6: '#C4603A', 7: '#9E3028',
};

function tt(lang: Language, key: TranslationKeys, ...args: any[]): string {
  return translate(lang, key, ...args);
}

function getLast30Days(logs: LogEntry[]) {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  return logs.filter((l) => l.timestamp >= cutoff).sort((a, b) => b.timestamp - a.timestamp);
}

function computeStats(recent: LogEntry[], lang: Language) {
  const total = recent.length;
  if (total === 0) return null;

  const dateFrom = format(subDays(new Date(), 29), 'MMM d, yyyy');
  const dateTo   = format(new Date(), 'MMM d, yyyy');

  const uniqueDays = new Set(recent.map((l) => format(new Date(l.timestamp), 'yyyy-MM-dd')));
  const activeDays = uniqueDays.size;
  const avgPerDay  = (total / 30).toFixed(1);

  const allDays = eachDayOfInterval({ start: subDays(new Date(), 29), end: new Date() });
  let best = 0, cur = 0;
  for (const d of allDays) {
    if (uniqueDays.has(format(d, 'yyyy-MM-dd'))) { cur++; best = Math.max(best, cur); }
    else cur = 0;
  }

  const bristolCounts: Record<number, number> = { 1:0,2:0,3:0,4:0,5:0,6:0,7:0 };
  recent.forEach((l) => bristolCounts[l.bristolType]++);
  const idealPct = Math.round(((bristolCounts[3] + bristolCounts[4]) / total) * 100);

  const colorCounts: Record<string, number> = {};
  recent.forEach((l) => { colorCounts[l.color] = (colorCounts[l.color] ?? 0) + 1; });

  const effortCounts = [0,0,0,0,0];
  recent.forEach((l) => effortCounts[l.effort]++);
  const avgEffort = (recent.reduce((s, l) => s + l.effort, 0) / total).toFixed(1);

  const timeSlots = [
    { label: tt(lang, 'morning'),   range: '6–12h',  count: 0 },
    { label: tt(lang, 'afternoon'), range: '12–18h', count: 0 },
    { label: tt(lang, 'evening'),   range: '18–24h', count: 0 },
    { label: tt(lang, 'night'),     range: '0–6h',   count: 0 },
  ];
  recent.forEach((l) => {
    const h = new Date(l.timestamp).getHours();
    if      (h >= 6  && h < 12) timeSlots[0].count++;
    else if (h >= 12 && h < 18) timeSlots[1].count++;
    else if (h >= 18)            timeSlots[2].count++;
    else                         timeSlots[3].count++;
  });

  const tagCounts: Record<string, number> = {};
  recent.forEach((l) => (l.tags ?? []).forEach((tag) => { tagCounts[tag] = (tagCounts[tag] ?? 0) + 1; }));
  const topTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  const symptomCounts: Record<string, number> = {};
  recent.forEach((l) => (l.symptoms ?? []).forEach((s) => { symptomCounts[s] = (symptomCounts[s] ?? 0) + 1; }));
  const topSymptoms = Object.entries(symptomCounts).sort((a, b) => b[1] - a[1]);

  const bristolAvg = recent.reduce((s, l) => s + (BRISTOL_SCORES[l.bristolType] ?? 5), 0) / total;
  const effortAvg  = recent.reduce((s, l) => s + (EFFORT_SCORES[l.effort] ?? 5), 0) / total;
  const colorAvg   = recent.reduce((s, l) => s + (COLOR_SCORES[l.color] ?? 5), 0) / total;
  const perDay2 = total / 30;
  let regScore: number;
  if      (perDay2 >= 1   && perDay2 <= 1.5) regScore = 10;
  else if (perDay2 >= 0.7 && perDay2 < 1)    regScore = 8;
  else if (perDay2 > 1.5  && perDay2 <= 2)   regScore = 8;
  else if (perDay2 >= 0.4 && perDay2 < 0.7)  regScore = 6;
  else if (perDay2 > 2    && perDay2 <= 2.5) regScore = 6;
  else if (perDay2 >= 0.2 && perDay2 < 0.4)  regScore = 4;
  else if (perDay2 > 2.5  && perDay2 <= 3)   regScore = 4;
  else regScore = 2;
  const gutScore = Math.round(Math.min(10, Math.max(1, 0.40 * bristolAvg + 0.25 * effortAvg + 0.20 * colorAvg + 0.15 * regScore)) * 10) / 10;
  const gutLabel = gutScore >= 8.5 ? tt(lang, 'excellent') : gutScore >= 7 ? tt(lang, 'good') : gutScore >= 5 ? tt(lang, 'fair') : tt(lang, 'needsWork');
  const gutColor = gutScore >= 8 ? '#5B8A60' : gutScore >= 6 ? '#B8935A' : '#C4603A';

  return {
    dateFrom, dateTo, total, activeDays, avgPerDay, streak: best, idealPct,
    bristolCounts, colorCounts, effortCounts, avgEffort,
    timeSlots, topTags, topSymptoms, gutScore, gutLabel, gutColor,
  };
}

// ─── PDF ─────────────────────────────────────────────────────────────────────

function effortLabel(effort: number, lang: Language): string {
  const labels = lang === 'es' ? EFFORT_LABELS_ES : EFFORT_LABELS;
  return labels[effort] ?? String(effort);
}

function colorLabel(color: string, lang: Language): string {
  const map: Record<string, TranslationKeys> = {
    'brown': 'brown', 'dark-brown': 'darkBrown', 'light-brown': 'lightBrown',
    'yellow': 'yellow', 'green': 'green', 'red': 'red', 'black': 'black', 'white': 'white',
  };
  return tt(lang, map[color] ?? ('brown' as TranslationKeys));
}

function tagLabel(tag: string, lang: Language): string {
  const map: Record<string, TranslationKeys> = {
    dairy: 'dairy', gluten: 'gluten', fiber: 'highFiber',
    spicy: 'spicy', caffeine: 'caffeine', 'low-water': 'lowWater',
  };
  return tt(lang, map[tag] ?? ('dairy' as TranslationKeys));
}

function symptomLabel(sym: string, lang: Language): string {
  const map: Record<string, TranslationKeys> = {
    bloating: 'bloating', gas: 'gas', cramps: 'cramps',
    nausea: 'nausea', urgency: 'urgency', incomplete: 'incomplete',
  };
  return tt(lang, map[sym] ?? ('bloating' as TranslationKeys));
}

function buildPdfHtml(logs: LogEntry[], lang: Language): string {
  const recent = getLast30Days(logs);
  const stats = computeStats(recent, lang);

  const barRow = (label: string, count: number, total: number, color: string) => {
    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
    if (count === 0) return '';
    return `
      <tr>
        <td style="width:120px;padding:4px 8px 4px 0;font-size:12px;color:#5A3E2B;">${label}</td>
        <td style="padding:4px 0;">
          <div style="background:#F0E8E0;border-radius:4px;height:14px;width:100%;overflow:hidden;">
            <div style="background:${color};height:14px;width:${pct}%;border-radius:4px;"></div>
          </div>
        </td>
        <td style="width:60px;text-align:right;padding:4px 0 4px 8px;font-size:12px;color:#5A3E2B;">${pct}% (${count})</td>
      </tr>`;
  };

  const summaryBlock = stats ? `
    <div class="section">
      <div class="section-title">${tt(lang, 'reportSummaryHeader').replace(/[─]/g, '').trim()}</div>
      <div class="stat-grid">
        <div class="stat-box">
          <div class="stat-value" style="color:${stats.gutColor}">${stats.gutScore.toFixed(1)}</div>
          <div class="stat-label">${tt(lang, 'gutScore')} · ${stats.gutLabel}</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${stats.total}</div>
          <div class="stat-label">${tt(lang, 'statTotalLogs')}</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${stats.activeDays}</div>
          <div class="stat-label">${tt(lang, 'statActiveDays')}</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${stats.avgPerDay}</div>
          <div class="stat-label">${tt(lang, 'statAvgPerDay')}</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${stats.streak}</div>
          <div class="stat-label">${tt(lang, 'statBestStreak')}</div>
        </div>
        <div class="stat-box">
          <div class="stat-value">${stats.idealPct}%</div>
          <div class="stat-label">${tt(lang, 'type')} 3–4</div>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">${tt(lang, 'bristolConsistency')}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${[1,2,3,4,5,6,7].map((type) => barRow(
          `${tt(lang, 'type')} ${type} · ${tt(lang, `b${type}desc` as TranslationKeys)}`,
          stats.bristolCounts[type], stats.total, BRISTOL_COLOR[type]
        )).join('')}
      </table>
    </div>

    <div class="section">
      <div class="section-title">${tt(lang, 'stoolColourSection')}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${Object.entries(stats.colorCounts).sort((a,b)=>b[1]-a[1]).map(([color, count]) =>
          barRow(colorLabel(color, lang), count, stats.total, COLOR_HEX[color] ?? '#C4785A')
        ).join('')}
      </table>
    </div>

    <div class="section">
      <div class="section-title">${tt(lang, 'effortLevelSection')}</div>
      <p style="font-size:12px;color:#7A5C45;margin:0 0 8px;">${tt(lang, 'reportAvgEffort', stats.avgEffort)}</p>
      <table style="width:100%;border-collapse:collapse;">
        ${stats.effortCounts.map((count, i) => barRow(
          effortLabel(i, lang), count, stats.total,
          ['#5B8A60','#8AAF6C','#B8935A','#C4603A','#9E3028'][i]
        )).join('')}
      </table>
    </div>

    <div class="section">
      <div class="section-title">${tt(lang, 'timeOfDaySection')}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${stats.timeSlots.map((s) => barRow(`${s.label} (${s.range})`, s.count, stats.total, '#C4785A')).join('')}
      </table>
    </div>

    ${stats.topTags.length > 0 ? `
    <div class="section">
      <div class="section-title">${tt(lang, 'dietaryTriggers')}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${stats.topTags.map(([tag, count]) => barRow(tagLabel(tag, lang), count, stats.total, '#B8935A')).join('')}
      </table>
    </div>` : ''}

    ${stats.topSymptoms.length > 0 ? `
    <div class="section">
      <div class="section-title">${tt(lang, 'symptomsReported')}</div>
      <table style="width:100%;border-collapse:collapse;">
        ${stats.topSymptoms.map(([sym, count]) => barRow(symptomLabel(sym, lang), count, stats.total, '#9E3028')).join('')}
      </table>
    </div>` : ''}
  ` : `<div class="section"><p style="color:#7A5C45;font-size:13px;">${tt(lang, 'noDataYet')}</p></div>`;

  const entriesRows = recent.map((log) => {
    const date = format(new Date(log.timestamp), 'MMM d, yyyy');
    const time = format(new Date(log.timestamp), 'HH:mm');
    const bristol = `${log.bristolType} · ${tt(lang, `b${log.bristolType}desc` as TranslationKeys)}`;
    const color = colorLabel(log.color, lang);
    const qty = tt(lang, log.quantity === 'small' ? 'quantitySmall' : log.quantity === 'large' ? 'quantityLarge' : 'quantityNormal');
    const effort = effortLabel(log.effort, lang);
    const tags = (log.tags ?? []).map((tag) => tagLabel(tag, lang)).join(', ');
    const syms = (log.symptoms ?? []).map((s) => symptomLabel(s, lang)).join(', ');
    const notes = log.notes ? log.notes.replace(/</g, '&lt;').replace(/>/g, '&gt;') : '';
    const bColor = BRISTOL_COLOR[log.bristolType] ?? '#C4785A';
    return `
      <tr>
        <td>${date}</td>
        <td>${time}</td>
        <td><span style="color:${bColor};font-weight:600;">${bristol}</span></td>
        <td><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${COLOR_HEX[log.color] ?? '#C4785A'};margin-right:4px;"></span>${color}</td>
        <td>${qty}</td>
        <td>${effort}</td>
        <td style="color:#7A5C45;">${tags}</td>
        <td style="color:#9E3028;">${syms}</td>
        <td style="max-width:200px;word-wrap:break-word;font-style:${notes ? 'normal' : 'italic'};color:${notes ? '#3A2A1A' : '#BBA890'};">${notes || '—'}</td>
      </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; background:#FDF7F2; color:#3A2A1A; padding:32px; }
  .header { text-align:center; margin-bottom:32px; border-bottom:2px solid #C4785A; padding-bottom:20px; }
  .header h1 { font-size:22px; font-weight:700; color:#7A4E35; letter-spacing:-0.5px; }
  .header p { font-size:13px; color:#7A5C45; margin-top:6px; }
  .section { background:#FFFFFF; border-radius:12px; padding:16px 20px; margin-bottom:16px; border:1px solid #E8D8CC; }
  .section-title { font-size:13px; font-weight:700; color:#5A3E2B; text-transform:uppercase; letter-spacing:0.8px; margin-bottom:12px; }
  .stat-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .stat-box { background:#FDF7F2; border-radius:8px; padding:12px; text-align:center; border:1px solid #E8D8CC; }
  .stat-value { font-size:22px; font-weight:700; color:#7A4E35; }
  .stat-label { font-size:11px; color:#7A5C45; margin-top:4px; }
  .entries-table { width:100%; border-collapse:collapse; font-size:11px; }
  .entries-table th { background:#7A4E35; color:#FDF7F2; padding:8px 6px; text-align:left; font-weight:600; font-size:10px; text-transform:uppercase; letter-spacing:0.5px; }
  .entries-table td { padding:7px 6px; border-bottom:1px solid #F0E8E0; vertical-align:top; }
  .entries-table tr:nth-child(even) td { background:#FDF7F2; }
  .footer { text-align:center; font-size:11px; color:#BBA890; margin-top:24px; padding-top:16px; border-top:1px solid #E8D8CC; }
</style>
</head>
<body>
  <div class="header">
    <h1>${tt(lang, 'reportHeader')}</h1>
    <p>${tt(lang, 'reportPeriod', format(subDays(new Date(), 29), 'MMM d, yyyy'), format(new Date(), 'MMM d, yyyy'))}</p>
  </div>

  ${summaryBlock}

  <div class="section" style="margin-top:24px;">
    <div class="section-title">${tt(lang, 'exportDetailHeader').replace(/[─]/g, '').trim()}</div>
    ${recent.length === 0
      ? `<p style="color:#7A5C45;font-size:13px;">${tt(lang, 'noDataYet')}</p>`
      : `<table class="entries-table">
          <thead>
            <tr>
              <th>${tt(lang, 'exportColDate')}</th>
              <th>${tt(lang, 'exportColTime')}</th>
              <th>${tt(lang, 'exportColBristol')}</th>
              <th>${tt(lang, 'exportColColor')}</th>
              <th>${tt(lang, 'exportColQty')}</th>
              <th>${tt(lang, 'exportColEffort')}</th>
              <th>${tt(lang, 'exportColTags')}</th>
              <th>${tt(lang, 'exportColSymptoms')}</th>
              <th>${tt(lang, 'exportColNotes')}</th>
            </tr>
          </thead>
          <tbody>${entriesRows}</tbody>
        </table>`
    }
  </div>

  <div class="footer">${tt(lang, 'reportFooter')}</div>
</body>
</html>`;
}

export async function exportAsPdf(logs: LogEntry[], lang: Language): Promise<void> {
  const html = buildPdfHtml(logs, lang);
  const { uri } = await Print.printToFileAsync({ html, base64: false });
  const fileName = `poopit-report-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  const dest = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.moveAsync({ from: uri, to: dest });
  await Sharing.shareAsync(dest, { mimeType: 'application/pdf', dialogTitle: fileName });
}

// ─── CSV ─────────────────────────────────────────────────────────────────────

function escapeCsv(val: string): string {
  if (val.includes(',') || val.includes('"') || val.includes('\n')) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export async function exportAsCsv(logs: LogEntry[], lang: Language): Promise<void> {
  const recent = getLast30Days(logs);

  const headers = [
    tt(lang, 'exportColDate'),
    tt(lang, 'exportColTime'),
    tt(lang, 'exportColBristol'),
    tt(lang, 'exportColColor'),
    tt(lang, 'exportColQty'),
    tt(lang, 'exportColEffort'),
    tt(lang, 'exportColTags'),
    tt(lang, 'exportColSymptoms'),
    tt(lang, 'exportColNotes'),
  ];

  const rows = recent.map((log) => [
    format(new Date(log.timestamp), 'yyyy-MM-dd'),
    format(new Date(log.timestamp), 'HH:mm'),
    String(log.bristolType),
    log.color,
    log.quantity,
    String(log.effort),
    (log.tags ?? []).join('; '),
    (log.symptoms ?? []).join('; '),
    log.notes ?? '',
  ].map(escapeCsv).join(','));

  const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const fileName = `poopit-report-${format(new Date(), 'yyyy-MM-dd')}.csv`;
  const dest = `${FileSystem.cacheDirectory}${fileName}`;
  await FileSystem.writeAsStringAsync(dest, csv, { encoding: FileSystem.EncodingType.UTF8 });
  await Sharing.shareAsync(dest, { mimeType: 'text/csv', dialogTitle: fileName });
}
