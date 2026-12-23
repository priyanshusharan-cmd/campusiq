import React, { useState } from 'react';
import { Disclosure, RowGroup, Section, Text } from '@/components/ui';

export interface InfoSection {
  title: string;
  paragraphs: readonly string[];
}

/** Long text as a list of headings that open one by one, or all at once. */
export function InfoSections({ title, sections }: { title: string; sections: readonly InfoSection[] }) {
  const [open, setOpen] = useState<ReadonlySet<string>>(new Set());
  const allOpen = open.size === sections.length;

  const toggle = (name: string) => {
    const next = new Set(open);
    if (!next.delete(name)) next.add(name);
    setOpen(next);
  };

  return (
    <Section title={title} action={{ label: allOpen ? 'Close all' : 'Open all', onPress: () => setOpen(new Set(allOpen ? [] : sections.map((section) => section.title))) }}>
      <RowGroup>
        {sections.map((section) => (
          <Disclosure key={section.title} title={section.title} open={open.has(section.title)} onToggle={() => toggle(section.title)}>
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
