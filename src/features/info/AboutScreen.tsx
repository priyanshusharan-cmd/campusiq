import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import logo from '@/assets/images/logo-transparent.png';
import { ListRow, RowGroup, Screen, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { ABOUT_SECTIONS, REPOSITORY } from './aboutContent';
import { APP_VERSION } from './appVersion';
import { InfoSections } from './components/InfoSections';
import { LinkRow } from './components/LinkRow';

const PROMISES = [
  { icon: 'phone-portrait-outline', title: 'Works on your device', subtitle: 'No sign-up, and no CampusIQ server' },
  { icon: 'shield-checkmark-outline', title: 'You approve every AI change', subtitle: 'Nothing is saved before you check it' },
  { icon: 'key-outline', title: 'Your own AI', subtitle: 'With your Google key, or on your computer' },
] as const;

export function AboutScreen() {
  const router = useRouter();
  return (
    <Screen title="About" contentStyle={styles.content}>
      <View style={styles.intro}>
        <Image source={logo} style={styles.logo} contentFit="contain" accessibilityLabel="CampusIQ logo" />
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
        <ListRow title="Licence" value="MIT, open source" />
      </RowGroup>
      <InfoSections title="More about it" sections={ABOUT_SECTIONS} />
      <Section footnote="CampusIQ is not an official college system.">
        <RowGroup>
          <ListRow title="Privacy" onPress={() => router.push('/privacy-policy')} />
          <LinkRow title="User manual" url={`${REPOSITORY}/blob/main/docs/USER_MANUAL.md`} />
          <LinkRow title="Report a problem or idea" url={`${REPOSITORY}/issues`} />
          <LinkRow title="Latest Android, iOS and web release" url={`${REPOSITORY}/releases/latest`} />
          <LinkRow title="Source code" url={REPOSITORY} />
        </RowGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: layout.gutter - layout.cardGutter },
  logo: { width: 64, height: 64 },
  name: { flex: 1, minWidth: 0 },
});
