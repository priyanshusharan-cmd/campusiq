import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { PROVIDER_LABELS, type ChatMessage } from '../messages';
import { AssistantActivity } from './AssistantActivity';
import { AssistantAnswer } from './AssistantAnswer';
import { ProposalCard } from './ProposalCard';

interface AssistantMessageProps {
  message: ChatMessage;
  /** Present on the last answer when it can be asked again. */
  onRetry?: () => void;
  onReview: () => void;
}

export function AssistantMessage({ message, onRetry, onReview }: AssistantMessageProps) {
  const router = useRouter();
  const setUp = () => router.push('/settings/assistant');
  const { content, provider, status, notice, proposal, pending, failed } = message;
  return (
    <View style={styles.message}>
      <View style={styles.text}>
        {provider ? (
          <Text variant="smallSemiBold" tone="secondary">
            {PROVIDER_LABELS[provider]}
          </Text>
        ) : null}
        {pending && status ? <AssistantActivity status={status} /> : null}
        {content ? <AssistantAnswer content={content} /> : null}
        {notice ? (
          <Text variant="small" tone="secondary">
            {notice}
          </Text>
        ) : null}
      </View>
      {proposal ? <ProposalCard proposal={proposal} onReview={onReview} /> : null}
      {!failed && notice && provider === 'calculations' ? <Button label="Set up Gemma" variant="quiet" size="sm" onPress={setUp} style={styles.setUp} /> : null}
      {failed && onRetry ? (
        <View style={styles.buttons}>
          <Button label="Try again" icon="refresh-outline" variant="secondary" size="sm" onPress={onRetry} />
          <Button label="Set up Gemma" variant="quiet" size="sm" onPress={setUp} />
        </View>
      ) : null}
    </View>
  );
}

const inset = layout.gutter - layout.cardGutter;

const styles = StyleSheet.create({
  message: { gap: spacing.md },
  /** Answers have no card, so their text lines up with the title. */
  text: { gap: 6, paddingHorizontal: inset },
  /** The label, not the padding around it, lines up with the text. */
  setUp: { marginLeft: inset - spacing.lg },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, paddingHorizontal: inset },
});
