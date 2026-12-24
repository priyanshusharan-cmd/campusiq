import React from 'react';
import { Disclosure, RowGroup, Section, Text } from '@/components/ui';

export interface InfoSection {
  title: string;
  paragraphs: readonly string[];
}

/** Long text as a list of headings that open one by one. */
export function InfoSections({ title, sections }: { title: string; sections: readonly InfoSection[] }) {
  return (
    <Section title={title}>
      <RowGroup>
        {sections.map((section) => (
          <Disclosure key={section.title} title={section.title}>
            {section.paragraphs.map((paragraph) => (
              <Text key={paragraph} tone="secondary" selectable>
                {paragraph}
              </Text>
            ))}
          </Disclosure>
        ))}
      </RowGroup>
    </Section>
  );
}
