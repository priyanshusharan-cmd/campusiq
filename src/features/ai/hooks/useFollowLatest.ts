import { useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native';

type ScrollEvent = NativeSyntheticEvent<NativeScrollEvent>;

const NEAR_END = 64;

const isNearEnd = ({ contentSize, layoutMeasurement, contentOffset }: NativeScrollEvent) => contentSize.height - layoutMeasurement.height - contentOffset.y <= NEAR_END;

/** Keeps the newest text in view while an answer grows, until the student scrolls up to read. */
export function useFollowLatest() {
  const scrollRef = useRef<ScrollView>(null);
  const follows = useRef(true);
  const isDragging = useRef(false);
  const lastOffset = useRef(0);

  const startDragging = () => {
    isDragging.current = true;
  };
  const stopDragging = ({ nativeEvent }: ScrollEvent) => {
    isDragging.current = false;
    follows.current = isNearEnd(nativeEvent);
  };
  const showLatest = () => {
    if (follows.current && !isDragging.current) scrollRef.current?.scrollToEnd({ animated: false });
  };

  return {
    /** Call when the student sends something: from then on the end matters again. */
    followAgain: () => {
      follows.current = true;
      isDragging.current = false;
    },
    scrollProps: {
      ref: scrollRef,
      scrollEventThrottle: 16,
      onScroll: ({ nativeEvent }: ScrollEvent) => {
        const offset = nativeEvent.contentOffset.y;
        // Only the student scrolls up. Growing content alone never pauses following.
        if (isDragging.current || offset < lastOffset.current - 1) follows.current = isNearEnd(nativeEvent);
        else if (isNearEnd(nativeEvent)) follows.current = true;
        lastOffset.current = offset;
      },
      onScrollBeginDrag: startDragging,
      onScrollEndDrag: stopDragging,
      onMomentumScrollBegin: startDragging,
      onMomentumScrollEnd: stopDragging,
      onContentSizeChange: showLatest,
      onLayout: showLatest,
    },
  };
}
