import { createInterface } from 'node:readline';
import { tools, report } from './diagnostics.js';

const profiles = {
  minimal: [],
  developer: ['npm', 'git', 'gh', 'codex', 'docker'],
  researcher: ['obsidian', 'python', 'ollama'],
  full: Object.keys(tools),
  custom: []
};

export function languageTag(value) {
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i.test(value)) throw Error('Use a language tag such as en or pt-PT.');
  try { return Intl.getCanonicalLocales(value)[0]; }
  catch { throw Error('Use a language tag such as en or pt-PT.'); }
}

export function validateProfile(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      typeof value.name !== 'string' || !value.name.trim() || /[\x00-\x1f\x7f-\x9f]/.test(value.name) ||
      typeof value.language !== 'string' ||
      (value.profile !== undefined && (typeof value.profile !== 'string' || !Object.hasOwn(profiles, value.profile))) ||
      (value.provider !== undefined && (typeof value.provider !== 'string' || !/^[a-z][a-z0-9-]*$/.test(value.provider))) ||
      (value.integrations !== undefined && (!Array.isArray(value.integrations) ||
        value.integrations.some(id => typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id))))) {
    throw Error('Invalid profile.json. Check the local profile before retrying.');
  }
  languageTag(value.language);
  return value;
}

export function interactive() {
  return process.stdin.isTTY && process.stdout.isTTY && !process.env.CI;
}

export async function configure(args, current, validateText, askUser = interactive()) {
  const options = new Map();
  for (let i = 0; i < args.length; i++) {
    const key = args[i];
    if (key === '--non-interactive') { askUser = false; continue; }
    if (!['--name', '--language', '--profile', '--integrations'].includes(key) ||
        options.has(key) || !args[i+1] || args[i+1].startsWith('--')) {
      throw Error('Expected --name VALUE, --language TAG, --profile ID or --integrations ID,ID (or none).');
    }
    options.set(key, args[++i]);
  }
  let input;
  if (askUser) {
    report();
    console.log('Choose local preferences. Nothing will be installed or started.');
    input = createInterface({ input: process.stdin, output: process.stdout });
  }
  const lines = input?.[Symbol.asyncIterator]();
  async function ask(key, label, fallback) {
    if (options.has(key)) return options.get(key);
    if (!lines) return fallback;
    process.stdout.write(label + ' [' + fallback + ']: ');
    const answer = await lines.next();
    if (answer.done) throw Error('Setup cancelled.');
    return answer.value.trim() || fallback;
  }
  try {
    const name = validateText([await ask('--name', 'Display name', current.name)]);
    const language = languageTag(await ask('--language', 'Response language', current.language));
    const profile = (await ask('--profile', Object.keys(profiles).join('/'), current.profile ?? 'minimal')).toLowerCase();
    if (!Object.hasOwn(profiles, profile)) throw Error('Unknown profile. Choose ' + Object.keys(profiles).join(', '));
    const defaults = profile === current.profile && !options.has('--profile') ?
      current.integrations ?? profiles[profile] : profiles[profile];
    const selection = await ask('--integrations', 'Integrations (comma-separated or none): ' + Object.keys(tools).join(', '),
      defaults.join(',') || 'none');
    const integrations = selection === 'none' ? [] : [...new Set(selection.split(',').map(s => s.trim()))];
    if (integrations.some(id => !Object.hasOwn(tools, id))) throw Error('Unknown integration. Choose from ' + Object.keys(tools).join(', '));
    return { ...current, name, language, profile, integrations };
  } finally {
    input?.close();
  }
}
