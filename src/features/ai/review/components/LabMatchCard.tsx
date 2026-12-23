import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { LabMatch } from '../reviewProblems';

interface LabMatchCardProps {
  match: LabMatch;
  onConfirm: () => void;
  /** Opens the class to choose another subject. */
  onCorrect: () => void;
}

/** One question for all classes with the same lab label. */
export function LabMatchCard({ match: { label, subject, count }, onConfirm, onCorrect }: LabMatchCardProps) {
  return (
    <Card style={styles.card}>
      <View>
        <Text variant="bodySemiBold">{`Is “${label}” part of ${subject}?`}</Text>
        <Text variant="small" tone="secondary">
          {count === 1 ? 'Used in one class' : `Used in ${count} classes`}
        </Text>
      </View>
      <View style={styles.buttons}>
        <Button label="Yes" variant="secondary" size="sm" onPress={onConfirm} />
        <Button label="No, choose another" variant="secondary" size="sm" onPress={onCorrect} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
