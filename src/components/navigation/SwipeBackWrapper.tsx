import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';

/** Only swipes that start this close to the left edge count, so buttons near it keep working. */
const EDGE = 24;
const MIN_DISTANCE = 90;
const MIN_VELOCITY = 600;

/** On the other tabs, swiping in from the left edge returns to Home. */
export function SwipeBackWrapper({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const goHome = () => router.navigate('/');
  const swipe = Gesture.Pan()
    .hitSlop({ left: 0, width: EDGE })
    .activeOffsetX(16)
    .failOffsetY([-24, 24])
    .onEnd((event) => {
      if (event.translationX > MIN_DISTANCE || event.velocityX > MIN_VELOCITY) scheduleOnRN(goHome);
    });

  return (
    <GestureDetector gesture={swipe}>
      <View style={styles.fill}>{children}</View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
