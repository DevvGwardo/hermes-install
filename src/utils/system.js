import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HOME = os.homedir();
const HERMES_HOME = path.join(HOME, '.hermes');

/**
 * Run a shell command and return output
 */
export function run(cmd, opts = {}) {
  try {
    return execSync(cmd, {
      encoding: 'utf8',
      stdio: opts.silent ? 'pipe' : 'inherit',
      timeout: opts.timeout || 120000,
      ...opts,
    })?.trim();
  } catch (e) {
    if (opts.throws) throw e;
    return null;
  }
}

/**
 * Run a command and return { success, output, code }
 */
export function runSafe(cmd, opts = {}) {
  try {
    const output = execSync(cmd, {
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: opts.timeout || 120000,
      ...opts,
    })?.trim();
    return { success: true, output, code: 0 };
  } catch (e) {
    return { success: false, output: e.stderr?.toString() || e.message, code: e.status || 1 };
  }
}

/**
 * Check if a command exists
 */
export function commandExists(cmd) {
  const result = runSafe(`command -v ${cmd}`);
  return result.success;
}

/**
 * Get hermes home directory
 */
export function getHermesHome() {
  return HERMES_HOME;
}

/**
 * Check if hermes is installed
 */
export function isHermesInstalled() {
  return commandExists('hermes');
}

/**
 * Get hermes version
 */
export function getHermesVersion() {
  const result = runSafe('hermes --version');
  return result.success ? result.output : null;
}

/**
 * Get OS info
 */
export function getOS() {
  const platform = os.platform();
  const arch = os.arch();
  let distro = null;

  if (platform === 'linux') {
    const lsb = runSafe('lsb_release -is', { silent: true });
    if (lsb.success) distro = lsb.output;
    else {
      try {
        const osRelease = fs.readFileSync('/etc/os-release', 'utf8');
        const match = osRelease.match(/^ID=(.+)$/m);
        if (match) distro = match[1].replace(/"/g, '');
      } catch {}
    }
  }

  return { platform, arch, distro };
}

/**
 * Get Python version
 */
export function getPythonVersion() {
  for (const cmd of ['python3', 'python']) {
    const result = runSafe(`${cmd} --version`);
    if (result.success) {
      const match = result.output.match(/Python (\d+\.\d+\.\d+)/);
      if (match) return { cmd, version: match[1] };
    }
  }
  return null;
}

/**
 * Get pip version
 */
export function getPipVersion() {
  for (const cmd of ['pip3', 'pip']) {
    const result = runSafe(`${cmd} --version`);
    if (result.success) return result.output.split(' ')[1];
  }
  return null;
}

/**
 * Check if running in tmux
 */
export function isInTmux() {
  return !!process.env.TMUX;
}
