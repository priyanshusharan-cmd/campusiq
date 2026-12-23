import React, { useState } from 'react';
import { ActionMenu, IconButton } from '@/components/ui';
import { useTheme } from '@/theme';
import { useTimetableFile } from '../hooks/useTimetableFile';

interface FileMenuProps {
  /** Marks the whole day that is showing. Left out where no single day is showing. */
  onMarkDay?: () => void;
}

/** What applies to the timetable as a whole: a whole day, or the file to share or import. */
export function FileMenu({ onMarkDay }: FileMenuProps) {
  const { colors } = useTheme();
  const { shareTimetable, importTimetable } = useTimetableFile();
  const [open, setOpen] = useState(false);

  return (
    <>
      <IconButton icon="ellipsis-horizontal" label="More for this timetable" color={colors.textSecondary} onPress={() => setOpen(true)} />
      <ActionMenu
        visible={open}
        onClose={() => setOpen(false)}
        title="Timetable"
        message="Classmates in the same semester can import your file."
        actions={[
          ...(onMarkDay ? [{ label: 'Mark the whole day', description: 'Attended, missed, a holiday or an exam day', icon: 'calendar-outline' as const, onPress: onMarkDay }] : []),
          { label: 'Share my timetable', description: 'Your subjects and classes, without attendance or marks', icon: 'share-outline', onPress: shareTimetable },
          { label: 'Import a timetable', description: "Replaces this semester's subjects and classes", icon: 'download-outline', onPress: importTimetable },
        ]}
      />
    </>
  );
}
