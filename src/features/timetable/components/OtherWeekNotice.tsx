import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';

interface OtherWeekNoticeProps {
  /** The week in words, such as "28 Dec – 3 Jan". */
  week: string;
  onToday: () => void;
}

/** Says which week is showing when it is not this one, with the way back. */
export function OtherWeekNotice({ week, onToday }: OtherWeekNoticeProps) {
  return (
    <View style={styles.row}>
      <Text variant="h3" heading accessibilityLiveRegion="polite" style={styles.week}>
        {week}
      </Text>
      <Button label="Back to Today" variant="secondary" size="sm" onPress={onToday} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  week: { flex: 1 },
});
