import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui';
import { radius, spacing, useTheme } from '@/theme';
import { parseAnswer, type AnswerBlock } from '../services/answerFormat';
import { AnswerTable } from './AnswerTable';
import { AnswerText, MONOSPACE } from './AnswerText';

function Block({ block }: { block: AnswerBlock }) {
  const { colors } = useTheme();
  switch (block.kind) {
    case 'table':
      return <AnswerTable headers={block.headers} rows={block.rows} />;
    case 'code':
      return (
        <ScrollView horizontal style={[styles.code, { backgroundColor: colors.surfaceMuted }]}>
          <Text variant="small" selectable style={styles.codeText}>
            {block.text}
          </Text>
        </ScrollView>
      );
    case 'list':
      return (
        <View style={styles.item}>
          <Text tone="secondary" style={styles.marker}>
            {block.marker}
          </Text>
          <AnswerText text={block.text} style={styles.itemText} />
        </View>
      );
    case 'quote':
      return <AnswerText text={block.text} tone="secondary" style={[styles.quote, { borderLeftColor: colors.border }]} />;
    case 'heading':
      return <AnswerText variant="bodySemiBold" text={block.text} heading />;
    default:
      return <AnswerText text={block.text} />;
  }
}

/** An answer with headings, lists, quotes, code and tables. */
export function AssistantAnswer({ content }: { content: string }) {
  const blocks = useMemo(() => parseAnswer(content), [content]);
  return (
    <View style={styles.blocks}>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: 10 },
  item: { flexDirection: 'row' },
  marker: { minWidth: 24 },
  itemText: { flex: 1, minWidth: 0 },
  quote: { borderLeftWidth: 3, paddingLeft: spacing.md },
  code: { borderRadius: radius.md, padding: spacing.md, flexGrow: 0 },
  codeText: { fontFamily: MONOSPACE },
});
