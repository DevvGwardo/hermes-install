import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome, run, runSafe, commandExists } from '../utils/system.js';
import {
  header, success, error, info, divider,
  promptSelect, promptText, promptPassword
} from '../utils/prompt.js';

/**
 * Gateway management
 */
export async function gateway(action, options = {}) {
  if (!commandExists('hermes')) {
    error('hermes not in PATH. run: hermes-install install');
    process.exit(1);
  }

  switch (action) {
    case 'status':
      header('gateway status');
      run('hermes gateway status');
      break;

    case 'start':
      run('hermes gateway start');
      break;

    case 'stop':
      run('hermes gateway stop');
      break;

    case 'restart':
      run('hermes gateway restart');
      break;

    case 'logs':
      run('hermes gateway logs --follow');
      break;

    case 'setup': {
      header('gateway platform setup');

      const platforms = [
        { name: 'Telegram', desc: 'bot token from @BotFather' },
        { name: 'Discord', desc: 'bot token from Discord developer portal' },
        { name: 'Slack', desc: 'app with bot token + signing secret' },
        { name: 'WhatsApp', desc: 'via whatsapp-web.js (QR scan)' },
        { name: 'Signal', desc: 'signal-cli bridge' },
        { name: 'Matrix', desc: 'matrix.org or self-hosted homeserver' },
        { name: 'Email', desc: 'IMAP/SMTP' },
        { name: 'Home Assistant', desc: 'HA instance with long-lived token' },
      ];

      const selected = await promptSelect('select platform to configure:', platforms);
      if (!selected) return;

      switch (selected.name) {
        case 'Telegram': {
          const token = await promptPassword('Telegram bot token: ');
          if (token) {
            runSafe(`hermes config set gateway.telegram.token ${token}`);
            success('Telegram configured');
            info('run: hermes gateway restart');
          }
          break;
        }
        case 'Discord': {
          const token = await promptPassword('Discord bot token: ');
          if (token) {
            runSafe(`hermes config set gateway.discord.token ${token}`);
            success('Discord configured');
            info('run: hermes gateway restart');
          }
          break;
        }
        case 'Slack': {
          const token = await promptPassword('Slack bot token (xoxb-...): ');
          const secret = await promptPassword('Slack signing secret: ');
          if (token) {
            runSafe(`hermes config set gateway.slack.token ${token}`);
            if (secret) runSafe(`hermes config set gateway.slack.signing_secret ${secret}`);
            success('Slack configured');
            info('run: hermes gateway restart');
          }
          break;
        }
        default:
          info(`run: hermes gateway setup`);
          break;
      }
      break;
    }

    case 'install':
      run('hermes gateway install');
      break;

    default:
      console.log('usage:');
      console.log('  hermes-install gateway status    check gateway status');
      console.log('  hermes-install gateway start     start gateway');
      console.log('  hermes-install gateway stop      stop gateway');
      console.log('  hermes-install gateway restart   restart gateway');
      console.log('  hermes-install gateway logs      tail gateway logs');
      console.log('  hermes-install gateway setup     configure a platform');
      console.log('  hermes-install gateway install   install as service');
  }
}
