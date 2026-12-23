import { streamAnswer, type AnswerPart } from '../services/streamAnswer';
import { keepTrying } from './keepTrying';
import { ProviderError } from './problems';
import { getTimeout, identify, type AskModel } from './types';
import { withSchema } from './withSchema';

const API = 'https://generativelanguage.googleapis.com/v1beta/models';

/** The quicker one first. */
export const GEMMA_MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it'] as const;

export const getGoogleHeaders = (key: string) => ({ 'x-goog-api-key': key });
export const getGoogleModelUrl = (model: string) => `${API}/${model}`;

interface GoogleEvent {
  error?: { code?: number; message?: string };
  candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
}

function readEvent({ error, candidates }: GoogleEvent): AnswerPart {
  if (error) throw new ProviderError(error.code ?? 500, error.message);
  const [candidate] = candidates ?? [];
  const text = (candidate?.content?.parts ?? []).filter((part) => !part.thought).map((part) => part.text ?? '').join('');
  const reason = candidate?.finishReason;
  return { text, end: !reason ? undefined : reason === 'MAX_TOKENS' ? 'cut' : 'complete' };
}

export const askGoogle: AskModel = async (request, { credential, hasNext }) => {
  const { json, onText, onRetry, signal } = request;

  const send = (model: string) =>
    withSchema(request, async (sent, schema) => {
      const body = {
        contents: identify(sent, `Gemma 4, model ${model}, served by Google`).map(({ role, content, image }) => ({
          role: role === 'assistant' ? 'model' : 'user',
          parts: [{ text: content }, ...(image ? [{ inline_data: { mime_type: image.mimeType, data: image.data } }] : [])],
        })),
        generationConfig: {
          maxOutputTokens: json ? 8192 : 1024,
          temperature: json ? 0 : 0.3,
          thinkingConfig: { thinkingLevel: 'minimal' },
          ...(schema ? { responseMimeType: 'application/json', responseJsonSchema: schema } : {}),
        },
      };
      const url = `${getGoogleModelUrl(model)}:streamGenerateContent?alt=sse`;
      return { text: await streamAnswer({ url, headers: getGoogleHeaders(credential), body, readEvent, timeout: getTimeout(request), needsAll: json !== undefined, onText, signal }), model };
    });

  return keepTrying({ models: GEMMA_MODELS, send, hasNext, onRetry, signal });
};
