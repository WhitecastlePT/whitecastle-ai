import { detection } from './diagnostics.js';

export const providers = new Map([
  ['claude', { name: 'Claude Code', tool: 'claude' }],
  ['codex', { name: 'OpenAI Codex CLI', tool: 'codex' }],
  ['gemini', { name: 'Gemini CLI', tool: 'gemini' }],
  ['ollama', { name: 'Ollama', tool: 'ollama' }],
  ['openai-compatible', { name: 'OpenAI-compatible API' }],
  ['local', { name: 'Local model' }]
]);

export function providerCommand([action = 'list', id, ...extra], profile, persist) {
  if (action === 'use' && providers.has(id) && !extra.length) {
    persist({ ...profile, provider: id });
    return console.log('Preferred provider:', id, '(preference only)');
  }
  if (id !== undefined || !['list', 'detect', 'status'].includes(action)) {
    throw Error('Use wcai provider list | detect | status | use <id>');
  }
  console.log('Preferred provider:', profile.provider ?? 'none', '| Authentication unchecked');
  if (action === 'status' && !profile.provider) return;
  for (const [key, adapter] of providers) {
    if (action === 'status' && key !== profile.provider) continue;
    const status = adapter.tool ? (action === 'list' ? 'CLI' : detection(adapter.tool)) : 'manual, discovery unavailable';
    console.log(key, '-', adapter.name, '-', status);
  }
}
