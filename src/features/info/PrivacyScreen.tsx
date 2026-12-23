import React from 'react';
import { StyleSheet } from 'react-native';
import { ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { REPOSITORY } from './aboutContent';
import { InfoSections } from './components/InfoSections';
import { LinkRow } from './components/LinkRow';
import { PRIVACY_SECTIONS } from './privacyContent';

const SUMMARY = [
  { icon: 'phone-portrait-outline', title: 'Your data stays on your device', subtitle: 'Timetable, attendance, grades and settings' },
  { icon: 'calculator-outline', title: 'Calculations run there too', subtitle: 'Attendance and GPA never need the internet' },
  { icon: 'send-outline', title: 'AI is your choice', subtitle: 'Only then your message and photo are sent' },
  { icon: 'key-outline', title: 'Your key, your control', subtitle: 'Secure on phones, never stored on the web' },
  { icon: 'shield-checkmark-outline', title: 'No ads and no trackers', subtitle: 'And no CampusIQ servers' },
] as const;

export function PrivacyScreen() {
  return (
    <Screen title="Privacy" contentStyle={styles.content}>
      <Text tone="secondary" style={styles.intro}>
        Your academic records are personal. This page explains what stays on your device, what optional AI connections send, and the controls you have.
      </Text>
      <RowGroup>
        {SUMMARY.map((point) => (
          <ListRow key={point.title} {...point} />
        ))}
      </RowGroup>
      <InfoSections title="Full privacy policy" sections={PRIVACY_SECTIONS} />
      <Section footnote="Last updated 15 November 2026. CampusIQ is a student planning tool, not an official college record system.">
        <RowGroup>
          <LinkRow title="Google privacy policy" url="https://policies.google.com/privacy" />
          <LinkRow title="Google AI terms and data use" url="https://ai.google.dev/gemini-api/terms" />
          <LinkRow title="Anthropic privacy policy" url="https://www.anthropic.com/legal/privacy" />
          <LinkRow title="OpenAI privacy policy" url="https://openai.com/policies/privacy-policy" />
          <LinkRow title="Ask a privacy question" url={`${REPOSITORY}/issues`} />
          <LinkRow title="This policy on GitHub" url={`${REPOSITORY}/blob/main/docs/PRIVACY_POLICY.md`} />
        </RowGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  intro: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
