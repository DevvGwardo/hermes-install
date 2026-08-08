import fs from 'node:fs';
import path from 'node:path';
import { getHermesHome, run, runSafe, commandExists } from '../utils/system.js';
import {
  header, success, error, info, divider,
  promptText, promptConfirm, promptSelect
} from '../utils/prompt.js';

/**
 * Manage MCP servers
 */
export async function mcp(action, options = {}) {
  const hermesHome = getHermesHome();

  const PRESET_SERVERS = {
    'github': {
      name: 'GitHub',
      desc: 'Repository management, issues, PRs',
      command: 'npx -y @modelcontextprotocol/server-github',
      env: { GITHUB_TOKEN: 'your github token' },
    },
    'filesystem': {
      name: 'Filesystem',
      desc: 'File operations with access control',
      command: 'npx -y @modelcontextprotocol/server-filesystem',
      args: ['/path/to/allowed/dir'],
    },
    'brave-search': {
      name: 'Brave Search',
      desc: 'Web search via Brave API',
      command: 'npx -y @modelcontextprotocol/server-brave-search',
      env: { BRAVE_API_KEY: 'your brave api key' },
    },
    'puppeteer': {
      name: 'Puppeteer',
      desc: 'Browser automation',
      command: 'npx -y @modelcontextprotocol/server-puppeteer',
    },
    'postgres': {
      name: 'PostgreSQL',
      desc: 'Database queries',
      command: 'npx -y @modelcontextprotocol/server-postgres',
      args: ['postgresql://localhost/mydb'],
    },
    'memory': {
      name: 'Memory',
      desc: 'Knowledge graph memory',
      command: 'npx -y @modelcontextprotocol/server-memory',
    },
  };

  // find hermes mcp config
  const configPath = path.join(hermesHome, 'config.yaml');

  switch (action) {
    case 'list':
    case 'ls':
      header('MCP servers');
      if (commandExists('hermes')) {
        run('hermes mcp list');
      } else {
        info('hermes not in PATH — showing presets');
        for (const [id, server] of Object.entries(PRESET_SERVERS)) {
          console.log(`  • ${server.name.padEnd(16)} ${server.desc}`);
        }
      }
      console.log('');
      break;

    case 'add': {
      const choices = Object.entries(PRESET_SERVERS).map(([id, s]) => ({
        name: s.name,
        desc: s.desc,
        id,
      }));

      const selected = await promptSelect('select server to add:', choices);
      if (!selected) return;

      const server = PRESET_SERVERS[selected.id];

      // collect env vars
      let envArgs = '';
      if (server.env) {
        for (const [envKey, envDesc] of Object.entries(server.env)) {
          const val = await promptText(`${envKey} (${envDesc})`);
          if (val) envArgs += ` --env ${envKey}="${val}"`;
        }
      }

      // collect args
      let cmdArgs = '';
      if (server.args) {
        for (const arg of server.args) {
          const val = await promptText(`argument (${arg})`, arg);
          cmdArgs += ` ${val}`;
        }
      }

      if (commandExists('hermes')) {
        const cmd = server.command + cmdArgs;
        const result = runSafe(`hermes mcp add ${selected.id} --command "${cmd}"${envArgs}`);
        if (result.success) {
          success(`added ${server.name}`);
        } else {
          error(`failed: ${result.output}`);
          info('add manually with:');
          console.log(`  hermes mcp add ${selected.id} --command "${cmd}"`);
        }
      } else {
        info('hermes not found. add manually with:');
        console.log(`  hermes mcp add ${selected.id} --command "${server.command}"`);
      }
      break;
    }

    case 'remove':
    case 'rm': {
      if (commandExists('hermes')) {
        const name = await promptText('server name to remove');
        if (name) {
          run(`hermes mcp remove ${name}`);
          success(`removed ${name}`);
        }
      } else {
        error('hermes not in PATH');
      }
      break;
    }

    case 'test': {
      if (commandExists('hermes')) {
        const name = await promptText('server name to test');
        if (name) run(`hermes mcp test ${name}`);
      } else {
        error('hermes not in PATH');
      }
      break;
    }

    case 'presets':
      header('available MCP server presets');
      for (const [id, server] of Object.entries(PRESET_SERVERS)) {
        console.log(`  ${id.padEnd(20)} ${server.name} — ${server.desc}`);
        console.log(`  ${''.padEnd(20)} cmd: ${server.command}`);
        if (server.env) {
          console.log(`  ${''.padEnd(20)} env: ${Object.keys(server.env).join(', ')}`);
        }
        console.log('');
      }
      break;

    default:
      console.log('usage:');
      console.log('  hermes-install mcp list      show configured servers');
      console.log('  hermes-install mcp add       add from presets');
      console.log('  hermes-install mcp remove    remove a server');
      console.log('  hermes-install mcp test       test a server');
      console.log('  hermes-install mcp presets   show available presets');
  }
}
