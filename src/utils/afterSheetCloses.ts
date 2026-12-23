import { Platform } from 'react-native';

/** Slightly longer than a sheet takes to slide away. */
const SHEET_CLOSE_MS = 400;

/**
 * Resolves when a closing sheet has left the screen.
 * iOS silently ignores a second sheet, dialog or file picker that opens before that. Other platforms need no wait.
 */
export function afterSheetCloses(): Promise<void> {
  if (Platform.OS !== 'ios') return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, SHEET_CLOSE_MS));
}
