import type { AiProviderId } from '@/lib/aiProviders';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { ASK, getReadyProviders } from '../providers';
import { PROVIDERS } from '../providers/catalog';
import { explainProblem } from '../providers/problems';
import type { ModelRequest } from '../providers/types';
import { askOffline } from '../offline/askOffline';
import { buildAcademicContext } from './contextBuilder';
import { buildAIConversation, readActionMessage, type AIConversationTurn } from './conversation';
import { getChangeRequestPrompt, getExtractionPrompt, getQuestionPrompt } from './prompts';
import { throwIfCancelled } from './requestControl';

export interface AIImage {
  data: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}

/** Who answered. `calculations` are worked out by the app from saved data. */
export type AIProvider = AiProviderId | 'calculations';

export interface AIProgress {
  content: string;
  provider?: AIProvider;
  status: string;
}

export interface AIReply {
  reply: string;
  provider: AIProvider;
  model?: string;
  /** Another provider, or the app itself, had to step in. */
  isFallback: boolean;
  /** Why it stepped in. */
  notice?: string;
}

export interface AIRequestOptions {
  history?: AIConversationTurn[];
  signal?: AbortSignal;
  /** Asks for JSON that describes a change, instead of an answer in words. */
  structuredInstruction?: string;
  structuredSchema?: Record<string, unknown>;
  /** Only reads a photo, so the student's saved data stays out of the request. */
  isExtraction?: boolean;
}

const NEEDS_AI = 'Open questions need AI. Add a key in Settings.';
const MAX_QUESTION = 2000;
const MAX_CONTEXT = 32_768;
const MAX_IMAGE = 4_194_304;
const IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];

const isReadableImage = ({ mimeType, data }: AIImage) => IMAGE_TYPES.includes(mimeType) && data.length <= MAX_IMAGE && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data);

interface PreparedQuestion {
  turns: AIConversationTurn[];
  json: ModelRequest['json'];
  hasImage: boolean;
}

function prepareQuestion(query: string, image: AIImage | undefined, { history = [], structuredInstruction, structuredSchema, isExtraction }: AIRequestOptions): PreparedQuestion {
  if (!query.trim() || query.length > MAX_QUESTION) throw new Error(`Enter a question of up to ${MAX_QUESTION} characters.`);
  const conversation = buildAIConversation(history, query, image);
  if (conversation.some((turn) => turn.image && !isReadableImage(turn.image))) throw new Error('Choose a JPEG, PNG, or WebP image up to 3 MB.');
  const hasImage = conversation.some((turn) => turn.image);

  const getPrompt = () => {
    if (isExtraction && structuredInstruction) return getExtractionPrompt(query, structuredInstruction);
    const context = JSON.stringify(buildAcademicContext());
    if (context.length > MAX_CONTEXT) throw new Error('You have too much saved data for one question. Ask about fewer subjects.');
    return structuredInstruction ? getChangeRequestPrompt({ query, context }, structuredInstruction) : getQuestionPrompt({ query, context, hasImage });
  };
  const prompt = getPrompt();
  const last = conversation.length - 1;
  return {
    turns: conversation.map((turn, index) => (index === last ? { ...turn, content: prompt } : turn)),
    json: structuredInstruction ? { schema: structuredSchema } : undefined,
    hasImage,
  };
}

/**
 * Asks the student's AI providers in their order until one answers.
 * Simple questions can still be answered from the saved data when none does.
 */
export async function askCampusIQAI(query: string, image?: AIImage, onProgress?: (progress: AIProgress) => void, options: AIRequestOptions = {}): Promise<AIReply> {
  const { signal } = options;
  throwIfCancelled(signal);
  const { turns, json, hasImage } = prepareQuestion(query, image, options);
  const providers = await getReadyProviders();
  const problems: string[] = [];

  for (const [index, { id, ...access }] of providers.entries()) {
    throwIfCancelled(signal);
    const { name } = PROVIDERS[id];
    const report = (content: string, status: string) => onProgress?.({ content, provider: id, status });
    report('', index > 0 ? `Trying ${name}…` : hasImage ? 'Reading your photo…' : 'Preparing your answer…');
    try {
      const { text, model } = await ASK[id](
        {
          turns,
          json,
          hasImage,
          signal,
          onText: (raw) => {
            throwIfCancelled(signal);
            report(json ? readActionMessage(raw) : raw, json ? 'Preparing your review…' : 'Writing your answer…');
          },
          onRetry: () => report('', `${name} is busy. Trying again…`),
        },
        { ...access, hasNext: index < providers.length - 1 },
      );
      throwIfCancelled(signal);
      return { reply: text, provider: id, model, isFallback: index > 0, notice: problems.length > 0 ? `${problems.join(' ')} ${name} answered instead.` : undefined };
    } catch (error) {
      throwIfCancelled(signal);
      if (error instanceof Error && error.name === 'RepetitionError') throw error;
      problems.push(explainProblem(id, error));
    }
  }

  const reason = providers.length > 0 ? problems.join(' ') : NEEDS_AI;
  if (json) throw new Error(`${reason} Nothing was changed.`);
  if (hasImage) throw new Error(`${reason} Your photo wasn't read.`);
  if (!useSettingsStore.getState().basicOfflineHelp) throw new Error(reason);
  onProgress?.({ content: '', provider: 'calculations', status: 'Checking your saved data…' });
  const earlier = (options.history ?? []).filter(({ role }) => role === 'user').map(({ content }) => content);
  const { reply, isUnderstood } = askOffline(query, earlier);
  // Someone who chose to go without AI doesn't have to hear about it with every answer.
  const isExpected = providers.length === 0 && isUnderstood;
  return { reply, provider: 'calculations', isFallback: true, notice: isExpected ? undefined : reason };
}
