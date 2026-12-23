import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Button, Chip, IconButton, Text } from '@/components/ui';
import ChatPasteWrapper from '@/platform/ChatPasteWrapper';
import { maxFontScale, spacing, useTheme } from '@/theme';
import { useComposerInput } from '../hooks/useComposerInput';
import { MAX_QUESTION_LENGTH } from '../messages';
import type { ChatPhoto } from '../photos/chatPhoto';
import { extractPastedPhoto } from '../photos/extractPastedPhoto';
import { HideKeyboardBar, KEYBOARD_BAR_ID } from './HideKeyboardBar';
import { PhotoPreview } from './PhotoPreview';

interface ComposerProps {
  text: string;
  onChangeText: (text: string) => void;
  photo: ChatPhoto | null;
  onChangePhoto: (photo: ChatPhoto | null) => void;
  onPickPhoto: () => void;
  onPhotoError: (message: string) => void;
  canChangeData: boolean;
  onToggleChanges: () => void;
  isAnswering: boolean;
  onSend: () => void;
  onStop: () => void;
}

export function Composer({ text, onChangeText, photo, onChangePhoto, onPickPhoto, onPhotoError, canChangeData, onToggleChanges, isAnswering, onSend, onStop }: ComposerProps) {
  const { colors, textStyles } = useTheme();
  const [focused, setFocused] = useState(false);
  const length = text.trim().length;
  const isTooLong = length > MAX_QUESTION_LENGTH;
  const canSend = !isAnswering && !isTooLong && (length > 0 || photo !== null);
  const send = () => {
    if (canSend) onSend();
  };
  const input = useComposerInput(text, send);

  const changeText = (next: string) => {
    const pasted = extractPastedPhoto(next);
    onChangeText(pasted.text);
    if (pasted.photo) onChangePhoto(pasted.photo);
  };

  return (
    <View style={styles.composer}>
      {photo ? <PhotoPreview photo={photo} onRemove={() => onChangePhoto(null)} /> : null}
      <View style={[styles.field, { borderColor: focused ? colors.primary : colors.border }]}>
        <ChatPasteWrapper disabled={isAnswering} onImage={onChangePhoto} onError={onPhotoError}>
          <TextInput
            {...input}
            accessibilityLabel="Message CampusIQ"
            inputAccessoryViewID={KEYBOARD_BAR_ID}
            maxFontSizeMultiplier={maxFontScale}
            multiline
            numberOfLines={1}
            placeholder="Ask anything"
            placeholderTextColor={colors.textTertiary}
            value={text}
            onChangeText={changeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            style={[textStyles.body, styles.input, { color: colors.textPrimary }]}
          />
        </ChatPasteWrapper>
      </View>
      {isTooLong ? (
        <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
          {`Shorten this by ${length - MAX_QUESTION_LENGTH} characters to send it.`}
        </Text>
      ) : null}
      <View style={styles.tools}>
        <IconButton icon="image-outline" label={photo ? 'Choose another photo' : 'Add a photo'} onPress={onPickPhoto} disabled={isAnswering} style={styles.photoButton} />
        <Chip icon="flash-outline" label="Change my data" selected={canChangeData} onPress={onToggleChanges} />
        <View style={styles.spacer} />
        {isAnswering ? (
          <Button label="Stop" icon="stop-outline" variant="secondary" size="sm" onPress={onStop} />
        ) : (
          <IconButton icon="arrow-up" label="Send" onPress={send} disabled={!canSend} color={canSend ? colors.onPrimary : undefined} style={{ backgroundColor: canSend ? colors.primary : colors.surfaceMuted }} />
        )}
      </View>
      <HideKeyboardBar />
    </View>
  );
}

const styles = StyleSheet.create({
  composer: { gap: spacing.sm },
  field: { flexDirection: 'row', borderWidth: 1.5, borderRadius: 22, borderCurve: 'continuous', paddingHorizontal: spacing.lg },
  /** About five lines, then the text scrolls inside. */
  input: { flex: 1, minWidth: 0, maxHeight: 132, paddingTop: 11, paddingBottom: 11, textAlignVertical: 'top' },
  tools: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  photoButton: { marginLeft: -11 },
  spacer: { flex: 1 },
});
