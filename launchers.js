import fs from 'node:fs';

// Only packaged data can select a built-in adapter. No executable expressions.
export function validateLaunchers(data) {
  const invalid = () => { throw Error('Invalid launcher catalog. Check the WCAI distribution.'); };
  const record = (obj,keys) => obj && typeof obj === 'object' && !Array.isArray(obj) &&
    Object.keys(obj).every(key => keys.includes(key));
  if (!record(data,['providers','npmEntries']) || !Array.isArray(data.providers) ||
      !record(data.npmEntries,['codex','claude','gemini','npm'])) invalid();
  const gemini = data.npmEntries.gemini;
  if (!Array.isArray(gemini) || gemini.length !== 1 || gemini[0] !== '@google/gemini-cli/bundle/gemini.js') invalid();
  Object.freeze(gemini);
  const ids = new Set();
  for (const entry of data.providers) {
    if (!record(entry,['id','name','tool','adapter'])) invalid();
    const {id,name,tool,adapter} = entry;
    if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id) ||
        typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9 .-]*$/.test(name) ||
        (tool !== undefined && (tool !== id || !['claude','codex','gemini','antigravity','ollama'].includes(tool))) ||
        (adapter !== undefined && (adapter !== id || (id==='openai-compatible' ? tool!==undefined : adapter!==tool)))) invalid();
    ids.add(id);
    Object.freeze(entry);
  }
  for (const [tool,prefix] of Object.entries({codex:'@openai/codex/',claude:'@anthropic-ai/claude-code/',npm:'npm/'})) {
    const entries = data.npmEntries[tool];
    if (!Array.isArray(entries) || !entries.length || entries.some(file =>
      typeof file !== 'string' || !file.startsWith(prefix) ||
      !/^(?:bin\/)?[a-z0-9-]+\.(?:js|exe)$/.test(file.slice(prefix.length)))) invalid();
    Object.freeze(entries);
  }
  Object.freeze(data.providers);
  Object.freeze(data.npmEntries);
  return Object.freeze(data);
}

export const launchers = validateLaunchers(JSON.parse(
  fs.readFileSync(new URL('./launchers.json',import.meta.url),'utf8')));
