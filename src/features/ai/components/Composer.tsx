import React, { useState, type RefObject } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { ActionMenu, Chip, IconButton, Text, type MenuAction } from '@/components/ui';
import ChatPasteWrapper from '@/platform/ChatPasteWrapper';
import { maxFontScale, MIN_TOUCH, spacing, useTheme } from '@/theme';
import { useComposerInput } from '../hooks/useComposerInput';
import { MAX_QUESTION_LENGTH } from '../messages';
import type { ChatPhoto } from '../photos/chatPhoto';
import { extractPastedPhoto } from '../photos/extractPastedPhoto';
import { PHOTO_TASKS, type PhotoTaskName } from '../starters';
import { HideKeyboardBar, KEYBOARD_BAR_ID } from './HideKeyboardBar';
import { PhotoPreview } from './PhotoPreview';

interface ComposerProps {
  inputRef: RefObject<TextInput | null>;
  text: string;
  onChangeText: (text: string) => void;
  photo: ChatPhoto | null;
  onChangePhoto: (photo: ChatPhoto | null) => void;
  onPickPhoto: () => void;
  onPhotoError: (message: string) => void;
  onPhotoTask: (task: PhotoTaskName) => void;
  canChangeData: boolean;
  onToggleChanges: () => void;
  isAnswering: boolean;
  onSend: () => void;
  onStop: () => void;
}

/** One line to write on. Everything that can be added to it is behind the plus. */
export function Composer({ inputRef, text, onChangeText, photo, onChangePhoto, onPickPhoto, onPhotoError, onPhotoTask, canChangeData, onToggleChanges, isAnswering, onSend, onStop }: ComposerProps) {
  const { colors, textStyles } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const length = text.trim().length;
  const isTooLong = length > MAX_QUESTION_LENGTH;
  const canSend = !isAnswering && !isTooLong && (length > 0 || photo !== null);
  const send = () => {
    if (canSend) onSend();
  };
  const input = useComposerInput(inputRef, text, send);

  const changeText = (next: string) => {
    const pasted = extractPastedPhoto(next);
    onChangeText(pasted.text);
    if (pasted.photo) onChangePhoto(pasted.photo);
  };

  const additions: MenuAction[] = [
    { label: 'Add a Photo', icon: 'image-outline', onPress: onPickPhoto },
    { label: PHOTO_TASKS.timetable.title, icon: PHOTO_TASKS.timetable.icon, onPress: () => onPhotoTask('timetable') },
    { label: PHOTO_TASKS.marksheet.title, icon: PHOTO_TASKS.marksheet.icon, onPress: () => onPhotoTask('marksheet') },
    ...(canChangeData ? [] : [{ label: 'Change My Data', description: 'Write what to change, then check it', icon: 'flash-outline' as const, onPress: onToggleChanges }]),
  ];

  return (
    <View style={styles.composer}>
      {photo ? <PhotoPreview photo={photo} onRemove={() => onChangePhoto(null)} /> : null}
      {canChangeData ? (
        <View style={styles.mode}>
          <Chip icon="close" label="Can Change My Data" selected onPress={onToggleChanges} />
        </View>
      ) : null}
      <View style={styles.line}>
        <IconButton icon="add" label="Add a Photo or a Change" variant="filled" onPress={() => setMenuOpen(true)} disabled={isAnswering} />
        <View style={[styles.field, { backgroundColor: colors.surfaceMuted }]}>
          <ChatPasteWrapper disabled={isAnswering} onImage={onChangePhoto} onError={onPhotoError}>
            <TextInput
              {...input}
              ref={inputRef}
              accessibilityLabel="Message CampusIQ"
              inputAccessoryViewID={KEYBOARD_BAR_ID}
              maxFontSizeMultiplier={maxFontScale}
              multiline
              numberOfLines={1}
              placeholder="Ask anything"
              placeholderTextColor={colors.textTertiary}
              value={text}
              onChangeText={changeText}
              style={[textStyles.body, styles.input, { color: colors.textPrimary }]}
            />
          </ChatPasteWrapper>
          {isAnswering ? (
            <IconButton icon="stop" label="Stop" onPress={onStop} color={colors.onPrimary} style={[styles.send, { backgroundColor: colors.primary }]} />
          ) : (
            <IconButton icon="arrow-up" label="Send" onPress={send} disabled={!canSend} color={canSend ? colors.onPrimary : undefined} style={[styles.send, { backgroundColor: canSend ? colors.primary : 'transparent' }]} />
          )}
        </View>
      </View>
      {isTooLong ? (
        <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
          {`Shorten this by ${length - MAX_QUESTION_LENGTH} characters to send it.`}
        </Text>
      ) : null}
      <ActionMenu visible={menuOpen} onClose={() => setMenuOpen(false)} title="Add to This Chat" actions={additions} />
      <HideKeyboardBar />
    </View>
  );
}

/** The send button sits inside the field, which is this much taller. */
const FIELD_INSET = 3;

const styles = StyleSheet.create({
  composer: { gap: spacing.sm },
  mode: { flexDirection: 'row' },
  line: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  field: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'flex-end', borderRadius: MIN_TOUCH / 2 + FIELD_INSET, borderCurve: 'continuous', paddingLeft: spacing.lg, paddingRight: FIELD_INSET },
  /** About five lines, then the text scrolls inside. */
  input: { width: '100%', minWidth: 0, minHeight: MIN_TOUCH + FIELD_INSET * 2, maxHeight: 132, paddingTop: 13, paddingBottom: 13, textAlignVertical: 'top' },
  send: { marginBottom: FIELD_INSET },
});
