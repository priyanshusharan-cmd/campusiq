import React from 'react';
import { SwipeBackWrapper } from '@/components/navigation/SwipeBackWrapper';
import GradesScreen from '@/features/academics/GradesScreen';

export default function GradesRoute() {
  return (
    <SwipeBackWrapper>
      <GradesScreen />
    </SwipeBackWrapper>
  );
}
