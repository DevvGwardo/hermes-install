import { run, runSafe, commandExists } from '../utils/system.js';
import { header, info, error } from '../utils/prompt.js';

/**
 * Manage profiles
 */
export async function profiles(action, options = {}) {
  if (!commandExists('hermes')) {
    error('hermes not in PATH. run: hermes-install install');
    process.exit(1);
  }

  switch (action) {
    case 'list':
    case 'ls':
      header('hermes profiles');
      run('hermes profile list');
      break;

    case 'create': {
      const name = options.name || process.argv[4];
      if (!name) {
        error('usage: hermes-install profiles create <name>');
        break;
      }
      run(`hermes profile create ${name}`);
      break;
    }

    case 'use':
    case 'switch': {
      const name = options.name || process.argv[4];
      if (!name) {
        error('usage: hermes-install profiles use <name>');
        break;
      }
      run(`hermes profile use ${name}`);
      break;
    }

    case 'delete':
    case 'rm': {
      const name = options.name || process.argv[4];
      if (!name) {
        error('usage: hermes-install profiles delete <name>');
        break;
      }
      run(`hermes profile delete ${name}`);
      break;
    }

    case 'clone': {
      const src = process.argv[4];
      const dst = process.argv[5];
      if (!src || !dst) {
        error('usage: hermes-install profiles clone <source> <new-name>');
        break;
      }
      run(`hermes profile create ${dst} --clone ${src}`);
      break;
    }

    case 'export': {
      const name = process.argv[4];
      if (!name) {
        error('usage: hermes-install profiles export <name>');
        break;
      }
      run(`hermes profile export ${name}`);
      break;
    }

    default:
      console.log('usage:');
      console.log('  hermes-install profiles list     list profiles');
      console.log('  hermes-install profiles create   create a new profile');
      console.log('  hermes-install profiles use      set active profile');
      console.log('  hermes-install profiles delete   delete a profile');
      console.log('  hermes-install profiles clone    clone a profile');
      console.log('  hermes-install profiles export   export a profile');
  }
}
