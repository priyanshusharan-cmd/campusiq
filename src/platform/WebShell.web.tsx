import React, { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SideNav } from '@/components/navigation/SideNav';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { layout as layoutTokens, useTheme, type ThemeColors } from '@/theme';
import { LayoutContext } from './LayoutContext';
import { frameWidth, usesDesktopLayout } from './webLayout';

/** Browser defaults that would otherwise give the app away as a web page. */
const globalCss = (colors: ThemeColors) => `
  html, body { background: ${colors.bg}; overscroll-behavior: none; -webkit-tap-highlight-color: transparent; }
  ::selection { background: ${colors.primary}; color: ${colors.onPrimary}; }
  button, [role="button"], [role="tab"], [role="link"], [role="switch"] { touch-action: manipulation; user-select: none; }
  input, textarea, select { caret-color: ${colors.primary}; }
  :focus-visible { outline: 3px solid ${colors.primary}; outline-offset: 2px; }
  input:focus-visible, textarea:focus-visible { outline: none; }
  * { scrollbar-width: thin; scrollbar-color: ${colors.border} transparent; }
`;

/** Side navigation on laptops, a phone column when the student prefers it, full width on phones. */
export function WebShell({ children }: { children: React.ReactNode }) {
  const { colors, isDark } = useTheme();
  const window = useWindowDimensions();
  const mode = useSettingsStore((s) => s.webLayout);
  const onboarded = useSettingsStore((s) => s.onboardingCompleted);
  const isWide = usesDesktopLayout(window.width, mode);
  const showSideNav = isWide && onboarded;
  const frame = frameWidth(window.width, mode);
  const width = showSideNav ? frame - layoutTokens.sideNavWidth : frame;
  const layout = useMemo(() => ({ isWide, width, height: window.height }), [isWide, width, window.height]);

  useEffect(() => {
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  }, [isDark]);

  return (
    <LayoutContext.Provider value={layout}>
      <View style={[styles.window, { backgroundColor: isWide ? colors.bg : colors.surfaceMuted }]}>
        <style>{globalCss(colors)}</style>
        {showSideNav ? <SideNav /> : null}
        <View testID="app-frame" style={[styles.frame, { width, backgroundColor: colors.bg }]}>
          {children}
        </View>
      </View>
    </LayoutContext.Provider>
  );
}

const styles = StyleSheet.create({
  window: { flex: 1, flexDirection: 'row', justifyContent: 'center', width: '100%' },
  frame: { minHeight: 0, overflow: 'hidden' },
});
