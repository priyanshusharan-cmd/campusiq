import { createSafeStorage } from './safeStorage';

/** Browsers can refuse localStorage, for example in private windows. The data then lasts until the page closes. */
const memory = new Map<string, string>();
const isBrowser = () => typeof window !== 'undefined';

export const { storage: zustandStorage, setListener: setStorageErrorListener } = createSafeStorage({
  async getItem(name) {
    if (!isBrowser()) return null;
    try {
      return window.localStorage.getItem(name) ?? memory.get(name) ?? null;
    } catch {
      return memory.get(name) ?? null;
    }
  },
  async setItem(name, value) {
    if (!isBrowser()) return;
    memory.set(name, value);
    window.localStorage.setItem(name, value);
  },
  async removeItem(name) {
    memory.delete(name);
    if (isBrowser()) window.localStorage.removeItem(name);
  },
});
