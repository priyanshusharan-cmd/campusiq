import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, showToast, Text } from '@/components/ui';
import { useGradingSettings } from '@/features/grading/hooks/useGradingSettings';
import { describeLostMarks, followsRules, migrateMarks } from '@/features/grading/schemeMigration';
import { layout, spacing } from '@/theme';
import type { Subject } from '@/types';
import { confirmAction } from '@/utils/confirm';
import type { MarksEditor } from '../hooks/useMarksDraft';

interface RulesNoticeProps {
  subject: Subject;
  editor: MarksEditor;
}

/** Offers to rebuild the tests from the college's rules when they differ. */
export function RulesNotice({ subject, editor }: RulesNoticeProps) {
  const rules = useGradingSettings();
  const isLab = subject.type === 'lab';
  const { components, current, replaceTests } = editor;
  if (followsRules(components, rules, isLab)) return null;

  const applyRules = async () => {
    const { lost, ...marks } = migrateMarks(current.components, current.targetMarks, rules, isLab);
    const confirmed =
      lost.length === 0 ||
      (await confirmAction({
        title: 'Some marks will be removed',
        message: `Your grading setup has no place for:\n\n${lost.map(describeLostMarks).join('\n')}\n\nNothing is saved until you press Save.`,
        confirmLabel: 'Remove them',
        destructive: true,
      }));
    if (!confirmed) return;
    replaceTests(marks);
    showToast('Tests now follow your grading setup');
  };

  return (
    <View style={styles.notice}>
      <Text variant="small" tone="secondary">
        These tests are different from the ones in your grading setup.
      </Text>
      <Button label="Use my grading setup" variant="secondary" size="sm" onPress={() => void applyRules()} />
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { gap: spacing.md, paddingHorizontal: layout.gutter - layout.cardGutter },
});
