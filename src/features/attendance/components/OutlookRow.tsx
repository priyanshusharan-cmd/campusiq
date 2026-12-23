import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { WeatherIcon } from '@/components/sky';
import { Meter, Text } from '@/components/ui';
import { describeOutlook, getWeather } from '@/lib/forecast';
import { spacing, useTheme } from '@/theme';
import type { SubjectAttendance } from '@/types';
import { formatPercent } from '@/lib/percent';

interface OutlookRowProps {
  attendance: SubjectAttendance;
  /** Leave out when the row leads nowhere. */
  onPress?: () => void;
}

/** One subject's attendance: weather, what it means, and how it compares with the target. */
export function OutlookRow({ attendance, onPress }: OutlookRowProps) {
  const { colors } = useTheme();
  const { subjectName, percentage, target, totalClasses } = attendance;
  const weather = getWeather(attendance);
  const outlook = describeOutlook(attendance);
  const hasClasses = totalClasses > 0;
  const shown = formatPercent(percentage, target);

  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={[subjectName, hasClasses ? shown : null, outlook, `Target ${target}%`].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed ? { backgroundColor: colors.surfacePressed } : null]}
    >
      <WeatherIcon weather={weather} size={42} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.names}>
            <Text variant="bodySemiBold">{subjectName}</Text>
            <Text variant={weather === 'rain' ? 'smallSemiBold' : 'small'} tone={weather === 'rain' ? 'danger' : 'secondary'}>
              {outlook}
            </Text>
          </View>
          {hasClasses ? (
            <Text variant="stat" tabular>
              {shown}
            </Text>
          ) : null}
        </View>
        <Meter value={hasClasses ? percentage : 0} target={target} accessibilityLabel={`${subjectName} attendance`} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, paddingVertical: 13 },
  body: { flex: 1, minWidth: 0, gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  names: { flex: 1, minWidth: 0 },
});
