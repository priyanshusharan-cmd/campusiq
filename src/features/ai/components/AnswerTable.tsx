import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radius, useTheme } from '@/theme';
import { AnswerText } from './AnswerText';

interface AnswerTableProps {
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}

/** Scrolls sideways, because a timetable has more columns than a phone has room for. */
export function AnswerTable({ headers, rows }: AnswerTableProps) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal accessibilityLabel="Table. Scroll sideways to see every column." style={[styles.table, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <View>
        {[headers, ...rows].map((row, rowIndex) => (
          <View key={rowIndex} style={[styles.row, rowIndex === 0 ? { backgroundColor: colors.surfaceMuted } : { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}>
            {headers.map((_header, column) => (
              <View key={column} style={[styles.cell, column === 0 ? styles.firstCell : null]}>
                <AnswerText variant={rowIndex === 0 ? 'smallSemiBold' : 'small'} text={row[column] ?? ''} />
              </View>
            ))}
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: radius.lg, flexGrow: 0 },
  row: { flexDirection: 'row' },
  cell: { width: 140, paddingHorizontal: 12, paddingVertical: 9 },
  firstCell: { width: 108 },
});
