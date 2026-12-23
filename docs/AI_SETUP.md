# Setting up the assistant

CampusIQ has no AI of its own and no server. You add your own key, or connect a computer at home, and your device talks to it directly. Everything except open questions and photos works without any of this.

## Choose who answers

Open **Settings → AI assistant**. The list shows who is asked, from first to last. Use the arrows to change the order. If the first one is busy or can't answer, the next one is asked.

| Answers | What you need | What it costs |
| :--- | :--- | :--- |
| **Gemma** | A key from [Google AI Studio](https://aistudio.google.com/apikey) | Free, with a daily limit |
| **Claude** | A key from the [Claude Console](https://platform.claude.com/settings/keys), and credit in the account | Anthropic charges for each answer |
| **ChatGPT** | A key from the [OpenAI platform](https://platform.openai.com/api-keys), and credit in the account | OpenAI charges for each answer |
| **Your computer** | [Ollama](https://ollama.com) with Gemma, on the same Wi-Fi | Free |

A subscription to the Claude or ChatGPT app is separate from the credit these keys use.

## Add a key

1. Tap a provider, then **Get a key**.
2. Paste the key and tap **Save and test**. The test says if the key is wrong or the account has no credit.
3. For Claude and ChatGPT, pick a model. The first one is the most capable and the most expensive.

Phones keep keys in secure storage. A browser keeps them in memory only, so you add them again after a reload. Each key is only sent to the company it belongs to. Never share a key or put it in a screenshot.

## Use your own computer

```bash
ollama pull gemma4:e4b-it-qat
OLLAMA_HOST=0.0.0.0:11434 ollama serve
```

Tap **Your computer**, enter its Wi-Fi address, such as `192.168.1.52`, and tap **Save and test**. `localhost` on a phone means the phone, so it won't work. Keep the computer awake and both devices on the same trusted Wi-Fi.

> [!CAUTION]
> Ollama has no password. Never make it reachable from the internet.

A website opened over HTTPS may not be allowed to reach a computer over plain HTTP. Use the app for this instead.

## When something doesn't work

| Message | What to do |
| :--- | :--- |
| **… is very busy right now** | The provider is overloaded. Try again in a minute, or add a second provider so it can take over |
| **… didn't accept your key** | Copy the whole key again, or create a new one |
| **Your … account has no credit left** | Add credit on the provider's billing page |
| **You reached your … limit for now** | Wait, or move another provider up |
| **Your … key can't use this model** | Pick another model in Settings |
| **Your computer can't be reached** | Check the address and the Wi-Fi, and that Ollama is running |

## For developers

- One file per provider in [`src/features/ai/providers`](../src/features/ai/providers), all with the same interface. The order and the retries live beside them.
- Google uses `streamGenerateContent`, Anthropic `/v1/messages`, OpenAI `/v1/responses` and Ollama `/api/chat`. All answers are streamed.
- Requests for changes send a JSON Schema. The app checks every answer itself before the review, whether or not the provider enforced the schema.
- A busy provider is asked again a few times with short pauses, or only three times when another one can take over.
- Tests use stand-ins and never contact a provider.
