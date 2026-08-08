import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome, run, runSafe } from '../utils/system.js';
import { header, success, error, info, divider } from '../utils/prompt.js';

/**
 * View or edit config
 */
export async function config(action, options = {}) {
  const hermesHome = getHermesHome();
  const configPath = path.join(hermesHome, 'config.yaml');
  const envPath = path.join(hermesHome, '.env');

  switch (action) {
    case 'view':
    case 'show':
      header('hermes config');
      if (fs.existsSync(configPath)) {
        console.log(fs.readFileSync(configPath, 'utf8'));
      } else {
        error('config.yaml not found');
        info('run: hermes-install setup');
      }
      break;

    case 'edit':
      const editor = process.env.EDITOR || 'nano';
      run(`${editor} ${configPath}`);
      break;

    case 'path':
      console.log(configPath);
      break;

    case 'env-path':
      console.log(envPath);
      break;

    case 'set':
      if (!options.key) {
        error('usage: hermes-install config set KEY VALUE');
        process.exit(1);
      }
      if (options.value === undefined) {
        error('value required');
        process.exit(1);
      }

      // handle .env vars
      if (options.key.includes('_KEY') || options.key.includes('_TOKEN') || options.key.includes('_SECRET')) {
        let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
        const regex = new RegExp(`^${options.key}=.*$`, 'm');
        if (regex.test(envContent)) {
          envContent = envContent.replace(regex, `${options.key}=${options.value}`);
        } else {
          envContent += `\n${options.key}=${options.value}\n`;
        }
        fs.writeFileSync(envPath, envContent);
        success(`set ${options.key} in .env`);
      } else {
        // config.yaml — use hermes config set if available
        const result = runSafe(`hermes config set ${options.key} ${options.value}`);
        if (result.success) {
          success(`set ${options.key}`);
        } else {
          // manual yaml edit
          if (!fs.existsSync(configPath)) {
            error('config.yaml not found. run: hermes-install setup');
            process.exit(1);
          }
          info(`edit config.yaml manually to set ${options.key}=${options.value}`);
        }
      }
      break;

    case 'list':
      header('hermes config keys');
      if (fs.existsSync(configPath)) {
        console.log(fs.readFileSync(configPath, 'utf8'));
      }
      divider();
      header('.env variables');
      if (fs.existsSync(envPath)) {
        const content = fs.readFileSync(envPath, 'utf8');
        for (const line of content.split('\n')) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          const eqIdx = trimmed.indexOf('=');
          if (eqIdx > 0) {
            const key = trimmed.slice(0, eqIdx);
            const val = trimmed.slice(eqIdx + 1);
            const masked = val.length > 4 ? '****' + val.slice(-4) : '****';
            console.log(`  ${key}=${masked}`);
          }
        }
      }
      console.log('');
      break;

    default:
      console.log('usage:');
      console.log('  hermes-install config view     show config.yaml');
      console.log('  hermes-install config edit     open in $EDITOR');
      console.log('  hermes-install config path     print config path');
      console.log('  hermes-install config env-path print .env path');
      console.log('  hermes-install config set K V  set a config value');
      console.log('  hermes-install config list     list all config (masked)');
  }
}
