import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { CLOUD_MODEL, LOCAL_MODEL } from '@/features/ai/services/aiService';
import { spacing } from '@/theme';

const STEPS = [
  `Install Ollama on your computer and download the model with: ollama pull ${LOCAL_MODEL}`,
  'Let Ollama accept connections from your network by starting it with OLLAMA_HOST=0.0.0.0:11434.',
  "Find your computer's Wi-Fi address in its network settings, such as 192.168.1.52, and enter it here. \"localhost\" won't work from a phone.",
  'Keep the computer awake, and both devices on the same trusted Wi-Fi. The address can change when you switch networks.',
] as const;

export function LocalModelHelp() {
  return (
    <View style={styles.steps}>
      {STEPS.map((step, index) => (
        <View key={step} style={styles.step}>
          <Text tone="secondary">{index + 1}.</Text>
          <Text tone="secondary" selectable style={styles.text}>
            {step}
          </Text>
        </View>
      ))}
      <Text variant="small" tone="secondary" selectable>
        {`Testing only reads the list of installed models. Local model: ${LOCAL_MODEL}. Google model: ${CLOUD_MODEL}.`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { gap: spacing.md },
  step: { flexDirection: 'row', gap: spacing.sm },
  text: { flex: 1 },
});
