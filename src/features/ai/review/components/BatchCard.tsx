import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@/components/ui';
import { spacing } from '@/theme';

interface BatchCardProps {
  batches: readonly string[];
  onChoose: (batch: string) => void;
}

/** Some labs run at the same time for different batches. One answer settles all of them. */
export function BatchCard({ batches, onChoose }: BatchCardProps) {
  return (
    <Card style={styles.card}>
      <View>
        <Text variant="bodySemiBold">Which batch are you in?</Text>
        <Text variant="small" tone="secondary">
          Some labs run at the same time for different batches. Only yours are added.
        </Text>
      </View>
      <View style={styles.buttons}>
        {batches.map((batch) => (
          <Button key={batch} label={`Batch ${batch}`} variant="secondary" size="sm" onPress={() => onChoose(batch)} />
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
