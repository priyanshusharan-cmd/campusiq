import AsyncStorage from '@react-native-async-storage/async-storage';
import { createSafeStorage } from './safeStorage';

export const { storage: zustandStorage, setListener: setStorageErrorListener } = createSafeStorage(AsyncStorage);
