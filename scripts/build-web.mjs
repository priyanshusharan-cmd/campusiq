import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** `--output-dir` as Expo reads it, or its default. */
function getOutputFolder(args) {
  const index = args.indexOf('--output-dir');
  return index >= 0 ? args[index + 1] : 'dist';
}

// A public demo must never inherit .env files or inline private AI keys.
const env = { ...process.env, EXPO_NO_DOTENV: '1', EXPO_NO_CLIENT_ENV_VARS: '1' };
for (const key of Object.keys(env)) {
  if (/^(EXPO_PUBLIC_)?(AWS_|GEMINI_|OPENAI_)/.test(key)) delete env[key];
}
const result = spawnSync(process.execPath, ['node_modules/expo/bin/cli', 'export', '--platform', 'web', ...process.argv.slice(2)], { stdio: 'inherit', env });
if (result.status !== 0) process.exit(result.status ?? 1);

// Browsers keep a tab icon for weeks under the same address. A version from its content makes them fetch a changed one.
const folder = getOutputFolder(process.argv.slice(2));
const page = join(folder, 'index.html');
const addVersion = (file) => `${file}?v=${createHash('sha256').update(readFileSync(join(folder, file))).digest('hex').slice(0, 8)}`;
const html = readFileSync(page, 'utf8');
const versioned = html.replace(
  /<link rel="icon" href="([^"]*)favicon\.ico"\s*\/?>/,
  (_, base) => `<link rel="icon" href="${base}${addVersion('favicon.ico')}"/><link rel="apple-touch-icon" href="${base}${addVersion('apple-touch-icon.png')}"/>`,
);
if (versioned === html) throw new Error('The page has no tab icon to version.');
writeFileSync(page, versioned);
