#!/usr/bin/env node

import { program } from 'commander';
import { install } from './commands/install.js';
import { setup } from './commands/setup.js';
import { doctor } from './commands/doctor.js';
import { config } from './commands/config.js';
import { providers } from './commands/providers.js';
import { mcp } from './commands/mcp.js';
import { profiles } from './commands/profiles.js';
import { gateway } from './commands/gateway.js';
import { update } from './commands/update.js';
import { env } from './commands/env.js';

program
  .name('hermes-install')
  .description('one-command installer and setup wizard for hermes agent')
  .version('1.0.0');

// install
program
  .command('install')
  .description('install hermes agent (clone, venv, deps, launcher)')
  .option('-d, --dir <path>', 'install directory')
  .option('-f, --force', 'reinstall if already installed')
  .action((opts) => install(opts));

// setup
program
  .command('setup')
  .description('interactive setup wizard (providers, tools, gateway)')
  .action(() => setup());

// doctor
program
  .command('doctor')
  .description('health check — diagnose common issues')
  .action(() => doctor());

// config
program
  .command('config [action]')
  .description('view, edit, or set config (view|edit|path|env-path|set|list)')
  .option('-k, --key <key>', 'config key (for set)')
  .option('-v, --value <value>', 'config value (for set)')
  .action((action, opts) => config(action || 'view', opts));

// providers
program
  .command('providers [action]')
  .description('manage API providers (list|add|remove|test)')
  .action((action) => providers(action || 'list'));

// mcp
program
  .command('mcp [action]')
  .description('manage MCP servers (list|add|remove|test|presets)')
  .action((action) => mcp(action || 'list'));

// profiles
program
  .command('profiles [action]')
  .description('manage profiles (list|create|use|delete|clone|export)')
  .action((action, opts) => profiles(action || 'list', opts));

// gateway
program
  .command('gateway [action]')
  .description('manage gateway (status|start|stop|restart|logs|setup|install)')
  .action((action) => gateway(action || 'status'));

// update
program
  .command('update')
  .description('update hermes and hermes-install')
  .action(() => update());

// env
program
  .command('env [action] [key]')
  .description('manage .env variables (list|get|set|delete|path|edit)')
  .option('-s, --show', 'show actual values instead of masked')
  .option('-v, --value <value>', 'value (for set)')
  .action((action, key, opts) => env(action || 'list', key, opts));

// default — run setup if no command
program.action(() => {
  console.log('');
  console.log('  hermes-install — hermes agent installer & setup wizard');
  console.log('');
  console.log('  quick start:');
  console.log('    hermes-install install       install hermes');
  console.log('    hermes-install setup         run setup wizard');
  console.log('    hermes-install doctor        health check');
  console.log('');
  console.log('  manage:');
  console.log('    hermes-install providers     API keys');
  console.log('    hermes-install mcp           MCP servers');
  console.log('    hermes-install profiles      profiles');
  console.log('    hermes-install gateway       messaging');
  console.log('    hermes-install env           .env variables');
  console.log('    hermes-install config        config.yaml');
  console.log('    hermes-install update        update everything');
  console.log('');
});

program.parse();
