import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Chip, Logo, Text } from '@/components/ui';
import { useProfileStore } from '@/stores';
import { layout, spacing } from '@/theme';
import { STARTER_QUESTIONS } from '../starters';

interface ChatStartProps {
  /** Puts a suggestion in the message field, where it can still be changed. */
  onSuggest: (text: string) => void;
}

/** A new chat: a greeting, and a few ideas right above the message field. */
export function ChatStart({ onSuggest }: ChatStartProps) {
  const firstName = useProfileStore((s) => s.profile?.name?.trim().split(/\s+/)[0]);
  return (
    <>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.greeting}>
        <Logo size={56} />
        <Text variant="h2" align="center" heading>
          {firstName ? `Hi ${firstName}, what do you want to know?` : 'What do you want to know?'}
        </Text>
      </ScrollView>
      <View style={styles.bleed}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.suggestions}>
          {STARTER_QUESTIONS.map((text) => (
            <Chip key={text} label={text} onPress={() => onSuggest(text)} />
          ))}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  greeting: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, padding: spacing['2xl'] },
  /** The suggestions scroll from edge to edge. */
  bleed: { marginHorizontal: -layout.cardGutter },
  suggestions: { gap: spacing.sm, paddingHorizontal: layout.gutter, paddingBottom: spacing.md },
});
