import type { AIConversationTurn } from '../services/conversation';

/** One question, the same for every provider. */
export interface ModelRequest {
  turns: readonly AIConversationTurn[];
  /** Set when the answer has to be JSON, with its shape. */
  json?: { schema?: Record<string, unknown> };
  hasImage: boolean;
  onText: (text: string) => void;
  onRetry: () => void;
  signal?: AbortSignal;
}

export interface ModelAccess {
  /** An API key, or the address of the student's computer. */
  credential: string;
  /** For providers with a choice of models. */
  model?: string;
  /** Whether another provider can take over when this one is busy. */
  hasNext: boolean;
}

export interface ModelAnswer {
  text: string;
  model: string;
}

export type AskModel = (request: ModelRequest, access: ModelAccess) => Promise<ModelAnswer>;

/** The turns with the last one telling the model who it is, for students who ask. */
export function identify(turns: readonly AIConversationTurn[], identity: string): AIConversationTurn[] {
  return turns.map((turn, index) => (index === turns.length - 1 ? { ...turn, content: `${turn.content}\n\nYou are ${identity}. Say so only if asked which model is answering.` } : turn));
}

/** Long answers take longer, and a photo has to be read first. */
export const getTimeout = ({ json, hasImage }: ModelRequest): number => (json || hasImage ? 150_000 : 45_000);
