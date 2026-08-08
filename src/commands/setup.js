import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome, isHermesInstalled, run, runSafe } from '../utils/system.js';
import {
  header, step, success, error, warning, info, divider,
  promptConfirm, promptText, promptPassword, promptSelect, promptMultiSelect
} from '../utils/prompt.js';

/**
 * Interactive setup wizard
 */
export async function setup(options = {}) {
  header('hermes setup wizard');

  if (!isHermesInstalled()) {
    error('hermes not found. run hermes-install install first');
    process.exit(1);
  }

  const hermesHome = getHermesHome();
  const envPath = path.join(hermesHome, '.env');
  const configPath = path.join(hermesHome, 'config.yaml');

  // load existing env
  let envVars = {};
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    for (const line of content.split('\n')) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx > 0) {
        envVars[trimmed.slice(0, eqIdx)] = trimmed.slice(eqIdx + 1);
      }
    }
  }

  // step 1: choose provider
  divider();
  step(1, 'configure model provider');

  const providers = [
    { name: 'OpenRouter', desc: '100+ models, pay-as-you-go (recommended)', key: 'OPENROUTER_API_KEY', url: 'https://openrouter.ai/keys' },
    { name: 'Anthropic', desc: 'Claude models directly', key: 'ANTHROPIC_API_KEY', url: 'https://console.anthropic.com/' },
    { name: 'OpenAI', desc: 'GPT models', key: 'OPENAI_API_KEY', url: 'https://platform.openai.com/api-keys' },
    { name: 'DeepSeek', desc: 'Cheap and capable', key: 'DEEPSEEK_API_KEY', url: 'https://platform.deepseek.com/api_keys' },
    { name: 'Google/Gemini', desc: 'Gemini models via OpenRouter or direct', key: 'GOOGLE_API_KEY', url: 'https://aistudio.google.com/app/apikey' },
    { name: 'Nous Portal', desc: 'Nous Research models (OAuth)', key: null, oauth: true },
    { name: 'Skip', desc: 'configure later', key: null },
  ];

  const provider = await promptSelect('which provider?', providers);

  if (provider && provider.key) {
    const existing = envVars[provider.key];
    if (existing) {
      info(`${provider.key} already set (****${existing.slice(-4)})`);
      const keep = await promptConfirm('keep existing key?', true);
      if (!keep) {
        const newKey = await promptPassword(`enter new ${provider.key}: `);
        if (newKey) envVars[provider.key] = newKey;
      }
    } else {
      info(`get your key at: ${provider.url}`);
      const key = await promptPassword(`${provider.key}: `);
      if (key) envVars[provider.key] = key;
    }
  } else if (provider?.oauth) {
    info('run: hermes login --provider nous');
  }

  // step 2: additional providers
  divider();
  step(2, 'additional providers (optional)');

  const extraProviders = [
    { name: 'Groq', desc: 'Fast inference, free tier', key: 'GROQ_API_KEY' },
    { name: 'Cerebras', desc: 'Fast inference', key: 'CEREBRAS_API_KEY' },
    { name: 'Together AI', desc: 'Open source models', key: 'TOGETHER_API_KEY' },
    { name: 'Mistral', desc: 'Mistral models', key: 'MISTRAL_API_KEY' },
    { name: 'Hugging Face', desc: 'Model hub access', key: 'HF_TOKEN' },
    { name: 'Skip', desc: 'none for now' },
  ];

  const addMore = await promptConfirm('add more providers?', false);
  if (addMore) {
    const extras = await promptMultiSelect('select providers to add:', extraProviders);
    for (const p of extras) {
      if (p.key) {
        const key = await promptPassword(`${p.key}: `);
        if (key) envVars[p.key] = key;
      }
    }
  }

  // step 3: toolsets
  divider();
  step(3, 'configure toolsets');

  const toolsets = [
    { name: 'web', desc: 'web search and content extraction', default: true },
    { name: 'terminal', desc: 'shell command execution', default: true },
    { name: 'file', desc: 'file read/write/search', default: true },
    { name: 'browser', desc: 'browser automation (needs Browserbase or local Chrome)' },
    { name: 'vision', desc: 'image analysis' },
    { name: 'tts', desc: 'text-to-speech' },
    { name: 'image_gen', desc: 'AI image generation' },
    { name: 'code_execution', desc: 'sandboxed Python execution' },
    { name: 'memory', desc: 'persistent cross-session memory', default: true },
    { name: 'cronjob', desc: 'scheduled tasks' },
  ];

  const configureTools = await promptConfirm('configure toolsets?', true);
  let selectedToolsets = [];
  if (configureTools) {
    console.log('\n  default toolsets: web, terminal, file, memory');
    const customize = await promptConfirm('customize toolsets?', false);
    if (customize) {
      selectedToolsets = await promptMultiSelect('select toolsets:', toolsets);
      selectedToolsets = selectedToolsets.map(t => t.name);
    } else {
      selectedToolsets = toolsets.filter(t => t.default).map(t => t.name);
    }
  }

  // step 4: gateway
  divider();
  step(4, 'messaging gateway (optional)');

  const platforms = [
    { name: 'Telegram', desc: 'most popular for personal use' },
    { name: 'Discord', desc: 'communities and teams' },
    { name: 'Slack', desc: 'workplace integration' },
    { name: 'WhatsApp', desc: 'via whatsapp-web.js' },
    { name: 'Matrix', desc: 'decentralized messaging' },
    { name: 'None', desc: 'CLI only for now' },
  ];

  const setupGateway = await promptConfirm('set up messaging gateway?', false);
  if (setupGateway) {
    const platform = await promptSelect('select platform:', platforms);
    if (platform && platform.name !== 'None') {
      info(`gateway setup for ${platform.name}:`);
      switch (platform.name) {
        case 'Telegram':
          const tgToken = await promptPassword('Telegram bot token (from @BotFather): ');
          if (tgToken) envVars.TELEGRAM_BOT_TOKEN = tgToken;
          break;
        case 'Discord':
          const dcToken = await promptPassword('Discord bot token: ');
          if (dcToken) envVars.DISCORD_TOKEN = dcToken;
          break;
        case 'Slack':
          const slToken = await promptPassword('Slack bot token: ');
          const slSecret = await promptPassword('Slack signing secret: ');
          if (slToken) envVars.SLACK_TOKEN = slToken;
          if (slSecret) envVars.SLACK_SIGNING_SECRET = slSecret;
          break;
      }
      info('run: hermes gateway setup for full configuration');
    }
  }

  // step 5: save
  divider();
  step(5, 'saving configuration');

  // write .env
  const envContent = Object.entries(envVars)
    .map(([k, v]) => `${k}=${v}`)
    .join('\n') + '\n';
  fs.writeFileSync(envPath, envContent);
  fs.chmodSync(envPath, 0o600);
  success(`${envPath} written (${Object.keys(envVars).length} variables)`);

  // write config.yaml if not exists
  if (!fs.existsSync(configPath)) {
    const modelDefault = provider?.name?.toLowerCase().replace(/[^a-z]/g, '') || 'openrouter';
    const config = `# hermes configuration
# docs: https://hermes-agent.nousresearch.com/docs/user-guide/configuration

model:
  default: claude-sonnet-4-5
  provider: ${modelDefault}

agent:
  max_turns: 90

terminal:
  backend: local
  timeout: 180

display:
  skin: default
  tool_progress: true

memory:
  memory_enabled: true
  user_profile_enabled: true

compression:
  enabled: true
  threshold: 0.50
  target_ratio: 0.20
`;
    fs.writeFileSync(configPath, config);
    success(`${configPath} written`);
  }

  // toolsets config
  if (selectedToolsets.length > 0) {
    const toolsetsPath = path.join(hermesHome, 'toolsets.json');
    fs.writeFileSync(toolsetsPath, JSON.stringify({ enabled: selectedToolsets }, null, 2));
    success(`toolsets: ${selectedToolsets.join(', ')}`);
  }

  divider();
  success('setup complete!');
  console.log('');
  console.log('  start hermes:');
  console.log('    hermes');
  console.log('');
  console.log('  quick test:');
  console.log('    hermes chat -q "hello, what can you do?"');
  console.log('');
  console.log('  more config:');
  console.log('    hermes config edit');
  console.log('    hermes-install doctor');
  console.log('');
}
