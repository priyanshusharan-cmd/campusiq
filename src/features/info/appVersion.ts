import Constants from 'expo-constants';
import { APP_INFO } from '@/constants';

export const APP_VERSION = Constants.expoConfig?.version ?? APP_INFO.version;
