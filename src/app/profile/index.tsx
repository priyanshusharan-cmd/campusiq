import { useLocalSearchParams } from 'expo-router';
import React from 'react';
import { EditProfileScreen } from '@/features/profile/EditProfileScreen';
import { ProfileScreen } from '@/features/profile/ProfileScreen';

export default function ProfileRoute() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  return edit === '1' ? <EditProfileScreen /> : <ProfileScreen />;
}
