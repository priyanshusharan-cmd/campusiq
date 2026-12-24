import React, { createContext, use, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollView, type View } from 'react-native';

interface Reveal {
  /** Counts the times the student tried to save. */
  attempt: number;
  show: (field: View) => void;
}

const RevealContext = createContext<Reveal | null>(null);

/** Where a field with an error ends up, below the top of the window. */
const FROM_TOP = 110;
/** Under the top edge, or behind the button and the keyboard, a message can be missed. */
const HIDDEN_ABOVE = 60;
const HIDDEN_BELOW = 260;

/** Scrolls a form to its first error whenever saving fails, so the message is needed only once, at its field. */
export function useErrorReveal() {
  const scrollView = useRef<ScrollView>(null);
  const offset = useRef(0);
  const shownFor = useRef(0);
  const [attempt, setAttempt] = useState(0);

  const reveal = useMemo<Reveal>(
    () => ({
      attempt,
      show: (field) => {
        // Fields report in the order they are in, so the first one is the highest.
        if (shownFor.current === attempt) return;
        shownFor.current = attempt;
        field.measureInWindow((_x, y) => {
          const isVisible = y >= HIDDEN_ABOVE && y <= Dimensions.get('window').height - HIDDEN_BELOW;
          if (!isVisible) scrollView.current?.scrollTo({ y: Math.max(0, offset.current + y - FROM_TOP), animated: true });
        });
      },
    }),
    [attempt],
  );

  return {
    reveal,
    markAttempt: () => setAttempt((count) => count + 1),
    scrollProps: {
      ref: scrollView,
      scrollEventThrottle: 16,
      onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        offset.current = event.nativeEvent.contentOffset.y;
      },
    },
  };
}

export function RevealErrors({ reveal, children }: { reveal: Reveal; children: React.ReactNode }) {
  return <RevealContext value={reveal}>{children}</RevealContext>;
}

/** Goes on the view that shows an error. */
export function useRevealedError(error: string | undefined) {
  const view = useRef<View>(null);
  const reveal = use(RevealContext);
  const hasError = Boolean(error);
  useEffect(() => {
    if (hasError && reveal && reveal.attempt > 0 && view.current) reveal.show(view.current);
  }, [hasError, reveal]);
  return view;
}
