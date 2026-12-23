import React from 'react';
import { SwipeBackWrapper } from '@/components/navigation/SwipeBackWrapper';
import AttendanceScreen from '@/features/attendance/AttendanceScreen';

export default function AttendanceRoute() {
  return (
    <SwipeBackWrapper>
      <AttendanceScreen />
    </SwipeBackWrapper>
  );
}
