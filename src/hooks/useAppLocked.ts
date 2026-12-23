import { createContext, useContext } from 'react';

/** True while the lock screen covers the app. */
export const AppLockedContext = createContext(false);

/** Sheets open in a window of their own, above the lock screen, so they have to hide themselves. */
export const useAppLocked = () => useContext(AppLockedContext);
