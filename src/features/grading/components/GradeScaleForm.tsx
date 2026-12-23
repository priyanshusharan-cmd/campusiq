import React, { useState } from 'react';
import { Button, ListRow, RowGroup, Section, showToast } from '@/components/ui';
import { countOf } from '@/features/subjects/subjectData';
import { DEFAULT_GRADE_SCHEME } from '@/types';
import { createScaleRow, FEWEST_GRADES, findScaleProblems, toScaleRows, type ScaleRow } from '../gradeScale';
import { GradeSheet } from './GradeSheet';

interface GradeScaleFormProps {
  rows: ScaleRow[];
  onChange: (rows: ScaleRow[]) => void;
}

/** Which marks earn which grade, highest first. */
export function GradeScaleForm({ rows, onChange }: GradeScaleFormProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const problems = findScaleProblems(rows);
  const editing = rows.find(({ id }) => id === editingId) ?? null;

  const replaceAll = (next: ScaleRow[], message: string) => {
    onChange(next);
    showToast(message, { label: 'Undo', onPress: () => onChange(rows) });
  };
  const add = () => {
    const row = createScaleRow();
    onChange([...rows.slice(0, -1), row, ...rows.slice(-1)]);
    setEditingId(row.id);
  };
  const remove = () => {
    setEditingId(null);
    replaceAll(rows.filter(({ id }) => id !== editingId), 'Grade removed');
  };
  const close = () => {
    setEditingId(null);
    // Grades are typed in any order, so put them back in line once one is done.
    onChange([...rows].sort((a, b) => (b.minMarks ?? 0) - (a.minMarks ?? 0)));
  };

  return (
    <Section title="Grades" action={{ label: 'Add a grade', onPress: add }} footnote="Marks are out of 100. A mark just below a grade never rounds up into it.">
      <RowGroup>
        {rows.map((row) => (
          <ListRow
            key={row.id}
            title={row.letter || 'New grade'}
            subtitle={problems[row.id] ?? `From ${row.minMarks} marks`}
            subtitleTone={problems[row.id] ? 'danger' : 'secondary'}
            value={row.points === undefined ? undefined : countOf(row.points, 'point')}
            accessibilityHint="Edits this grade"
            onPress={() => setEditingId(row.id)}
          />
        ))}
      </RowGroup>
      <Button label="Reset to the standard scale" variant="quiet" icon="refresh" onPress={() => replaceAll(toScaleRows(DEFAULT_GRADE_SCHEME), 'Standard scale restored')} />
      <GradeSheet
        row={editing}
        onChange={(changed) => onChange(rows.map((row) => (row.id === changed.id ? changed : row)))}
        onRemove={rows.length > FEWEST_GRADES ? remove : undefined}
        onClose={close}
      />
    </Section>
  );
}
