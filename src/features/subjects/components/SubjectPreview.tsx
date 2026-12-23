import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SubjectTile } from '@/components/subject';
import { Card, Text } from '@/components/ui';
import { describeSubject } from '@/lib/subjectData';
import type { SubjectDraft } from '../subjectForm';

/** How the subject will look in the rest of the app. */
export function SubjectPreview({ draft }: { draft: SubjectDraft }) {
  return (
    <Card>
      <View accessible accessibilityLabel={`Preview: ${draft.name || 'new subject'}`} style={styles.row}>
        <SubjectTile name={draft.name} code={draft.code} color={draft.color} icon={draft.icon} size={48} />
        <View style={styles.text}>
          <Text variant="bodySemiBold" tone={draft.name.trim() ? 'primary' : 'tertiary'}>
            {draft.name.trim() || 'Your subject'}
          </Text>
          <Text variant="small" tone="secondary">
            {describeSubject(draft)}
          </Text>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, minWidth: 0, gap: 1 },
});
