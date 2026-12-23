import type { StateStorage } from 'zustand/middleware';

export type StorageOperation = 'get' | 'set' | 'remove';
type StorageErrorListener = (operation: StorageOperation, name: string, error: unknown) => void;

interface RawStorage {
  getItem: (name: string) => Promise<string | null>;
  setItem: (name: string, value: string) => Promise<void>;
  removeItem: (name: string) => Promise<void>;
}

/** Where a file that cannot be read is kept, so that nothing the student saved is thrown away. */
export const getRescueKey = (name: string) => `${name}.unreadable`;

/**
 * Storage that never replaces data it could not read.
 * The app always opens: a file that fails to load leaves its store empty, and is kept instead of overwritten.
 */
export function createSafeStorage(raw: RawStorage) {
  let listener: StorageErrorListener | null = null;
  const unread = new Set<string>();

  const storage: StateStorage = {
    async getItem(name) {
      let value: string | null;
      try {
        value = await raw.getItem(name);
      } catch (error) {
        unread.add(name);
        listener?.('get', name, error);
        return null;
      }
      unread.delete(name);
      if (value === null) return null;
      try {
        JSON.parse(value);
        return value;
      } catch (error) {
        await raw.setItem(getRescueKey(name), value).catch(() => unread.add(name));
        listener?.('get', name, error);
        return null;
      }
    },
    async setItem(name, value) {
      try {
        if (unread.has(name)) throw new Error(`${name} could not be read, so it is not overwritten`);
        await raw.setItem(name, value);
      } catch (error) {
        listener?.('set', name, error);
      }
    },
    async removeItem(name) {
      try {
        await Promise.all([raw.removeItem(name), raw.removeItem(getRescueKey(name))]);
        unread.delete(name);
      } catch (error) {
        listener?.('remove', name, error);
      }
    },
  };

  return {
    storage,
    setListener: (next: StorageErrorListener | null) => {
      listener = next;
    },
  };
}
