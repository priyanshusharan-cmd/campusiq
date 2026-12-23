import type { IconName } from '@/components/ui/Icon';
import type { AiProviderId } from '@/lib/aiProviders';
import type { KeyProvider } from '@/platform/aiKeys';

interface ModelOption {
  value: string;
  label: string;
  /** How it compares, for students who don't know the names. */
  hint: string;
}

interface ProviderInfo {
  name: string;
  /** Who receives what the student sends. */
  company: string;
  icon: IconName;
}

export const PROVIDERS: Record<AiProviderId, ProviderInfo> = {
  google: { name: 'Gemma', company: 'Google', icon: 'cloud-outline' },
  claude: { name: 'Claude', company: 'Anthropic', icon: 'cloud-outline' },
  openai: { name: 'ChatGPT', company: 'OpenAI', icon: 'cloud-outline' },
  computer: { name: 'Your computer', company: 'your computer', icon: 'desktop-outline' },
};

/** The first model of each list is used until the student picks another. */
export const MODELS: Record<'claude' | 'openai', readonly ModelOption[]> = {
  claude: [
    { value: 'claude-opus-5-6', label: 'Opus 5.6', hint: 'The most capable, and the most expensive.' },
    { value: 'claude-sonnet-5-6', label: 'Sonnet 5.6', hint: 'Half the price of Opus.' },
    { value: 'claude-haiku-5-5', label: 'Haiku 5.5', hint: 'By far the cheapest, for simple questions.' },
  ],
  openai: [
    { value: 'gpt-6.3-astra', label: 'Astra 6.3', hint: 'The most capable, and the most expensive.' },
    { value: 'gpt-6.2-sol', label: 'Sol 6.2', hint: 'A quarter of the price of Astra.' },
    { value: 'gpt-6-luna', label: 'Luna 6', hint: 'By far the cheapest, for simple questions.' },
  ],
};

export type ModelChoices = Partial<Record<'claude' | 'openai', string>>;

/** The chosen model, or the first one when the saved choice is no longer offered. */
export const getModel = (provider: 'claude' | 'openai', choices: ModelChoices): string =>
  MODELS[provider].find(({ value }) => value === choices[provider])?.value ?? MODELS[provider][0].value;

interface KeyInfo {
  /** Where the student creates a key. */
  page: string;
  cost: string;
  looksRight: RegExp;
}

export const KEYS: Record<KeyProvider, KeyInfo> = {
  google: { page: 'https://aistudio.google.com/apikey', cost: 'The key is free, with a daily limit.', looksRight: /^(AIza|AQ\.)/ },
  claude: { page: 'https://platform.claude.com/settings/keys', cost: 'Anthropic charges your account for each answer.', looksRight: /^sk-ant-/ },
  openai: { page: 'https://platform.openai.com/api-keys', cost: 'OpenAI charges your account for each answer.', looksRight: /^sk-(?!ant-)/ },
};

/** Why a key can't belong to this provider, or undefined when it can. */
export function getKeyMismatch(provider: KeyProvider, key: string): string | undefined {
  if (KEYS[provider].looksRight.test(key)) return undefined;
  const owner = (['google', 'claude', 'openai'] as const).find((id) => KEYS[id].looksRight.test(key));
  return owner ? `This is a ${PROVIDERS[owner].name} key. Add it under ${PROVIDERS[owner].name}.` : `This doesn't look like a ${PROVIDERS[provider].name} key. Copy the whole key.`;
}
