import { useRouter } from 'expo-router';
import React from 'react';
import { Screen } from '@/components/ui';
import { MenuContent } from './components/MenuContent';

/** The same menu as a page, for the desktop layout. */
export function MorePage() {
  const router = useRouter();
  return (
    <Screen title="More">
      <MenuContent onOpen={(href) => router.push(href)} />
    </Screen>
  );
}
