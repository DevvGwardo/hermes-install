import fs from 'node:fs';
import path from 'node:path';
import {
  run, runSafe, commandExists, isHermesInstalled, getHermesHome,
  getHermesVersion, getOS, getPythonVersion
} from '../utils/system.js';
import { header, success, error, warning, info, divider } from '../utils/prompt.js';
import { detectShell, hasPythonPackage } from '../utils/shell.js';

/**
 * Health check — diagnose common issues
 */
export async function doctor(options = {}) {
  header('hermes doctor');

  let issues = 0;
  let warnings = 0;

  // system
  const osInfo = getOS();
  info(`system: ${osInfo.platform} ${osInfo.arch}${osInfo.distro ? ` (${osInfo.distro})` : ''}`);

  // python
  const pyInfo = getPythonVersion();
  if (!pyInfo) {
    error('python not found');
    issues++;
  } else {
    if (parseFloat(pyInfo.version) >= 3.10) {
      success(`python ${pyInfo.version}`);
    } else {
      warning(`python ${pyInfo.version} (3.10+ recommended)`);
      warnings++;
    }
  }

  // git
  if (commandExists('git')) {
    success('git');
  } else {
    error('git not found');
    issues++;
  }

  // hermes
  divider();
  if (isHermesInstalled()) {
    const version = getHermesVersion();
    success(`hermes: ${version || 'installed'}`);
  } else {
    error('hermes not found in PATH');
    info('run: hermes-install install');
    issues++;
  }

  // hermes home
  const hermesHome = getHermesHome();
  if (fs.existsSync(hermesHome)) {
    success(`hermes home: ${hermesHome}`);
  } else {
    error(`hermes home not found: ${hermesHome}`);
    issues++;
  }

  // config files
  divider();
  info('checking config files...');

  const configPath = path.join(hermesHome, 'config.yaml');
  if (fs.existsSync(configPath)) {
    success('config.yaml');
  } else {
    warning('config.yaml missing');
    info('run: hermes setup');
    warnings++;
  }

  const envPath = path.join(hermesHome, '.env');
  if (fs.existsSync(envPath)) {
    success('.env');

    // check for API keys
    const envContent = fs.readFileSync(envPath, 'utf8');
    const keyProviders = {
      'OPENROUTER_API_KEY': 'OpenRouter',
      'ANTHROPIC_API_KEY': 'Anthropic',
      'OPENAI_API_KEY': 'OpenAI',
      'DEEPSEEK_API_KEY': 'DeepSeek',
    };

    let hasAnyKey = false;
    for (const [key, name] of Object.entries(keyProviders)) {
      if (envContent.includes(key)) {
        success(`  ${name} key found`);
        hasAnyKey = true;
      }
    }

    if (!hasAnyKey) {
      warning('no API keys found in .env');
      info('run: hermes-install providers');
      warnings++;
    }
  } else {
    warning('.env missing — no API keys configured');
    info('run: hermes-install setup');
    warnings++;
  }

  // skills directory
  divider();
  const skillsDir = path.join(hermesHome, 'skills');
  if (fs.existsSync(skillsDir)) {
    const skills = fs.readdirSync(skillsDir).filter(d => !d.startsWith('.'));
    success(`skills: ${skills.length} installed`);
  } else {
    info('skills directory will be created on first use');
  }

  // sessions
  const sessionsDir = path.join(hermesHome, 'sessions');
  if (fs.existsSync(sessionsDir)) {
    const sessions = fs.readdirSync(sessionsDir).filter(f => f.endsWith('.json'));
    success(`sessions: ${sessions.length} stored`);
  }

  // logs
  const logsDir = path.join(hermesHome, 'logs');
  if (fs.existsSync(logsDir)) {
    const logs = fs.readdirSync(logsDir);
    success(`logs: ${logs.length} files`);
  }

  // gateway
  divider();
  info('checking gateway...');
  if (commandExists('hermes')) {
    const gwResult = runSafe('hermes gateway status', { timeout: 10000 });
    if (gwResult.success && gwResult.output) {
      success(`gateway: ${gwResult.output.split('\n')[0]}`);
    } else {
      info('gateway not running (run: hermes gateway start)');
    }
  }

  // final report
  divider();
  if (issues === 0 && warnings === 0) {
    success('all checks passed!');
  } else {
    if (issues > 0) error(`${issues} issue(s) found`);
    if (warnings > 0) warning(`${warnings} warning(s)`);
    console.log('');
    console.log('  common fixes:');
    console.log('    hermes-install install     reinstall hermes');
    console.log('    hermes-install setup       run setup wizard');
    console.log('    hermes-install providers   configure API keys');
    console.log('    hermes doctor --fix        auto-fix issues');
    console.log('');
  }
}
