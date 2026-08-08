import { run, runSafe, commandExists } from './system.js';

/**
 * Detect shell
 */
export function detectShell() {
  const shell = process.env.SHELL || '';
  if (shell.includes('zsh')) return 'zsh';
  if (shell.includes('bash')) return 'bash';
  if (shell.includes('fish')) return 'fish';
  return 'unknown';
}

/**
 * Get shell rc file
 */
export function getShellRC() {
  const shell = detectShell();
  const home = process.env.HOME;
  switch (shell) {
    case 'zsh': return `${home}/.zshrc`;
    case 'bash': return `${home}/.bashrc`;
    case 'fish': return `${home}/.config/fish/config.fish`;
    default: return `${home}/.profile`;
  }
}

/**
 * Add to PATH in shell rc
 */
export function addToPATH(dir) {
  const rc = getShellRC();
  const shell = detectShell();
  const exportLine = shell === 'fish'
    ? `set -gx PATH ${dir} $PATH`
    : `export PATH="${dir}:$PATH"`;

  try {
    const existing = runSafe(`cat ${rc}`).output || '';
    if (existing.includes(dir)) return false;

    run(`echo '\n# hermes-install' >> ${rc}`);
    run(`echo '${exportLine}' >> ${rc}`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Source a file
 */
export function sourceFile(filePath) {
  const shell = detectShell();
  if (shell === 'fish') {
    run(`source ${filePath}`);
  } else {
    run(`. ${filePath}`);
  }
}

/**
 * Check if python package is installed
 */
export function hasPythonPackage(pkg) {
  const result = runSafe(`python3 -c "import ${pkg}"`);
  return result.success;
}

/**
 * Install python package via pip
 */
export function installPipPackage(pkg) {
  const result = runSafe(`pip3 install ${pkg}`);
  return result.success;
}

/**
 * Check if brew is available (macOS)
 */
export function hasBrew() {
  return commandExists('brew');
}

/**
 * Check if apt is available (Linux)
 */
export function hasApt() {
  return commandExists('apt-get');
}

/**
 * Install package via system package manager
 */
export function installSystemPackage(pkg) {
  if (hasBrew()) {
    return runSafe(`brew install ${pkg}`).success;
  } else if (hasApt()) {
    return runSafe(`sudo apt-get install -y ${pkg}`).success;
  }
  return false;
}
