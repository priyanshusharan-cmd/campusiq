import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton, Text } from '@/components/ui';
import { useTopInset } from '@/hooks/useTopInset';
import { useDrawerStore } from '@/stores';
import { layout, spacing, useTheme } from '@/theme';
import { MenuContent } from './components/MenuContent';

/** The menu that slides in from the left on phones. */
export default function MoreScreen() {
  const { colors } = useTheme();
  const topInset = useTopInset();
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const closeDrawer = useDrawerStore((s) => s.closeDrawer);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: topInset, paddingBottom: bottom + spacing['2xl'] }}>
      <View style={styles.header}>
        <Text variant="h1" heading style={styles.title}>
          Menu
        </Text>
        <IconButton icon="close" label="Close Menu" variant="filled" onPress={closeDrawer} />
      </View>
      <View style={styles.content}>
        <MenuContent
          onOpen={(href) => {
            closeDrawer();
            router.push(href);
          }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingLeft: layout.gutter, paddingRight: layout.cardGutter, paddingBottom: spacing.lg },
  title: { flex: 1 },
  content: { paddingHorizontal: layout.cardGutter },
});
