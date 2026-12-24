import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ListRow, Logo, RowGroup, Screen, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { ABOUT_SECTIONS, REPOSITORY } from './aboutContent';
import { APP_VERSION } from './appVersion';
import { InfoSections } from './components/InfoSections';
import { LinkRow } from './components/LinkRow';

const PROMISES = [
  { icon: 'phone-portrait-outline', title: 'Works on Your Device', subtitle: 'No sign-up, and no CampusIQ server' },
  { icon: 'shield-checkmark-outline', title: 'You Approve Every AI Change', subtitle: 'Nothing is saved before you check it' },
  { icon: 'key-outline', title: 'Your Own AI', subtitle: 'Gemma, Claude or ChatGPT with your key, or your computer' },
] as const;

export function AboutScreen() {
  const router = useRouter();
  return (
    <Screen title="About" contentStyle={styles.content}>
      <View style={styles.intro}>
        <Logo size={64} />
        <View style={styles.name}>
          <Text variant="h2">CampusIQ</Text>
          <Text tone="secondary">{`Version ${APP_VERSION}, by Priyanshu Sharan`}</Text>
        </View>
      </View>
      <RowGroup>
        {PROMISES.map((promise) => (
          <ListRow key={promise.title} {...promise} />
        ))}
      </RowGroup>
      <RowGroup>
        <ListRow title="Award" value="3rd, Hacktoberfest 2026" />
        <ListRow title="Licence" value="All Rights Reserved" />
      </RowGroup>
      <InfoSections title="More About It" sections={ABOUT_SECTIONS} />
      <Section footnote="CampusIQ is not an official college system.">
        <RowGroup>
          <ListRow title="Privacy" onPress={() => router.push('/privacy-policy')} />
          <LinkRow title="User Manual" url={`${REPOSITORY}/blob/main/docs/USER_MANUAL.md`} />
          <LinkRow title="Report a Problem or Idea" url={`${REPOSITORY}/issues`} />
          <LinkRow title="Latest Android, iOS and Web Release" url={`${REPOSITORY}/releases/latest`} />
          <LinkRow title="Source Code" url={REPOSITORY} />
        </RowGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: layout.gutter - layout.cardGutter },
  name: { flex: 1, minWidth: 0 },
});
