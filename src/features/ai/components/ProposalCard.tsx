import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Text } from '@/components/ui';
import { spacing } from '@/theme';
import type { Proposal } from '../messages';
import { describeContents, getResultPlace } from '../review/reviewSections';

/** Leads from an answer to checking its changes, and from saved changes to where they can be seen. */
export function ProposalCard({ proposal: { draft, isSaved }, onReview }: { proposal: Proposal; onReview: () => void }) {
  const router = useRouter();
  const place = getResultPlace(draft);
  if (isSaved && !place) return null;
  return (
    <Card style={styles.card}>
      <View>
        <Text variant="bodySemiBold">{describeContents(draft)}</Text>
        <Text variant="small" tone={isSaved ? 'success' : 'secondary'}>
          {isSaved ? 'Saved' : 'Not saved yet'}
        </Text>
      </View>
      {isSaved && place ? <Button label={place.label} variant="secondary" block onPress={() => router.push(place.href)} /> : <Button label="Check the changes" block onPress={onReview} />}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
});
