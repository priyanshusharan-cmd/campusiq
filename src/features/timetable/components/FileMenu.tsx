import React, { useState } from 'react';
import { ActionMenu, IconButton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useTimetableFile } from '../hooks/useTimetableFile';

/** Shares the timetable as a file, or replaces it with one. */
export function FileMenu() {
  const { colors } = useTheme();
  const { shareTimetable, importTimetable } = useTimetableFile();
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton icon="ellipsis-horizontal" label="Share or import timetable" color={colors.textSecondary} onPress={() => setOpen(true)} />
      <ActionMenu
        visible={open}
        onClose={() => setOpen(false)}
        title="Timetable file"
        message="Classmates in the same semester can import your file."
        actions={[
          { label: 'Share my timetable', description: 'Your subjects and classes, without attendance or marks', icon: 'share-outline', onPress: shareTimetable },
          { label: 'Import a timetable', description: "Replaces this semester's subjects and classes", icon: 'download-outline', onPress: importTimetable },
        ]}
      />
    </>
  );
}
