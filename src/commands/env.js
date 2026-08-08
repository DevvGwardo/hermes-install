import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome } from '../utils/system.js';
import {
  header, success, error, info, divider,
  promptText, promptPassword, promptConfirm
} from '../utils/prompt.js';

/**
 * Manage .env variables directly
 */
export async function env(action, key, options = {}) {
  const hermesHome = getHermesHome();
  const envPath = path.join(hermesHome, '.env');

  // load current
  let envVars = {};
  let envLines = [];
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    envLines = content.split('\n');
    for (const line of envLines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx > 0) envVars[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
    }
  }

  function save() {
    const content = Object.entries(envVars)
      .map(([k, v]) => `${k}=${v}`)
      .join('\n') + '\n';
    fs.writeFileSync(envPath, content);
    fs.chmodSync(envPath, 0o600);
  }

  switch (action) {
    case 'list':
    case 'ls':
      header('.env variables');
      if (Object.keys(envVars).length === 0) {
        info('no variables set');
        info('add with: hermes-install env set KEY value');
      } else {
        for (const [k, v] of Object.entries(envVars)) {
          const masked = v.length > 4 ? '****' + v.slice(-4) : '****';
          console.log(`  ${k}=${masked}`);
        }
        console.log(`\n  ${Object.keys(envVars).length} variable(s)`);
      }
      console.log('');
      break;

    case 'get':
      if (!key) {
        error('usage: hermes-install env get KEY');
        break;
      }
      if (envVars[key]) {
        if (options.show) {
          console.log(`${key}=${envVars[key]}`);
        } else {
          const masked = envVars[key].length > 4 ? '****' + envVars[key].slice(-4) : '****';
          console.log(`${key}=${masked}  (use --show to reveal)`);
        }
      } else {
        error(`${key} not found`);
      }
      break;

    case 'set': {
      if (!key) {
        error('usage: hermes-install env set KEY value');
        break;
      }
      const value = options.value || await promptPassword(`value for ${key}: `);
      envVars[key] = value;
      save();
      success(`set ${key}`);
      break;
    }

    case 'delete':
    case 'rm':
      if (!key) {
        error('usage: hermes-install env delete KEY');
        break;
      }
      if (envVars[key]) {
        const confirm = await promptConfirm(`delete ${key}?`, false);
        if (confirm) {
          delete envVars[key];
          save();
          success(`deleted ${key}`);
        }
      } else {
        error(`${key} not found`);
      }
      break;

    case 'path':
      console.log(envPath);
      break;

    case 'edit':
      const editor = process.env.EDITOR || 'nano';
      const { run } = await import('../utils/system.js');
      run(`${editor} ${envPath}`);
      break;

    default:
      console.log('usage:');
      console.log('  hermes-install env list       list variables (masked)');
      console.log('  hermes-install env get KEY    get a variable');
      console.log('  hermes-install env set KEY V  set a variable');
      console.log('  hermes-install env delete KEY delete a variable');
      console.log('  hermes-install env path       print .env path');
      console.log('  hermes-install env edit       open .env in editor');
  }
}
