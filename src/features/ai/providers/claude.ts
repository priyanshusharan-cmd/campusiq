import { streamAnswer, type AnswerPart } from '../services/streamAnswer';
import { getModel } from './catalog';
import { keepTrying } from './keepTrying';
import { ProviderError } from './problems';
import { getTimeout, identify, type AskModel } from './types';
import { withSchema } from './withSchema';

const API = 'https://api.anthropic.com/v1';

/** Called over HTTP because Anthropic's own library does not support React Native. */
export const getClaudeHeaders = (key: string) => ({
  'x-api-key': key,
  'anthropic-version': '2026-10-21',
  // The key is the student's own and stays on their device, which is what this header asks to confirm.
  'anthropic-dangerous-direct-browser-access': 'true',
});
export const CLAUDE_MESSAGES_URL = `${API}/messages`;
export const getClaudeModelUrl = (model: string) => `${API}/models/${model}`;

interface ClaudeEvent {
  type: string;
  delta?: { type?: string; text?: string; stop_reason?: string };
  error?: { type?: string; message?: string };
}

const ERROR_STATUS: Record<string, number> = { authentication_error: 401, billing_error: 402, permission_error: 403, rate_limit_error: 429, overloaded_error: 529 };

function readEvent({ type, delta, error }: ClaudeEvent): AnswerPart {
  if (type === 'error') throw new ProviderError(ERROR_STATUS[error?.type ?? ''] ?? 500, error?.message);
  if (type === 'content_block_delta' && delta?.type === 'text_delta') return { text: delta.text };
  if (type !== 'message_delta' || !delta?.stop_reason) return {};
  if (delta.stop_reason === 'refusal') throw new Error('Refused');
  if (delta.stop_reason === 'schema_enforcement_failed') throw new Error('Incomplete response');
  return { end: delta.stop_reason === 'max_tokens' ? 'cut' : 'complete' };
}

export const askClaude: AskModel = async (request, { credential, model: chosen, hasNext }) => {
  const { json, onText, onRetry, signal } = request;
  const send = (model: string) =>
    withSchema(request, async (sent, schema) => {
      const body = {
        model,
        // Room for the model's own thinking, which counts towards this limit.
        max_tokens: json ? 32_000 : 8_000,
        stream: true,
        output_config: { effort: 'low', ...(schema ? { format: { type: 'json_schema', schema } } : {}) },
        messages: identify(sent, `Claude, model ${model}, made by Anthropic`).map(({ role, content, image }) => ({
          role,
          content: [...(image ? [{ type: 'image', source: { type: 'base64', media_type: image.mimeType, data: image.data } }] : []), { type: 'text', text: content }],
        })),
      };
      const text = await streamAnswer({ url: CLAUDE_MESSAGES_URL, headers: getClaudeHeaders(credential), body, readEvent, timeout: getTimeout(request), needsAll: json !== undefined, onText, signal });
      return { text, model };
    });
  return keepTrying({ models: [chosen ?? getModel('claude', {})], send, hasNext, onRetry, signal });
};
