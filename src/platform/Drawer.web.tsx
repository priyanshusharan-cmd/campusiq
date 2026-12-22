import React from 'react';
import { Drawer as NativeDrawer } from 'react-native-drawer-layout';
import { useWindowDimensions } from './dimensions';

/** Space left beside the open menu, so it can be closed by tapping outside. */
const EDGE = 56;
const MAX_WIDTH = 360;

export function Drawer({ open, renderDrawerContent, drawerStyle, style, ...props }: React.ComponentProps<typeof NativeDrawer>) {
  const { width } = useWindowDimensions();
  return (
    <NativeDrawer
      {...props}
      open={open}
      style={[{ overflow: 'hidden' }, style]}
      drawerStyle={[{ width: Math.max(0, Math.min(MAX_WIDTH, width - EDGE)) }, drawerStyle]}
      // A closed menu must not be reachable with the keyboard or a screen reader.
      renderDrawerContent={() => (open ? renderDrawerContent() : null)}
    />
  );
}
