import type { AIConversationTurn } from '../services/conversation';
import { getProblem, ProviderError } from './problems';
import type { ModelRequest } from './types';

type Send<Result> = (turns: readonly AIConversationTurn[], schema?: Record<string, unknown>) => Promise<Result>;

/**
 * Lets the provider enforce the shape of a JSON answer. When it refuses the shape, the shape goes into the words instead.
 * The app checks every answer itself, so both are safe.
 */
export async function withSchema<Result>({ turns, json }: ModelRequest, send: Send<Result>): Promise<Result> {
  const schema = json?.schema;
  if (!schema) return send(turns);
  try {
    return await send(turns, schema);
  } catch (error) {
    // Google also answers 500 to a shape it cannot handle.
    const isRefused = getProblem(error) === 'request' || (error instanceof ProviderError && error.status === 500);
    if (!isRefused) throw error;
    const inWords = `\n\nReturn ONLY one JSON object that matches this JSON Schema: ${JSON.stringify(schema)}`;
    return send(turns.map((turn, index) => (index === turns.length - 1 ? { ...turn, content: turn.content + inWords } : turn)));
  }
}
