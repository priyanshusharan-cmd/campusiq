import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { spacing } from '@/theme';
import type { useFollowLatest } from '../hooks/useFollowLatest';
import type { ChatMessage } from '../messages';
import { AssistantMessage } from './AssistantMessage';
import { UserMessage } from './UserMessage';

interface MessageListProps {
  messages: readonly ChatMessage[];
  scrollProps: ReturnType<typeof useFollowLatest>['scrollProps'];
  /** Told where the latest question starts, so that it stays in view. */
  onQuestionTop: (top: number) => void;
  onRetry: () => void;
  onReview: (messageId: string) => void;
}

export function MessageList({ messages, scrollProps, onQuestionTop, onRetry, onReview }: MessageListProps) {
  const lastQuestion = messages.findLastIndex((message) => message.role === 'user');
  return (
    <ScrollView {...scrollProps} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentContainerStyle={styles.list}>
      {messages.map((message, index) =>
        message.role === 'user' ? (
          <View key={message.id} onLayout={index === lastQuestion ? ({ nativeEvent }) => onQuestionTop(nativeEvent.layout.y) : undefined}>
            <UserMessage message={message} />
          </View>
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
