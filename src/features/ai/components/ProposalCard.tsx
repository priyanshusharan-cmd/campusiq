import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { AcademicActionDraft } from '../services/actionDraft';
import { describeContents } from '../review/reviewSections';

/** Leads from an answer to checking its changes. Once they are saved, the answer itself says so. */
export function ProposalCard({ draft, onReview }: { draft: AcademicActionDraft; onReview: () => void }) {
  return (
    <Card style={styles.card}>
      <View>
        <Text variant="bodySemiBold">{describeContents(draft)}</Text>
        <Text variant="small" tone="secondary">
          Not saved yet
        </Text>
      </View>
      <Button label="Check the changes" block onPress={onReview} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
