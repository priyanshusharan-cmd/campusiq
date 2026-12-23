import { Tabs } from 'expo-router';
import React from 'react';
import { CustomTabBar } from '@/components/navigation/CustomTabBar';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false, lazy: true }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="schedule" options={{ title: 'Timetable' }} />
      <Tabs.Screen name="campus-ai" options={{ title: 'Ask' }} />
      <Tabs.Screen name="attendance" options={{ title: 'Attendance' }} />
      <Tabs.Screen name="gpa" options={{ title: 'Grades' }} />
    </Tabs>
  );
}
