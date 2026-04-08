import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Animated as RNAnimated, StyleSheet, Pressable } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useLogsStore } from '@/store/logsStore';
import { usePipStore } from '@/store/pipStore';
import { useLanguageStore } from '@/store/languageStore';
import { CONVERSATIONS, SLEEP_CONVERSATIONS, POST_LOG_PHRASES } from '@/constants/catConversations';

const FRAME_SIZE = 32;
const SCALE = 1.6;
const DISPLAY = FRAME_SIZE * SCALE;
const FPS = 6;

const PIP_INTRO = [
  "Meoww! Soy Pip... ¿cómo estás?",
  "¿Que por qué hay un gato aquí?",
  "¿No sabes que a las mascotas nos gusta acompañar a nuestro dueño en sus momentos de... ya sabes?",
  "Estoy aquí para ayudarte y controlar los registros contigo.",
  "¿Estás preparado para tu primer log? *purr*",
  "¡Pulsa en el botón + para registrar!"
];

const CAT_ANIMATIONS = [
  { source: require('@/assets/cat/Idle.png'), frames: 10 },
  { source: require('@/assets/cat/Idle2.png'), frames: 10 },
  { source: require('@/assets/cat/Excited.png'), frames: 12 },
  { source: require('@/assets/cat/Waiting.png'), frames: 6 }
];

const ANIM_EXCITED = { source: require('@/assets/cat/Excited.png'), frames: 12 };

export default function CatSprite() {
  const offsetX = useRef(new RNAnimated.Value(0)).current;
  const lang = useLanguageStore((s) => s.language);
  const isSleepHour = new Date().getHours() < 6;
  const convMap = isSleepHour ? SLEEP_CONVERSATIONS : CONVERSATIONS;
  const convList = convMap[lang] ?? convMap['en'];
  const [convIndex] = useState(() => Math.floor(Math.random() * convList.length));
  const [convStep, setConvStep] = useState(0);
  const [reactConv, setReactConv] = useState<string[] | null>(null);
  const [reactStep, setReactStep] = useState(0);

  const introStatus = usePipStore((s) => s.introStatus);
  const finishIntro = usePipStore((s) => s.finishIntro);
  const introStep = usePipStore((s) => s.introStep);
  const setIntroStep = usePipStore((s) => s.setIntroStep);
  const inIntro = introStatus === 'pending';

  const latestLog = useLogsStore((s) => s.logs[0]);

  const [currentAnimation, setCurrentAnimation] = useState(() => {
    const hour = new Date().getHours();
    if (hour >= 0 && hour < 6) {
      return { source: require('@/assets/cat/Sleep.png'), frames: 4 };
    } else if (hour >= 18 && hour < 24) {
      const evening = [
        { source: require('@/assets/cat/LayDown.png'), frames: 12 },
        { source: require('@/assets/cat/Sleepy.png'), frames: 8 }
      ];
      return evening[Math.floor(Math.random() * evening.length)];
    }
    return CAT_ANIMATIONS[Math.floor(Math.random() * CAT_ANIMATIONS.length)];
  });

  const prevLogId = useRef<string | undefined>(undefined);
  const mountTime = useRef(Date.now());

  // Intro animation sequence
  useEffect(() => {
    if (inIntro) {
      if (introStep >= 4) {
        setCurrentAnimation(ANIM_EXCITED);
      } else {
        setCurrentAnimation(CAT_ANIMATIONS[0]);
      }
    }
  }, [inIntro, introStep]);

  useEffect(() => {
    if (inIntro) {
      setIntroStep(0);
    }
  }, [inIntro]);

  // React to new logs (only outside intro)
  useEffect(() => {
    if (inIntro) return;
    const isRecent = latestLog && Date.now() - latestLog.timestamp < 2 * 60 * 1000;
    if (isRecent && latestLog.id !== prevLogId.current && latestLog.timestamp > mountTime.current) {
      const hasSickSymptom =
        latestLog.effort >= 3 ||
        latestLog.symptoms?.includes('cramps') ||
        latestLog.symptoms?.includes('nausea');

      const phrases = POST_LOG_PHRASES[lang] ?? POST_LOG_PHRASES['en'];
      const pick = (key: string) => {
        const set = phrases[key];
        setReactConv(set[Math.floor(Math.random() * set.length)]);
        setReactStep(0);
      };

      if (hasSickSymptom) {
        const sickAnims = [
          { source: require('@/assets/cat/catsick1.png'), frames: 5 },
          { source: require('@/assets/cat/catsick2.png'), frames: 4 },
        ];
        setCurrentAnimation(sickAnims[Math.floor(Math.random() * sickAnims.length)]);
        pick('sick');
      } else if (latestLog.bristolType === 1 || latestLog.bristolType === 7) {
        setCurrentAnimation({ source: require('@/assets/cat/Cry.png'), frames: 4 });
        pick('cry');
      } else if (latestLog.bristolType === 2 || latestLog.bristolType === 6) {
        setCurrentAnimation({ source: require('@/assets/cat/Sad.png'), frames: 9 });
        pick('sad');
      } else if (
        [3, 4, 5].includes(latestLog.bristolType) &&
        [0, 1].includes(latestLog.effort) &&
        ['brown', 'dark-brown', 'light-brown'].includes(latestLog.color)
      ) {
        setCurrentAnimation({ source: require('@/assets/cat/Dance.png'), frames: 4 });
        pick('dance');
      } else {
        setCurrentAnimation(CAT_ANIMATIONS[Math.floor(Math.random() * CAT_ANIMATIONS.length)]);
        pick('neutral');
      }
      prevLogId.current = latestLog.id;
    }
  }, [latestLog?.id, inIntro]);

  // Sprite animation loop
  useEffect(() => {
    let frame = 0;
    offsetX.setValue(0);
    const id = setInterval(() => {
      frame = (frame + 1) % currentAnimation.frames;
      offsetX.setValue(-frame * DISPLAY);
    }, 1000 / FPS);
    return () => clearInterval(id);
  }, [currentAnimation, offsetX]);

  const handlePress = () => {
    if (inIntro) {
      if (introStep < PIP_INTRO.length - 1) {
        setIntroStep(introStep + 1);
      }
      // Se queda en el último texto hasta que pulses el (+)
      return;
    }
    if (reactConv !== null) {
      if (reactStep < reactConv.length - 1) {
        setReactStep(reactStep + 1);
      }
      // at last react bubble: do nothing
      return;
    }
    if (convStep < convList[convIndex].length - 1) {
      setConvStep(convStep + 1);
    }
    // at last bubble: do nothing until cat reloads
  };

  const displayText = inIntro
    ? PIP_INTRO[introStep]
    : reactConv !== null ? reactConv[reactStep] : convList[convIndex][convStep];
  const isLastIntro = inIntro && introStep === PIP_INTRO.length - 1;

  const renderBubbleContent = () => {
    if (!isLastIntro) return displayText;
    const parts = displayText.split('+');
    return (
      <>
        {parts[0]}
        <Text style={styles.plusHighlight}>+</Text>
        {parts[1]}
      </>
    );
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={handlePress} style={styles.bubbleContainer}>
        <Animated.Text
          key={displayText}
          entering={FadeIn.duration(300)}
          style={styles.bubbleText}
        >
          {renderBubbleContent()}
        </Animated.Text>
        <View style={styles.bubbleTail} />
      </Pressable>

      <Pressable onPress={handlePress}>
        <View style={styles.viewport}>
          <RNAnimated.Image
            source={currentAnimation.source}
            style={[
              styles.sheet,
              { width: DISPLAY * currentAnimation.frames, transform: [{ translateX: offsetX }] }
            ]}
            resizeMode="stretch"
            resizeMethod="scale"
          />
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    width: '100%',
  },
  bubbleContainer: {
    position: 'absolute',
    right: DISPLAY + 12,
    bottom: 12,
    backgroundColor: '#ffffff',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
    width: 250,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  bubbleText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#666666',
    textAlign: 'center',
    lineHeight: 20,
  },
  tapHint: {
    fontSize: 11,
    color: '#aaaaaa',
    marginTop: 6,
    fontStyle: 'italic',
  },
  bubbleTail: {
    position: 'absolute',
    right: -6,
    bottom: 16,
    width: 12,
    height: 12,
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.04)',
    transform: [{ rotate: '45deg' }],
  },
  viewport: {
    width: DISPLAY,
    height: DISPLAY,
    overflow: 'hidden',
  },
  sheet: {
    height: DISPLAY,
  },
  plusHighlight: {
    color: '#EF8AB5',
    fontWeight: '700',
  },
});
