# -*- coding: utf-8 -*-
with open('components/dashboard/CatSprite.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# Replace the intro logic 
old_effect = """  // Force Excited during intro
  useEffect(() => {
    if (inIntro) {
      setCurrentAnimation(ANIM_EXCITED);
      setIntroStep(0);
    }
  }, [inIntro]);"""

new_effect = """  // Intro animation sequence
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
  }, [inIntro]);"""

text = text.replace(old_effect, new_effect)

old_press = """  const handlePress = () => {
    if (inIntro) {
      if (introStep < PIP_INTRO.length - 1) {
        setIntroStep((s) => s + 1);
      } else {
        finishIntro();
      }
      return;
    }"""

new_press = """  const handlePress = () => {
    if (inIntro) {
      if (introStep < PIP_INTRO.length - 1) {
        setIntroStep(introStep + 1);
      }
      // Se queda en el último texto hasta que pulses el (+)
      return;
    }"""

text = text.replace(old_press, new_press)

with open('components/dashboard/CatSprite.tsx', 'w', encoding='utf-8') as f:
    f.write(text)
