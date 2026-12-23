import { streamAnswer, type AnswerPart } from '../services/streamAnswer';
import { getModel } from './catalog';
import { keepTrying } from './keepTrying';
import { ProviderError } from './problems';
import { getTimeout, identify, type AskModel } from './types';
import { withSchema } from './withSchema';

const API = 'https://api.openai.com/v1';

export const getOpenAiHeaders = (key: string) => ({ Authorization: `Bearer ${key}` });
export const OPENAI_RESPONSES_URL = `${API}/responses`;
export const getOpenAiModelUrl = (model: string) => `${API}/models/${model}`;

interface OpenAiEvent {
  type: string;
  delta?: string;
  message?: string;
  response?: { error?: { code?: string; message?: string } | null };
}

function readEvent({ type, delta, message, response }: OpenAiEvent): AnswerPart {
  switch (type) {
    case 'response.output_text.delta':
      return { text: delta };
    case 'response.completed':
      return { end: 'complete' };
    case 'response.incomplete':
      return { end: 'cut' };
    case 'response.refusal.done':
      throw new Error('Refused');
    case 'response.failed':
    case 'error':
      throw new ProviderError(500, message ?? [response?.error?.code, response?.error?.message].filter(Boolean).join(' '));
    default:
      return {};
  }
}

export const askOpenAi: AskModel = async (request, { credential, model: chosen, hasNext }) => {
  const { json, onText, onRetry, signal } = request;
  const send = (model: string) =>
    withSchema(request, async (sent, schema) => {
      const body = {
        model,
        stream: true,
        // OpenAI otherwise keeps a copy of the conversation.
        store: false,
        max_output_tokens: json ? 32_000 : 8_000,
        ...(schema ? { text: { format: { type: 'json_schema', name: 'campusiq', schema, strict: true } } } : {}),
        input: identify(sent, `ChatGPT, model ${model}, made by OpenAI`).map(({ role, content, image }) =>
          role === 'assistant'
            ? { role, content }
            : { role, content: [{ type: 'input_text', text: content }, ...(image ? [{ type: 'input_image', image_url: `data:${image.mimeType};base64,${image.data}`, detail: 'high' }] : [])] },
        ),
      };
      const text = await streamAnswer({ url: OPENAI_RESPONSES_URL, headers: getOpenAiHeaders(credential), body, readEvent, timeout: getTimeout(request), needsAll: json !== undefined, onText, signal });
      return { text, model };
    });
  return keepTrying({ models: [chosen ?? getModel('openai', {})], send, hasNext, onRetry, signal });
};
