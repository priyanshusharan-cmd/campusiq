import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ActionMenu, AddButton } from '@/components/ui';
import { useTimetableFile } from '../hooks/useTimetableFile';

/** One plus for everything that fills the timetable, and for passing it on. */
export function AddMenu({ onAddClass }: { onAddClass: () => void }) {
  const router = useRouter();
  const { shareTimetable, importTimetable } = useTimetableFile();
  const [open, setOpen] = useState(false);

  return (
    <>
      <AddButton label="Add to your timetable" onPress={() => setOpen(true)} />
      <ActionMenu
        visible={open}
        onClose={() => setOpen(false)}
        title="Your timetable"
        actions={[
          { label: 'Add a class', icon: 'add-outline', onPress: onAddClass },
          { label: 'Read it from a photo', description: 'AI reads it and you check the result', icon: 'camera-outline', onPress: () => router.push('/timetable-photo') },
          { label: "Import a classmate's timetable", description: "Replaces this semester's subjects and classes", icon: 'download-outline', onPress: importTimetable },
          { label: 'Share my timetable', description: 'Your subjects and classes, without attendance or marks', icon: 'share-outline', onPress: shareTimetable },
        ]}
      />
    </>
  );
}
