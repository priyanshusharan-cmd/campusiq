import { useRouter } from 'expo-router';
import React from 'react';
import { Button } from '@/components/ui';
import { loadDemoData } from '@/platform/demoData.web';

/** Opens the app with sample data, the same as visiting `/?demo=1`. */
export function SampleDataLink() {
  const router = useRouter();
  const open = () => {
    loadDemoData();
    router.replace('/(tabs)');
  };
  return <Button label="Try Sample Data" variant="secondary" size="sm" onPress={open} />;
}
