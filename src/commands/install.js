import fs from 'node:fs';
import path from 'node:path';
import {
  run, runSafe, commandExists, isHermesInstalled, getHermesHome,
  getOS, getPythonVersion, getHermesVersion
} from '../utils/system.js';
import {
  header, step, success, error, warning, info, divider,
  promptConfirm, promptText, promptPassword, promptSelect
} from '../utils/prompt.js';
import { hasBrew, installSystemPackage, detectShell, getShellRC } from '../utils/shell.js';

/**
 * Full one-command install
 */
export async function install(options = {}) {
  header('hermes install');

  const osInfo = getOS();
  const pyInfo = getPythonVersion();

  // check existing install
  if (isHermesInstalled() && !options.force) {
    const version = getHermesVersion();
    info(`hermes already installed: ${version}`);
    const reinstall = await promptConfirm('reinstall?', false);
    if (!reinstall) return;
  }

  step(1, 'checking system requirements');

  // python
  if (!pyInfo) {
    error('python 3.10+ is required');
    info('install python first:');
    if (osInfo.platform === 'darwin') info('  brew install python@3.12');
    else if (osInfo.distro) info('  sudo apt install python3 python3-pip python3-venv');
    process.exit(1);
  }
  success(`python ${pyInfo.version}`);

  if (parseFloat(pyInfo.version) < 3.10) {
    warning(`python ${pyInfo.version} detected — 3.10+ recommended`);
  }

  // git
  if (!commandExists('git')) {
    error('git is required');
    if (osInfo.platform === 'darwin') {
      const installGit = await promptConfirm('install git via brew?', true);
      if (installGit) installSystemPackage('git');
    }
    process.exit(1);
  }
  success('git');

  // node (optional, for some tools)
  if (commandExists('node')) {
    success('node.js');
  } else {
    warning('node.js not found (optional, needed for some integrations)');
  }

  divider();
  step(2, 'installing hermes');

  const installDir = options.dir || path.join(process.env.HOME, 'hermes-agent');

  if (fs.existsSync(installDir)) {
    info(`updating existing install at ${installDir}`);
    run(`cd ${installDir} && git pull`, { timeout: 120000 });
  } else {
    info(`cloning to ${installDir}`);
    const result = runSafe(
      `git clone https://github.com/NousResearch/hermes-agent.git ${installDir}`,
      { timeout: 120000 }
    );
    if (!result.success) {
      error(`clone failed: ${result.output}`);
      process.exit(1);
    }
  }

  divider();
  step(3, 'setting up virtual environment');

  const venvDir = path.join(installDir, '.venv');
  if (!fs.existsSync(venvDir)) {
    info('creating venv...');
    run(`${pyInfo.cmd} -m venv ${venvDir}`);
  }

  info('installing dependencies...');
  const pipBin = path.join(venvDir, 'bin', 'pip');
  run(`${pipBin} install --upgrade pip`, { timeout: 60000 });
  run(`${pipBin} install -r ${path.join(installDir, 'requirements.txt')}`, { timeout: 300000 });

  divider();
  step(4, 'creating hermes home');

  const hermesHome = getHermesHome();
  fs.mkdirSync(hermesHome, { recursive: true });
  fs.mkdirSync(path.join(hermesHome, 'skills'), { recursive: true });
  fs.mkdirSync(path.join(hermesHome, 'sessions'), { recursive: true });
  fs.mkdirSync(path.join(hermesHome, 'logs'), { recursive: true });
  success('directories created');

  divider();
  step(5, 'creating launcher');

  const launcherBin = path.join(process.env.HOME, '.local', 'bin');
  fs.mkdirSync(launcherBin, { recursive: true });

  const launcherScript = `#!/bin/bash
export HERMES_HOME="${hermesHome}"
exec "${venvDir}/bin/python" "${path.join(installDir, 'run_agent.py')}" "$@"
`;

  const wrapperScript = `#!/bin/bash
# hermes wrapper — delegates to venv
export HERMES_HOME="${hermesHome}"
export HERMES_SOURCE_DIR="${installDir}"
cd "${installDir}"
exec "${venvDir}/bin/python" -m hermes_cli.main "$@"
`;

  fs.writeFileSync(path.join(launcherBin, 'hermes'), wrapperScript);
  run(`chmod +x ${path.join(launcherBin, 'hermes')}`);
  success('launcher created');

  // add to PATH
  const shellRc = getShellRC();
  const existing = fs.existsSync(shellRc) ? fs.readFileSync(shellRc, 'utf8') : '';
  if (!existing.includes(launcherBin)) {
    fs.appendFileSync(shellRc, `\n# hermes-install\nexport PATH="${launcherBin}:$PATH"\n`);
    info(`added ${launcherBin} to PATH in ${shellRc}`);
    info('run: source ' + shellRc);
  }

  divider();
  success('hermes installed successfully!');
  console.log('');
  console.log('  next steps:');
  console.log('    1. source your shell rc: source ' + shellRc);
  console.log('    2. run setup: hermes-install setup');
  console.log('    3. or run hermes directly: hermes');
  console.log('');
}
