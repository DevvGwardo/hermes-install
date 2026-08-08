import readline from 'node:readline';
import { Writable } from 'node:stream';

/**
 * Prompt for password (hidden input)
 */
export function promptPassword(question = 'Password: ') {
  const mutableStdout = new Writable({
    write(chunk, encoding, callback) {
      if (!this.muted) process.stdout.write(chunk, encoding);
      callback();
    },
  });

  const rl = readline.createInterface({
    input: process.stdin,
    output: mutableStdout,
    terminal: true,
  });

  return new Promise((resolve) => {
    mutableStdout.muted = false;
    process.stdout.write(question);
    mutableStdout.muted = true;
    rl.question('', (answer) => {
      mutableStdout.muted = false;
      process.stdout.write('\n');
      rl.close();
      resolve(answer.trim());
    });
  });
}

/**
 * Prompt for text input
 */
export function promptText(question, defaultVal) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const suffix = defaultVal ? ` (${defaultVal})` : '';
    rl.question(`${question}${suffix}: `, (answer) => {
      rl.close();
      resolve(answer.trim() || defaultVal || '');
    });
  });
}

/**
 * Prompt for yes/no confirmation
 */
export function promptConfirm(question, defaultVal = false) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    const suffix = defaultVal ? ' (Y/n)' : ' (y/N)';
    rl.question(`${question}${suffix}: `, (answer) => {
      rl.close();
      const a = answer.toLowerCase().trim();
      if (a === '') resolve(defaultVal);
      else resolve(a === 'y' || a === 'yes');
    });
  });
}

/**
 * Prompt selection from a list
 */
export function promptSelect(question, choices) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    console.log(`\n${question}\n`);
    choices.forEach((c, i) => {
      console.log(`  ${i + 1}) ${c.name}${c.desc ? ` — ${c.desc}` : ''}`);
    });
    console.log('');
    rl.question('select (number): ', (answer) => {
      rl.close();
      const idx = parseInt(answer, 10) - 1;
      if (idx >= 0 && idx < choices.length) resolve(choices[idx]);
      else resolve(null);
    });
  });
}

/**
 * Prompt for multiple selections
 */
export function promptMultiSelect(question, choices) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    console.log(`\n${question}\n`);
    choices.forEach((c, i) => {
      console.log(`  ${i + 1}) ${c.name}${c.desc ? ` — ${c.desc}` : ''}`);
    });
    console.log('\nselect multiple (comma-separated, e.g. 1,3,5)');
    rl.question('selections: ', (answer) => {
      rl.close();
      const indices = answer.split(',').map(s => parseInt(s.trim(), 10) - 1);
      resolve(indices.filter(i => i >= 0 && i < choices.length).map(i => choices[i]));
    });
  });
}

/**
 * Print a styled section header
 */
export function header(text) {
  console.log(`\n  ${'━'.repeat(50)}`);
  console.log(`  ${text}`);
  console.log(`  ${'━'.repeat(50)}\n`);
}

/**
 * Print a step
 */
export function step(num, text) {
  console.log(`  [${num}] ${text}`);
}

/**
 * Print success
 */
export function success(text) {
  console.log(`  ✓ ${text}`);
}

/**
 * Print error
 */
export function error(text) {
  console.error(`  ✗ ${text}`);
}

/**
 * Print warning
 */
export function warning(text) {
  console.log(`  ⚠ ${text}`);
}

/**
 * Print info
 */
export function info(text) {
  console.log(`  → ${text}`);
}

/**
 * Print a divider
 */
export function divider() {
  console.log(`\n  ${'─'.repeat(50)}\n`);
}
