import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { describeRecords } from '@/features/settings/data/restoreBackup';
import { useAutomaticCopies } from '@/features/settings/hooks/useAutomaticCopies';
import { useRestoreBackup } from '@/features/settings/hooks/useRestoreBackup';
import { formatDate } from '@/lib/dateUtils';
import { radius, spacing, useTheme } from '@/theme';

/** Offered once, and only when this device still has a backup. "Skip" ends it. */
export function RestoreOffer() {
  const { colors } = useTheme();
  const router = useRouter();
  const [isSkipped, setSkipped] = useState(false);
  const copies = useAutomaticCopies();
  const restore = useRestoreBackup(() => router.replace('/(tabs)'));
  const latest = copies?.at(0);
  if (!latest || isSkipped) return null;

  return (
    <View style={[styles.offer, { backgroundColor: colors.surfaceMuted }]}>
      <Text variant="h3" heading>Backup found</Text>
      <Text tone="secondary">{`From ${formatDate(latest.date)}, with ${describeRecords(latest.backup)}.`}</Text>
      <View style={styles.actions}>
        <Button label="Restore" onPress={() => void restore.fromCopy(latest.backup)} />
        <Button label="Skip" variant="secondary" onPress={() => setSkipped(true)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  offer: { borderRadius: radius.card, borderCurve: 'continuous', padding: spacing.lg, gap: spacing.xs },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
});
