// `npm test`: runs Vitest from the repo root spelled with an uppercase Windows drive letter.
// Started from "d:\..." (some terminals, VS Code), Vitest 5 loads its worker from "d:\..." but the
// test files from "D:\...", gets two copies of itself and fails every file with
// "Vitest failed to find the runner". Same as the old `vitest run` script: extra arguments are
// passed on (e.g. `npm test -- server/routes`).
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..').replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const vitest = path.join(root, 'node_modules', 'vitest', 'vitest.mjs');
const { status, error } = spawnSync(process.execPath, [vitest, 'run', ...process.argv.slice(2)], {
  cwd: root,
  stdio: 'inherit',
});
if (error) throw error;
process.exit(status ?? 1);
