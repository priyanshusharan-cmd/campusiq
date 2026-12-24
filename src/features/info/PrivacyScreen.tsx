import React from 'react';
import { StyleSheet } from 'react-native';
import { ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { REPOSITORY } from './aboutContent';
import { InfoSections } from './components/InfoSections';
import { LinkRow } from './components/LinkRow';
import { PRIVACY_SECTIONS } from './privacyContent';

const SUMMARY = [
  { icon: 'phone-portrait-outline', title: 'Your Data Stays on Your Device', subtitle: 'Timetable, attendance, grades and settings' },
  { icon: 'calculator-outline', title: 'Calculations Run There Too', subtitle: 'Attendance and GPA never need the internet' },
  { icon: 'send-outline', title: 'AI Is Your Choice', subtitle: 'Only then your message and photo are sent' },
  { icon: 'key-outline', title: 'Your Key, Your Control', subtitle: 'Secure on phones, never stored on the web' },
  { icon: 'shield-checkmark-outline', title: 'No Ads and No Trackers', subtitle: 'And no CampusIQ servers' },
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
      <InfoSections title="Full Privacy Policy" sections={PRIVACY_SECTIONS} />
      <Section footnote="Last updated 15 November 2026. CampusIQ is a student planning tool, not an official college record system.">
        <RowGroup>
          <LinkRow title="Google Privacy Policy" url="https://policies.google.com/privacy" />
          <LinkRow title="Google AI Terms and Data Use" url="https://ai.google.dev/gemini-api/terms" />
          <LinkRow title="Anthropic Privacy Policy" url="https://www.anthropic.com/legal/privacy" />
          <LinkRow title="OpenAI Privacy Policy" url="https://openai.com/policies/privacy-policy" />
          <LinkRow title="Ask a Privacy Question" url={`${REPOSITORY}/issues`} />
          <LinkRow title="This Policy on GitHub" url={`${REPOSITORY}/blob/main/docs/PRIVACY_POLICY.md`} />
        </RowGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  intro: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
