import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TodayLink } from '@/components/ui';
import { MIN_TOUCH } from '@/theme';

interface MonthRowProps {
  /** The month in words, such as "November". */
  month: string;
  /** Goes back to today. Left out when today is already showing. */
  onToday?: () => void;
}

/** Names the month of the days below, with the way back to today. */
export function MonthRow({ month, onToday }: MonthRowProps) {
  return (
    <View style={styles.row}>
      <Text variant="h3" heading accessibilityLiveRegion="polite" style={styles.month}>
        {month}
      </Text>
      {onToday ? <TodayLink onPress={onToday} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  /** Keeps its height without the link, so the days below don't jump. */
  row: { flexDirection: 'row', alignItems: 'center', minHeight: MIN_TOUCH },
  month: { flex: 1 },
});
