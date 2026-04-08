import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  Pressable,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  FadeIn,
  FadeInDown,
} from 'react-native-reanimated';
import { X, Check, StickyNote, TriangleAlert, Calendar, Clock, ChevronUp, ChevronDown } from 'lucide-react-native';
import { format, addDays, subDays } from 'date-fns';
import { BristolType, StoolColor, StoolQuantity } from '@/types';
import { useLogsStore } from '@/store/logsStore';
import { Colors } from '@/constants/colors';
import { showInterstitialAd } from '@/utils/interstitialAd';
import { useI18n } from '@/hooks/useI18n';
import { usePurchasesStore } from '@/store/purchasesStore';
import BristolSelector from '@/components/log/BristolSelector';
import ColorPicker from '@/components/log/ColorPicker';
import EffortSelector from '@/components/log/EffortSelector';
import QuantitySelector from '@/components/log/QuantitySelector';
import QuickTags from '@/components/log/QuickTags';
import SymptomsSelector from '@/components/log/SymptomsSelector';

export default function LogScreen() {
  const insets = useSafeAreaInsets();
  const { t, formatDate } = useI18n();
  const addLog = useLogsStore((s) => s.addLog);
  const isPremium = usePurchasesStore((s) => s.isPremium);

  const getAlarmingAlert = (
    bristol: BristolType,
    color: StoolColor,
    effort: number | null,
  ): { title: string; body: string; color: string } | null => {
    if (color === 'white') return { title: t('whiteStoolTitle'), body: t('whiteStoolBody'), color: '#9E8E7A' };
    if (color === 'black') return { title: t('blackStoolTitle'), body: t('blackStoolBody'), color: '#3A3A3A' };
    if (color === 'red') return { title: t('redStoolTitle'), body: t('redStoolBody'), color: '#C45A5A' };
    if (bristol === 7) return { title: t('type7Title'), body: t('type7Body'), color: '#B8935A' };
    if (effort === 4) return { title: t('painfulTitle'), body: t('painfulBody'), color: '#C4603A' };
    return null;
  };

  const [bristolType, setBristolType] = useState<BristolType | null>(null);
  const [color, setColor] = useState<StoolColor | null>(null);
  const [quantity, setQuantity] = useState<StoolQuantity | null>(null);
  const [effort, setEffort] = useState<number | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [notes, setNotes] = useState('');
  const [logDate, setLogDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [warning, setWarning] = useState<{ title: string; body: string; color: string } | null>(null);
  const [showGutUpsell, setShowGutUpsell] = useState(false);
  const logs = useLogsStore((s) => s.logs);

  const canSave = bristolType !== null && color !== null && quantity !== null && effort !== null;

  const saveScale = useSharedValue(1);
  const saveAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: saveScale.value }],
  }));

  const handleToggleTag = (id: string) => {
    setTags((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleSave = async () => {
    if (!canSave) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      Alert.alert(t('missingFields'), t('missingFieldsBody'), [{ text: t('gotIt') }]);
      return;
    }

    setSaving(true);
    saveScale.value = withSpring(0.94, { damping: 12 }, () => {
      saveScale.value = withSpring(1, { damping: 12 });
    });

    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

    await addLog({
      bristolType: bristolType!,
      color: color!,
      quantity: quantity!,
      effort: effort ?? 0,
      tags: tags.length > 0 ? tags : undefined,
      symptoms: symptoms.length > 0 ? symptoms : undefined,
      notes: notes.trim() || undefined,
    }, logDate.getTime());

    if (!isPremium) await showInterstitialAd();

    const alert = getAlarmingAlert(bristolType!, color!, effort);
    if (alert) {
      setWarning(alert);
    } else {
      // Show gut upsell every 5th log for non-premium users
      const newCount = logs.length + 1;
      if (!isPremium && newCount % 5 === 0) {
        setShowGutUpsell(true);
      } else {
        router.back();
      }
    }
  };

  const handleClose = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.back();
  };

  const timeStr = formatDate(logDate, 'EEE, h:mm a');

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Drag handle */}
      <View style={styles.handle} />

      {/* Header */}
      <Animated.View entering={FadeIn.duration(300)} style={styles.header}>
        <TouchableOpacity onPress={handleClose} style={styles.closeBtn} hitSlop={12}>
          <X size={20} color={Colors.textSecondary} strokeWidth={1.8} />
        </TouchableOpacity>
        <View style={styles.headerTitle}>
          <Text style={styles.title}>{t('newEntry')}</Text>
          <Text style={styles.subtitle}>{timeStr}</Text>
        </View>
        <Animated.View style={saveAnimStyle}>
          <TouchableOpacity
            onPress={handleSave}
            style={[styles.saveBtn, canSave && styles.saveBtnActive]}
            disabled={saving}
          >
            <Check
              size={18}
              color={canSave ? Colors.surfaceElevated : Colors.textTertiary}
              strokeWidth={2.5}
            />
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      {/* Progress indicators */}
      <View style={styles.progressRow}>
        <View style={[styles.progressDot, bristolType !== null && styles.progressDotActive]} />
        <View style={[styles.progressLine, bristolType !== null && styles.progressLineActive]} />
        <View style={[styles.progressDot, color !== null && styles.progressDotActive]} />
        <View style={[styles.progressLine, color !== null && styles.progressLineActive]} />
        <View style={[styles.progressDot, quantity !== null && styles.progressDotActive]} />
        <View style={[styles.progressLine, quantity !== null && styles.progressLineActive]} />
        <View style={[styles.progressDot, effort !== null && styles.progressDotActive]} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
      >
        {/* Bristol type */}
        <Animated.View entering={FadeInDown.delay(80).duration(400)} style={styles.section}>
          <BristolSelector selected={bristolType} onSelect={setBristolType} />
        </Animated.View>

        {/* Color — single row */}
        <Animated.View entering={FadeInDown.delay(140).duration(400)} style={styles.section}>
          <ColorPicker selected={color} onSelect={setColor} />
        </Animated.View>

        {/* Amount — segmented */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.section}>
          <QuantitySelector selected={quantity} onSelect={setQuantity} />
        </Animated.View>

        {/* Effort / Discomfort */}
        <Animated.View entering={FadeInDown.delay(260).duration(400)} style={styles.section}>
          <EffortSelector value={effort} onChange={setEffort} />
        </Animated.View>

        {/* Quick tags */}
        <Animated.View entering={FadeInDown.delay(320).duration(400)} style={styles.section}>
          <QuickTags selected={tags} onToggle={handleToggleTag} />
        </Animated.View>

        {/* Symptoms */}
        <Animated.View entering={FadeInDown.delay(360).duration(400)} style={styles.section}>
          <SymptomsSelector selected={symptoms} onToggle={(id) =>
            setSymptoms((prev) => prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id])
          } />
        </Animated.View>

        {/* Notes */}
        <Animated.View
          entering={FadeInDown.delay(380).duration(400)}
          style={[styles.section, { paddingHorizontal: 24 }]}
        >
          <View style={styles.notesHeader}>
            <StickyNote size={15} color={Colors.textTertiary} strokeWidth={1.8} />
            <Text style={styles.sectionTitle}>{t('notes')}</Text>
          </View>
          <TextInput
            style={styles.notesInput}
            placeholder={t('notesPlaceholder')}
            placeholderTextColor={Colors.textTertiary}
            multiline
            maxLength={240}
            value={notes}
            onChangeText={setNotes}
            textAlignVertical="top"
          />
        </Animated.View>

        {/* Date & Time */}
        <Animated.View
          entering={FadeInDown.delay(440).duration(400)}
          style={[styles.section, { paddingHorizontal: 24 }]}
        >
          <View style={styles.notesHeader}>
            <Calendar size={15} color={Colors.textTertiary} strokeWidth={1.8} />
            <Text style={styles.sectionTitle}>{t('dateTime')}</Text>
          </View>
          <View style={styles.dateTimeRow}>
            <TouchableOpacity style={styles.dateTimeBtn} onPress={() => setShowDatePicker(true)} activeOpacity={0.7}>
              <Calendar size={13} color={Colors.primary} strokeWidth={1.8} />
              <Text style={styles.dateTimeBtnText}>{formatDate(logDate, 'MMM d, yyyy')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dateTimeBtn} onPress={() => setShowTimePicker(true)} activeOpacity={0.7}>
              <Clock size={13} color={Colors.primary} strokeWidth={1.8} />
              <Text style={styles.dateTimeBtnText}>{formatDate(logDate, 'HH:mm')}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* Save CTA */}
        <Animated.View
          entering={FadeInDown.delay(500).duration(400)}
          style={{ paddingHorizontal: 24 }}
        >
          <TouchableOpacity
            onPress={handleSave}
            style={[styles.saveFullBtn, !canSave && styles.saveFullBtnDisabled]}
            activeOpacity={0.85}
          >
            <Text style={[styles.saveFullBtnText, !canSave && { opacity: 0.4 }]}>
              {t('saveEntry')}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
      {/* Date picker modal */}
      <Modal visible={showDatePicker} transparent animationType="fade" onRequestClose={() => setShowDatePicker(false)}>
        <Pressable style={warnStyles.backdrop} onPress={() => setShowDatePicker(false)}>
          <Pressable style={warnStyles.sheet} onPress={() => {}}>
            <View style={warnStyles.handle} />
            <Text style={pickerStyles.pickerTitle}>{t('selectDate')}</Text>
            <View style={pickerStyles.spinnerRow}>
              <View style={pickerStyles.spinnerCol}>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = subDays(d, 1); return n > new Date() ? d : n.getTime() > Date.now() ? d : n; })} hitSlop={10}>
                  <ChevronUp size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerValue}>{format(logDate, 'dd')}</Text>
                <TouchableOpacity onPress={() => setLogDate(d => addDays(d, 1) > new Date() ? d : addDays(d, 1))} hitSlop={10}>
                  <ChevronDown size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerLabel}>{t('day')}</Text>
              </View>
              <Text style={pickerStyles.spinnerSep}>/</Text>
              <View style={pickerStyles.spinnerCol}>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setMonth(n.getMonth() - 1); return n > new Date() ? d : n; })} hitSlop={10}>
                  <ChevronUp size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerValue}>{format(logDate, 'MM')}</Text>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setMonth(n.getMonth() + 1); return n > new Date() ? d : n; })} hitSlop={10}>
                  <ChevronDown size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerLabel}>{t('month')}</Text>
              </View>
              <Text style={pickerStyles.spinnerSep}>/</Text>
              <View style={pickerStyles.spinnerCol}>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setFullYear(n.getFullYear() - 1); return n; })} hitSlop={10}>
                  <ChevronUp size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerValue}>{format(logDate, 'yyyy')}</Text>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setFullYear(n.getFullYear() + 1); return n > new Date() ? d : n; })} hitSlop={10}>
                  <ChevronDown size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerLabel}>{t('year')}</Text>
              </View>
            </View>
            <TouchableOpacity style={warnStyles.btn} onPress={() => setShowDatePicker(false)} activeOpacity={0.8}>
              <Text style={[warnStyles.btnText, { color: Colors.primary }]}>{t('done')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Time picker modal */}
      <Modal visible={showTimePicker} transparent animationType="fade" onRequestClose={() => setShowTimePicker(false)}>
        <Pressable style={warnStyles.backdrop} onPress={() => setShowTimePicker(false)}>
          <Pressable style={warnStyles.sheet} onPress={() => {}}>
            <View style={warnStyles.handle} />
            <Text style={pickerStyles.pickerTitle}>{t('selectTime')}</Text>
            <View style={pickerStyles.spinnerRow}>
              <View style={pickerStyles.spinnerCol}>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setHours((n.getHours() + 1) % 24); return n; })} hitSlop={10}>
                  <ChevronUp size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerValue}>{format(logDate, 'HH')}</Text>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setHours((n.getHours() - 1 + 24) % 24); return n; })} hitSlop={10}>
                  <ChevronDown size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerLabel}>{t('hour')}</Text>
              </View>
              <Text style={pickerStyles.spinnerSep}>:</Text>
              <View style={pickerStyles.spinnerCol}>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setMinutes((n.getMinutes() + 5) % 60); return n; })} hitSlop={10}>
                  <ChevronUp size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerValue}>{format(logDate, 'mm')}</Text>
                <TouchableOpacity onPress={() => setLogDate(d => { const n = new Date(d); n.setMinutes((n.getMinutes() - 5 + 60) % 60); return n; })} hitSlop={10}>
                  <ChevronDown size={20} color={Colors.textSecondary} strokeWidth={1.8} />
                </TouchableOpacity>
                <Text style={pickerStyles.spinnerLabel}>{t('min')}</Text>
              </View>
            </View>
            <TouchableOpacity style={warnStyles.btn} onPress={() => setShowTimePicker(false)} activeOpacity={0.8}>
              <Text style={[warnStyles.btnText, { color: Colors.primary }]}>{t('done')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Warning modal */}
      <Modal visible={!!warning} transparent animationType="fade" onRequestClose={() => { setWarning(null); router.back(); }}>
        <Pressable style={warnStyles.backdrop} onPress={() => { setWarning(null); router.back(); }}>
          <Pressable style={warnStyles.sheet} onPress={() => {}}>
            <View style={warnStyles.handle} />
            <View style={warnStyles.iconRow}>
              <View style={[warnStyles.iconCircle, { backgroundColor: (warning?.color ?? '#B8935A') + '20', borderColor: (warning?.color ?? '#B8935A') + '50' }]}>
                <TriangleAlert size={22} color={warning?.color ?? '#B8935A'} strokeWidth={1.8} />
              </View>
            </View>
            <Text style={warnStyles.title}>{warning?.title}</Text>
            <Text style={warnStyles.body}>{warning?.body}</Text>
            <TouchableOpacity
              style={[warnStyles.btn, { borderColor: warning?.color ?? Colors.primary }]}
              onPress={() => { setWarning(null); router.back(); }}
              activeOpacity={0.8}
            >
              <Text style={[warnStyles.btnText, { color: warning?.color ?? Colors.primary }]}>{t('understood')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* 💩 Gut Upsell Modal — every 5th log */}
      <Modal visible={showGutUpsell} transparent animationType="fade" onRequestClose={() => { setShowGutUpsell(false); router.back(); }}>
        <Pressable style={warnStyles.backdrop} onPress={() => { setShowGutUpsell(false); router.back(); }}>
          <Pressable style={[warnStyles.sheet, { paddingBottom: 48 }]} onPress={() => {}}>
            <View style={warnStyles.handle} />
            <View style={[warnStyles.iconRow, { marginBottom: 10 }]}>
              <Image
                source={require('../assets/icons_finales/appstore.png')}
                style={{ width: 96, height: 96, borderRadius: 22 }}
              />
            </View>
            <Text style={[warnStyles.title, { fontSize: 20 }]}>{t('gutUpsellTitle')}</Text>
            <Text style={[warnStyles.body, { marginBottom: 20 }]}>{t('gutUpsellBody', logs.length)}</Text>
            <TouchableOpacity
              style={[warnStyles.btn, { backgroundColor: '#C49A2E', borderColor: '#C49A2E', marginBottom: 12 }]}
              onPress={() => { setShowGutUpsell(false); router.back(); setTimeout(() => router.push('/paywall'), 300); }}
              activeOpacity={0.85}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Image source={require('@/assets/icons_finales/icon_premium.png')} style={{ width: 30, height: 30 }} />
                <Text style={[warnStyles.btnText, { color: '#FDF7F2' }]}>{t('premiumUpgrade')}</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => { setShowGutUpsell(false); router.back(); }}
              activeOpacity={0.7}
            >
              <Text style={{ textAlign: 'center', fontSize: 13, color: Colors.textTertiary, paddingVertical: 8 }}>{t('cancel')}</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerTitle: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 1,
    fontWeight: '400',
  },
  saveBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnActive: {
    backgroundColor: Colors.primary,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    marginBottom: 8,
  },
  progressDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.border,
  },
  progressDotActive: {
    backgroundColor: Colors.primary,
  },
  progressLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: Colors.border,
    borderRadius: 1,
  },
  progressLineActive: {
    backgroundColor: Colors.primaryLight,
  },
  scroll: {
    gap: 0,
    paddingTop: 8,
  },
  section: {
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    letterSpacing: -0.2,
  },
  notesInput: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: Colors.textPrimary,
    minHeight: 80,
    borderWidth: 1,
    borderColor: Colors.border,
    lineHeight: 20,
  },
  saveFullBtn: {
    backgroundColor: 'transparent',
    borderRadius: 50,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateTimeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateTimeBtnText: {
    fontSize: 13,
    fontWeight: '500',
    color: Colors.textPrimary,
    letterSpacing: -0.1,
  },
  saveFullBtnDisabled: {
    borderColor: Colors.border,
    opacity: 0.5,
  },
  saveFullBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.primary,
    letterSpacing: -0.1,
  },
});

const pickerStyles = StyleSheet.create({
  pickerTitle: { fontSize: 17, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.3, marginBottom: 28, textAlign: 'center' },
  spinnerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 32 },
  spinnerCol: { alignItems: 'center', gap: 10, minWidth: 64 },
  spinnerValue: { fontSize: 32, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  spinnerLabel: { fontSize: 10, color: Colors.textTertiary, fontWeight: '400', letterSpacing: 0.3 },
  spinnerSep: { fontSize: 28, fontWeight: '300', color: Colors.textTertiary, marginBottom: 14 },
});

const warnStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: Colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 24, paddingBottom: 40, paddingTop: 12 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: Colors.border, alignSelf: 'center', marginBottom: 24 },
  iconRow: { alignItems: 'center', marginBottom: 16 },
  iconCircle: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: Colors.textPrimary, letterSpacing: -0.4, marginBottom: 10, textAlign: 'center' },
  body: { fontSize: 14, color: Colors.textSecondary, lineHeight: 22, marginBottom: 28, textAlign: 'center' },
  btn: { backgroundColor: 'transparent', borderRadius: 50, borderWidth: 1.5, paddingVertical: 15, alignItems: 'center' },
  btnText: { fontSize: 15, fontWeight: '600', letterSpacing: -0.1 },
});
