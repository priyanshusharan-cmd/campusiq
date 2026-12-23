import type { AIImage } from '../services/aiService';

/** A photo with the bytes for the model and a `uri` for its preview. */
export type ChatPhoto = AIImage & { uri: string };
