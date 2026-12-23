import React from 'react';
import { RowGroup, Section } from '@/components/ui';
import type { AssessmentComponent } from '@/types';
import { formatMarks, getBestOf } from '@/lib/assessments';
import type { MarksEditor } from '../hooks/useMarksDraft';
import { getPace } from '../marksDraft';
import { MarkRow } from './MarkRow';

interface TestGroup {
  key: string;
  title: string;
  /** How a best-of group counts, in words. */
  note?: string;
  tests: AssessmentComponent[];
}

function describeGroup(group: AssessmentComponent): string {
  const bestOf = getBestOf(group);
  const total = `for up to ${formatMarks(group.weight)} marks`;
  if (bestOf === null) return `All of them count, ${total}.`;
  return `${bestOf === 1 ? 'Only your best one counts' : `Your best ${bestOf} count`}, ${total}.`;
}

/** Best-of groups stand on their own; single tests next to each other share a block. */
function groupTests(components: readonly AssessmentComponent[]): TestGroup[] {
  const groups: TestGroup[] = [];
  let singles: TestGroup | null = null;
  for (const component of components) {
    if (component.type === 'grouped') {
      groups.push({ key: component.id, title: component.name, note: describeGroup(component), tests: component.children ?? [] });
      singles = null;
    } else if (singles) {
      singles.tests.push(component);
    } else {
      singles = { key: component.id, title: groups.length > 0 ? 'Other marks' : 'Marks', tests: [component] };
      groups.push(singles);
    }
  }
  return groups;
}

const HOW_TO = 'Type a mark you have, or drag to try what you are aiming for.';

interface MarksListProps {
  editor: MarksEditor;
  /** Problems stay hidden until the student tries to save. */
  showProblems: boolean;
}

export function MarksList({ editor, showProblems }: MarksListProps) {
  const { components, draft, setTest, current, problems } = editor;
  const pace = getPace(current);
  const groups = groupTests(components);

  return (
    <>
      {groups.map(({ key, title, note, tests }, index) => (
        <Section key={key} title={title} footnote={[note, index === groups.length - 1 ? HOW_TO : null].filter(Boolean).join(' ') || undefined}>
          <RowGroup>
            {tests.map((test) => (
              <MarkRow key={test.id} test={test} draft={draft[test.id]} pace={pace} problem={showProblems ? problems[test.id] : undefined} onChange={(next) => setTest(test.id, next)} />
            ))}
          </RowGroup>
        </Section>
      ))}
    </>
  );
}
