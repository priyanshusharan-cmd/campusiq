import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createLoader } from './support/loadTs.mjs';

test('the policy in the app says the same as the published one', () => {
  const { PRIVACY_SECTIONS } = createLoader()('src/features/info/privacyContent.ts');
  const published = readFileSync('docs/PRIVACY_POLICY.md', 'utf8');
  PRIVACY_SECTIONS.forEach(({ title, paragraphs }, index) => {
    assert.ok(published.includes(`## ${index + 1}. ${title}`), title);
    for (const paragraph of paragraphs) assert.ok(published.includes(paragraph.replace(/ Last updated:.*$/, '')), `${title}: ${paragraph.slice(0, 60)}`);
  });
});
