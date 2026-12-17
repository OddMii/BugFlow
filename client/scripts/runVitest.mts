import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// VS Code terminals can start in "c:\" while Vite resolves files to "C:\". Node treats the two
// as different modules, so Vitest loads twice and fails with "failed to find the current suite".
// The path must be fixed before Vitest loads, which is too early for vitest.config.mts.
const root = realpathSync.native(process.cwd());
process.chdir(root);

import(pathToFileURL(join(root, 'node_modules/vitest/vitest.mjs')).href);
