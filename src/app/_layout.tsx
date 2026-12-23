import { Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold, useFonts } from '@expo-google-fonts/figtree';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { LogBox, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { TapShield, ToastHost } from '@/components/ui';
import MoreScreen from '@/features/more/MoreScreen';
import { useAutomaticBackup } from '@/features/settings/hooks/useAutomaticBackup';
import { AppLockGate } from '@/features/security/AppLockGate';
import { useStoresHydrated } from '@/hooks/useAppReady';
import { useLayout } from '@/hooks/useLayout';
import { Alert } from '@/platform/alert';
import { Drawer } from '@/platform/Drawer';
import { WebShell } from '@/platform/WebShell';
import { useDrawerStore } from '@/stores';
import { setStorageErrorListener } from '@/stores/storage';
import { ThemeProvider, useTheme } from '@/theme';
import { setupNotificationListeners } from '@/utils/notificationListeners';
// The router shows this one when any screen fails.
export { CrashScreen as ErrorBoundary } from '@/features/crash/CrashScreen';

// Expo Go prints these for push notifications, which the app does not use.
LogBox.ignoreLogs(['expo-notifications: Android Push notifications', '`expo-notifications` functionality is not fully supported in Expo Go']);

void SplashScreen.preventAutoHideAsync();

/** Tells the student once per session when their changes cannot be saved. */
function useStorageWarning() {
  useEffect(() => {
    let warned = false;
    setStorageErrorListener((operation) => {
      if (operation === 'remove' || warned) return;
      warned = true;
      if (operation === 'get') Alert.alert("Couldn't open some of your data", 'It is still on this device and has not been changed. Close CampusIQ and open it again before you add anything.');
      else Alert.alert("Couldn't save your data", "Your latest changes aren't saved on this device. Free up some storage space, then try again.");
    });
  }, []);
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold, Figtree_700Bold, Figtree_800ExtraBold });
  const hydrated = useStoresHydrated();
  const ready = hydrated && (fontsLoaded || fontError !== null);
  useStorageWarning();
  useAutomaticBackup();

  useEffect(() => {
    if (!ready) return undefined;
    void SplashScreen.hideAsync();
    return setupNotificationListeners();
  }, [ready]);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={styles.fill}>
      <ThemeProvider>
        <WebShell>
          <AppLockGate>
            <Navigation />
          </AppLockGate>
        </WebShell>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

function Navigation() {
  const { colors, isDark } = useTheme();
  const { isWide } = useLayout();
  // The clock and battery are white on the sky, which these screens start with.
  const path = usePathname();
  const hasSky = path === '/' || path === '/welcome';
  const isOpen = useDrawerStore((s) => s.isOpen);
  const setDrawerOpen = useDrawerStore((s) => s.setDrawerOpen);

  return (
    <>
      <StatusBar style={isDark || hasSky ? 'light' : 'dark'} />
      <Drawer
        open={isOpen && !isWide}
        overlayAccessibilityLabel="Close menu"
        onOpen={() => setDrawerOpen(true)}
        onClose={() => setDrawerOpen(false)}
        // A swipe from the left edge opens the menu on Home, where there is nothing to go back to. Everywhere else it goes back.
        swipeEnabled={!isWide && (isOpen || path === '/')}
        renderDrawerContent={() => <MoreScreen />}
      >
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: isWide ? 'none' : 'default' }}>
          <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
        </Stack>
      </Drawer>
      <TapShield />
      <ToastHost />
    </>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
