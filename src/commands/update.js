import { run, runSafe, commandExists, getHermesVersion } from '../utils/system.js';
import { header, success, error, info, divider } from '../utils/prompt.js';

/**
 * Update hermes
 */
export async function update(options = {}) {
  header('hermes update');

  if (commandExists('hermes')) {
    const before = getHermesVersion();
    info(`current: ${before || 'unknown'}`);

    const result = runSafe('hermes update');
    if (result.success) {
      const after = getHermesVersion();
      success(`updated: ${after || 'complete'}`);
    } else {
      // try git pull fallback
      info('trying git-based update...');
      const gitResult = runSafe('hermes-install install --force');
      if (gitResult.success) {
        success('updated via reinstall');
      } else {
        error('update failed');
        info('try manually:');
        console.log('  cd ~/hermes-agent && git pull');
        console.log('  pip install -r requirements.txt');
      }
    }
  } else {
    error('hermes not found');
    info('run: hermes-install install');
  }

  divider();
  info('updating hermes-install...');
  const selfUpdate = runSafe('npm update -g @gwardo420/hermes-install');
  if (selfUpdate.success) {
    success('hermes-install updated');
  } else {
    info('update manually: npm update -g @gwardo420/hermes-install');
  }
}
