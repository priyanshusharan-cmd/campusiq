import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, TodayLink } from '@/components/ui';

interface OtherWeekNoticeProps {
  /** The month in words, such as "November". */
  month: string;
  onToday: () => void;
}

/** Says which month is showing when it is not this week, with the way back. The days below have the dates. */
export function OtherWeekNotice({ month, onToday }: OtherWeekNoticeProps) {
  return (
    <View style={styles.row}>
      <Text variant="h3" heading accessibilityLiveRegion="polite" style={styles.month}>
        {month}
      </Text>
      <TodayLink onPress={onToday} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  month: { flex: 1 },
});
