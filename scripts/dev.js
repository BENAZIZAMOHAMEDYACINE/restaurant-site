/**
 * Mode développement (Windows, macOS, Linux) : reconstruit le front et
 * redémarre le serveur à chaque modification.
 */
const { spawn } = require('node:child_process');
const path = require('node:path');

const root = path.join(__dirname, '..');
const run = (args) => spawn(process.execPath, args, { cwd: root, stdio: 'inherit' });

const children = [
  run(['scripts/build.js', '--watch']),
  run(['--watch-path=src', '--no-warnings=ExperimentalWarning', 'src/server.js']),
];

const stop = () => {
  for (const child of children) child.kill();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
