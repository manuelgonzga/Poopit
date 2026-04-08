import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Dimensions,
  ScrollView,
  Image,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  interpolate,
  interpolateColor,
  FadeIn,
  useAnimatedScrollHandler,
  Extrapolation,
  SharedValue,
} from 'react-native-reanimated';

const AnimatedScrollView = Animated.createAnimatedComponent(ScrollView);
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronDown, Check } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { useI18n } from '@/hooks/useI18n';
import { useLanguageStore, LANGUAGE_META, Language } from '@/store/languageStore';

const { width: W, height: H } = Dimensions.get('window');

const ACCENT_COLORS = ['#2A1309', '#5C3A28', '#D87A9A', '#3D6B42', '#C49A2E'];
const ACCENT_INPUT = ACCENT_COLORS.map((_, i) => i * W);

// ─── Illustrations ────────────────────────────────────────────────────────────

function IllustrationLog() {
  return (
    <Image
      source={require('@/assets/tutorial/bristol.jpeg')}
      style={{ width: '100%', height: '100%', borderRadius: 16 }}
      resizeMode="cover"
    />
  );
}

function IllustrationAnalysis() {
  return (
    <Image
      source={require('@/assets/tutorial/circle.jpeg')}
      style={{ width: '100%', height: '100%', borderRadius: 16 }}
      resizeMode="cover"
    />
  );
}

function IllustrationWellness() {
  return (
    <Image
      source={require('@/assets/tutorial/stats.jpeg')}
      style={{ width: '100%', height: '100%', borderRadius: 16 }}
      resizeMode="cover"
    />
  );
}

function IllustrationAI() {
  return (
    <Image
      source={require('@/assets/tutorial/ai.jpeg')}
      style={{ width: '100%', height: '100%', borderRadius: 16 }}
      resizeMode="cover"
    />
  );
}

function IllustrationWelcome() {
  return (
    <Image
      source={{ uri: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=1200&auto=format&fit=crop' }}
      style={{ width: '100%', height: '100%', borderRadius: 27 }}
      resizeMode="cover"
    />
  );
}

// ─── Slide data ───────────────────────────────────────────────────────────────

const SLIDES = [
  {
    key: 'welcome',
    titleKey: 'onbWelcomeTitle' as const,
    bodyKey: 'onbWelcomeBody' as const,
    Illustration: IllustrationWelcome,
    accent: '#2A1309',
  },
  {
    key: 'log',
    titleKey: 'onbLogTitle' as const,
    bodyKey: 'onbLogBody' as const,
    Illustration: IllustrationLog,
    accent: '#5C3A28',
  },
  {
    key: 'analysis',
    titleKey: 'onbAnalysisTitle' as const,
    bodyKey: 'onbAnalysisBody' as const,
    Illustration: IllustrationAnalysis,
    accent: '#D87A9A', // Rosita
  },
  {
    key: 'wellness',
    titleKey: 'onbWellnessTitle' as const,
    bodyKey: 'onbWellnessBody' as const,
    Illustration: IllustrationWellness,
    accent: '#3D6B42', // Verde
  },
  {
    key: 'ai',
    titleKey: 'onbAiTitle' as const,
    bodyKey: 'onbAiBody' as const,
    Illustration: IllustrationAI,
    accent: '#C49A2E',
  },
];

// ─── Component ────────────────────────────────────────────────────────────────

interface Props {
  visible: boolean;
  onDone: () => void;
}

export default function Onboarding({ visible, onDone }: Props) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const scrollX = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => { scrollX.value = e.contentOffset.x; },
  });

  const [showLanguage, setShowLanguage] = useState(false);
  const language = useLanguageStore((s) => s.language);
  const setLanguage = useLanguageStore((s) => s.setLanguage);

  const isLast = page === SLIDES.length - 1;

  const goNext = () => {
    if (isLast) {
      onDone();
      return;
    }
    const next = page + 1;
    scrollRef.current?.scrollTo({ x: next * W, animated: true });
    setPage(next);
  };

  const goTo = (i: number) => {
    scrollRef.current?.scrollTo({ x: i * W, animated: true });
    setPage(i);
  };

  return (
    <Modal visible={visible} animationType="fade" statusBarTranslucent>
      <Animated.View entering={FadeIn.duration(400)} style={[styles.root, { backgroundColor: Colors.background }]}>

        {/* Slides */}
        <AnimatedScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / W))}
          onScroll={scrollHandler}
          scrollEventThrottle={16}
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
        >
          {SLIDES.map((s, i) => (
            <View key={s.key} style={[styles.slide, { width: W }]}>
              {/* Illustration area — untouched */}
              <View style={[styles.illustrationWrap, { backgroundColor: s.accent + '0A', borderColor: s.accent + '18' }]}>
                <s.Illustration />
              </View>

              {/* Text with fade+slide animation */}
              <SlideText
                index={i}
                scrollX={scrollX}
                accent={s.accent}
                title={t(s.titleKey)}
                body={t(s.bodyKey)}
                total={SLIDES.length}
                langPicker={i === 0 ? (
                  <TouchableOpacity
                    style={styles.langPickerBtn}
                    onPress={() => setShowLanguage(true)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.langPickerText}>{LANGUAGE_META[language].native}</Text>
                    <ChevronDown size={14} color={Colors.textSecondary} />
                  </TouchableOpacity>
                ) : null}
              />
            </View>
          ))}
        </AnimatedScrollView>

        {/* Bottom controls */}
        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 32) }]}>
          {/* Dots */}
          <View style={styles.dots}>
            {SLIDES.map((_, i) => (
              <AnimatedDot key={i} index={i} scrollX={scrollX} onPress={() => goTo(i)} />
            ))}
          </View>

          {/* CTA button */}
          <AnimatedCTAButton scrollX={scrollX} onPress={goNext} label={isLast ? t('onbGetStarted') : t('onbNext')} />
        </View>

        {/* Skip */}
        {!isLast && (
          <TouchableOpacity
            style={[styles.skip, { top: Math.max(insets.top + 16, 40) }]}
            onPress={onDone}
            activeOpacity={0.6}
          >
            <Text style={styles.skipText}>{t('onbSkip')}</Text>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* Language Selector Modal */}
      <Modal visible={showLanguage} transparent animationType="fade" onRequestClose={() => setShowLanguage(false)}>
        <TouchableOpacity style={styles.langBackdrop} activeOpacity={1} onPress={() => setShowLanguage(false)}>
          <View style={[styles.langSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.langHandle} />
            <Text style={styles.langSheetTitle}>{t('selectLanguage')}</Text>
            <ScrollView bounces={false} style={{ maxHeight: H * 0.5 }}>
              {(Object.keys(LANGUAGE_META) as Language[]).map((lang) => {
                const meta = LANGUAGE_META[lang];
                const isSelected = language === lang;
                return (
                  <TouchableOpacity
                    key={lang}
                    style={[styles.langRow, isSelected && styles.langRowSelected]}
                    onPress={() => { setLanguage(lang); setShowLanguage(false); }}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.langRowText, isSelected && { color: Colors.primary }]}>
                      {meta.native}
                    </Text>
                    {isSelected && <Check size={18} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </Modal>
  );
}

// ─── SlideText ────────────────────────────────────────────────────────────────

function SlideText({ index, scrollX, accent, title, body, total, langPicker }: {
  index: number;
  scrollX: SharedValue<number>;
  accent: string;
  title: string;
  body: string;
  total: number;
  langPicker: React.ReactNode;
}) {
  const animStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollX.value,
      [(index - 0.45) * W, index * W, (index + 0.45) * W],
      [0, 1, 0],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollX.value,
      [(index - 0.45) * W, index * W, (index + 0.45) * W],
      [16, 0, 16],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <Animated.View style={[styles.textWrap, animStyle]}>
      <View style={[styles.badge, { backgroundColor: accent + '12' }]}>
        <Text style={[styles.badgeText, { color: accent }]}>{index + 1} / {total}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {langPicker}
    </Animated.View>
  );
}

// ─── AnimatedDot ──────────────────────────────────────────────────────────────

function AnimatedDot({ index, scrollX, onPress }: {
  index: number;
  scrollX: SharedValue<number>;
  onPress: () => void;
}) {
  const animStyle = useAnimatedStyle(() => {
    const width = interpolate(
      scrollX.value,
      [(index - 1) * W, index * W, (index + 1) * W],
      [6, 20, 6],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      scrollX.value,
      [(index - 1) * W, index * W, (index + 1) * W],
      [0.35, 1, 0.35],
      Extrapolation.CLAMP,
    );
    const backgroundColor = interpolateColor(scrollX.value, ACCENT_INPUT, ACCENT_COLORS);
    return { width, opacity, backgroundColor };
  });

  return (
    <TouchableOpacity onPress={onPress} hitSlop={8} activeOpacity={0.7}>
      <Animated.View style={[styles.dot, animStyle]} />
    </TouchableOpacity>
  );
}

// ─── AnimatedCTAButton ────────────────────────────────────────────────────────

function AnimatedCTAButton({ scrollX, onPress, label }: {
  scrollX: SharedValue<number>;
  onPress: () => void;
  label: string;
}) {
  const animStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(scrollX.value, ACCENT_INPUT, ACCENT_COLORS);
    return { backgroundColor };
  });

  return (
    <Animated.View style={[styles.btn, animStyle]}>
      <TouchableOpacity style={styles.btnInner} onPress={onPress} activeOpacity={0.85}>
        <Text style={styles.btnText}>{label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  skip: {
    position: 'absolute',
    top: 40, // Ensure a static fallback if insets.top is 0
    right: 24,
    zIndex: 9999,
    elevation: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#00000030', // A bit darker to be visible
  },
  skipText: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: '5%',
    paddingHorizontal: 0,
    gap: 32,
  },
  illustrationWrap: {
    width: W,
    height: W * 0.85,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  textWrap: {
    width: '100%',
    paddingHorizontal: 32,
    gap: 12,
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.8,
    lineHeight: 32,
  },
  body: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 300,
  },
  bottom: {
    paddingHorizontal: 32,
    paddingTop: 12,
    gap: 20,
    alignItems: 'center',
  },
  dots: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.borderDot,
  },
  btn: {
    width: '100%',
    borderRadius: 50,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
  },
  btnInner: {
    width: '100%',
    paddingVertical: 17,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  langPickerBtn: {
    position: 'absolute',
    bottom: -45,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.borderLight + '50',
  },
  langPickerText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: 0.1,
  },
  langBackdrop: {
    flex: 1,
    backgroundColor: '#00000055',
    justifyContent: 'flex-end',
  },
  langSheet: {
    backgroundColor: Colors.background,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  langHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: 20,
  },
  langSheetTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 16,
    letterSpacing: -0.5,
  },
  langRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: Colors.borderLight,
  },
  langRowSelected: {
    borderColor: Colors.primary + '50',
  },
  langRowText: {
    fontSize: 16,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
});
