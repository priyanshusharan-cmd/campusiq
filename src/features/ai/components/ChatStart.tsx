import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { ListRow, RowGroup, Section, Text } from '@/components/ui';
import { layout, spacing } from '@/theme';
import { describeChatTime, type SavedChat } from '../chats/savedChat';
import { PHOTO_TASKS, STARTER_QUESTIONS, type PhotoTaskName } from '../starters';

interface ChatStartProps {
  /** False until a model is set up. Only simple questions can be answered then. */
  hasModel: boolean;
  /** Past chats to continue. */
  recent: readonly SavedChat[];
  onOpenChat: (chat: SavedChat) => void;
  onShowChats: () => void;
  onAsk: (text: string) => void;
  onPhotoTask: (task: PhotoTaskName) => void;
  onSetUp: () => void;
}

const TASKS: readonly PhotoTaskName[] = ['timetable', 'marksheet'];

/** An empty chat: what can be asked, one tap away. */
export function ChatStart({ hasModel, recent, onOpenChat, onShowChats, onAsk, onPhotoTask, onSetUp }: ChatStartProps) {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.start}>
      <Text tone="secondary" style={styles.intro}>
        Ask about your classes, attendance and grades, or anything else you study.
      </Text>
      <RowGroup>
        {STARTER_QUESTIONS.map(({ text, icon }) => (
          <ListRow key={text} icon={icon} title={text} onPress={() => onAsk(text)} />
        ))}
      </RowGroup>
      <RowGroup>
        {TASKS.map((task) => (
          <ListRow key={task} icon={PHOTO_TASKS[task].icon} title={PHOTO_TASKS[task].title} onPress={() => onPhotoTask(task)} />
        ))}
      </RowGroup>
      {recent.length > 0 ? (
        <Section title="Past chats" action={{ label: 'See all', onPress: onShowChats }}>
          <RowGroup>
            {recent.map((chat) => (
              <ListRow key={chat.id} icon="chatbubble-ellipses-outline" title={chat.title} subtitle={describeChatTime(chat.updatedAt)} onPress={() => onOpenChat(chat)} />
            ))}
          </RowGroup>
        </Section>
      ) : null}
      {hasModel ? null : (
        <RowGroup>
          <ListRow icon="key-outline" title="Set up AI" subtitle="Needed for photos and open questions" onPress={onSetUp} />
        </RowGroup>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  start: { gap: spacing.lg, paddingBottom: spacing['2xl'] },
  intro: { paddingHorizontal: layout.gutter - layout.cardGutter },
});
