import React from 'react';
import { StyleSheet, View } from 'react-native';
import { FieldFrame, NumberField, TextInput } from '@/components/form';
import { Button, Chip, Sheet } from '@/components/ui';
import { DEFAULTS } from '@/constants';
import { spacing } from '@/theme';
import type { GradeScheme } from '@/types';
import { resultFromGrade } from '../scorecardDraft';
import type { ResultRow } from '@/lib/semesterResults';

interface ScorecardRowSheetProps {
  /** The row being edited. Null closes the sheet. */
  row: ResultRow | null;
  scheme: GradeScheme;
  onChange: (changes: Partial<ResultRow>) => void;
  onRemove: () => void;
  /** Only for rows that are also a subject in the app. */
  onDeleteSubject?: () => void;
  onClose: () => void;
}

/** The parts of a result that rarely change: its grade without marks, name, code and credits, and taking it away. */
export function ScorecardRowSheet({ row, scheme, onChange, onRemove, onDeleteSubject, onClose }: ScorecardRowSheetProps) {
  return (
    <Sheet visible={row !== null} onClose={onClose} title={row?.name || 'Result'} message="Changes here only affect this scorecard." footer={<Button label="Done" block onPress={onClose} />}>
      {row ? (
        <View style={styles.fields}>
          <FieldFrame label="Grade" hint={row.totalMarks ? 'Worked out from the marks. Picking one here clears them.' : 'Pick one if your marksheet shows no marks.'}>
            <View style={styles.grades}>
              {scheme.boundaries.map((boundary) => (
                <Chip
                  key={boundary.id}
                  label={boundary.gradeLetter}
                  selected={row.gradePoint !== '' && Number(row.gradePoint) === boundary.gradePoints}
                  onPress={() => onChange(resultFromGrade(boundary))}
                />
              ))}
            </View>
          </FieldFrame>
          <TextInput label="Subject name" placeholder="Enter subject name" value={row.name} onChangeText={(name) => onChange({ name })} />
          <View style={styles.pair}>
            <TextInput label="Subject code" placeholder="Enter subject code" value={row.code} onChangeText={(code) => onChange({ code })} autoCapitalize="characters" autoCorrect={false} containerStyle={styles.half} />
            <NumberField
              label="Credits"
              value={row.credits === '' ? undefined : Number(row.credits)}
              onChange={(credits) => onChange({ credits: credits === undefined ? '' : String(credits) })}
              max={DEFAULTS.maxCreditsPerSemester}
              decimals={1}
              containerStyle={styles.half}
            />
          </View>
          <View style={styles.remove}>
            <Button label="Take off this scorecard" icon="remove-circle-outline" variant="secondary" block onPress={onRemove} />
            {onDeleteSubject ? <Button label="Delete the subject everywhere" icon="trash-outline" variant="danger" block onPress={onDeleteSubject} /> : null}
          </View>
        </View>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
  grades: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  pair: { flexDirection: 'row', gap: spacing.md },
  half: { flex: 1 },
  remove: { gap: spacing.sm },
});
