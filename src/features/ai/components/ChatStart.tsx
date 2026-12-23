import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Logo, Text } from '@/components/ui';
import { useProfileStore } from '@/stores';
import { layout, MIN_TOUCH, spacing } from '@/theme';
import { STARTER_QUESTIONS } from '../starters';

interface ChatStartProps {
  /** The student has begun to write, so the ideas make room. */
  isWriting: boolean;
  /** Puts a suggestion in the message field, where it can still be changed. */
  onSuggest: (text: string) => void;
}

/** A new chat: a few ideas in quiet text under the title, and a greeting. */
export function ChatStart({ isWriting, onSuggest }: ChatStartProps) {
  const firstName = useProfileStore((s) => s.profile?.name?.trim().split(/\s+/)[0]);
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      {isWriting ? null : (
        <View style={styles.ideas}>
          {STARTER_QUESTIONS.map((text) => (
            <Pressable key={text} accessibilityRole="button" accessibilityHint="Puts this question in the message field" onPress={() => onSuggest(text)} style={({ pressed }) => [styles.idea, pressed ? styles.pressed : null]}>
              <Text tone="secondary">{text}</Text>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.greeting}>
        <Logo size={56} />
        <Text variant="h2" align="center" heading>
          {firstName ? `Hi ${firstName}, what do you want to know?` : 'What do you want to know?'}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  /** Lines up with the title above. */
  ideas: { paddingHorizontal: layout.gutter - layout.cardGutter },
  idea: { minHeight: MIN_TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
  pressed: { opacity: 0.6 },
  greeting: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing['2xl'] },
});
