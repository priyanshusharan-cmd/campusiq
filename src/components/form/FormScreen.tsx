import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Screen, shieldTaps, Text } from '@/components/ui';
import { useLayout } from '@/hooks/useLayout';
import { layout, spacing } from '@/theme';

interface FormScreenProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  onSubmit: () => void;
  /** A second way to save, such as staying to add the next one. */
  another?: { label: string; onPress: () => void };
  /** The first thing to fix, repeated next to the button because its field may be out of view. */
  problem?: string;
  /** Shown at the end of the form when editing. */
  remove?: { label: string; onPress: () => void };
  children: React.ReactNode;
}

/** The frame shared by the forms that add or edit one thing. */
export function FormScreen({ title, subtitle, submitLabel, onSubmit, another, problem, remove, children }: FormScreenProps) {
  const { isWide } = useLayout();
  const submit = () => {
    shieldTaps();
    onSubmit();
  };
  return (
    <Screen
      title={title}
      subtitle={subtitle}
      footer={
        <>
          {problem ? (
            <Text variant="small" tone="danger" accessibilityLiveRegion="polite">
              {problem}
            </Text>
          ) : null}
          <Button label={submitLabel} size="lg" block onPress={submit} />
          {another ? <Button label={another.label} variant="secondary" block onPress={another.onPress} /> : null}
        </>
      }
    >
      <View style={[styles.fields, isWide ? null : styles.inset]}>
        {children}
        {remove ? <Button label={remove.label} icon="trash-outline" variant="danger" onPress={remove.onPress} style={styles.remove} /> : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.xl },
  /** Fields have no card around them, so they line up with the title. */
  inset: { paddingHorizontal: layout.gutter - layout.cardGutter },
  remove: { marginTop: spacing.sm },
});
