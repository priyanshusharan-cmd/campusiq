import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { create } from 'zustand';

/** Longer than the gap between the taps of a double tap, and too short to notice. */
const SHIELD_MS = 350;

const useShieldStore = create<{ startedAt: number | null }>(() => ({ startedAt: null }));

/** Call it when a button closes its screen. The second tap of a double tap would press what appears underneath. */
export const shieldTaps = () => useShieldStore.setState({ startedAt: Date.now() });

/** Lies over the whole app for a moment and takes the taps. */
export function TapShield() {
  const startedAt = useShieldStore((s) => s.startedAt);
  useEffect(() => {
    if (startedAt === null) return undefined;
    const timer = setTimeout(() => useShieldStore.setState({ startedAt: null }), SHIELD_MS);
    return () => clearTimeout(timer);
  }, [startedAt]);
  return startedAt === null ? null : <View style={styles.shield} />;
}

const styles = StyleSheet.create({
  shield: { ...StyleSheet.absoluteFill, zIndex: 1 },
});
