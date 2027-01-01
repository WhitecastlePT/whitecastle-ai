import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {safe,json} from './storage.js';
import {inside} from './projects.js';
import {languageTag,interactive} from './setup.js';
import {tools} from './diagnostics.js';
import {previewProfile} from './install.js';
import {confirm} from './execution.js';

const fields = ['language','integrations'];
function validate(data) {
  if (data?.schema !== 1 || Object.keys(data).length < 2 ||
      Object.keys(data).some(key=>key !== 'schema' && !fields.includes(key))) {
    throw Error('Invalid portable preferences.');
  }
  const result = {};
  if ('language' in data) {
    if (typeof data.language !== 'string') throw Error('Invalid language.');
    result.language = languageTag(data.language);
  }
  if ('integrations' in data) {
    const ids = data.integrations;
    if (!Array.isArray(ids) || ids.length > 32 || new Set(ids).size !== ids.length ||
        ids.some(id=>typeof id !== 'string' || (id !== 'wsl' && !Object.hasOwn(tools,id)))) {
      throw Error('Invalid portable integrations.');
    }
    result.integrations = ids;
  }
  return result;
}

export async function preferences(args,person,persist,packageDir) {
  const [action,file,selection] = args;
  if (file && action === 'export' && args.length === 3) {
    const keys = selection.split(',');
    if (keys.some(key=>!fields.includes(key) || person[key] === undefined)) {
      throw Error('Select saved fields from language,integrations.');
    }
    const destination = path.resolve(file);
    const restricted = [packageDir,...['.whitecastle-ai','WhitecastleWorkspaces'].map(dir=>path.join(os.homedir(),dir))];
    if (!safe(path.dirname(destination))?.isDirectory() || restricted.some(dir=>inside(dir,destination)) ||
        path.extname(destination).toLowerCase() !== '.json') {
      throw Error('Choose a new JSON file outside the WCAI package.');
    }
    const selected = Object.fromEntries(keys.map(key=>[key,person[key]]));
    const data = {schema:1,...validate({schema:1,...selected})};
    fs.writeFileSync(destination,JSON.stringify(data,null,2)+'\n',{flag:'wx',mode:0o600});
    return console.log('Exported fields |',Object.keys(selected).join(', '));
  }
  if (file && action === 'import' && args.length === 2) {
    const changes = validate(json(path.resolve(file)));
    if (changes.integrations) {
      if (!Object.hasOwn(tools,'wsl') && changes.integrations.includes('wsl')) {
        console.log('Skipping Windows-only integration wsl.');
        changes.integrations = changes.integrations.filter(id=>id !== 'wsl');
      }
      changes.profile = 'custom';
    }
    const next = {...person,...changes};
    console.log('Language |',person.language,'->',next.language);
    if (changes.integrations) {
      console.log('Replace selection with custom profile |',next.integrations.join(', ') || 'none');
      previewProfile(next);
    }
    if (!interactive() || !await confirm('Save these preferences only?')) throw Error('Cancelled. Profile unchanged.');
    persist(next);
    return console.log('Preferences saved. No software installed.');
  }
  throw Error('Use preferences export FILE language,integrations or preferences import FILE');
}
