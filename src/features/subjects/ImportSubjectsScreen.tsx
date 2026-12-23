import React from 'react';
import { StyleSheet } from 'react-native';
import { Button, EmptyState, ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { layout } from '@/theme';
import { ImportSourceStep } from './components/ImportSourceStep';
import { PresetReview } from './components/PresetReview';
import { useSubjectImport } from './hooks/useSubjectImport';
import type { PresetList } from './presets';
import { countOf } from '@/lib/subjectData';

const describeList = ({ courses }: PresetList) =>
  `${countOf(courses.length, 'subject')}, ${countOf(courses.reduce((total, course) => total + course.credits, 0), 'credit')}`;

/** Fills a semester with subjects from a college's list or a file. */
export function ImportSubjectsScreen({ semester }: { semester: number }) {
  const { college, branch, list, lists, chosen, problem, profileBranch, ownBranch, pickCollege, pickBranch, pickList, toggle, goBack, importChosen, importFile, addByHand } = useSubjectImport(semester);
  const frame = { title: 'Import subjects', onBack: goBack };

  if (!college) {
    return (
      <Screen {...frame} subtitle={`Into semester ${semester}`}>
        <ImportSourceStep onPickCollege={pickCollege} onPickFile={importFile} onAddByHand={addByHand} fileProblem={problem} />
      </Screen>
    );
  }

  if (!branch) {
    // The student's own branch comes first, so most people pick the top row.
    const branches = [...college.branches].sort((a, b) => Number(b === ownBranch) - Number(a === ownBranch));
    return (
      <Screen {...frame} subtitle={college.name}>
        <Section title="Your branch" footnote={`You will see the list for semester ${semester}.`}>
          <RowGroup>
            {branches.map((item) => (
              <ListRow key={item.name} title={item.name} subtitle={item === ownBranch ? 'Matches your profile' : undefined} onPress={() => pickBranch(item)} />
            ))}
          </RowGroup>
        </Section>
      </Screen>
    );
  }

  if (!list) {
    return (
      <Screen {...frame} subtitle={`${college.name}, ${branch.name}`}>
        {lists.length > 0 ? (
          <Section title="Your list">
            <RowGroup>
              {lists.map((item) => (
                <ListRow key={item.name} title={item.name} subtitle={describeList(item)} onPress={() => pickList(item)} />
              ))}
            </RowGroup>
          </Section>
        ) : (
          <EmptyState icon="list-outline" title={`No list for semester ${semester}`} message="Your college has no ready-made list for it." action={{ label: 'Add them yourself', onPress: addByHand }} />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      {...frame}
      subtitle={`${branch.name}, ${list.name}`}
      footer={
        <>
          {problem ? (
            <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
          <Button label={chosen.size > 0 ? `Add ${countOf(chosen.size, 'subject')}` : 'Add subjects'} size="lg" block onPress={importChosen} />
        </>
      }
    >
      {ownBranch && ownBranch !== branch ? (
        <Text style={styles.notice}>{`Your profile says ${profileBranch}. These are ${branch.name} subjects.`}</Text>
      ) : null}
      <PresetReview courses={list.courses} chosen={chosen} onToggle={toggle} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  notice: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
