import React, { useEffect, useRef, useState } from 'react';
import { View, Animated as RNAnimated, StyleSheet } from 'react-native';

const FPS = 10;

const BOX_ANIMATIONS = [
  { source: require('@/assets/cat/Box1.png'), frames: 4 },
  { source: require('@/assets/cat/Box2.png'), frames: 12 },
  { source: require('@/assets/cat/Box3.png'), frames: 4 }
];

export default function BoxCatSprite({ size = 32 }: { size?: number }) {
  const offsetX = useRef(new RNAnimated.Value(0)).current;

  // Use a completely random box animation per mount
  const [currentAnimation] = useState(() => {
    return BOX_ANIMATIONS[Math.floor(Math.random() * BOX_ANIMATIONS.length)];
  });

  useEffect(() => {
    let frame = 0;
    const id = setInterval(() => {
      frame = (frame + 1) % currentAnimation.frames;
      offsetX.setValue(-frame * size);
    }, 1000 / FPS);
    return () => clearInterval(id);
  }, [currentAnimation.frames, offsetX, size]);

  return (
    <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <RNAnimated.Image
        source={currentAnimation.source}
        style={[
          { height: size },
          { 
            width: size * currentAnimation.frames, 
            transform: [{ translateX: offsetX }] 
          }
        ]}
        resizeMode="stretch"
        resizeMethod="scale"
      />
    </View>
  );
}