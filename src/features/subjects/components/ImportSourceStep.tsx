import React from 'react';
import { StyleSheet } from 'react-native';
import { ListRow, RowGroup, Section, Text } from '@/components/ui';
import { layout } from '@/theme';
import { presetColleges, type PresetCollege } from '../presets';
import { countOf } from '@/lib/subjectData';

interface ImportSourceStepProps {
  onPickCollege: (college: PresetCollege) => void;
  onPickFile: () => void;
  onAddByHand: () => void;
  /** Why the last file was refused. */
  fileProblem: string | null;
}

/** Where the subjects come from: a college's published list, a classmate's file, or typing. */
export function ImportSourceStep({ onPickCollege, onPickFile, onAddByHand, fileProblem }: ImportSourceStepProps) {
  return (
    <>
      <Section title="Your college">
        <RowGroup>
          {presetColleges.map((college) => (
            <ListRow key={college.name} icon="school-outline" title={college.name} subtitle={countOf(college.branches.length, 'branch', 'branches')} onPress={() => onPickCollege(college)} />
          ))}
        </RowGroup>
      </Section>
      <Section title="Not listed?">
        <RowGroup>
          <ListRow icon="document-text-outline" title="Choose a file" subtitle="One that was exported from CampusIQ" onPress={onPickFile} />
          <ListRow icon="create-outline" title="Add them yourself" onPress={onAddByHand} />
        </RowGroup>
        {fileProblem ? (
          <Text variant="small" tone="danger" accessibilityLiveRegion="polite" style={styles.problem}>
            {fileProblem}
          </Text>
        ) : null}
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  problem: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
