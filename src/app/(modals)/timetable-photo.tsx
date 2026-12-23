import React from 'react';
import { AssistantScreen } from '@/features/ai/AssistantScreen';
import { useRouter } from '@/platform/router';

/** Reads the timetable from a photo, then returns to where the student came from. */
export default function TimetablePhotoRoute() {
  const router = useRouter();
  return <AssistantScreen photoTask={{ name: 'timetable', onLeave: router.back }} />;
}
