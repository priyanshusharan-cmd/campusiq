import React from 'react';
import { StyleSheet, View } from 'react-native';
import { IconButton, ListRow } from '@/components/ui';
import { PROVIDERS } from '@/features/ai/providers/catalog';
import type { AiProviderId } from '@/lib/aiProviders';
import { spacing } from '@/theme';

interface ProviderRowProps {
  id: AiProviderId;
  /** Its place among those that answer, from 1. Undefined while it can't answer. */
  place?: number;
  status: string;
  onOpen: () => void;
  canMove: { up: boolean; down: boolean };
  onMove: (by: -1 | 1) => void;
}

/** One AI provider: tap it to set it up, or move it in the order. */
export function ProviderRow({ id, place, status, onOpen, canMove, onMove }: ProviderRowProps) {
  const { name, icon } = PROVIDERS[id];
  return (
    <View style={styles.row}>
      <View style={styles.main}>
        <ListRow icon={icon} title={name} subtitle={place ? `${PLACES[place - 1]}, ${status}` : status.charAt(0).toUpperCase() + status.slice(1)} trailing={<View />} onPress={onOpen} />
      </View>
      <IconButton icon="chevron-up" label={`Ask ${name} earlier`} onPress={() => onMove(-1)} disabled={!canMove.up} />
      <IconButton icon="chevron-down" label={`Ask ${name} later`} onPress={() => onMove(1)} disabled={!canMove.down} />
    </View>
  );
}

const PLACES = ['Asked first', 'Asked second', 'Asked third', 'Asked last'] as const;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: spacing.sm },
  main: { flex: 1, minWidth: 0 },
});
