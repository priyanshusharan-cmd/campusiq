import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { spacing } from '@/theme';
import type { useFollowLatest } from '../hooks/useFollowLatest';
import type { ChatMessage } from '../messages';
import { AssistantMessage } from './AssistantMessage';
import { UserMessage } from './UserMessage';

interface MessageListProps {
  messages: readonly ChatMessage[];
  scrollProps: ReturnType<typeof useFollowLatest>['scrollProps'];
  onRetry: () => void;
  onReview: (messageId: string) => void;
}

export function MessageList({ messages, scrollProps, onRetry, onReview }: MessageListProps) {
  return (
    <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={styles.list}>
      {messages.map((message, index) =>
        message.role === 'user' ? (
          <UserMessage key={message.id} message={message} />
        ) : (
          <AssistantMessage key={message.id} message={message} onRetry={index === messages.length - 1 ? onRetry : undefined} onReview={() => onReview(message.id)} />
        ),
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing['2xl'], paddingBottom: spacing['2xl'] },
});
