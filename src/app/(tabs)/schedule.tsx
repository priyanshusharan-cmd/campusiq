import React from 'react';
import { SwipeBackWrapper } from '@/components/navigation/SwipeBackWrapper';
import TimetableScreen from '@/features/timetable/TimetableScreen';

export default function TimetableRoute() {
  return (
    <SwipeBackWrapper>
      <TimetableScreen />
    </SwipeBackWrapper>
  );
}
