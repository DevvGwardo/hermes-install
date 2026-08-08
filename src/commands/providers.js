import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome } from '../utils/system.js';
import {
  header, success, error, warning, info, divider,
  promptSelect, promptPassword
} from '../utils/prompt.js';

/**
 * Manage providers
 */
export async function providers(action, options = {}) {
  const hermesHome = getHermesHome();
  const envPath = path.join(hermesHome, '.env');

  const PROVIDERS = {
    'openrouter': {
      name: 'OpenRouter',
      key: 'OPENROUTER_API_KEY',
      url: 'https://openrouter.ai/keys',
      models: '100+ models via single API',
    },
    'anthropic': {
      name: 'Anthropic',
      key: 'ANTHROPIC_API_KEY',
      url: 'https://console.anthropic.com/',
      models: 'claude-sonnet-4, claude-opus-4',
    },
    'openai': {
      name: 'OpenAI',
      key: 'OPENAI_API_KEY',
      url: 'https://platform.openai.com/api-keys',
      models: 'gpt-4o, gpt-4-turbo',
    },
    'deepseek': {
      name: 'DeepSeek',
      key: 'DEEPSEEK_API_KEY',
      url: 'https://platform.deepseek.com/api_keys',
      models: 'deepseek-v3, deepseek-r1',
    },
    'groq': {
      name: 'Groq',
      key: 'GROQ_API_KEY',
      url: 'https://console.groq.com/keys',
      models: 'llama-3, mixtral (fast)',
    },
    'cerebras': {
      name: 'Cerebras',
      key: 'CEREBRAS_API_KEY',
      url: 'https://cloud.cerebras.ai/',
      models: 'llama-3 (fast)',
    },
    'together': {
      name: 'Together AI',
      key: 'TOGETHER_API_KEY',
      url: 'https://api.together.xyz/settings/api-keys',
      models: 'open source models',
    },
    'mistral': {
      name: 'Mistral',
      key: 'MISTRAL_API_KEY',
      url: 'https://console.mistral.ai/',
      models: 'mistral-large, codestral',
    },
    'huggingface': {
      name: 'Hugging Face',
      key: 'HF_TOKEN',
      url: 'https://huggingface.co/settings/tokens',
      models: 'model hub access',
    },
    'minimax': {
      name: 'MiniMax',
      key: 'MINIMAX_API_KEY',
      url: 'https://api.minimax.chat/',
      models: 'MiniMax-M2.7, free tier',
    },
    'kimi': {
      name: 'Kimi / Moonshot',
      key: 'KIMI_API_KEY',
      url: 'https://platform.moonshot.cn/',
      models: 'moonshot-v1',
    },
    'glm': {
      name: 'Z.AI / GLM',
      key: 'GLM_API_KEY',
      url: 'https://open.bigmodel.cn/',
      models: 'glm-4',
    },
  };

  // load current env
  let envVars = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx > 0) envVars[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
    }
  }

  switch (action) {
    case 'list':
    case 'ls':
      header('providers');
      for (const [id, p] of Object.entries(PROVIDERS)) {
        const hasKey = !!envVars[p.key];
        const status = hasKey ? '✓' : '✗';
        const display = hasKey ? `****${envVars[p.key].slice(-4)}` : 'not set';
        console.log(`  ${status} ${p.name.padEnd(16)} ${p.key.padEnd(24)} ${display}`);
      }
      console.log('');
      break;

    case 'add':
    case 'set': {
      const choices = Object.entries(PROVIDERS).map(([id, p]) => ({
        name: p.name,
        desc: `${p.models} — ${envVars[p.key] ? 'already set' : 'not set'}`,
        id,
      }));

      const selected = await promptSelect('select provider to add:', choices);
      if (!selected) return;

      const provider = PROVIDERS[selected.id];
      info(`get your key at: ${provider.url}`);
      const key = await promptPassword(`${provider.key}: `);

      if (key) {
        envVars[provider.key] = key;
        saveEnv(envPath, envVars);
        success(`${provider.name} configured`);
      }
      break;
    }

    case 'remove':
    case 'rm': {
      const configured = Object.entries(PROVIDERS)
        .filter(([_, p]) => envVars[p.key])
        .map(([id, p]) => ({ name: p.name, desc: p.key, id }));

      if (configured.length === 0) {
        info('no providers configured');
        return;
      }

      const selected = await promptSelect('select provider to remove:', configured);
      if (selected) {
        const provider = PROVIDERS[selected.id];
        delete envVars[provider.key];
        saveEnv(envPath, envVars);
        success(`${provider.name} removed`);
      }
      break;
    }

    case 'test':
      header('testing providers');
      for (const [id, p] of Object.entries(PROVIDERS)) {
        if (!envVars[p.key]) continue;
        process.stdout.write(`  ${p.name.padEnd(16)} `);
        // basic validation — key format check
        const key = envVars[p.key];
        if (key.length < 8) {
          console.log('✗ key looks too short');
        } else {
          console.log(`✓ set (${key.length} chars)`);
        }
      }
      console.log('');
      break;

    default:
      console.log('usage:');
      console.log('  hermes-install providers list    show configured providers');
      console.log('  hermes-install providers add     add a provider');
      console.log('  hermes-install providers remove  remove a provider');
      console.log('  hermes-install providers test    validate keys');
  }
}

function saveEnv(envPath, vars) {
  const content = Object.entries(vars)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  fs.writeFileSync(envPath, content);
  fs.chmodSync(envPath, 0o600);
}
